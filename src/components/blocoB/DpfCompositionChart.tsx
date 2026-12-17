import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { Card } from '@/components/shared/Section'
import { useDpfComposition } from '@/hooks/useMacroSeries'
import { formatCompactBRLbi, formatPercent } from '@/services/macro/formatters'
import type { DpfIndexer } from '@/services/macro/types'

const INDEXER_COLOR: Record<DpfIndexer, string> = {
  Prefixado: '#3987e5',
  Selic: '#d95926',
  IPCA: '#199e70',
  Câmbio: '#d55181',
  Outros: '#9085e9',
}

export function DpfCompositionChart() {
  const dpf = useDpfComposition()
  if (!dpf.data) return <Card>Carregando composição da dívida…</Card>

  const data = dpf.data
  const row: Record<string, number | string> = { name: 'DPF' }
  data.slices.forEach((slice) => {
    row[slice.indexer] = slice.shareOfTotalPct
  })

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Composição da Dívida Pública Federal</h3>
          <p className="text-sm text-ink-muted">Estoque total: {formatCompactBRLbi(data.totalStockBRLbi)}</p>
        </div>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>

      <div className="h-28 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[row]} layout="vertical" margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#2c2c2a" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} stroke="#898781" fontSize={12} tickLine={false} unit="%" />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip
              contentStyle={{ background: '#242422', border: '1px solid #2c2c2a', borderRadius: 8, color: '#ffffff' }}
              formatter={(value) => formatPercent(Number(value), 1)}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#c3c2b7' }} />
            {data.slices.map((slice) => (
              <Bar key={slice.indexer} dataKey={slice.indexer} stackId="dpf" fill={INDEXER_COLOR[slice.indexer]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InfoTooltip>
        Quanto maior a fatia indexada à Selic (taxa flutuante), mais rápido a conta de juros do governo sobe quando o
        Copom aperta a política monetária — é a sensibilidade direta entre juros e custo da dívida.
      </InfoTooltip>
    </Card>
  )
}
