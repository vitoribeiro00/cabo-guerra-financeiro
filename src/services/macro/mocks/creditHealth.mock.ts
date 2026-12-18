import type { CreditHealthPoint, DataPoint } from '../types.ts'

export const CREDIT_HEALTH_MOCK_DATA: DataPoint<CreditHealthPoint>[] = [
  {
    date: '2026-08-31',
    value: { totalCreditBalance_BRLbi: 6700, defaultRatePct: 3.9, avgInterestRatePct: 28.9, bankingSpreadPct: 18.6, householdDebtServiceRatioPct: 27.3 },
  },
  {
    date: '2026-09-30',
    value: { totalCreditBalance_BRLbi: 6780, defaultRatePct: 4.0, avgInterestRatePct: 28.7, bankingSpreadPct: 18.4, householdDebtServiceRatioPct: 27.5 },
  },
  {
    date: '2026-10-31',
    value: { totalCreditBalance_BRLbi: 6840, defaultRatePct: 4.0, avgInterestRatePct: 28.6, bankingSpreadPct: 18.3, householdDebtServiceRatioPct: 27.6 },
  },
  {
    date: '2026-11-30',
    value: { totalCreditBalance_BRLbi: 6900, defaultRatePct: 4.1, avgInterestRatePct: 28.5, bankingSpreadPct: 18.2, householdDebtServiceRatioPct: 27.8 },
  },
]

export const CREDIT_HEALTH_MOCK_ASOF = '2026-11-30'
export const CREDIT_HEALTH_MOCK_SOURCE_LABEL = 'Mock — BCB SGS (crédito/inadimplência/spread) (fallback)'
