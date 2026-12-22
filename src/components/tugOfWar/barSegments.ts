import type { AgentForce } from '@/services/macro/types'

// Mesmas cores de lado usadas no resto do painel (chart-1 azul = Estímulo,
// chart-8 vermelho = Aperto), em tons decrescentes: o agente mais forte de
// cada lado fica na ponta, com o tom mais saturado.
const SIDE_SHADES: Record<-1 | 1, string[]> = {
  '-1': ['#3987e5', '#5f9ded', '#8cbaf1'],
  '1': ['#e66767', '#ec8c8c', '#f1aeae'],
}

/** Cor do lado, para manter barra e cards de agente no mesmo sistema visual. */
export function sideColor(direction: -1 | 1): string {
  return SIDE_SHADES[direction][0]
}

export interface Segment {
  id: string
  label: string
  score: number
  widthPct: number
  color: string
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

/**
 * Largura de cada agente na barra. Cada *lado* ocupa a fatia que lhe cabe
 * pelo placar líquido (média das forças, ver `computeNetScore`) e divide
 * essa fatia entre os seus agentes proporcionalmente à força de cada um.
 *
 * Usar a soma bruta aqui faria a barra contradizer o placar: hoje a soma do
 * lado Estímulo é bem maior só porque ele tem 3 agentes, enquanto o placar
 * — comparando intensidade média — aponta para o outro lado.
 */
export function buildSegments(agents: AgentForce[]): { left: Segment[]; right: Segment[]; leftPct: number } {
  const bySide = (direction: -1 | 1) =>
    agents.filter((agent) => agent.direction === direction).sort((a, b) => b.score - a.score)

  const left = bySide(-1)
  const right = bySide(1)
  const leftAvg = left.length === 0 ? 0 : sum(left.map((a) => a.score)) / left.length
  const rightAvg = right.length === 0 ? 0 : sum(right.map((a) => a.score)) / right.length
  const total = leftAvg + rightAvg
  const leftPct = total === 0 ? 50 : (leftAvg / total) * 100

  const toSegments = (side: AgentForce[], sidePct: number, direction: -1 | 1): Segment[] => {
    const sideTotal = sum(side.map((a) => a.score))
    return side.map((agent, index) => ({
      id: agent.id,
      label: agent.label,
      score: agent.score,
      widthPct: sideTotal === 0 ? sidePct / side.length : (agent.score / sideTotal) * sidePct,
      color: SIDE_SHADES[direction][index] ?? SIDE_SHADES[direction][SIDE_SHADES[direction].length - 1],
    }))
  }

  return {
    // O lado esquerdo é desenhado da ponta para o centro (mais forte na
    // ponta); o direito, do centro para a ponta — por isso ele é invertido.
    left: toSegments(left, leftPct, -1),
    right: toSegments(right, 100 - leftPct, 1).reverse(),
    leftPct,
  }
}
