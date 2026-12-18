import type { DataPoint } from '../types.ts'

export const SELIC_META_MOCK_DATA: DataPoint<number>[] = [
  { date: '2025-12-10', value: 15.25 },
  { date: '2026-01-28', value: 15.25 },
  { date: '2026-03-18', value: 15.25 },
  { date: '2026-05-06', value: 15.25 },
  { date: '2026-06-17', value: 15.25 },
  { date: '2026-07-29', value: 15.25 },
  { date: '2026-09-16', value: 15.25 },
  { date: '2026-10-28', value: 15.25 },
  { date: '2026-12-10', value: 15.0 },
]

export const SELIC_META_MOCK_ASOF = '2026-12-10'
export const SELIC_META_MOCK_SOURCE_LABEL = 'Mock — BCB SGS 432 (fallback)'
