const MONTHS_PT_BR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/**
 * Faz o parsing manual de uma data ISO (yyyy-mm-dd), evitando `new
 * Date(isoString)` — que interpreta a string como UTC-meia-noite e pode
 * exibir o dia anterior quando formatado no fuso local.
 */
function parseIsoDateParts(isoDate: string): { year: number; month: number; day: number } {
  const [year, month, day] = isoDate.split('-').map(Number)
  return { year, month, day }
}

export function formatDateShort(isoDate: string): string {
  const { year, month, day } = parseIsoDateParts(isoDate)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

export function formatMonthYear(isoDate: string): string {
  const { year, month } = parseIsoDateParts(isoDate)
  return `${MONTHS_PT_BR[month - 1]}/${year}`
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(
    value,
  )
}

export function formatPercent(value: number, decimals = 1): string {
  return `${formatNumber(value, decimals)}%`
}

export function formatBRL(value: number, decimals = 2): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

/** `valueBi` em R$ bilhões. Acima de 1000 bi exibe em trilhões. */
export function formatCompactBRLbi(valueBi: number): string {
  if (Math.abs(valueBi) >= 1000) {
    return `R$ ${formatNumber(valueBi / 1000, 2)} tri`
  }
  return `R$ ${formatNumber(valueBi, 1)} bi`
}

/** `valueBi` em US$ bilhões. Acima de 1000 bi exibe em trilhões. */
export function formatCompactUSDbi(valueBi: number): string {
  if (Math.abs(valueBi) >= 1000) {
    return `US$ ${formatNumber(valueBi / 1000, 2)} tri`
  }
  return `US$ ${formatNumber(valueBi, 1)} bi`
}

export function formatDeltaBps(bps: number): string {
  const sign = bps > 0 ? '+' : bps < 0 ? '' : '±'
  return `${sign}${formatNumber(bps, 0)} bps`
}

const PERIODICITY_LABELS_PT_BR: Record<string, string> = {
  intraday: 'Intradiário',
  daily: 'Diário',
  weekly: 'Semanal',
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  copom: 'Reunião do Copom',
  annual: 'Anual/safra',
}

export function formatPeriodicity(periodicity: string): string {
  return PERIODICITY_LABELS_PT_BR[periodicity] ?? periodicity
}

export function formatUSD(value: number, decimals = 2): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}
