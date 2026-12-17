import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { Card } from '@/components/shared/Section'
import { useMonetaryAggregatesSeries, useReservesSeries } from '@/hooks/useMacroSeries'
import { formatCompactBRLbi, formatCompactUSDbi, formatDateShort } from '@/services/macro/formatters'

const TOOLTIP_STYLE = { background: '#242422', border: '1px solid #2c2c2a', borderRadius: 8, color: '#ffffff' }

// Reservas (US$) e agregados monetários (R$) são moedas diferentes — nunca
// no mesmo eixo. Dois gráficos de eixo único lado a lado, em vez de um
// gráfico com dois eixos Y.
export function ReservesVsBaseChart() {
  const reserves = useReservesSeries()
  const monetary = useMonetaryAggregatesSeries()

  if (!reserves.data || !monetary.data) return <Card>Carregando reservas e agregados monetários…</Card>

  const reservesChartData = reserves.data.data.map((p) => ({ date: formatDateShort(p.date), value: p.value }))
  const monetaryChartData = monetary.data.data.map((p) => ({
    date: formatDateShort(p.date),
    base: p.value.monetaryBase_BRLbi,
    m1: p.value.m1_BRLbi,
  }))

  return (
    <Card className="flex flex-col gap-4">
      <h3 className="font-semibold text-ink-primary">Reservas internacionais vs. base monetária</h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs text-ink-muted">Reservas internacionais (US$ bi)</p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={reservesChartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid stroke="#2c2c2a" vertical={false} />
                <XAxis dataKey="date" stroke="#898781" fontSize={11} tickLine={false} />
                <YAxis stroke="#898781" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCompactUSDbi(Number(value))} />
                <Line type="monotone" dataKey="value" name="Reservas" stroke="#199e70" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <DataSourceBadge source={reserves.data.source} sourceLabel={reserves.data.sourceLabel} asOf={reserves.data.asOf} periodicity={reserves.data.periodicity} />
        </div>

        <div>
          <p className="mb-1 text-xs text-ink-muted">Base monetária e M1 (R$ bi)</p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monetaryChartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid stroke="#2c2c2a" vertical={false} />
                <XAxis dataKey="date" stroke="#898781" fontSize={11} tickLine={false} />
                <YAxis stroke="#898781" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCompactBRLbi(Number(value))} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#c3c2b7' }} />
                <Line type="monotone" dataKey="base" name="Base monetária" stroke="#3987e5" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="m1" name="M1" stroke="#c98500" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <DataSourceBadge source={monetary.data.source} sourceLabel={monetary.data.sourceLabel} asOf={monetary.data.asOf} periodicity={monetary.data.periodicity} />
        </div>
      </div>

      <InfoTooltip>
        Reservas internacionais são o colchão de dólares do país para momentos de estresse cambial. A base monetária é
        o dinheiro emitido pelo Banco Central — a partir dela, o sistema bancário expande crédito e cria os agregados
        mais amplos (M1, M2, M4).
      </InfoTooltip>
    </Card>
  )
}
