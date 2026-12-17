import type { ReactNode } from 'react'

interface SectionProps {
  title: string
  subtitle?: string
  children: ReactNode
  actions?: ReactNode
}

export function Section({ title, subtitle, children, actions }: SectionProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink-primary sm:text-xl">{title}</h2>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink-secondary">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-2xl border border-line-hairline bg-surface p-5 shadow-card ${className}`}>{children}</div>
  )
}
