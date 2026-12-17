interface InfoTooltipProps {
  title?: string
  children: string
}

/** Painel expansível "Por que isso importa?" — <details> nativo, sem modal nem posicionamento flutuante frágil. */
export function InfoTooltip({ title = 'Por que isso importa?', children }: InfoTooltipProps) {
  return (
    <details className="group text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-ink-muted transition-colors hover:text-ink-primary">
        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px] leading-none">
          i
        </span>
        <span className="underline decoration-dotted underline-offset-2">{title}</span>
      </summary>
      <p className="mt-2 rounded-lg bg-surface-2 p-3 text-ink-secondary">{children}</p>
    </details>
  )
}
