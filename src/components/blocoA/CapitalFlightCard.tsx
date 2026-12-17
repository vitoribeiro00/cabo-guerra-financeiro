import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useCapitalFlowSnapshot } from '@/hooks/useMacroSeries'
import { formatNumber, formatPercent } from '@/services/macro/formatters'
import { evaluateCapitalFlightSignal } from '@/services/macro/rules'

export function CapitalFlightCard() {
  const data = useCapitalFlowSnapshot()
  if (!data.data) return <Card>Carregando fluxo cambial…</Card>

  const snapshot = data.data
  const alert = evaluateCapitalFlightSignal(snapshot.fxChangePct30d, snapshot.ibovespaChangePct30d, snapshot.financialFlowNetUSDmillions)

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Fuga de capital real, ou só proteção cambial doméstica?</h3>
          <p className="text-sm text-ink-muted">Câmbio, Ibovespa e fluxo financeiro no período (30 dias)</p>
        </div>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-ink-muted">USD/BRL (30d)</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatPercent(snapshot.fxChangePct30d, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Ibovespa (30d)</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatPercent(snapshot.ibovespaChangePct30d, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Fluxo financeiro líquido</p>
          <p className="text-2xl font-semibold text-ink-primary">US$ {formatNumber(snapshot.financialFlowNetUSDmillions, 0)} mi</p>
        </div>
      </div>

      <p className="text-sm text-ink-secondary">{alert.reason}</p>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Fuga de capital de verdade exige que o dólar esteja efetivamente saindo do país (fluxo financeiro líquido
          bem negativo), não só que o investidor local tenha trocado ações por renda fixa/dólar dentro do Brasil.
          Câmbio subindo com bolsa caindo, mas sem saída relevante pelo fluxo financeiro, é proteção/hedge interno —
          um sinal bem menos grave do que fuga de capital.
        </InfoTooltip>
        <DataSourceBadge source={snapshot.source} sourceLabel={snapshot.sourceLabel} asOf={snapshot.asOf} periodicity={snapshot.periodicity} />
      </div>
    </Card>
  )
}
