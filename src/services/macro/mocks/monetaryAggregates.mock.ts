import type { DataPoint, MonetaryAggregatesPoint } from '../types.ts'

export const MONETARY_AGGREGATES_MOCK_DATA: DataPoint<MonetaryAggregatesPoint>[] = [
  { date: '2025-12-31', value: { monetaryBase_BRLbi: 455, m1_BRLbi: 900, m2_BRLbi: 6800, m4_BRLbi: 11100 } },
  { date: '2026-03-31', value: { monetaryBase_BRLbi: 462, m1_BRLbi: 915, m2_BRLbi: 6920, m4_BRLbi: 11300 } },
  { date: '2026-06-30', value: { monetaryBase_BRLbi: 470, m1_BRLbi: 930, m2_BRLbi: 7040, m4_BRLbi: 11520 } },
  { date: '2026-09-30', value: { monetaryBase_BRLbi: 476, m1_BRLbi: 942, m2_BRLbi: 7130, m4_BRLbi: 11680 } },
  { date: '2026-11-30', value: { monetaryBase_BRLbi: 480, m1_BRLbi: 950, m2_BRLbi: 7200, m4_BRLbi: 11800 } },
]

export const MONETARY_AGGREGATES_MOCK_ASOF = '2026-11-30'
export const MONETARY_AGGREGATES_MOCK_SOURCE_LABEL = 'Mock — BCB SGS (base monetária/M1-M4) (fallback)'
