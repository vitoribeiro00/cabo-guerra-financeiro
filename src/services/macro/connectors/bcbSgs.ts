import { cachedFetchJson } from '../httpCache.ts'
import { HttpError } from '../httpClient.ts'
import type { DataPoint } from '../types.ts'

interface BcbSgsRawPoint {
  data: string
  valor: string
}

/** "17/12/2026" -> "2026-12-17" */
export function parseBcbDate(ddmmyyyy: string): string {
  const [day, month, year] = ddmmyyyy.split('/')
  return `${year}-${month}-${day}`
}

/** "2026-12-17" -> "17/12/2026" (formato exigido pelos parâmetros dataInicial/dataFinal da API). */
export function formatBcbDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

/** "13,75" -> 13.75 ; "" -> null (ponto ainda não publicado) */
export function parseBcbValue(raw: string): number | null {
  if (raw === '' || raw == null) return null
  return Number(raw.replace(',', '.'))
}

function normalizeBcbSgsRaw(raw: BcbSgsRawPoint[]): DataPoint<number>[] {
  const today = new Date().toISOString().slice(0, 10)
  return raw
    .map((point) => ({ date: parseBcbDate(point.data), value: parseBcbValue(point.valor) }))
    .filter((point): point is DataPoint<number> => point.value !== null)
    // Algumas séries (ex.: meta Selic) pré-publicam linhas com data futura,
    // já que o valor vigente é conhecido até a próxima decisão — isso
    // quebraria o "asOf" exibido na UI se não for filtrado.
    .filter((point) => point.date <= today)
    // A ordem retornada pela API varia por série (algumas vêm mais
    // recente-primeiro) — nunca confiar na ordem da resposta.
    .sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Busca uma série do BCB-SGS pelos últimos N pontos
 * (`/dados/serie/bcdata.sgs.{code}/dados/ultimos/{n}`) e normaliza para
 * `DataPoint<number>[]`. A própria API do BCB rejeita `n > 99` com HTTP 400
 * ("ParamMod invalido") — por isso o valor é sempre limitado a 99 aqui, em
 * vez de deixar o chamador estourar o limite sem saber.
 */
function lastNUrl(code: number, lastN: number): string {
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/${lastN}?formato=json`
}

/**
 * Teto real de "ultimos/{n}" observado nas séries usadas aqui — IPCA (433),
 * crédito (20539/20714/20783/21082) e meta Selic (432) respondem HTTP 400
 * acima disso, apesar de o limite documentado ser 99.
 */
const LAST_N_SAFE_CEILING = 20

export async function fetchBcbSgsSeries(
  code: number,
  lastN: number,
  signal?: AbortSignal,
): Promise<DataPoint<number>[]> {
  const cappedLastN = Math.min(lastN, 99)
  try {
    const raw = await cachedFetchJson<BcbSgsRawPoint[]>(lastNUrl(code, cappedLastN), { signal })
    return normalizeBcbSgsRaw(raw)
  } catch (error) {
    // Mesmo 304 com corpo vazio do intervalo (ver `fetchBcbSgsSeriesRange`),
    // e mesma saída: só uma URL diferente destrava. Um ponto a mais e corta
    // de volta — a série é a mesma, só com um ponto mais antigo na frente.
    if (!(error instanceof HttpError) || error.status !== 304 || cappedLastN >= LAST_N_SAFE_CEILING) throw error
    const raw = await cachedFetchJson<BcbSgsRawPoint[]>(lastNUrl(code, cappedLastN + 1), { signal })
    return normalizeBcbSgsRaw(raw).slice(-cappedLastN)
  }
}

/**
 * Busca uma série do BCB-SGS por intervalo de datas
 * (`/dados/serie/bcdata.sgs.{code}/dados?dataInicial=...&dataFinal=...`) —
 * sem o teto de 99 pontos do endpoint "ultimos/{n}", necessário para séries
 * diárias quando se precisa de ~1 ano de histórico (ex.: variação anual do
 * câmbio).
 */
function rangeUrl(code: number, startIso: string, endIso: string): string {
  const params = new URLSearchParams({
    dataInicial: formatBcbDate(startIso),
    dataFinal: formatBcbDate(endIso),
    formato: 'json',
  })
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?${params.toString()}`
}

/** "2026-10-22" -> "2026-10-21" */
function previousDay(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export async function fetchBcbSgsSeriesRange(
  code: number,
  startIso: string,
  endIso: string,
  signal?: AbortSignal,
): Promise<DataPoint<number>[]> {
  try {
    const raw = await cachedFetchJson<BcbSgsRawPoint[]>(rangeUrl(code, startIso, endIso), { signal })
    return normalizeBcbSgsRaw(raw)
  } catch (error) {
    // O CDN do BCB responde 304 com corpo vazio para uma URL de intervalo
    // já pedida nos últimos ~15 min, mesmo sem requisição condicional — não
    // há corpo para usar e `fetchJson` (certo) trata como erro. Só um
    // intervalo diferente destrava: um cache-buster em parâmetro ignorado
    // pela API não resolve. Um dia a mais no início não muda a série.
    if (!(error instanceof HttpError) || error.status !== 304) throw error
    const raw = await cachedFetchJson<BcbSgsRawPoint[]>(rangeUrl(code, previousDay(startIso), endIso), { signal })
    return normalizeBcbSgsRaw(raw)
  }
}

// Códigos SGS — os marcados "(verificar)" têm confiança menor; qualquer
// falha de rede/404/shape inesperado cai automaticamente no fallback em
// repository.ts, então um código desatualizado nunca quebra a UI.
export const BCB_SGS_CODES = {
  selicMeta: 432,
  ipcaMensal: 433,
  ptaxVenda: 1,
  reservasInternacionais: 13621,
  baseMonetaria: 1788, // (verificar)
  m1: 27791, // (verificar)
  m2: 27813, // (verificar)
  m4: 27815, // (verificar)
  saldoCreditoTotal: 20539, // (verificar)
  inadimplenciaTotal: 21082, // (verificar)
  spreadBancarioTotal: 20783, // (verificar)
  taxaMediaCreditoTotal: 20714, // (verificar)
  // NFSP (% PIB, fluxo acumulado em 12 meses) — convenção do BCB é
  // "necessidade de financiamento" (positivo = déficit), invertida em
  // repository.ts para o padrão do app (positivo = superávit).
  resultadoPrimarioGovCentral: 5783,
  resultadoPrimarioSetorPublico: 5793,
  resultadoNominalSetorPublico: 5727,
} as const

export function fetchSelicMetaSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.selicMeta, lastN, signal)
}

/**
 * A meta Selic (432) pré-publica linhas futuras (o valor vigente é
 * conhecido até a próxima reunião do Copom) e seu teto de "ultimos/N" é bem
 * menor que o de outras séries (20, não 99) — nenhum N aceito por
 * "ultimos/N" alcança um ponto realmente passado. O endpoint por intervalo,
 * limitado a `dataFinal = hoje`, resolve isso de forma estrutural.
 */
export function fetchSelicMetaRecent(signal?: AbortSignal) {
  const end = new Date()
  const start = new Date(end)
  // ~1 ano, não 90 dias: o Copom pode manter a taxa por vários ciclos
  // seguidos — a janela precisa ser larga o bastante para sempre conter a
  // última mudança de verdade, usada para derivar a última decisão do
  // Copom (ver `findLastRateChange` em repository.ts).
  start.setDate(start.getDate() - 370)
  const toIso = (d: Date) => d.toISOString().slice(0, 10)
  return fetchBcbSgsSeriesRange(BCB_SGS_CODES.selicMeta, toIso(start), toIso(end), signal)
}

/**
 * Últimos `months` meses de uma série mensal, via endpoint por intervalo.
 *
 * O endpoint "ultimos/{n}" parecia aceitar até 99 (o limite que
 * `fetchBcbSgsSeries` aplica), mas na prática várias séries mensais — IPCA
 * (433), crédito (20539/20714/20783/21082) — respondem HTTP 400 acima de
 * 20, o mesmo teto já documentado para a meta Selic. Pelo intervalo não há
 * esse limite, e continua sendo uma requisição só.
 */
export function fetchBcbSgsRecentMonths(code: number, months: number, signal?: AbortSignal) {
  const end = new Date()
  const start = new Date(end)
  // +1 mês de folga: a série é carimbada no dia 1º e o mês corrente costuma
  // não ter sido publicado ainda.
  start.setMonth(start.getMonth() - (months + 1))
  const toIso = (d: Date) => d.toISOString().slice(0, 10)
  return fetchBcbSgsSeriesRange(code, toIso(start), toIso(end), signal)
}


export function fetchPtaxVendaSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.ptaxVenda, lastN, signal)
}

/** ~1 ano de histórico do PTAX venda, para calcular variação dia/mês/ano (precisa do endpoint por intervalo, não "ultimos/N"). */
export function fetchPtaxVendaLastYear(signal?: AbortSignal) {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 380)
  const toIso = (d: Date) => d.toISOString().slice(0, 10)
  return fetchBcbSgsSeriesRange(BCB_SGS_CODES.ptaxVenda, toIso(start), toIso(end), signal)
}

export function fetchReservasInternacionaisSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.reservasInternacionais, lastN, signal)
}

export function fetchBaseMonetariaSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.baseMonetaria, lastN, signal)
}

export function fetchM1Series(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.m1, lastN, signal)
}

export function fetchM2Series(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.m2, lastN, signal)
}

export function fetchM4Series(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.m4, lastN, signal)
}





export function fetchResultadoPrimarioGovCentralSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.resultadoPrimarioGovCentral, lastN, signal)
}

export function fetchResultadoPrimarioSetorPublicoSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.resultadoPrimarioSetorPublico, lastN, signal)
}

export function fetchResultadoNominalSetorPublicoSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.resultadoNominalSetorPublico, lastN, signal)
}
