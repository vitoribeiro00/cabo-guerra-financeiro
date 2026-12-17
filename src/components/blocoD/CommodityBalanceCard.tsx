import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { Card } from '@/components/shared/Section'
import { useCommodityBalances } from '@/hooks/useMacroSeries'
import { formatNumber, formatPercent } from '@/services/macro/formatters'

export function CommodityBalanceCard() {
  const balances = useCommodityBalances()
  if (!balances.data) return <Card>Carregando balanço físico de commodities…</Card>

  const data = balances.data

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Balanço físico: produção, exportação e consumo</h3>
          <p className="text-sm text-ink-muted">Saldo = Produção − Consumo interno · Cobertura = Exportação / Saldo × 100</p>
        </div>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-muted">
              <th className="pb-2 font-medium">Commodity</th>
              <th className="pb-2 font-medium">Produção</th>
              <th className="pb-2 font-medium">Exportação</th>
              <th className="pb-2 font-medium">Consumo interno</th>
              <th className="pb-2 font-medium">Saldo</th>
              <th className="pb-2 font-medium">Cobertura</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.commodity} className="border-t border-line-hairline">
                <td className="py-2 font-medium text-ink-primary">
                  {item.label}
                  <span className="block text-xs text-ink-muted">{item.unit}</span>
                </td>
                <td className="py-2 text-ink-primary">{formatNumber(item.productionVolume, 1)}</td>
                <td className="py-2 text-ink-primary">{formatNumber(item.exportsVolume, 1)}</td>
                <td className="py-2 text-ink-primary">{formatNumber(item.domesticConsumption, 1)}</td>
                <td className="py-2 text-ink-primary">{formatNumber(item.surplusVolume, 1)}</td>
                <td className="py-2 text-ink-primary">
                  {item.exportCoveragePct === null ? 'déficit estrutural' : formatPercent(item.exportCoveragePct, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InfoTooltip>
        "Déficit estrutural" aparece quando o consumo interno esperado é maior ou igual à produção — nesse caso o
        saldo exportável é zero ou negativo e a métrica de cobertura não faz sentido (por isso fica em branco em vez
        de mostrar um percentual enganoso).
      </InfoTooltip>
    </Card>
  )
}
