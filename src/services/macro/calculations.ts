import type { DataPoint, EttjVertex } from './types.ts'

/**
 * IPCA acumulado em 12 meses a partir das variações mensais (%), compondo
 * geometricamente — nunca somando. Usa os últimos 12 valores do array (ordem
 * cronológica ascendente). Com menos de 12 pontos, compõe os disponíveis e
 * deixa explícito que o resultado é parcial via o parâmetro de retorno.
 */
export function computeIpca12m(monthlyPctVariations: number[]): number {
  const window = monthlyPctVariations.slice(-12)
  const compounded = window.reduce((acc, monthlyPct) => acc * (1 + monthlyPct / 100), 1)
  return (compounded - 1) * 100
}

/**
 * Juro real aproximado pela equação de Fisher: (1+nominal)/(1+inflação) - 1,
 * nunca por subtração simples (que distorce em cenários de inflação alta).
 */
export function computeSelicReal(selicAnnualPct: number, ipca12mPct: number): number {
  return ((1 + selicAnnualPct / 100) / (1 + ipca12mPct / 100) - 1) * 100
}

/**
 * Meses de cobertura do colchão de liquidez. Guarda contra despesa média
 * mensal <= 0: retorna `Infinity` (documentado) em vez de `NaN`/divisão por
 * zero silenciosa — quem consome deve tratar `Infinity` como "cobertura
 * indeterminada", não "infinitamente seguro".
 */
export function computeMonthsCovered(cushionBRLbi: number, monthlyAvgExpenditureBRLbi: number): number {
  if (monthlyAvgExpenditureBRLbi <= 0) return Infinity
  return cushionBRLbi / monthlyAvgExpenditureBRLbi
}

export function computeNetIssuance(grossIssuanceBRLbi: number, redemptionsBRLbi: number): number {
  return grossIssuanceBRLbi - redemptionsBRLbi
}

export interface ExportCoverageResult {
  surplusVolume: number
  /** null quando o saldo exportável (surplus) é <= 0 — "cobertura" não faz sentido sem saldo positivo. */
  exportCoveragePct: number | null
}

/**
 * Fórmula exibida na UI: saldo = Produção − Consumo Interno Esperado;
 * cobertura (%) = Exportação / saldo × 100. Guardado para saldo <= 0
 * (déficit estrutural: consumo >= produção) retornando `exportCoveragePct: null`
 * em vez de dividir por zero ou número negativo de forma enganosa.
 */
export function computeExportCoverage(
  productionVolume: number,
  domesticConsumption: number,
  exportsVolume: number,
): ExportCoverageResult {
  const surplusVolume = productionVolume - domesticConsumption
  if (surplusVolume <= 0) return { surplusVolume, exportCoveragePct: null }
  return { surplusVolume, exportCoveragePct: (exportsVolume / surplusVolume) * 100 }
}

/**
 * Inclinação da curva ETTJ em bps: vértice mais longo menos vértice mais
 * curto. Com menos de 2 vértices retorna 0 (curva indefinida), nunca lança.
 */
export interface RateChange {
  date: string
  before: number
  after: number
}

/**
 * Último ponto, varrendo de trás para frente, em que o valor de uma série
 * (ordem cronológica ascendente) mudou — usado para derivar a última
 * decisão do Copom a partir da própria série da meta Selic, em vez de
 * depender só de dados mockados. `null` se a série for curta demais ou não
 * mostrar nenhuma mudança na janela disponível.
 */
export function findLastRateChange(series: DataPoint<number>[]): RateChange | null {
  for (let i = series.length - 1; i > 0; i--) {
    if (series[i].value !== series[i - 1].value) {
      return { date: series[i].date, before: series[i - 1].value, after: series[i].value }
    }
  }
  return null
}

/**
 * Último valor de uma série (ordem cronológica ascendente) com data até
 * `date`, inclusive — o valor que estava valendo naquele momento. `null`
 * quando a série começa depois da data pedida.
 */
export function valueAsOf(series: DataPoint<number>[], date: string): number | null {
  let latest: number | null = null
  for (const point of series) {
    if (point.date > date) break
    latest = point.value
  }
  return latest
}

export interface MeetingOutcome {
  meetingDate: string
  rateBefore: number
  rateAfter: number
}

/**
 * Taxa vigente antes e depois de uma reunião específica. A decisão do Copom
 * vale a partir do dia seguinte ao último dia da reunião, então "antes" é o
 * último ponto até a data da reunião (inclusive) e "depois" é o primeiro
 * ponto posterior a ela. Quando os dois são iguais, a reunião foi de
 * manutenção — caso que `findLastRateChange` não consegue enxergar, por
 * procurar mudança de valor e não reunião.
 *
 * `null` quando a série ainda não cobre os dois lados da reunião (janela
 * curta demais, ou decisão recente ainda não refletida na série).
 */
export function resolveMeetingOutcome(series: DataPoint<number>[], meetingDate: string): MeetingOutcome | null {
  let before: DataPoint<number> | null = null
  for (const point of series) {
    if (point.date <= meetingDate) before = point
    else if (before) return { meetingDate, rateBefore: before.value, rateAfter: point.value }
    else return null
  }
  return null
}

export function computeEttjSlopeBps(vertices: EttjVertex[]): number {
  if (vertices.length < 2) return 0
  const sorted = [...vertices].sort((a, b) => a.vertexMonths - b.vertexMonths)
  const shortest = sorted[0]
  const longest = sorted[sorted.length - 1]
  return (longest.rate - shortest.rate) * 100
}
