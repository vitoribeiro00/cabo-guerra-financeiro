import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { Card } from '@/components/shared/Section'
import { useCommodityPrices } from '@/hooks/useMacroSeries'
import { formatNumber, formatPercent } from '@/services/macro/formatters'

export function CommoditiesPriceTable() {
  const prices = useCommodityPrices()
  if (!prices.data) return <Card>Carregando cotações de commodities…</Card>

  const data = prices.data

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-ink-primary">Preços das principais commodities</h3>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-muted">
              <th className="pb-2 font-medium">Commodity</th>
              <th className="pb-2 font-medium">Preço</th>
              <th className="pb-2 font-medium">Unidade</th>
              <th className="pb-2 font-medium">Variação 30d</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.commodity} className="border-t border-line-hairline">
                <td className="py-2 font-medium text-ink-primary">{item.label}</td>
                <td className="py-2 text-ink-primary">
                  {item.currency === 'USD' ? 'US$' : 'R$'} {formatNumber(item.price, 2)}
                </td>
                <td className="py-2 text-ink-muted">{item.unit}</td>
                <td className={`py-2 ${item.changePct30d >= 0 ? 'text-status-good' : 'text-status-critical'}`}>
                  {formatPercent(item.changePct30d, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
