import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useCreditHealthSeries } from '@/hooks/useMacroSeries'
import { formatPercent } from '@/services/macro/formatters'
import { evaluateBankingSpread, evaluateDefaultRate } from '@/services/macro/rules'

export function CreditHealthIndicators() {
  const credit = useCreditHealthSeries()
  if (!credit.data) return <Card>Carregando saúde do crédito…</Card>

  const point = credit.data.latest.value
  const defaultAlert = evaluateDefaultRate(point.defaultRatePct)
  const spreadAlert = evaluateBankingSpread(point.bankingSpreadPct)

  return (
    <Card className="flex flex-col gap-4">
      <h3 className="font-semibold text-ink-primary">Saúde do ciclo de crédito</h3>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <p className="text-xs text-ink-muted">Inadimplência</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(point.defaultRatePct, 1)}</p>
          <AlertBadge level={defaultAlert.level} label={defaultAlert.label} />
        </div>
        <div>
          <p className="text-xs text-ink-muted">Spread bancário</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(point.bankingSpreadPct, 1)}</p>
          <AlertBadge level={spreadAlert.level} label={spreadAlert.label} />
        </div>
        <div>
          <p className="text-xs text-ink-muted">Taxa média de crédito</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(point.avgInterestRatePct, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Compromet. de renda</p>
          <p className="text-xl font-semibold text-ink-primary">{formatPercent(point.householdDebtServiceRatioPct, 1)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Inadimplência e comprometimento de renda altos mostram famílias/empresas esticadas; spread e taxa média
          altos mostram o custo do crédito subindo. Juntos, indicam se a expansão de crédito está saudável ou
          começando a travar a atividade.
        </InfoTooltip>
        <DataSourceBadge source={credit.data.source} sourceLabel={credit.data.sourceLabel} asOf={credit.data.asOf} periodicity={credit.data.periodicity} />
      </div>
    </Card>
  )
}
