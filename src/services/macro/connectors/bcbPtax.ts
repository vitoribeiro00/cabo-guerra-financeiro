import { cachedFetchJson } from '../httpCache.ts'
import type { DataPoint } from '../types.ts'

const PTAX_BASE = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata'

interface PtaxBoletim {
  cotacaoVenda: number
  dataHoraCotacao: string // "2026-12-17 13:10:25.413193"
  tipoBoletim: string // "Abertura" | "Intermediário" | "Fechamento" | "Fechamento PTAX"
}

interface PtaxResponse {
  value: PtaxBoletim[]
}

/** "2026-12-17 13:10:25.413193" -> "2026-12-17" */
function dateFromDataHora(dataHora: string): string {
  return dataHora.slice(0, 10)
}

/** "2026-12-17" -> "12-17-2026" (formato exigido pelos parâmetros da API PTAX, mês-dia-ano). */
function toPtaxDateParam(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${month}-${day}-${year}`
}

function isClosingBulletin(tipoBoletim: string): boolean {
  return tipoBoletim.toLowerCase().includes('fechamento')
}

/**
 * Série de fechamento diário do PTAX para uma moeda (via BCB Olinda,
 * `access-control-allow-origin: *` confirmado). Mantém só o boletim de
 * fechamento de cada dia — a API retorna também abertura e intermediários.
 */
export async function fetchPtaxClosingSeries(
  currency: string,
  startIso: string,
  endIso: string,
  signal?: AbortSignal,
): Promise<DataPoint<number>[]> {
  const params = [
    `@moeda='${currency}'`,
    `@dataInicial='${toPtaxDateParam(startIso)}'`,
    `@dataFinalCotacao='${toPtaxDateParam(endIso)}'`,
  ].join('&')
  const url = `${PTAX_BASE}/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?${params}&$format=json`

  const response = await cachedFetchJson<PtaxResponse>(url, { signal })
  const byDate = new Map<string, number>()
  for (const boletim of response.value) {
    if (!isClosingBulletin(boletim.tipoBoletim)) continue
    byDate.set(dateFromDataHora(boletim.dataHoraCotacao), boletim.cotacaoVenda)
  }
  return Array.from(byDate.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** ~1 ano de fechamentos diários, para calcular variação dia/mês/ano. */
export function fetchPtaxClosingLastYear(currency: string, signal?: AbortSignal): Promise<DataPoint<number>[]> {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 380)
  const toIso = (d: Date) => d.toISOString().slice(0, 10)
  return fetchPtaxClosingSeries(currency, toIso(start), toIso(end), signal)
}
