import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { Card } from '@/components/shared/Section'
import { useCopomDecision } from '@/hooks/useMacroSeries'
import { formatDateShort, formatDeltaBps, formatPercent } from '@/services/macro/formatters'

/** O movimento é fato apurado na série da meta Selic — diferente do "viés", que é texto demonstrativo. */
function movementLabel(changeBps: number): string {
  if (changeBps < 0) return 'Corte'
  if (changeBps > 0) return 'Alta'
  return 'Manutenção'
}

function movementClass(changeBps: number): string {
  if (changeBps < 0) return 'text-status-good'
  if (changeBps > 0) return 'text-status-critical'
  return 'text-ink-primary'
}

export function CopomDecisionCard() {
  const copom = useCopomDecision()
  if (!copom.data) return <Card>Carregando última decisão do Copom…</Card>

  const data = copom.data
  const isHold = data.changeBps === 0

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Última decisão do Copom</h3>
          <p className="text-sm text-ink-muted">
            {data.meetingLabel ?? `Reunião de ${formatDateShort(data.meetingDate)}`}
          </p>
        </div>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <div>
          <p className="text-xs text-ink-muted">De</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(data.rateBefore, 2)}</p>
        </div>
        <span className="text-ink-muted">→</span>
        <div>
          <p className="text-xs text-ink-muted">Para</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(data.rateAfter, 2)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Variação</p>
          <p className="text-xl font-semibold text-ink-primary">{formatDeltaBps(data.changeBps)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Movimento</p>
          <p className={`text-sm font-medium ${movementClass(data.changeBps)}`}>{movementLabel(data.changeBps)}</p>
        </div>
        {isHold && data.unchangedSinceDate && (
          <div>
            <p className="text-xs text-ink-muted">Patamar vigente desde</p>
            <p className="text-sm font-medium text-ink-primary">{formatDateShort(data.unchangedSinceDate)}</p>
          </div>
        )}
      </div>

      <p className="text-sm text-ink-secondary">{data.summary}</p>

      {data.minutesUrl && (
        <a
          className="text-xs font-medium text-status-good underline underline-offset-2"
          href={data.minutesUrl}
          target="_blank"
          rel="noreferrer"
        >
          Ler a ata no site do Banco Central ↗
        </a>
      )}

      <div className="rounded-lg border border-line-hairline bg-surface-2 p-3">
        <p className="mb-2 text-xs font-medium text-ink-muted">
          Contexto demonstrativo — a ata do Copom só existe em PDF, sem API estruturada. Os itens abaixo ilustram o
          formato e não são extraídos do comunicado.
        </p>
        <p className="mb-1 text-xs text-ink-secondary">
          <span className="text-ink-muted">Votação:</span> {data.vote}
        </p>
        <p className="mb-1 text-xs text-ink-secondary">
          <span className="text-ink-muted">Balanço de riscos:</span> {data.riskBalance}
        </p>
        <p className="mb-1 text-xs text-ink-muted">Principais vetores citados:</p>
        <ul className="list-inside list-disc text-sm text-ink-secondary">
          {data.keyDrivers.map((driver) => (
            <li key={driver}>{driver}</li>
          ))}
        </ul>
        {data.nextMeetingDate && (
          <p className="mt-2 text-xs text-ink-muted">Próxima reunião (estimada): {formatDateShort(data.nextMeetingDate)}</p>
        )}
      </div>
    </Card>
  )
}
