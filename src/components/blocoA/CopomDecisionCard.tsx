import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { Card } from '@/components/shared/Section'
import { useCopomDecision } from '@/hooks/useMacroSeries'
import { formatDateShort, formatDeltaBps, formatPercent } from '@/services/macro/formatters'
import type { CopomBias } from '@/services/macro/types'

const BIAS_LABEL: Record<CopomBias, string> = {
  aperto: 'Viés de aperto',
  neutro: 'Viés neutro',
  afrouxamento: 'Viés de afrouxamento',
}

const BIAS_CLASS: Record<CopomBias, string> = {
  aperto: 'text-status-critical',
  neutro: 'text-status-warning',
  afrouxamento: 'text-status-good',
}

export function CopomDecisionCard() {
  const copom = useCopomDecision()
  if (!copom.data) return <Card>Carregando última decisão do Copom…</Card>

  const data = copom.data

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Última decisão do Copom</h3>
          <p className="text-sm text-ink-muted">Reunião de {formatDateShort(data.meetingDate)}</p>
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
          <p className="text-xs text-ink-muted">Votação</p>
          <p className="text-sm font-medium text-ink-primary">{data.vote}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Sinal</p>
          <p className={`text-sm font-medium ${BIAS_CLASS[data.biasSignal]}`}>{BIAS_LABEL[data.biasSignal]}</p>
        </div>
      </div>

      <p className="text-sm text-ink-secondary">{data.summary}</p>

      <div>
        <p className="mb-1 text-xs font-medium text-ink-muted">Balanço de riscos: {data.riskBalance}</p>
        <p className="mb-1 text-xs font-medium text-ink-muted">Principais vetores citados:</p>
        <ul className="list-inside list-disc text-sm text-ink-secondary">
          {data.keyDrivers.map((driver) => (
            <li key={driver}>{driver}</li>
          ))}
        </ul>
      </div>

      {data.nextMeetingDate && (
        <p className="text-xs text-ink-muted">Próxima reunião: {formatDateShort(data.nextMeetingDate)}</p>
      )}
    </Card>
  )
}
