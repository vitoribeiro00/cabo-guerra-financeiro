import { computeSelicReal } from '../calculations.ts'
import type { AgentDriver, AgentForce, AgentId, TugOfWarState } from '../types.ts'
import { AGENT_DEFINITIONS, AGENT_SCALE_REFERENCES as REF } from './agentsConfig.ts'

export interface TugOfWarInputs {
  selicMetaPct: number
  ipca12mPct: number
  ipcaTargetPct: number
  /** juros apropriados / emissão líquida da DPF no período (ver rules.evaluateDebtTrajectory). */
  debtTrajectoryRatio: number
  monthsCovered: number
  /** meta de resultado primário (%PIB) menos o resultado observado; positivo = deficit pior que a meta. */
  fiscalPrimaryGapPct: number
  bankingSpreadPct: number
  avgCreditInterestRatePct: number
  defaultRatePct: number
  householdDebtServiceRatioPct: number
}

function clampScore(value: number): number {
  return Math.min(100, Math.max(0, value))
}

function scaleTo100(value: number, ceiling: number): number {
  return clampScore((value / ceiling) * 100)
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

function buildForce(id: AgentId, score: number, drivers: AgentDriver[]): AgentForce {
  const definition = AGENT_DEFINITIONS.find((d) => d.id === id)
  if (!definition) throw new Error(`Agente desconhecido: ${id}`)
  const clamped = clampScore(score)
  return {
    id,
    label: definition.label,
    direction: definition.direction,
    score: clamped,
    pull: definition.direction * clamped,
    drivers,
  }
}

export function computeGovernoForce(inputs: TugOfWarInputs): AgentForce {
  const fromDebtRatio = scaleTo100(inputs.debtTrajectoryRatio, REF.debtTrajectoryRatioMax)
  const fromCushion = clampScore(((REF.monthsCoveredComfortable - inputs.monthsCovered) / REF.monthsCoveredComfortable) * 100)
  const fromFiscalGap = inputs.fiscalPrimaryGapPct > 0 ? scaleTo100(inputs.fiscalPrimaryGapPct, REF.fiscalGapMaxPct) : 0

  const drivers: AgentDriver[] = [
    { label: 'Juros apropriados / emissão líquida da dívida', value: inputs.debtTrajectoryRatio, contribution: fromDebtRatio },
    { label: 'Meses de cobertura do colchão de liquidez', value: inputs.monthsCovered, contribution: fromCushion },
    { label: 'Distância do resultado primário em relação à meta', value: inputs.fiscalPrimaryGapPct, contribution: fromFiscalGap },
  ]
  return buildForce('governo', average([fromDebtRatio, fromCushion, fromFiscalGap]), drivers)
}

export function computeMercadoForce(inputs: TugOfWarInputs): AgentForce {
  const selicReal = computeSelicReal(inputs.selicMetaPct, inputs.ipca12mPct)
  const nominalGap = inputs.selicMetaPct - inputs.ipcaTargetPct
  const fromSelicReal = scaleTo100(selicReal, REF.selicRealCeilingPct)
  const fromNominalGap = scaleTo100(nominalGap, REF.nominalGapCeilingPct)

  const drivers: AgentDriver[] = [
    { label: 'Selic real (Fisher)', value: selicReal, contribution: fromSelicReal },
    { label: 'Selic nominal acima do centro da meta de IPCA', value: nominalGap, contribution: fromNominalGap },
  ]
  return buildForce('mercado', fromSelicReal * 0.7 + fromNominalGap * 0.3, drivers)
}

export function computeEmpresariosForce(inputs: TugOfWarInputs): AgentForce {
  const fromSpread = scaleTo100(inputs.bankingSpreadPct, REF.bankingSpreadCeilingPct)
  const fromRate = scaleTo100(inputs.avgCreditInterestRatePct, REF.avgCreditRateCeilingPct)

  const drivers: AgentDriver[] = [
    { label: 'Spread bancário médio', value: inputs.bankingSpreadPct, contribution: fromSpread },
    { label: 'Taxa média do crédito', value: inputs.avgCreditInterestRatePct, contribution: fromRate },
  ]
  return buildForce('empresarios', average([fromSpread, fromRate]), drivers)
}

export function computeClientesForce(inputs: TugOfWarInputs): AgentForce {
  const fromDefault = scaleTo100(inputs.defaultRatePct, REF.defaultRateCeilingPct)
  const fromDsr = scaleTo100(inputs.householdDebtServiceRatioPct, REF.householdDsrCeilingPct)
  const baseScore = average([fromDefault, fromDsr])

  const ipcaDeviation = Math.abs(inputs.ipca12mPct - inputs.ipcaTargetPct)
  const damping = 1 - 0.5 * Math.min(1, ipcaDeviation / REF.ipcaDampingMaxDeviationPct)
  const dampedScore = baseScore * damping

  const drivers: AgentDriver[] = [
    { label: 'Inadimplência do crédito', value: inputs.defaultRatePct, contribution: fromDefault },
    { label: 'Comprometimento de renda com dívidas', value: inputs.householdDebtServiceRatioPct, contribution: fromDsr },
    {
      label: 'Amortecimento: IPCA acima da meta reduz a urgência por juro baixo',
      value: ipcaDeviation,
      contribution: (1 - damping) * 100,
    },
  ]
  return buildForce('clientes', dampedScore, drivers)
}

export function computeAgentForce(agentId: AgentId, inputs: TugOfWarInputs): AgentForce {
  switch (agentId) {
    case 'governo':
      return computeGovernoForce(inputs)
    case 'mercado':
      return computeMercadoForce(inputs)
    case 'empresarios':
      return computeEmpresariosForce(inputs)
    case 'clientes':
      return computeClientesForce(inputs)
  }
}

function netLabelFor(netScore: number): string {
  const abs = Math.abs(netScore)
  const side = netScore < 0 ? 'Estímulo (juro baixo / crédito farto)' : 'Aperto (juro alto / defesa da moeda)'
  if (abs < 15) return 'Equilíbrio tenso — nenhum lado domina'
  if (abs < 50) return `Lado "${side}" ganhando terreno`
  return `Lado "${side}" dominando o cabo de guerra`
}

export function computeTugOfWarState(inputs: TugOfWarInputs, asOf: string): TugOfWarState {
  const agents = AGENT_DEFINITIONS.map((definition) => computeAgentForce(definition.id, inputs))
  const netScore = average(agents.map((a) => a.pull))
  return { agents, netScore, netLabel: netLabelFor(netScore), asOf }
}
