import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { Card } from '@/components/shared/Section'
import { useFocusSnapshot, useSelicMetaSeries } from '@/hooks/useMacroSeries'
import { formatDateShort, formatPercent } from '@/services/macro/formatters'

export function SelicFocusCard() {
  const selic = useSelicMetaSeries()
  const focus = useFocusSnapshot()

  if (!selic.data) return <Card>Carregando Selic…</Card>

  const chartData = selic.data.data.map((p) => ({ date: formatDateShort(p.date), value: p.value }))

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Selic: decisões e expectativa futura</h3>
          <p className="text-sm text-ink-muted">Meta Selic (Copom) e medianas do Boletim Focus</p>
        </div>
        <DataSourceBadge
          source={selic.data.source}
          sourceLabel={selic.data.sourceLabel}
          asOf={selic.data.asOf}
          periodicity={selic.data.periodicity}
        />
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#2c2c2a" vertical={false} />
            <XAxis dataKey="date" stroke="#898781" fontSize={12} tickLine={false} />
            <YAxis stroke="#898781" fontSize={12} tickLine={false} unit="%" />
            <Tooltip
              contentStyle={{ background: '#242422', border: '1px solid #2c2c2a', borderRadius: 8, color: '#ffffff' }}
              formatter={(value) => formatPercent(Number(value), 2)}
            />
            <Line type="stepAfter" dataKey="value" name="Selic meta" stroke="#3987e5" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {focus.data && (
        <div className="flex flex-wrap gap-4 border-t border-line-hairline pt-3 text-sm">
          {focus.data.selic.map((horizon) => (
            <div key={horizon.horizon}>
              <p className="text-ink-muted">Focus {horizon.horizon}</p>
              <p className="font-semibold text-ink-primary">{formatPercent(horizon.median, 2)}</p>
            </div>
          ))}
        </div>
      )}

      <InfoTooltip>
        A Selic é a taxa básica de juros definida pelo Copom. O Boletim Focus reúne as projeções do mercado para os
        próximos anos — quando a mediana futura é menor que a Selic atual, o mercado já precifica cortes à frente.
      </InfoTooltip>
    </Card>
  )
}
