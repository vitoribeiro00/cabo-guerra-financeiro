import { describe, expect, it } from 'vitest'
import { buildSegments } from '@/components/tugOfWar/barSegments'
import { computeNetScore } from '@/services/macro/agents/tugOfWar'
import type { AgentForce } from '@/services/macro/types'

function force(id: string, direction: -1 | 1, score: number): AgentForce {
  return { id: id as AgentForce['id'], label: id, direction, score, pull: direction * score, drivers: [] }
}

const AGENTS = [
  force('governo', -1, 48),
  force('empresarios', -1, 78),
  force('clientes', -1, 55),
  force('mercado', 1, 71),
]

describe('buildSegments', () => {
  it('o ponto de encontro dos lados concorda com o placar líquido', () => {
    const { leftPct } = buildSegments(AGENTS)
    // leftPct e netScore são a mesma comparação vista de dois jeitos:
    // net = (direita - esquerda) / total, leftPct = esquerda / total.
    expect(leftPct).toBeCloseTo(50 - computeNetScore(AGENTS) / 2, 6)
    // o lado do aperto está à frente, apesar de somar bem menos força bruta
    expect(leftPct).toBeLessThan(50)
  })

  it('as larguras somam 100% e cada lado fica com a fatia do seu placar', () => {
    const { left, right, leftPct } = buildSegments(AGENTS)
    const total = [...left, ...right].reduce((sum, s) => sum + s.widthPct, 0)
    expect(total).toBeCloseTo(100, 6)
    expect(left.reduce((sum, s) => sum + s.widthPct, 0)).toBeCloseTo(leftPct, 6)
  })

  it('ordena do mais forte na ponta para o mais fraco no centro, nos dois lados', () => {
    const { left, right } = buildSegments([...AGENTS, force('mercado2' as AgentForce['id'], 1, 20)])
    expect(left.map((s) => s.id)).toEqual(['empresarios', 'clientes', 'governo'])
    // o lado direito é desenhado do centro para fora, então o mais fraco vem primeiro
    expect(right.map((s) => s.id)).toEqual(['mercado2', 'mercado'])
  })

  it('divide meio a meio quando ninguém puxa, em vez de gerar NaN', () => {
    const { left, right, leftPct } = buildSegments([force('governo', -1, 0), force('mercado', 1, 0)])
    expect(leftPct).toBe(50)
    expect(left[0].widthPct).toBe(50)
    expect(right[0].widthPct).toBe(50)
  })
})
