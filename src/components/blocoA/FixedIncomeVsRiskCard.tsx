import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useFixedIncomeVsRisk } from '@/hooks/useMacroSeries'
import { formatPercent } from '@/services/macro/formatters'
import { evaluateFixedIncomeAttractiveness } from '@/services/macro/rules'

export function FixedIncomeVsRiskCard() {
  const data = useFixedIncomeVsRisk()
  if (!data.data) return <Card>Carregando comparação renda fixa vs. risco…</Card>

  const snapshot = data.data
  const alert = evaluateFixedIncomeAttractiveness(snapshot.selicRealPct)

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Vale a pena correr risco, ou a renda fixa ganha disparado?</h3>
          <p className="text-sm text-ink-muted">Selic real vs. CDI real vs. retorno do Ibovespa (12m)</p>
        </div>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-ink-muted">Selic real</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatPercent(snapshot.selicRealPct, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">CDI real (aprox.)</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatPercent(snapshot.cdiRealPct, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Ibovespa (12m)</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatPercent(snapshot.ibovespaReturn12mPct, 1)}</p>
        </div>
      </div>

      <p className="text-sm text-ink-secondary">{alert.reason}</p>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Juro real muito alto não é uma crise, é um trade-off de alocação: quem pode simplesmente comprar título
          público e travar um retorno real elevado tem menos motivo para arriscar capital em bolsa ou em um negócio
          próprio. Isso ajuda a explicar por que crédito produtivo e investimento real desaceleram em ciclos de
          Selic real muito alta — não é só o custo do crédito, é o custo de oportunidade de não ficar na renda fixa.
        </InfoTooltip>
        <DataSourceBadge source={snapshot.source} sourceLabel={snapshot.sourceLabel} asOf={snapshot.asOf} periodicity={snapshot.periodicity} />
      </div>
    </Card>
  )
}
