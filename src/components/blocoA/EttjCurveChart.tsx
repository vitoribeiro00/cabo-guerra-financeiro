import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useEttjSnapshot } from '@/hooks/useMacroSeries'
import { formatPercent } from '@/services/macro/formatters'
import { evaluateEttjSlope } from '@/services/macro/rules'

export function EttjCurveChart() {
  const ettj = useEttjSnapshot()

  if (!ettj.data) return <Card>Carregando curva de juros…</Card>

  const { current, daysAgo30, daysAgo90 } = ettj.data
  const chartData = current.map((vertex, index) => ({
    vertexMonths: vertex.vertexMonths,
    atual: vertex.rate,
    d30: daysAgo30[index]?.rate,
    d90: daysAgo90[index]?.rate,
  }))

  const alert = evaluateEttjSlope(current)

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Curva de juros futura (ETTJ / DI futuro)</h3>
          <p className="text-sm text-ink-muted">Comparação com a curva de 30 e 90 dias atrás</p>
        </div>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#2c2c2a" vertical={false} />
            <XAxis dataKey="vertexMonths" stroke="#898781" fontSize={12} tickLine={false} unit="m" />
            <YAxis stroke="#898781" fontSize={12} tickLine={false} unit="%" domain={['dataMin - 0.5', 'dataMax + 0.5']} />
            <Tooltip
              contentStyle={{ background: '#242422', border: '1px solid #2c2c2a', borderRadius: 8, color: '#ffffff' }}
              formatter={(value) => formatPercent(Number(value), 2)}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#c3c2b7' }} />
            <Line type="monotone" dataKey="atual" name="Hoje" stroke="#3987e5" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="d30" name="30 dias atrás" stroke="#c98500" strokeWidth={2} strokeDasharray="4 3" dot={false} />
            <Line type="monotone" dataKey="d90" name="90 dias atrás" stroke="#898781" strokeWidth={2} strokeDasharray="2 3" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Cada ponto é a taxa de juros futura precificada para aquele prazo. Curva ascendente (normal) é confortável;
          achatada mostra incerteza; invertida (longo abaixo do curto) costuma embutir expectativa de corte forte ou
          prêmio de risco concentrado no meio da curva.
        </InfoTooltip>
        <DataSourceBadge
          source={ettj.data.source}
          sourceLabel={ettj.data.sourceLabel}
          asOf={ettj.data.asOf}
          periodicity={ettj.data.periodicity}
        />
      </div>
    </Card>
  )
}
