import type { FocusHorizonEstimate } from '../types.ts'

export const FOCUS_SELIC_MOCK: FocusHorizonEstimate[] = [
  { horizon: '2026', median: 15.0 },
  { horizon: '2027', median: 12.5 },
  { horizon: '2028', median: 11.0 },
]

export const FOCUS_IPCA_MOCK: FocusHorizonEstimate[] = [
  { horizon: '2026', median: 4.4 },
  { horizon: '2027', median: 3.8 },
  { horizon: '2028', median: 3.2 },
]

export const FOCUS_MOCK_ASOF = '2026-12-12'
export const FOCUS_MOCK_SOURCE_LABEL = 'Mock — Boletim Focus/BCB (fallback)'
