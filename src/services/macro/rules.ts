import { computeEttjSlopeBps, computeNetIssuance } from './calculations.ts'
import type { EttjVertex } from './types.ts'

export type AlertLevel = 'green' | 'amber' | 'red'

export interface AlertResult {
  level: AlertLevel
  label: string
  reason: string
  value: number
}

/** Convenção: `min` inclusivo, `max` exclusivo. Omitir = sem limite naquele lado. */
export interface ThresholdBand {
  level: AlertLevel
  label: string
  min?: number
  max?: number
}

/** Núcleo genérico e puro do motor de regras: mapeia um valor para a primeira faixa em que ele cai. */
export function evaluateBands(value: number, bands: ThresholdBand[], reason = ''): AlertResult {
  const band = bands.find((b) => value >= (b.min ?? -Infinity) && value < (b.max ?? Infinity))
  const resolved = band ?? bands[bands.length - 1]
  return { level: resolved.level, label: resolved.label, reason, value }
}

export function worstAlertLevel(levels: AlertLevel[]): AlertLevel {
  if (levels.includes('red')) return 'red'
  if (levels.includes('amber')) return 'amber'
  return 'green'
}

// ---------------------------------------------------------------------------
// Colchão de liquidez
// ---------------------------------------------------------------------------

export const LIQUIDITY_CUSHION_THRESHOLDS: ThresholdBand[] = [
  { level: 'red', label: 'Crítico', max: 3 },
  { level: 'amber', label: 'Atenção', min: 3, max: 6 },
  { level: 'green', label: 'Confortável', min: 6 },
]

export function evaluateLiquidityCushion(monthsCovered: number): AlertResult {
  return evaluateBands(
    monthsCovered,
    LIQUIDITY_CUSHION_THRESHOLDS,
    'Meses de vencimentos da dívida cobertos pelo caixa do Tesouro.',
  )
}

// ---------------------------------------------------------------------------
// IPCA vs. meta
// ---------------------------------------------------------------------------

export const IPCA_TARGET = 3.0
export const IPCA_INNER_BAND = 1.0
export const IPCA_TOLERANCE = 1.5

export function evaluateIpca12m(ipca12m: number): AlertResult {
  const deviation = Math.abs(ipca12m - IPCA_TARGET)
  if (deviation <= IPCA_INNER_BAND) {
    return { level: 'green', label: 'Dentro da meta', reason: 'IPCA 12m próximo do centro da meta.', value: ipca12m }
  }
  if (deviation <= IPCA_TOLERANCE) {
    return {
      level: 'amber',
      label: 'Perto da banda da meta',
      reason: 'IPCA 12m dentro da tolerância, mas perto do limite.',
      value: ipca12m,
    }
  }
  return {
    level: 'red',
    label: 'Fora da meta',
    reason: 'IPCA 12m fora da banda de tolerância do regime de metas.',
    value: ipca12m,
  }
}

// ---------------------------------------------------------------------------
// ETTJ — inclinação da curva de juros futura
// ---------------------------------------------------------------------------

export const ETTJ_SLOPE_THRESHOLDS: ThresholdBand[] = [
  { level: 'red', label: 'Invertida', max: -50 },
  { level: 'amber', label: 'Achatada', min: -50, max: 50 },
  { level: 'green', label: 'Normal (ascendente)', min: 50 },
]

export function evaluateEttjSlope(curve: EttjVertex[]): AlertResult {
  const slopeBps = computeEttjSlopeBps(curve)
  return evaluateBands(
    slopeBps,
    ETTJ_SLOPE_THRESHOLDS,
    'Diferença entre a taxa do vértice mais longo e a do mais curto, em bps.',
  )
}

// ---------------------------------------------------------------------------
// Saúde do crédito
// ---------------------------------------------------------------------------

export const DEFAULT_RATE_THRESHOLDS: ThresholdBand[] = [
  { level: 'green', label: 'Saudável', max: 3.5 },
  { level: 'amber', label: 'Atenção', min: 3.5, max: 5 },
  { level: 'red', label: 'Elevada', min: 5 },
]

export function evaluateDefaultRate(pct: number): AlertResult {
  return evaluateBands(pct, DEFAULT_RATE_THRESHOLDS, 'Inadimplência (90 dias) do crédito total do SFN.')
}

export const BANKING_SPREAD_THRESHOLDS: ThresholdBand[] = [
  { level: 'green', label: 'Comprimido', max: 15 },
  { level: 'amber', label: 'Elevado', min: 15, max: 25 },
  { level: 'red', label: 'Muito elevado', min: 25 },
]

export function evaluateBankingSpread(pct: number): AlertResult {
  return evaluateBands(pct, BANKING_SPREAD_THRESHOLDS, 'Spread bancário médio (custo do crédito acima do funding).')
}

// ---------------------------------------------------------------------------
// Fiscal
// ---------------------------------------------------------------------------

export const FISCAL_PRIMARY_THRESHOLDS: ThresholdBand[] = [
  { level: 'red', label: 'Déficit relevante', max: -1 },
  { level: 'amber', label: 'Déficit controlado', min: -1, max: 0 },
  { level: 'green', label: 'Superávit', min: 0 },
]

export function evaluateFiscalPrimary(pctGDP: number): AlertResult {
  return evaluateBands(pctGDP, FISCAL_PRIMARY_THRESHOLDS, 'Resultado primário do governo central, % do PIB (12m).')
}

/**
 * Trajetória da dívida: razão entre juros apropriados no período e a
 * emissão líquida (emissão bruta − resgates). Razão alta = boa parte da
 * nova dívida emitida serve só para pagar juros da dívida antiga (efeito
 * "bola de neve"). Emissão líquida <= 0 é tratada como caso extremo (red).
 */
export function evaluateDebtTrajectory(netIssuanceBRLbi: number, appropriatedInterestBRLbi: number): AlertResult {
  if (netIssuanceBRLbi <= 0) {
    return {
      level: 'red',
      label: 'Emissão líquida negativa',
      reason: 'Resgates superaram a emissão bruta no período.',
      value: netIssuanceBRLbi,
    }
  }
  const ratio = appropriatedInterestBRLbi / netIssuanceBRLbi
  const bands: ThresholdBand[] = [
    { level: 'green', label: 'Sob controle', max: 0.8 },
    { level: 'amber', label: 'Pressionada', min: 0.8, max: 1.5 },
    { level: 'red', label: 'Efeito bola de neve', min: 1.5 },
  ]
  return evaluateBands(ratio, bands, 'Juros apropriados / emissão líquida da DPF no período.')
}

/** Reexportado por conveniência para quem já tem gross/redemptions em vez da emissão líquida pronta. */
export function evaluateDebtTrajectoryFromFlows(
  grossIssuanceBRLbi: number,
  redemptionsBRLbi: number,
  appropriatedInterestBRLbi: number,
): AlertResult {
  return evaluateDebtTrajectory(computeNetIssuance(grossIssuanceBRLbi, redemptionsBRLbi), appropriatedInterestBRLbi)
}

// ---------------------------------------------------------------------------
// Renda fixa vs. risco
// ---------------------------------------------------------------------------

/**
 * Selic real alta não é uma "crise" — é um trade-off de alocação (dinheiro
 * migra para renda fixa em vez de bolsa/crédito produtivo). Por isso o teto
 * desta régua fica em 'amber', nunca 'red'.
 */
export const FIXED_INCOME_ATTRACTIVENESS_THRESHOLDS: ThresholdBand[] = [
  { level: 'green', label: 'Ambiente favorável a ativos de risco', max: 2 },
  { level: 'amber', label: 'Equilíbrio tenso entre renda fixa e risco', min: 2, max: 6 },
  { level: 'amber', label: 'Renda fixa muito atrativa — prêmio de risco da bolsa precisa compensar muito mais', min: 6 },
]

export function evaluateFixedIncomeAttractiveness(selicRealPct: number): AlertResult {
  return evaluateBands(
    selicRealPct,
    FIXED_INCOME_ATTRACTIVENESS_THRESHOLDS,
    'Selic real (Fisher) vs. retorno esperado de ativos de risco.',
  )
}

// ---------------------------------------------------------------------------
// Fuga de capital vs. proteção cambial
// ---------------------------------------------------------------------------

export const CAPITAL_FLIGHT_FX_THRESHOLD_PCT = 3
export const CAPITAL_FLIGHT_FLOW_THRESHOLD_USD_MILLIONS = -2000

/**
 * Distingue fuga de capital real (câmbio sobe forte E saída líquida de
 * dólares pelo fluxo financeiro) de proteção/hedge doméstico (câmbio sobe e
 * bolsa cai, mas o fluxo financeiro não mostra saída relevante — o dinheiro
 * só migrou de ativo dentro do Brasil, não saiu do país).
 */
export function evaluateCapitalFlightSignal(
  fxChangePct30d: number,
  ibovespaChangePct30d: number,
  financialFlowNetUSDmillions: number,
): AlertResult {
  const value = financialFlowNetUSDmillions
  if (fxChangePct30d > CAPITAL_FLIGHT_FX_THRESHOLD_PCT && financialFlowNetUSDmillions < CAPITAL_FLIGHT_FLOW_THRESHOLD_USD_MILLIONS) {
    return {
      level: 'red',
      label: 'Fuga de capital',
      reason: 'Câmbio em forte alta com saída líquida relevante de dólares pelo fluxo financeiro.',
      value,
    }
  }
  if (fxChangePct30d > CAPITAL_FLIGHT_FX_THRESHOLD_PCT && ibovespaChangePct30d < 0) {
    return {
      level: 'amber',
      label: 'Proteção/hedge interno',
      reason: 'Câmbio sobe e bolsa cai, mas o fluxo financeiro não mostra saída relevante — capital não está saindo do país.',
      value,
    }
  }
  return { level: 'green', label: 'Sem pressão de saída', reason: 'Câmbio estável ou em queda no período.', value }
}
