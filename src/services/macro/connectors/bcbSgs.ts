import { fetchJson } from '../httpClient.ts'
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
export async function fetchBcbSgsSeries(
  code: number,
  lastN: number,
  signal?: AbortSignal,
): Promise<DataPoint<number>[]> {
  const cappedLastN = Math.min(lastN, 99)
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/${cappedLastN}?formato=json`
  const raw = await fetchJson<BcbSgsRawPoint[]>(url, { signal })
  return normalizeBcbSgsRaw(raw)
}

/**
 * Busca uma série do BCB-SGS por intervalo de datas
 * (`/dados/serie/bcdata.sgs.{code}/dados?dataInicial=...&dataFinal=...`) —
 * sem o teto de 99 pontos do endpoint "ultimos/{n}", necessário para séries
 * diárias quando se precisa de ~1 ano de histórico (ex.: variação anual do
 * câmbio).
 */
export async function fetchBcbSgsSeriesRange(
  code: number,
  startIso: string,
  endIso: string,
  signal?: AbortSignal,
): Promise<DataPoint<number>[]> {
  const params = new URLSearchParams({
    dataInicial: formatBcbDate(startIso),
    dataFinal: formatBcbDate(endIso),
    formato: 'json',
  })
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?${params.toString()}`
  const raw = await fetchJson<BcbSgsRawPoint[]>(url, { signal })
  return normalizeBcbSgsRaw(raw)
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

export function fetchIpcaMensalSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.ipcaMensal, lastN, signal)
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

export function fetchSaldoCreditoTotalSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.saldoCreditoTotal, lastN, signal)
}

export function fetchInadimplenciaTotalSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.inadimplenciaTotal, lastN, signal)
}

export function fetchSpreadBancarioTotalSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.spreadBancarioTotal, lastN, signal)
}

export function fetchTaxaMediaCreditoTotalSeries(lastN: number, signal?: AbortSignal) {
  return fetchBcbSgsSeries(BCB_SGS_CODES.taxaMediaCreditoTotal, lastN, signal)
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
