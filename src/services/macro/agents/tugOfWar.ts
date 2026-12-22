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

/**
 * O Tesouro é o único agente com interesse genuinamente dividido. O custo da
 * dívida dói com juro alto — daí a direção -1 — mas ele também precisa que o
 * leilão primário seja arrematado, e papel só é arrematado se o prêmio
 * convencer o comprador. Quando o colchão de liquidez está apertado, rolar a
 * dívida deixa de ser opcional: o Tesouro paga o que o mercado pedir.
 *
 * Por isso o colchão entra como amortecimento (mesmo padrão de
 * `computeClientesForce`) e não como driver somado. A restrição de
 * financiamento não dá ao Tesouro um motivo para querer juro baixo — ela
 * limita o quanto ele consegue brigar por isso. A versão anterior fazia o
 * contrário: colchão apertado *aumentava* a força do Governo pelo juro
 * baixo, como se aperto de caixa desse mais poder de barganha.
 */
export function computeGovernoForce(inputs: TugOfWarInputs): AgentForce {
  const fromDebtRatio = scaleTo100(inputs.debtTrajectoryRatio, REF.debtTrajectoryRatioMax)
  const fromFiscalGap = inputs.fiscalPrimaryGapPct > 0 ? scaleTo100(inputs.fiscalPrimaryGapPct, REF.fiscalGapMaxPct) : 0
  const baseScore = average([fromDebtRatio, fromFiscalGap])

  const fundingFreedom = Math.min(1, Math.max(0, inputs.monthsCovered) / REF.monthsCoveredComfortable)
  const damping = 1 - REF.cushionDampingMax * (1 - fundingFreedom)

  const drivers: AgentDriver[] = [
    { label: 'Juros apropriados / emissão líquida da dívida', value: inputs.debtTrajectoryRatio, contribution: fromDebtRatio },
    { label: 'Distância do resultado primário em relação à meta', value: inputs.fiscalPrimaryGapPct, contribution: fromFiscalGap },
    {
      label: 'Amortecimento: colchão apertado obriga a pagar prêmio no leilão',
      value: inputs.monthsCovered,
      contribution: (1 - damping) * 100,
    },
  ]
  return buildForce('governo', baseScore * damping, drivers)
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

/**
 * Abaixo disso o placar é lido como empate — fonte única para o texto do
 * placar e para a expressão dos personagens, que antes usavam limiares
 * diferentes (15 e 5) e podiam dizer "equilíbrio tenso" com um troféu ao
 * lado.
 */
export const NET_EQUILIBRIUM_THRESHOLD = 15

/** Acima disso um lado puxa com mais que o triplo da intensidade do outro. */
const NET_DOMINANCE_THRESHOLD = 50

/**
 * Frase principal do painel, em português do dia a dia. A versão anterior
 * usava os nomes internos dos lados ("Lado \"Estímulo (juro baixo / crédito
 * farto)\" ganhando terreno"), que só fazem sentido para quem já conhece o
 * modelo — e a ideia do painel é justamente explicar o modelo.
 */
function netLabelFor(netScore: number): string {
  const abs = Math.abs(netScore)
  if (abs < NET_EQUILIBRIUM_THRESHOLD) return 'Os dois lados puxam com a mesma força'
  const side = netScore < 0 ? 'juro mais baixo' : 'juro mais alto'
  if (abs < NET_DOMINANCE_THRESHOLD) return `A pressão hoje é por ${side}`
  return `A pressão por ${side} está dominando`
}

/**
 * O "e daí?" do placar: o que o lado à frente costuma significar na vida de
 * quem lê. É consequência típica do lado vencedor, não previsão — por isso
 * "a tendência é", e por isso nenhuma frase cita prazo ou magnitude.
 */
export function netConsequenceFor(netScore: number): string {
  if (Math.abs(netScore) < NET_EQUILIBRIUM_THRESHOLD) {
    return 'Enquanto nenhum lado vence, a tendência é o juro ficar perto de onde está.'
  }
  if (netScore < 0) {
    return 'Se esse lado seguir à frente, a tendência é crédito e financiamento mais baratos — e renda fixa rendendo menos.'
  }
  return 'Se esse lado seguir à frente, a tendência é renda fixa rendendo mais — e crédito, financiamento e capital de giro mais caros.'
}

/**
 * Intensidade de um agente em palavra, não só em número: "78/100" não diz
 * nada sem âncora, "puxa forte" diz.
 */
export function forceIntensityLabel(score: number): string {
  if (score < 33) return 'puxa fraco'
  if (score < 66) return 'puxa médio'
  return 'puxa forte'
}

/**
 * Força agregada de um lado: média das forças dos agentes daquele lado, e
 * não a soma. Somar faria o placar depender de quantos agentes cada lado
 * tem — com 3 contra 1, quatro agentes igualmente fortes dariam "Estímulo
 * dominando" por maioria numérica, não por intensidade de pressão.
 */
function sideForce(agents: AgentForce[], direction: -1 | 1): number {
  const side = agents.filter((agent) => agent.direction === direction)
  return side.length === 0 ? 0 : average(side.map((agent) => agent.score))
}

/**
 * Placar líquido -100..+100, como participação relativa da pressão de cada
 * lado: (aperto - estímulo) / (aperto + estímulo). Zero = os dois lados
 * puxam com a mesma intensidade; ±100 = só um lado puxa.
 *
 * A versão anterior era a média dos pulls assinados dos 4 agentes, o que
 * tornava a escala assimétrica: ia de -75 (três agentes no máximo) a +25
 * (um único agente no máximo). O lado do aperto não alcançava nem o limiar
 * de 50 que `netLabelFor` exige para dizer "dominando" — ou seja, era um
 * cabo de guerra que um dos lados não tinha como vencer.
 */
export function computeNetScore(agents: AgentForce[]): number {
  const stimulus = sideForce(agents, -1)
  const tightening = sideForce(agents, 1)
  const total = stimulus + tightening
  if (total === 0) return 0
  return ((tightening - stimulus) / total) * 100
}

/**
 * Placar de um único conjunto de inputs, sem montar o estado completo —
 * usado para reconstruir a série histórica do placar mês a mês.
 */
export function computeNetScoreFor(inputs: TugOfWarInputs): number {
  return computeNetScore(AGENT_DEFINITIONS.map((definition) => computeAgentForce(definition.id, inputs)))
}

export function computeTugOfWarState(inputs: TugOfWarInputs, asOf: string): TugOfWarState {
  const agents = AGENT_DEFINITIONS.map((definition) => computeAgentForce(definition.id, inputs))
  const netScore = computeNetScore(agents)
  return { agents, netScore, netLabel: netLabelFor(netScore), netConsequence: netConsequenceFor(netScore), asOf }
}
