import { buildSegments, type Segment } from './barSegments'
import { NET_EQUILIBRIUM_THRESHOLD } from '@/services/macro/agents/tugOfWar'
import { formatNumber } from '@/services/macro/formatters'
import type { AgentForce } from '@/services/macro/types'

interface TugOfWarBarProps {
  agents: AgentForce[]
  netScore: number
}

function ariaLabelFor(leftPct: number, netScore: number): string {
  const leading =
    Math.abs(netScore) < NET_EQUILIBRIUM_THRESHOLD
      ? 'nenhum lado domina'
      : netScore < 0
        ? 'lado do juro baixo à frente'
        : 'lado do juro alto à frente'
  return `Barra de pressão: ${formatNumber(leftPct, 0)}% da força puxa por juro mais baixo e ${formatNumber(100 - leftPct, 0)}% por juro mais alto — ${leading}.`
}

function SegmentBlock({ segment }: { segment: Segment }) {
  if (segment.widthPct <= 0) return null
  return (
    <div
      className="flex min-w-0 items-center justify-center gap-1.5 px-2 text-page"
      style={{ width: `${segment.widthPct}%`, backgroundColor: segment.color }}
      title={`${segment.label}: força ${formatNumber(segment.score, 0)}/100`}
    >
      <span className="truncate text-xs font-medium">{segment.label}</span>
      <span className="shrink-0 text-xs tabular-nums">{formatNumber(segment.score, 0)}</span>
    </div>
  )
}

/**
 * Barra de pressão: o comprimento de cada bloco é a própria força do agente,
 * e o ponto onde os dois lados se encontram é o placar. Substituiu uma
 * ilustração de bonecos em que as posições eram fixas e a única informação
 * no desenho era a do nó — ou seja, a figura não carregava os dados.
 */
export function TugOfWarBar({ agents, netScore }: TugOfWarBarProps) {
  const { left, right, leftPct } = buildSegments(agents)

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div
          role="img"
          aria-label={ariaLabelFor(leftPct, netScore)}
          className="flex h-14 overflow-hidden rounded-xl border border-line-hairline"
        >
          {left.map((segment) => (
            <SegmentBlock key={segment.id} segment={segment} />
          ))}
          {right.map((segment) => (
            <SegmentBlock key={segment.id} segment={segment} />
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink-primary"
          style={{ left: `${leftPct}%` }}
          aria-hidden="true"
        />
      </div>

      <div className="relative h-5" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-ink-muted" />
        <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[11px] text-ink-muted">equilíbrio</span>
      </div>

      <div className="flex justify-between text-xs font-medium text-ink-secondary">
        <span>⬅ quem ganha com juro baixo (Estímulo)</span>
        <span>quem ganha com juro alto (Aperto) ➡</span>
      </div>
    </div>
  )
}
