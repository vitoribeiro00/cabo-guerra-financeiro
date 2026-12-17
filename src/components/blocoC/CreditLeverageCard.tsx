import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { Card } from '@/components/shared/Section'
import { useCreditHealthSeries, useMonetaryAggregatesSeries } from '@/hooks/useMacroSeries'
import { formatCompactBRLbi, formatNumber } from '@/services/macro/formatters'

export function CreditLeverageCard() {
  const credit = useCreditHealthSeries()
  const monetary = useMonetaryAggregatesSeries()

  if (!credit.data || !monetary.data) return <Card>Carregando alavancagem bancária…</Card>

  const totalCredit = credit.data.latest.value.totalCreditBalance_BRLbi
  const base = monetary.data.latest.value.monetaryBase_BRLbi
  const multiplier = totalCredit / base

  return (
    <Card className="flex flex-col gap-4">
      <h3 className="font-semibold text-ink-primary">Alavancagem bancária e expansão monetária</h3>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-ink-muted">Base monetária</p>
          <p className="text-xl font-semibold text-ink-primary">{formatCompactBRLbi(base)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Crédito total</p>
          <p className="text-xl font-semibold text-ink-primary">{formatCompactBRLbi(totalCredit)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Multiplicador</p>
          <p className="text-xl font-semibold text-ink-primary">{formatNumber(multiplier, 1)}x</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          O sistema bancário expande a base monetária emitida pelo BC em um volume bem maior de crédito na praça
          (recursos livres + direcionados, PF + PJ). Quanto maior o multiplicador, mais a economia depende dessa
          expansão de crédito — o que é saudável enquanto inadimplência e spread estiverem sob controle.
        </InfoTooltip>
        <DataSourceBadge source={credit.data.source} sourceLabel={credit.data.sourceLabel} asOf={credit.data.asOf} periodicity={credit.data.periodicity} />
      </div>
    </Card>
  )
}
