import type { DpfCompositionSlice, DpfIndexer } from '../types.ts'

type SheetRow = (string | number | null | undefined)[]

const MONTH_HEADER_PATTERN = /^[A-Za-zçÇ]{3}\/\d{2}$/

// Rótulos como aparecem na planilha "ANEXO 2.1 - ESTOQUE DA DPF" do Tesouro
// Transparente (linhas com espaços à esquerda, ex.: "   LFT "), agrupados
// pelo indexador que efetivamente determina a correção do título.
const INDEXER_LABELS: Record<DpfIndexer, string[]> = {
  Selic: ['LFT'],
  Prefixado: ['LTN', 'NTN-F'],
  IPCA: ['NTN-B', 'NTN-B1', 'NTN-C', 'NTN-D'],
  Câmbio: ['NBC-E', 'Global USD', 'Euro'],
  Outros: [
    'Dívida Securitizada',
    'TDA',
    'Demais',
    'Global BRL',
    'Reestruturada ²',
    'Reestruturada',
    'Organismos Multilaterais',
    'Credores Privados/Ag. Gov.',
    'Clube de Paris',
  ],
}

function normalizeLabel(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return null
}

const MONTH_ABBR_PT_BR: Record<string, string> = {
  jan: '01',
  fev: '02',
  mar: '03',
  abr: '04',
  mai: '05',
  jun: '06',
  jul: '07',
  ago: '08',
  set: '09',
  out: '10',
  nov: '11',
  dez: '12',
}

/** "Out/26" -> "2026-10-01" (dia fixo em 01 — a planilha só traz mês/ano). */
export function monthLabelToIso(label: string): string {
  const [monthAbbr, yearShort] = label.toLowerCase().split('/')
  const month = MONTH_ABBR_PT_BR[monthAbbr]
  if (!month || !yearShort) throw new Error(`Rótulo de mês inesperado no XLSX do Tesouro: "${label}"`)
  return `20${yearShort}-${month}-01`
}

export interface ParsedDpfComposition {
  asOfLabel: string
  slices: DpfCompositionSlice[]
  totalStockBRLbi: number
}

/**
 * Extrai a composição da DPF por indexador a partir da planilha "Estoque da
 * DPF" do Tesouro Transparente, já convertida para uma matriz 2D (via
 * `XLSX.utils.sheet_to_json(sheet, { header: 1 })`). Busca por rótulo de
 * linha (não por posição fixa), então sobrevive a reordenação de linhas
 * entre publicações — mas depende dos rótulos continuarem os mesmos.
 */
export function extractDpfComposition(rows: SheetRow[]): ParsedDpfComposition {
  const headerRowIndex = rows.findIndex((row) => row.filter((cell) => typeof cell === 'string' && MONTH_HEADER_PATTERN.test(cell.trim())).length >= 3)
  if (headerRowIndex === -1) throw new Error('Não foi possível localizar a linha de cabeçalho com os meses no XLSX do Tesouro.')

  const headerRow = rows[headerRowIndex]
  let asOfColumnIndex = -1
  for (let i = headerRow.length - 1; i >= 0; i--) {
    if (typeof headerRow[i] === 'string' && MONTH_HEADER_PATTERN.test((headerRow[i] as string).trim())) {
      asOfColumnIndex = i
      break
    }
  }
  if (asOfColumnIndex === -1) throw new Error('Coluna do mês mais recente não encontrada no XLSX do Tesouro.')
  const asOfLabel = (headerRow[asOfColumnIndex] as string).trim()

  // Primeira ocorrência de cada rótulo vence: a planilha repete rótulos como
  // "LFT"/"LTN"/"NTN-B"/"Demais" numa segunda tabela só informativa
  // ("DPMFi EM PODER DO BANCO CENTRAL" — quanto o BC detém de cada título,
  // não a composição da dívida por indexador) mais abaixo no arquivo. Usar a
  // última ocorrência trocaria o estoque real pela posição do BC.
  const valueByLabel = new Map<string, number>()
  for (const row of rows) {
    const label = normalizeLabel(row[0])
    if (!label || valueByLabel.has(label)) continue
    const value = toNumber(row[asOfColumnIndex])
    if (value === null) continue
    valueByLabel.set(label, value)
  }

  const slices: DpfCompositionSlice[] = []
  let total = 0
  for (const [indexer, labels] of Object.entries(INDEXER_LABELS) as [DpfIndexer, string[]][]) {
    let sum = 0
    for (const label of labels) {
      const value = valueByLabel.get(label)
      if (value !== undefined) sum += value
    }
    if (sum > 0) {
      slices.push({ indexer, shareOfTotalPct: sum })
      total += sum
    }
  }

  if (total <= 0) throw new Error('Nenhum valor de composição da DPF pôde ser lido do XLSX do Tesouro.')

  return {
    asOfLabel,
    totalStockBRLbi: total,
    slices: slices.map((slice) => ({ ...slice, shareOfTotalPct: (slice.shareOfTotalPct / total) * 100 })),
  }
}
