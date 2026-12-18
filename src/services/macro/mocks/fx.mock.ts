import type { FxQuote } from '../types.ts'

export const FX_FALLBACK_QUOTES: FxQuote[] = [
  { pair: 'USD/BRL', rate: 5.92, changeDayPct: 0.3, changeMonthPct: 1.8, changeYearPct: 6.5, source: 'fallback', sourceLabel: 'Mock — PTAX (fallback)' },
  { pair: 'EUR/BRL', rate: 6.45, changeDayPct: 0.2, changeMonthPct: 1.5, changeYearPct: 5.1, source: 'fallback', sourceLabel: 'Mock — frankfurter.app (fallback)' },
  { pair: 'CNY/BRL', rate: 0.82, changeDayPct: 0.1, changeMonthPct: 0.9, changeYearPct: 4.2, source: 'fallback', sourceLabel: 'Mock — frankfurter.app (fallback)' },
  { pair: 'DXY', rate: 104.3, changeDayPct: -0.1, changeMonthPct: 0.6, changeYearPct: 2.8, source: 'fallback', sourceLabel: 'Dados demonstrativos — índice DXY (fallback)' },
]

export const DXY_FALLBACK_QUOTE: FxQuote = FX_FALLBACK_QUOTES[3]
export const FX_MOCK_ASOF = '2026-12-16'
