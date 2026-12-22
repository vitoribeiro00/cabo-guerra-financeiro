import { computeIpca12m, computeSelicReal, findLastRateChange, resolveMeetingOutcome } from './calculations.ts'
import * as bcbCopomCalendar from './connectors/bcbCopomCalendar.ts'
import * as bcbExpectations from './connectors/bcbExpectations.ts'
import * as bcbPtax from './connectors/bcbPtax.ts'
import * as bcbSgs from './connectors/bcbSgs.ts'
import * as ibovespa from './connectors/ibovespa.ts'
import * as internalApi from './connectors/internalApi.ts'
import * as fallbackOnly from './connectors/staticFallbackOnly.ts'
import * as mocks from './mocks/index.ts'
import { withFallbackMeta, withLiveMeta } from './meta.ts'
import type {
  CapitalFlowSnapshot,
  CommodityBalances,
  CommodityPrices,
  CopomDecision,
  CreditHealthSeries,
  DataPoint,
  DebtDynamics,
  DpfComposition,
  EttjSnapshot,
  FiscalSnapshot,
  FixedIncomeVsRisk,
  FocusSnapshot,
  FxBasket,
  FxQuote,
  Ipca12mSeries,
  IpcaMensalSeries,
  LiquidityCushion,
  MonetaryAggregatesSeries,
  ReservesSeries,
  SelicSeries,
} from './types.ts'

/**
 * Séries do BCB-SGS publicam em unidades inconsistentes entre si (algumas em
 * R$ mil, outras em R$ milhão, reservas em US$ milhão) — este helper
 * converte para a unidade interna do app (bi) logo na borda da camada de
 * dados, documentando o divisor usado em cada chamada.
 */
function divideValues(data: DataPoint<number>[], divisor: number): DataPoint<number>[] {
  return data.map((point) => ({ date: point.date, value: point.value / divisor }))
}

/** Converte uma falha de qualquer natureza (rede, CORS, HTTP, shape) em fallback — nunca rejeita. */
async function liveOrFallback<T>(live: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await live()
  } catch {
    return await fallback()
  }
}

// ---------------------------------------------------------------------------
// Bloco A — Selic, IPCA, Focus, ETTJ, Copom, Fiscal
// ---------------------------------------------------------------------------

export async function getSelicMetaSeries(signal?: AbortSignal): Promise<SelicSeries> {
  return liveOrFallback(
    async () => {
      const data = await bcbSgs.fetchSelicMetaRecent(signal)
      if (data.length === 0) throw new Error('série vazia')
      return withLiveMeta<SelicSeries>({
        data,
        latest: data[data.length - 1],
        asOf: data[data.length - 1].date,
        periodicity: 'copom',
        sourceLabel: `BCB SGS ${bcbSgs.BCB_SGS_CODES.selicMeta}`,
      })
    },
    () =>
      withFallbackMeta<SelicSeries>({
        data: mocks.SELIC_META_MOCK_DATA,
        latest: mocks.SELIC_META_MOCK_DATA[mocks.SELIC_META_MOCK_DATA.length - 1],
        asOf: mocks.SELIC_META_MOCK_ASOF,
        periodicity: 'copom',
        sourceLabel: mocks.SELIC_META_MOCK_SOURCE_LABEL,
      }),
  )
}

export async function getIpcaMensalSeries(signal?: AbortSignal): Promise<IpcaMensalSeries> {
  return liveOrFallback(
    async () => {
      // 25 meses, não 13: o IPCA 12m só existe a partir do 12º ponto, então
      // 13 pontos mensais rendiam apenas 2 valores de 12m — insuficiente
      // para a série histórica do placar (ver `netHistory` em useTugOfWar).
      const data = await bcbSgs.fetchBcbSgsRecentMonths(bcbSgs.BCB_SGS_CODES.ipcaMensal, 25, signal)
      if (data.length === 0) throw new Error('série vazia')
      return withLiveMeta<IpcaMensalSeries>({
        data,
        latest: data[data.length - 1],
        asOf: data[data.length - 1].date,
        periodicity: 'monthly',
        sourceLabel: `BCB SGS ${bcbSgs.BCB_SGS_CODES.ipcaMensal}`,
      })
    },
    () =>
      withFallbackMeta<IpcaMensalSeries>({
        data: mocks.IPCA_MENSAL_MOCK_DATA,
        latest: mocks.IPCA_MENSAL_MOCK_DATA[mocks.IPCA_MENSAL_MOCK_DATA.length - 1],
        asOf: mocks.IPCA_MENSAL_MOCK_ASOF,
        periodicity: 'monthly',
        sourceLabel: mocks.IPCA_MENSAL_MOCK_SOURCE_LABEL,
      }),
  )
}

function deriveIpca12mSeries(monthly: DataPoint<number>[]): DataPoint<number>[] {
  const points: DataPoint<number>[] = []
  for (let i = 11; i < monthly.length; i++) {
    const window = monthly.slice(i - 11, i + 1).map((p) => p.value)
    points.push({ date: monthly[i].date, value: computeIpca12m(window) })
  }
  return points
}

export async function getIpca12mSeries(signal?: AbortSignal): Promise<Ipca12mSeries> {
  const mensal = await getIpcaMensalSeries(signal)
  const data = deriveIpca12mSeries(mensal.data)
  const latest = data[data.length - 1] ?? { date: mensal.asOf, value: computeIpca12m(mensal.data.map((p) => p.value)) }
  return {
    data: data.length > 0 ? data : [latest],
    latest,
    asOf: mensal.asOf,
    periodicity: 'monthly',
    source: mensal.source,
    sourceLabel: `IPCA 12m (composto) a partir de ${mensal.sourceLabel}`,
    fetchedAt: mensal.fetchedAt,
  }
}

export async function getFocusSnapshot(signal?: AbortSignal): Promise<FocusSnapshot> {
  return liveOrFallback(
    async () => {
      const currentYear = new Date().getFullYear()
      const years = [String(currentYear), String(currentYear + 1), String(currentYear + 2)]
      const raw = await bcbExpectations.fetchFocusSnapshot(years, signal)
      return withLiveMeta<FocusSnapshot>({
        selic: raw.selic,
        ipca: raw.ipca,
        asOf: new Date().toISOString().slice(0, 10),
        periodicity: 'weekly',
        sourceLabel: 'BCB Olinda — Expectativas de Mercado (Focus)',
      })
    },
    () =>
      withFallbackMeta<FocusSnapshot>({
        selic: mocks.FOCUS_SELIC_MOCK,
        ipca: mocks.FOCUS_IPCA_MOCK,
        asOf: mocks.FOCUS_MOCK_ASOF,
        periodicity: 'weekly',
        sourceLabel: mocks.FOCUS_MOCK_SOURCE_LABEL,
      }),
  )
}

export async function getEttjSnapshot(signal?: AbortSignal): Promise<EttjSnapshot> {
  return liveOrFallback(
    async () => {
      const api = await internalApi.fetchEttjFromApi(signal)
      if (api.vertices.length === 0) throw new Error('sem vértices')
      return withLiveMeta<EttjSnapshot>({
        current: api.vertices,
        // ANBIMA só disponibiliza a curva do dia — comparação com 30/90 dias
        // atrás continua sendo uma referência estimada.
        daysAgo30: mocks.ETTJ_30D_AGO_MOCK,
        daysAgo90: mocks.ETTJ_90D_AGO_MOCK,
        asOf: api.asOf,
        periodicity: 'daily',
        sourceLabel: 'ANBIMA (curva PREF, via proxy) — comparação com 30/90 dias atrás é estimada',
      })
    },
    () => fallbackOnly.getEttjSnapshotFallback(),
  )
}

function buildCopomRiskBalance(biasSignal: CopomDecision['biasSignal']): string {
  if (biasSignal === 'afrouxamento') return 'Simétrico, com viés de corte gradual e dependente de dados'
  if (biasSignal === 'aperto') return 'Simétrico, com viés de alta adicional dependente de dados'
  return 'Simétrico, sem viés definido para a próxima reunião'
}

function buildCopomSummary(before: number, after: number, unchangedSinceDate?: string): string {
  const beforeLabel = before.toFixed(2).replace('.', ',')
  const afterLabel = after.toFixed(2).replace('.', ',')
  if (after < before) {
    return `O Copom reduziu a meta Selic de ${beforeLabel}% para ${afterLabel}% a.a., dando continuidade ao ciclo de flexibilização monetária.`
  }
  if (after > before) {
    return `O Copom elevou a meta Selic de ${beforeLabel}% para ${afterLabel}% a.a., reforçando o aperto monetário em curso.`
  }
  if (unchangedSinceDate) {
    const since = formatBrDate(unchangedSinceDate)
    return `O Copom manteve a meta Selic em ${afterLabel}% a.a., nível vigente desde a decisão de ${since}.`
  }
  return `O Copom manteve a meta Selic em ${afterLabel}% a.a., sem alterar o patamar da decisão anterior.`
}

/** "2026-12-09" -> "09/12/2026" (formatters.ts é da camada de UI; aqui só o resumo precisa disso). */
function formatBrDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

function biasFromRates(before: number, after: number): CopomDecision['biasSignal'] {
  if (after < before) return 'afrouxamento'
  if (after > before) return 'aperto'
  return 'neutro'
}

const COPOM_LIVE_VOTE = 'Decisão colegiada (votação detalhada não disponível via API pública)'

/**
 * A última decisão do Copom é a última *reunião*, não a última mudança de
 * taxa: uma reunião de manutenção não altera a série 432 e, derivada só
 * dali, apareceria como a decisão de meses atrás. Por isso o calendário vem
 * das atas publicadas (`bcbCopomCalendar`) e a série 432 entra só para
 * dizer o que aconteceu com a meta naquela data.
 *
 * Se o calendário falhar (rede/shape), cai no caminho antigo — a última
 * mudança de taxa — que continua sendo um fato correto, só menos completo.
 * Votação, balanço de riscos e vetores citados seguem como texto
 * demonstrativo: a ata só existe em PDF, sem API estruturada.
 */
export async function getCopomDecision(signal?: AbortSignal): Promise<CopomDecision> {
  const selic = await getSelicMetaSeries(signal)
  const mock = await fallbackOnly.getCopomDecisionFallback()
  const lastChange = findLastRateChange(selic.data)

  const liveSourceLabel = (extra: string) =>
    `${extra} — balanço de riscos, votação e vetores citados são texto demonstrativo (a ata do Copom só existe em PDF, sem API estruturada)`

  const meetings = await liveOrFallback(
    () => bcbCopomCalendar.fetchRecentCopomMeetings(8, signal),
    () => [] as bcbCopomCalendar.CopomMeeting[],
  )
  const lastMeeting = meetings[0]
  // A ata sai ~1 semana depois da decisão: se a meta já mudou depois da
  // última ata publicada, houve uma reunião mais nova que o calendário
  // ainda não conhece — nesse caso a própria mudança é a melhor evidência.
  const changeAfterLastMeeting = Boolean(lastChange && lastMeeting && lastChange.date > lastMeeting.date)
  const outcome = lastMeeting && !changeAfterLastMeeting ? resolveMeetingOutcome(selic.data, lastMeeting.date) : null

  if (lastMeeting && outcome && selic.source === 'live') {
    const changeBps = Math.round((outcome.rateAfter - outcome.rateBefore) * 100)
    const biasSignal = biasFromRates(outcome.rateBefore, outcome.rateAfter)
    // Só faz sentido falar em "mantida desde" se a mudança for anterior a
    // esta reunião — se a própria reunião mudou a taxa, o campo fica vazio.
    const unchangedSinceDate =
      changeBps === 0 && lastChange && lastChange.date <= lastMeeting.date ? lastChange.date : undefined

    return {
      ...mock,
      meetingDate: lastMeeting.date,
      meetingLabel: lastMeeting.title || undefined,
      minutesUrl: lastMeeting.minutesUrl ?? undefined,
      rateBefore: outcome.rateBefore,
      rateAfter: outcome.rateAfter,
      changeBps,
      unchangedSinceDate,
      biasSignal,
      vote: COPOM_LIVE_VOTE,
      riskBalance: buildCopomRiskBalance(biasSignal),
      summary: buildCopomSummary(outcome.rateBefore, outcome.rateAfter, unchangedSinceDate),
      // Sem fonte pública para o calendário futuro: a data demonstrativa só
      // aparece enquanto ainda estiver no futuro, em vez de exibir uma
      // reunião que já passou.
      nextMeetingDate: pickFutureMeetingDate(mock.nextMeetingDate),
      asOf: lastMeeting.date,
      source: 'live',
      sourceLabel: liveSourceLabel(
        `Reunião via atas do Copom (bcb.gov.br); taxas via BCB SGS ${bcbSgs.BCB_SGS_CODES.selicMeta}`,
      ),
    }
  }

  if (!lastChange) return mock

  const changeBps = Math.round((lastChange.after - lastChange.before) * 100)
  const biasSignal = biasFromRates(lastChange.before, lastChange.after)

  return {
    ...mock,
    meetingDate: lastChange.date,
    meetingLabel: undefined,
    minutesUrl: undefined,
    rateBefore: lastChange.before,
    rateAfter: lastChange.after,
    changeBps,
    unchangedSinceDate: undefined,
    biasSignal,
    vote: COPOM_LIVE_VOTE,
    riskBalance: buildCopomRiskBalance(biasSignal),
    summary: buildCopomSummary(lastChange.before, lastChange.after),
    nextMeetingDate: pickFutureMeetingDate(mock.nextMeetingDate),
    asOf: lastChange.date,
    source: selic.source,
    sourceLabel:
      selic.source === 'live'
        ? liveSourceLabel(
            `Última mudança da meta via BCB SGS ${bcbSgs.BCB_SGS_CODES.selicMeta} (${
              changeAfterLastMeeting ? 'ata da reunião ainda não publicada' : 'calendário de reuniões indisponível'
            })`,
          )
        : mock.sourceLabel,
  }
}

function pickFutureMeetingDate(candidate?: string): string | undefined {
  if (!candidate) return undefined
  return candidate > new Date().toISOString().slice(0, 10) ? candidate : undefined
}

// Meta de resultado primário do arcabouço fiscal vigente — referência de
// política, não um dado medido, por isso fica como constante (como
// IPCA_TARGET em rules.ts), mesmo quando os resultados abaixo vêm ao vivo.
const FISCAL_PRIMARY_TARGET_PCT_GDP = 0.0

export async function getFiscalSnapshot(signal?: AbortSignal): Promise<FiscalSnapshot> {
  return liveOrFallback(
    async () => {
      const [primarioGovCentral, primarioSetorPublico, nominalSetorPublico] = await Promise.all([
        bcbSgs.fetchResultadoPrimarioGovCentralSeries(6, signal),
        bcbSgs.fetchResultadoPrimarioSetorPublicoSeries(6, signal),
        bcbSgs.fetchResultadoNominalSetorPublicoSeries(6, signal),
      ])
      if ([primarioGovCentral, primarioSetorPublico, nominalSetorPublico].some((s) => s.length === 0)) {
        throw new Error('série vazia')
      }
      // O BCB publica essas séries na convenção NFSP ("necessidade de
      // financiamento": positivo = déficit) — invertida aqui para o padrão
      // do app (positivo = superávit), usado em evaluateFiscalPrimary e na UI.
      const latestOf = (series: DataPoint<number>[]) => series[series.length - 1]
      return withLiveMeta<FiscalSnapshot>({
        primarioGovCentralPctGDP: -latestOf(primarioGovCentral).value,
        primarioSetorPublicoPctGDP: -latestOf(primarioSetorPublico).value,
        nominalPctGDP: -latestOf(nominalSetorPublico).value,
        metaPrimarioPctGDP: FISCAL_PRIMARY_TARGET_PCT_GDP,
        asOf: latestOf(primarioGovCentral).date,
        periodicity: 'monthly',
        sourceLabel: `BCB SGS ${bcbSgs.BCB_SGS_CODES.resultadoPrimarioGovCentral}/${bcbSgs.BCB_SGS_CODES.resultadoPrimarioSetorPublico}/${bcbSgs.BCB_SGS_CODES.resultadoNominalSetorPublico} (NFSP, % PIB 12m)`,
      })
    },
    () => fallbackOnly.getFiscalSnapshotFallback(),
  )
}

// ---------------------------------------------------------------------------
// Bloco B — Dívida pública
// ---------------------------------------------------------------------------

export async function getDpfComposition(signal?: AbortSignal): Promise<DpfComposition> {
  return liveOrFallback(
    async () => {
      const api = await internalApi.fetchDpfCompositionFromApi(signal)
      if (api.slices.length === 0) throw new Error('sem fatias de composição')
      return withLiveMeta<DpfComposition>({
        slices: api.slices,
        totalStockBRLbi: api.totalStockBRLbi,
        asOf: api.asOf,
        periodicity: 'monthly',
        sourceLabel: 'Tesouro Transparente (planilha "Estoque da DPF", via proxy)',
      })
    },
    () =>
      withFallbackMeta<DpfComposition>({
        slices: mocks.DPF_COMPOSITION_MOCK,
        totalStockBRLbi: mocks.DPF_COMPOSITION_MOCK_TOTAL_STOCK_BRLBI,
        asOf: mocks.DPF_COMPOSITION_MOCK_ASOF,
        periodicity: 'monthly',
        sourceLabel: mocks.DPF_COMPOSITION_MOCK_SOURCE_LABEL,
      }),
  )
}

export async function getDebtDynamics(): Promise<DebtDynamics> {
  return fallbackOnly.getDebtDynamicsFallback()
}

export async function getLiquidityCushion(signal?: AbortSignal): Promise<LiquidityCushion> {
  return liveOrFallback(
    async () => {
      const api = await internalApi.fetchLiquidityCushionFromApi(signal)
      // O Tesouro já publica o "Índice de Liquidez" (meses cobertos) pronto —
      // a despesa média mensal é reconstituída a partir dele para manter os
      // dois números exibidos na UI consistentes entre si.
      const monthlyAvgExpenditureBRLbi = api.cushionBRLbi / api.monthsCovered
      return withLiveMeta<LiquidityCushion>({
        cushionBRLbi: api.cushionBRLbi,
        monthlyAvgExpenditureBRLbi,
        monthsCovered: api.monthsCovered,
        asOf: api.asOf,
        periodicity: 'monthly',
        sourceLabel: 'Tesouro Transparente — Relatório Mensal da Dívida, Anexo 6.1 (Reserva de Liquidez, via proxy)',
      })
    },
    () => fallbackOnly.getLiquidityCushionFallback(),
  )
}

// ---------------------------------------------------------------------------
// Bloco C — Moeda, reservas e crédito
// ---------------------------------------------------------------------------

export async function getReservesSeries(signal?: AbortSignal): Promise<ReservesSeries> {
  return liveOrFallback(
    async () => {
      // SGS 13621 publica em US$ milhão — convertido para US$ bi (unidade interna do app).
      const data = divideValues(await bcbSgs.fetchReservasInternacionaisSeries(12, signal), 1000)
      if (data.length === 0) throw new Error('série vazia')
      return withLiveMeta<ReservesSeries>({
        data,
        latest: data[data.length - 1],
        asOf: data[data.length - 1].date,
        periodicity: 'monthly',
        sourceLabel: `BCB SGS ${bcbSgs.BCB_SGS_CODES.reservasInternacionais}`,
      })
    },
    () =>
      withFallbackMeta<ReservesSeries>({
        data: mocks.RESERVES_MOCK_DATA,
        latest: mocks.RESERVES_MOCK_DATA[mocks.RESERVES_MOCK_DATA.length - 1],
        asOf: mocks.RESERVES_MOCK_ASOF,
        periodicity: 'monthly',
        sourceLabel: mocks.RESERVES_MOCK_SOURCE_LABEL,
      }),
  )
}

export async function getMonetaryAggregatesSeries(signal?: AbortSignal): Promise<MonetaryAggregatesSeries> {
  return liveOrFallback(
    async () => {
      // SGS 1788/27791/27813/27815 publicam em R$ mil — convertido para R$ bi.
      const [base, m1, m2, m4] = await Promise.all([
        bcbSgs.fetchBaseMonetariaSeries(12, signal).then((d) => divideValues(d, 1_000_000)),
        bcbSgs.fetchM1Series(12, signal).then((d) => divideValues(d, 1_000_000)),
        bcbSgs.fetchM2Series(12, signal).then((d) => divideValues(d, 1_000_000)),
        bcbSgs.fetchM4Series(12, signal).then((d) => divideValues(d, 1_000_000)),
      ])
      if ([base, m1, m2, m4].some((series) => series.length === 0)) throw new Error('série vazia')
      const length = Math.min(base.length, m1.length, m2.length, m4.length)
      const data = Array.from({ length }, (_, i) => ({
        date: base[base.length - length + i].date,
        value: {
          monetaryBase_BRLbi: base[base.length - length + i].value,
          m1_BRLbi: m1[m1.length - length + i].value,
          m2_BRLbi: m2[m2.length - length + i].value,
          m4_BRLbi: m4[m4.length - length + i].value,
        },
      }))
      return withLiveMeta<MonetaryAggregatesSeries>({
        data,
        latest: data[data.length - 1],
        asOf: data[data.length - 1].date,
        periodicity: 'monthly',
        sourceLabel: 'BCB SGS — base monetária e agregados M1-M4',
      })
    },
    () =>
      withFallbackMeta<MonetaryAggregatesSeries>({
        data: mocks.MONETARY_AGGREGATES_MOCK_DATA,
        latest: mocks.MONETARY_AGGREGATES_MOCK_DATA[mocks.MONETARY_AGGREGATES_MOCK_DATA.length - 1],
        asOf: mocks.MONETARY_AGGREGATES_MOCK_ASOF,
        periodicity: 'monthly',
        sourceLabel: mocks.MONETARY_AGGREGATES_MOCK_SOURCE_LABEL,
      }),
  )
}

export async function getCreditHealthSeries(signal?: AbortSignal): Promise<CreditHealthSeries> {
  return liveOrFallback(
    async () => {
      // SGS 20539 (saldo de crédito total) publica em R$ milhão — convertido para R$ bi.
      // As demais (inadimplência, taxa média, spread) já vêm em %.
      // 13 meses: nenhuma tela mostra a série inteira (todas usam só
      // `latest`), mas ela é a âncora mensal da história do placar — com 6
      // pontos o sparkline cobria meio ano. É um N maior na mesma
      // requisição, não uma requisição a mais.
      const [balance, defaultRate, avgRate, spread] = await Promise.all([
        bcbSgs.fetchBcbSgsRecentMonths(bcbSgs.BCB_SGS_CODES.saldoCreditoTotal, 13, signal).then((d) => divideValues(d, 1000)),
        bcbSgs.fetchBcbSgsRecentMonths(bcbSgs.BCB_SGS_CODES.inadimplenciaTotal, 13, signal),
        bcbSgs.fetchBcbSgsRecentMonths(bcbSgs.BCB_SGS_CODES.taxaMediaCreditoTotal, 13, signal),
        bcbSgs.fetchBcbSgsRecentMonths(bcbSgs.BCB_SGS_CODES.spreadBancarioTotal, 13, signal),
      ])
      if ([balance, defaultRate, avgRate, spread].some((series) => series.length === 0)) throw new Error('série vazia')
      const length = Math.min(balance.length, defaultRate.length, avgRate.length, spread.length)
      // Comprometimento de renda das famílias não tem série BCB-SGS confiável
      // mapeada aqui — usa o último valor mockado replicado, deixado
      // explícito no sourceLabel do domínio como estimativa.
      const householdDsr = mocks.CREDIT_HEALTH_MOCK_DATA[mocks.CREDIT_HEALTH_MOCK_DATA.length - 1].value.householdDebtServiceRatioPct
      const data = Array.from({ length }, (_, i) => ({
        date: balance[balance.length - length + i].date,
        value: {
          totalCreditBalance_BRLbi: balance[balance.length - length + i].value,
          defaultRatePct: defaultRate[defaultRate.length - length + i].value,
          avgInterestRatePct: avgRate[avgRate.length - length + i].value,
          bankingSpreadPct: spread[spread.length - length + i].value,
          householdDebtServiceRatioPct: householdDsr,
        },
      }))
      return withLiveMeta<CreditHealthSeries>({
        data,
        latest: data[data.length - 1],
        asOf: data[data.length - 1].date,
        periodicity: 'monthly',
        sourceLabel: 'BCB SGS — crédito, inadimplência, spread (comprometimento de renda: estimado)',
      })
    },
    () =>
      withFallbackMeta<CreditHealthSeries>({
        data: mocks.CREDIT_HEALTH_MOCK_DATA,
        latest: mocks.CREDIT_HEALTH_MOCK_DATA[mocks.CREDIT_HEALTH_MOCK_DATA.length - 1],
        asOf: mocks.CREDIT_HEALTH_MOCK_ASOF,
        periodicity: 'monthly',
        sourceLabel: mocks.CREDIT_HEALTH_MOCK_SOURCE_LABEL,
      }),
  )
}

// ---------------------------------------------------------------------------
// Bloco D — Câmbio e commodities
// ---------------------------------------------------------------------------

function changePct(data: DataPoint<number>[], offsetFromEnd: number): number {
  const lastIndex = data.length - 1
  const refIndex = lastIndex - offsetFromEnd
  if (refIndex < 0) return 0
  const latest = data[lastIndex].value
  const ref = data[refIndex].value
  if (ref === 0) return 0
  return ((latest - ref) / ref) * 100
}

async function tryLiveUsdQuote(signal?: AbortSignal): Promise<FxQuote> {
  const data = await bcbSgs.fetchPtaxVendaLastYear(signal)
  if (data.length === 0) throw new Error('série vazia')
  return {
    pair: 'USD/BRL',
    rate: data[data.length - 1].value,
    changeDayPct: changePct(data, 1),
    changeMonthPct: changePct(data, 21),
    changeYearPct: changePct(data, 251),
    source: 'live',
    sourceLabel: `BCB SGS ${bcbSgs.BCB_SGS_CODES.ptaxVenda} (PTAX venda)`,
  }
}

/**
 * EUR/BRL via PTAX multi-moeda do próprio BCB (Olinda) — CORS liberado,
 * confirmado via `access-control-allow-origin: *`. CNY não consta na lista
 * de moedas do PTAX (só AUD/CAD/CHF/DKK/EUR/GBP/JPY/NOK/SEK/USD), então
 * CNY/BRL permanece sempre mock — não há fonte gratuita com CORS aberto
 * encontrada para esse par.
 */
async function tryLiveEurQuote(signal?: AbortSignal): Promise<FxQuote> {
  const data = await bcbPtax.fetchPtaxClosingLastYear('EUR', signal)
  if (data.length === 0) throw new Error('série vazia')
  return {
    pair: 'EUR/BRL',
    rate: data[data.length - 1].value,
    changeDayPct: changePct(data, 1),
    changeMonthPct: changePct(data, 21),
    changeYearPct: changePct(data, 251),
    source: 'live',
    sourceLabel: 'BCB Olinda — PTAX (fechamento)',
  }
}

export async function getFxBasket(signal?: AbortSignal): Promise<FxBasket> {
  const usdQuote = await liveOrFallback(
    () => tryLiveUsdQuote(signal),
    () => mocks.FX_FALLBACK_QUOTES[0],
  )
  const eurQuote = await liveOrFallback(
    () => tryLiveEurQuote(signal),
    () => mocks.FX_FALLBACK_QUOTES[1],
  )
  const quotes = [usdQuote, eurQuote, mocks.FX_FALLBACK_QUOTES[2], mocks.DXY_FALLBACK_QUOTE]
  const anyLive = quotes.some((q) => q.source === 'live')
  return {
    quotes,
    source: anyLive ? 'live' : 'fallback',
    asOf: anyLive ? new Date().toISOString().slice(0, 10) : mocks.FX_MOCK_ASOF,
    periodicity: 'daily',
    sourceLabel: anyLive ? 'Cesta mista: ver origem de cada cotação' : 'Mock — cesta cambial (fallback)',
    fetchedAt: new Date().toISOString(),
  }
}

export async function getCommodityPrices(signal?: AbortSignal): Promise<CommodityPrices> {
  return liveOrFallback(
    async () => {
      const api = await internalApi.fetchCommodityPricesFromApi(signal)
      const liveByCommodity = new Map(api.items.map((item) => [item.commodity, item]))
      const items = mocks.COMMODITY_PRICES_MOCK.map((mockItem) => {
        const live = liveByCommodity.get(mockItem.commodity)
        if (!live) return mockItem
        return {
          ...mockItem,
          price: live.price,
          changePct30d: live.changePct30d,
          source: 'live' as const,
          sourceLabel: 'Yahoo Finance (endpoint não-oficial, via proxy)',
        }
      })
      return withLiveMeta<CommodityPrices>({
        items,
        asOf: api.asOf,
        periodicity: 'daily',
        sourceLabel: 'Cesta mista: ver origem de cada commodity',
      })
    },
    () => fallbackOnly.getCommodityPricesFallback(),
  )
}

export async function getCommodityBalances(signal?: AbortSignal): Promise<CommodityBalances> {
  return liveOrFallback(
    async () => {
      const api = await internalApi.fetchCommodityBalanceFromApi(signal)
      return {
        items: api.items,
        source: api.anyLive ? 'live' : 'fallback',
        asOf: api.asOf,
        periodicity: 'annual',
        sourceLabel: api.anyLive ? 'Cesta mista: ver origem de cada commodity (IBGE-SIDRA/Comex Stat)' : 'Nenhuma fonte ao vivo respondeu',
        fetchedAt: new Date().toISOString(),
      }
    },
    () => fallbackOnly.getCommodityBalancesFallback(),
  )
}

// ---------------------------------------------------------------------------
// Renda fixa vs. risco / fuga de capital
// ---------------------------------------------------------------------------

export async function getFixedIncomeVsRisk(signal?: AbortSignal): Promise<FixedIncomeVsRisk> {
  const [selic, ipca12m] = await Promise.all([getSelicMetaSeries(signal), getIpca12mSeries(signal)])
  const selicRealPct = computeSelicReal(selic.latest.value, ipca12m.latest.value)
  const cdiRealPct = computeSelicReal(selic.latest.value - 0.1, ipca12m.latest.value)
  const bothLive = selic.source === 'live' && ipca12m.source === 'live'
  const base = {
    selicRealPct,
    cdiRealPct,
    ibovespaReturn12mPct: mocks.IBOVESPA_MOCK.return12mPct,
    asOf: selic.asOf,
    periodicity: 'daily' as const,
  }
  return bothLive
    ? withLiveMeta<FixedIncomeVsRisk>({ ...base, sourceLabel: 'Selic/IPCA ao vivo; retorno do Ibovespa 12m estimado' })
    : withFallbackMeta<FixedIncomeVsRisk>({ ...base, sourceLabel: 'Selic/IPCA e retorno do Ibovespa 12m estimados (fallback)' })
}

export async function getCapitalFlowSnapshot(): Promise<CapitalFlowSnapshot> {
  return fallbackOnly.getCapitalFlowSnapshotFallback()
}

export async function getIbovespaQuote(signal?: AbortSignal) {
  return liveOrFallback(
    () => ibovespa.fetchIbovespaQuote(signal),
    () => ({ price: mocks.IBOVESPA_MOCK.price, changeDayPct: mocks.IBOVESPA_MOCK.changeDayPct }),
  )
}
