import type { DataPoint } from '../types.ts'

// Variação mensal do IPCA (%). Os últimos 12 valores (dez/2025-nov/2026)
// compõem geometricamente para ~4,3% em 12 meses (computeIpca12m).
export const IPCA_MENSAL_MOCK_DATA: DataPoint<number>[] = [
  { date: '2025-11-30', value: 0.5 },
  { date: '2025-12-31', value: 0.58 },
  { date: '2026-01-31', value: 0.42 },
  { date: '2026-02-28', value: 0.66 },
  { date: '2026-03-31', value: 0.38 },
  { date: '2026-04-30', value: 0.32 },
  { date: '2026-05-31', value: 0.02 },
  { date: '2026-06-30', value: 0.18 },
  { date: '2026-07-31', value: 0.28 },
  { date: '2026-08-31', value: 0.0 },
  { date: '2026-09-30', value: 0.42 },
  { date: '2026-10-31', value: 0.46 },
  { date: '2026-11-30', value: 0.52 },
]

export const IPCA_MENSAL_MOCK_ASOF = '2026-11-30'
export const IPCA_MENSAL_MOCK_SOURCE_LABEL = 'Mock — BCB SGS 433 (fallback)'
