import { formatDateShort, formatMonthYear, formatPeriodicity } from '@/services/macro/formatters'
import type { DataSource, Periodicity } from '@/services/macro/types'

interface DataSourceBadgeProps {
  source: DataSource
  sourceLabel: string
  asOf: string
  periodicity: Periodicity
}

function formatAsOf(asOf: string, periodicity: Periodicity): string {
  if (periodicity === 'monthly' || periodicity === 'quarterly' || periodicity === 'annual') {
    return formatMonthYear(asOf)
  }
  return formatDateShort(asOf)
}

export function DataSourceBadge({ source, sourceLabel, asOf, periodicity }: DataSourceBadgeProps) {
  const isLive = source === 'live'
  return (
    <details className="group relative text-xs">
      <summary
        className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium ${
          isLive
            ? 'border-status-good/40 bg-status-good/10 text-status-good'
            : 'border-ink-muted/40 bg-surface-2 text-ink-muted'
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-status-good' : 'bg-ink-muted'}`} aria-hidden="true" />
        {isLive ? 'API ao vivo' : 'Dados demonstrativos'}
      </summary>
      <div className="absolute right-0 z-10 mt-2 w-64 rounded-lg border border-line-hairline bg-surface-2 p-3 text-ink-secondary shadow-lg">
        <p>
          <span className="text-ink-muted">Ref:</span> {formatAsOf(asOf, periodicity)}
        </p>
        <p>
          <span className="text-ink-muted">Periodicidade:</span> {formatPeriodicity(periodicity)}
        </p>
        <p className="mt-1">
          <span className="text-ink-muted">Fonte:</span> {sourceLabel}
        </p>
      </div>
    </details>
  )
}
