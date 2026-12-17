import type { ReactNode } from 'react'
import { Card } from './Section'

interface StatCardProps {
  label: string
  value: string
  helpText?: string
  badge?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}

export function StatCard({ label, value, helpText, badge, footer, children }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-ink-secondary">{label}</span>
        {badge}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-ink-primary">{value}</span>
      </div>
      {helpText && <p className="text-sm text-ink-muted">{helpText}</p>}
      {children}
      {footer && <div className="mt-1 border-t border-line-hairline pt-3">{footer}</div>}
    </Card>
  )
}
