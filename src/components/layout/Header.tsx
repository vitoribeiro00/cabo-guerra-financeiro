interface HeaderProps {
  summaryLine: string
}

export function Header({ summaryLine }: HeaderProps) {
  return (
    <header className="flex flex-col gap-2 border-b border-line-hairline pb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
        Termômetro Macro BR <span className="text-ink-muted">—</span> O Cabo de Guerra
      </h1>
      <p className="max-w-3xl text-base text-ink-secondary">{summaryLine}</p>
    </header>
  )
}
