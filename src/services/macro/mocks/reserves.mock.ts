import type { DataPoint } from '../types.ts'

export const RESERVES_MOCK_DATA: DataPoint<number>[] = [
  { date: '2025-12-31', value: 338 },
  { date: '2026-01-31', value: 341 },
  { date: '2026-02-28', value: 343 },
  { date: '2026-03-31', value: 345 },
  { date: '2026-04-30', value: 347 },
  { date: '2026-05-31', value: 346 },
  { date: '2026-06-30', value: 349 },
  { date: '2026-07-31', value: 350 },
  { date: '2026-08-31', value: 351 },
  { date: '2026-09-30', value: 353 },
  { date: '2026-10-31', value: 354 },
  { date: '2026-11-30', value: 355 },
]

export const RESERVES_MOCK_ASOF = '2026-11-30'
export const RESERVES_MOCK_SOURCE_LABEL = 'Mock — BCB SGS 13621 (fallback), US$ bi'
