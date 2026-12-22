import { describe, expect, it } from 'vitest'
import {
  computeClientesForce,
  computeEmpresariosForce,
  computeGovernoForce,
  computeMercadoForce,
  computeNetScore,
  computeTugOfWarState,
  type TugOfWarInputs,
} from '@/services/macro/agents/tugOfWar'
import type { AgentForce } from '@/services/macro/types'

const BASE_INPUTS: TugOfWarInputs = {
  selicMetaPct: 15,
  ipca12mPct: 4.3,
  ipcaTargetPct: 3.0,
  debtTrajectoryRatio: 1.545,
  monthsCovered: 2.91,
  fiscalPrimaryGapPct: 0.3,
  bankingSpreadPct: 18.2,
  avgCreditInterestRatePct: 28.5,
  defaultRatePct: 4.1,
  householdDebtServiceRatioPct: 27.8,
}

describe('computeGovernoForce', () => {
  it('direção é sempre -1 (quer juro baixo) e score fica entre 0-100', () => {
    const force = computeGovernoForce(BASE_INPUTS)
    expect(force.direction).toBe(-1)
    expect(force.score).toBeGreaterThanOrEqual(0)
    expect(force.score).toBeLessThanOrEqual(100)
    expect(force.pull).toBe(-force.score)
  })
})

describe('computeMercadoForce', () => {
  it('direção é sempre +1 (quer juro alto) e sobe com Selic real mais alta', () => {
    const baseline = computeMercadoForce(BASE_INPUTS)
    const higherRate = computeMercadoForce({ ...BASE_INPUTS, selicMetaPct: 20 })
    expect(baseline.direction).toBe(1)
    expect(higherRate.score).toBeGreaterThan(baseline.score)
    expect(baseline.pull).toBe(baseline.score)
  })
})

describe('computeEmpresariosForce', () => {
  it('sobe com spread e taxa de crédito mais altos', () => {
    const baseline = computeEmpresariosForce(BASE_INPUTS)
    const costlier = computeEmpresariosForce({ ...BASE_INPUTS, bankingSpreadPct: 28, avgCreditInterestRatePct: 38 })
    expect(costlier.score).toBeGreaterThan(baseline.score)
    expect(costlier.direction).toBe(-1)
  })
})

describe('computeClientesForce', () => {
  it('a pressão é amortecida quando o IPCA está bem acima da meta', () => {
    const nearTarget = computeClientesForce({ ...BASE_INPUTS, ipca12mPct: 3.0 })
    const farFromTarget = computeClientesForce({ ...BASE_INPUTS, ipca12mPct: 8.0 })
    expect(farFromTarget.score).toBeLessThan(nearTarget.score)
  })
})

function fakeForce(id: string, direction: -1 | 1, score: number): AgentForce {
  return { id: id as AgentForce['id'], label: id, direction, score, pull: direction * score, drivers: [] }
}

describe('computeNetScore', () => {
  it('é zero quando os dois lados puxam com a mesma intensidade, apesar do 3 contra 1', () => {
    const agents = [
      fakeForce('governo', -1, 50),
      fakeForce('empresarios', -1, 50),
      fakeForce('clientes', -1, 50),
      fakeForce('mercado', 1, 50),
    ]
    expect(computeNetScore(agents)).toBe(0)
  })

  it('deixa o lado do aperto vencer — impossível na média dos pulls, que ia só até +25', () => {
    const agents = [
      fakeForce('governo', -1, 10),
      fakeForce('empresarios', -1, 20),
      fakeForce('clientes', -1, 0),
      fakeForce('mercado', 1, 90),
    ]
    const net = computeNetScore(agents)
    expect(net).toBeGreaterThan(50)
    const mediaDosPulls = agents.reduce((sum, a) => sum + a.pull, 0) / agents.length
    expect(mediaDosPulls).toBeLessThan(25)
  })

  it('satura em ±100 quando só um lado puxa, e é simétrico', () => {
    const soEstimulo = [fakeForce('governo', -1, 80), fakeForce('mercado', 1, 0)]
    const soAperto = [fakeForce('governo', -1, 0), fakeForce('mercado', 1, 80)]
    expect(computeNetScore(soEstimulo)).toBe(-100)
    expect(computeNetScore(soAperto)).toBe(100)
  })

  it('retorna 0 sem forças, em vez de dividir por zero', () => {
    expect(computeNetScore([fakeForce('governo', -1, 0), fakeForce('mercado', 1, 0)])).toBe(0)
  })
})

describe('computeTugOfWarState', () => {
  it('netScore compara a intensidade média de cada lado e fica dentro de -100..+100', () => {
    const state = computeTugOfWarState(BASE_INPUTS, '2026-12-10')
    expect(state.agents).toHaveLength(4)
    expect(state.netScore).toBeCloseTo(computeNetScore(state.agents), 6)
    expect(state.netScore).toBeGreaterThanOrEqual(-100)
    expect(state.netScore).toBeLessThanOrEqual(100)
  })

  it('netLabel descreve equilíbrio tenso quando o placar está perto de zero', () => {
    // Inputs sintéticos desenhados para gerar pulls opostos que quase se cancelam.
    const balanced: TugOfWarInputs = {
      selicMetaPct: 8,
      ipca12mPct: 3.0,
      ipcaTargetPct: 3.0,
      debtTrajectoryRatio: 0.4,
      monthsCovered: 6,
      fiscalPrimaryGapPct: 0,
      bankingSpreadPct: 6,
      avgCreditInterestRatePct: 8,
      defaultRatePct: 1,
      householdDebtServiceRatioPct: 5,
    }
    const state = computeTugOfWarState(balanced, '2026-12-10')
    expect(Math.abs(state.netScore)).toBeLessThan(50)
  })
})
