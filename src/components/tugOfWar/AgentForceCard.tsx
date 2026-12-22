import { sideColor } from './barSegments'
import { AGENT_DEFINITIONS } from '@/services/macro/agents/agentsConfig'
import { forceIntensityLabel } from '@/services/macro/agents/tugOfWar'
import { formatNumber } from '@/services/macro/formatters'
import type { AgentForce } from '@/services/macro/types'
import { Card } from '@/components/shared/Section'

const AGENT_ICON: Record<AgentForce['id'], string> = {
  governo: '🏛️',
  mercado: '💰',
  empresarios: '🏭',
  clientes: '👪',
}

interface AgentForceCardProps {
  force: AgentForce
}

export function AgentForceCard({ force }: AgentForceCardProps) {
  const definition = AGENT_DEFINITIONS.find((d) => d.id === force.id)
  const arrow = force.direction === -1 ? '←' : '→'

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">
          {AGENT_ICON[force.id]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink-primary">{force.label}</p>
          <p className="truncate text-xs text-ink-muted">{definition?.shortWant}</p>
        </div>
        <span className="text-lg text-ink-secondary" aria-hidden="true">
          {arrow}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
          <div
            className="h-full rounded-full"
            style={{ width: `${force.score}%`, backgroundColor: sideColor(force.direction) }}
          />
        </div>
        <p className="flex justify-between text-xs text-ink-muted">
          <span className="font-medium text-ink-secondary">{forceIntensityLabel(force.score)}</span>
          <span>{formatNumber(force.score, 0)} de 100</span>
        </p>
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer text-ink-muted underline decoration-dotted underline-offset-2 hover:text-ink-primary">
          O que está pesando agora?
        </summary>
        <ul className="mt-2 flex flex-col gap-1.5 rounded-lg bg-surface-2 p-3 text-ink-secondary">
          {force.drivers.map((driver) => (
            <li key={driver.label} className="flex justify-between gap-2">
              <span>{driver.label}</span>
              <span className="shrink-0 font-medium text-ink-primary">
                {formatNumber(driver.contribution, 0)} de 100
              </span>
            </li>
          ))}
        </ul>
        {definition && <p className="mt-2 text-ink-muted">{definition.description}</p>}
      </details>
    </Card>
  )
}
