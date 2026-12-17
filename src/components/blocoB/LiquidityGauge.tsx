import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Gauge } from '@/components/shared/Gauge'
import { Card } from '@/components/shared/Section'
import { useLiquidityCushion } from '@/hooks/useMacroSeries'
import { formatCompactBRLbi, formatNumber } from '@/services/macro/formatters'
import { LIQUIDITY_CUSHION_THRESHOLDS, evaluateLiquidityCushion } from '@/services/macro/rules'

export function LiquidityGauge() {
  const liquidity = useLiquidityCushion()
  if (!liquidity.data) return <Card>Carregando colchão de liquidez…</Card>

  const data = liquidity.data
  const alert = evaluateLiquidityCushion(data.monthsCovered)

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Colchão de liquidez do Tesouro</h3>
          <p className="text-sm text-ink-muted">Caixa disponível vs. meses de vencimentos cobertos</p>
        </div>
        <AlertBadge level={alert.level} label={alert.label} testId="alert-badge-liquidity" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-ink-muted">Caixa do Tesouro</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatCompactBRLbi(data.cushionBRLbi)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Despesa média mensal</p>
          <p className="text-2xl font-semibold text-ink-primary">{formatCompactBRLbi(data.monthlyAvgExpenditureBRLbi)}</p>
        </div>
      </div>

      <Gauge
        value={data.monthsCovered}
        min={0}
        max={8}
        bands={LIQUIDITY_CUSHION_THRESHOLDS}
        valueLabel={`${formatNumber(data.monthsCovered, 1)} meses`}
      />

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Mede por quantos meses o governo conseguiria pagar os vencimentos da dívida usando só o caixa já disponível,
          sem precisar emitir dívida nova. Abaixo de 3 meses é considerado crítico; acima de 6-8 meses é confortável.
        </InfoTooltip>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>
    </Card>
  )
}
