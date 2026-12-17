import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useDebtDynamics } from '@/hooks/useMacroSeries'
import { formatCompactBRLbi } from '@/services/macro/formatters'
import { evaluateDebtTrajectory } from '@/services/macro/rules'

export function DebtDynamicsChart() {
  const debt = useDebtDynamics()
  if (!debt.data) return <Card>Carregando dinâmica da dívida…</Card>

  const data = debt.data
  const latest = data.points[data.points.length - 1]
  const alert = evaluateDebtTrajectory(latest.netIssuance_BRLbi, latest.appropriatedInterest_BRLbi)

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink-primary">Dinâmica da dívida: emissão líquida vs. juros</h3>
          <p className="text-sm text-ink-muted">Quando os juros apropriados superam a emissão líquida, a dívida cresce por efeito "bola de neve"</p>
        </div>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data.points} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#2c2c2a" vertical={false} />
            <XAxis dataKey="periodLabel" stroke="#898781" fontSize={11} tickLine={false} />
            <YAxis stroke="#898781" fontSize={12} tickLine={false} unit="bi" />
            <Tooltip
              contentStyle={{ background: '#242422', border: '1px solid #2c2c2a', borderRadius: 8, color: '#ffffff' }}
              formatter={(value) => formatCompactBRLbi(Number(value))}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#c3c2b7' }} />
            <Bar dataKey="netIssuance_BRLbi" name="Emissão líquida" fill="#3987e5" radius={[4, 4, 0, 0]} />
            <Line type="monotone" dataKey="appropriatedInterest_BRLbi" name="Juros apropriados" stroke="#e66767" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between">
        <InfoTooltip>
          Emissão líquida = emissão bruta − resgates no período. Quando os juros apropriados (linha) ficam acima da
          emissão líquida (barra), boa parte da dívida nova emitida está apenas cobrindo juros da dívida antiga —
          efeito "bola de neve" que faz a dívida crescer mesmo sem novo gasto primário.
        </InfoTooltip>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>
    </Card>
  )
}
