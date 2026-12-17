import type { AlertLevel } from '@/services/macro/rules'

const LEVEL_CLASSES: Record<AlertLevel, string> = {
  green: 'bg-status-good/15 text-status-good border-status-good/40',
  amber: 'bg-status-warning/15 text-status-warning border-status-warning/40',
  red: 'bg-status-critical/15 text-status-critical border-status-critical/40',
}

interface AlertBadgeProps {
  level: AlertLevel
  label: string
  testId?: string
}

export function AlertBadge({ level, label, testId }: AlertBadgeProps) {
  return (
    <span
      data-level={level}
      data-testid={testId}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${LEVEL_CLASSES[level]}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  )
}
