// Domínios sem API pública viável para fetch direto do browser: sempre
// resolvem com `source: 'fallback'`. Passam pelo mesmo contrato
// `SourceMeta`/`SeriesResult` dos domínios "live", envolvidos em
// `Promise.resolve` só para manter a mesma assinatura assíncrona que o
// restante da camada de repositório usa.
import { computeMonthsCovered } from '../calculations.ts'
import { withFallbackMeta } from '../meta.ts'
import * as mocks from '../mocks/index.ts'
import type {
  CapitalFlowSnapshot,
  CommodityBalances,
  CommodityPrices,
  CopomDecision,
  DebtDynamics,
  EttjSnapshot,
  FiscalSnapshot,
  LiquidityCushion,
} from '../types.ts'

export async function getEttjSnapshotFallback(): Promise<EttjSnapshot> {
  return withFallbackMeta<EttjSnapshot>({
    asOf: mocks.ETTJ_MOCK_ASOF,
    periodicity: 'daily',
    sourceLabel: mocks.ETTJ_MOCK_SOURCE_LABEL,
    current: mocks.ETTJ_CURRENT_MOCK,
    daysAgo30: mocks.ETTJ_30D_AGO_MOCK,
    daysAgo90: mocks.ETTJ_90D_AGO_MOCK,
  })
}

export async function getCopomDecisionFallback(): Promise<CopomDecision> {
  return withFallbackMeta<CopomDecision>({
    asOf: mocks.COPOM_MOCK.meetingDate,
    periodicity: 'copom',
    sourceLabel: mocks.COPOM_MOCK_SOURCE_LABEL,
    ...mocks.COPOM_MOCK,
  })
}

export async function getFiscalSnapshotFallback(): Promise<FiscalSnapshot> {
  return withFallbackMeta<FiscalSnapshot>({
    asOf: mocks.FISCAL_MOCK_ASOF,
    periodicity: 'monthly',
    sourceLabel: mocks.FISCAL_MOCK_SOURCE_LABEL,
    ...mocks.FISCAL_MOCK,
  })
}

export async function getLiquidityCushionFallback(): Promise<LiquidityCushion> {
  const monthsCovered = computeMonthsCovered(
    mocks.LIQUIDITY_CUSHION_MOCK.cushionBRLbi,
    mocks.LIQUIDITY_CUSHION_MOCK.monthlyAvgExpenditureBRLbi,
  )
  return withFallbackMeta<LiquidityCushion>({
    asOf: mocks.LIQUIDITY_CUSHION_MOCK_ASOF,
    periodicity: 'monthly',
    sourceLabel: mocks.LIQUIDITY_CUSHION_MOCK_SOURCE_LABEL,
    ...mocks.LIQUIDITY_CUSHION_MOCK,
    monthsCovered,
  })
}

export async function getDebtDynamicsFallback(): Promise<DebtDynamics> {
  return withFallbackMeta<DebtDynamics>({
    asOf: mocks.DEBT_DYNAMICS_MOCK_ASOF,
    periodicity: 'quarterly',
    sourceLabel: mocks.DEBT_DYNAMICS_MOCK_SOURCE_LABEL,
    points: mocks.DEBT_DYNAMICS_MOCK,
  })
}

export async function getCommodityPricesFallback(): Promise<CommodityPrices> {
  return withFallbackMeta<CommodityPrices>({
    asOf: mocks.COMMODITY_PRICES_MOCK_ASOF,
    periodicity: 'daily',
    sourceLabel: mocks.COMMODITY_MOCK_SOURCE_LABEL_PRICES,
    items: mocks.COMMODITY_PRICES_MOCK,
  })
}

export async function getCommodityBalancesFallback(): Promise<CommodityBalances> {
  return withFallbackMeta<CommodityBalances>({
    asOf: mocks.COMMODITY_BALANCES_MOCK_ASOF,
    periodicity: 'annual',
    sourceLabel: mocks.COMMODITY_MOCK_SOURCE_LABEL_BALANCES,
    items: mocks.COMMODITY_BALANCES_MOCK,
  })
}

export async function getCapitalFlowSnapshotFallback(): Promise<CapitalFlowSnapshot> {
  return withFallbackMeta<CapitalFlowSnapshot>({
    asOf: mocks.CAPITAL_FLOW_MOCK_ASOF,
    periodicity: 'monthly',
    sourceLabel: mocks.CAPITAL_FLOW_MOCK_SOURCE_LABEL,
    ...mocks.CAPITAL_FLOW_MOCK,
  })
}
