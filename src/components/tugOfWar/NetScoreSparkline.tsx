import { buildSparkline } from './sparklineGeometry'
import { formatMonthYear, formatNumber } from '@/services/macro/formatters'
import type { DataPoint } from '@/services/macro/types'

interface NetScoreSparklineProps {
  history: DataPoint<number>[]
}

const WIDTH = 600
const HEIGHT = 56

function signed(value: number): string {
  return `${value > 0 ? '+' : ''}${formatNumber(value, 0)}`
}

/**
 * Trajetória do placar nos meses disponíveis. Sem eixos: o que importa é de
 * que lado da linha do equilíbrio a curva andou, não o valor exato de cada
 * ponto — esse fica nos dois rótulos das pontas.
 */
export function NetScoreSparkline({ history }: NetScoreSparklineProps) {
  const geometry = buildSparkline(history, WIDTH, HEIGHT)
  if (!geometry) return null

  const first = history[0]
  const last = history[history.length - 1]
  const movement = last.value - first.value

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-xs text-ink-muted">
        <span>
          {formatMonthYear(first.date)}: <span className="text-ink-secondary">{signed(first.value)}</span>
        </span>
        <span>
          {formatMonthYear(last.date)}: <span className="font-medium text-ink-primary">{signed(last.value)}</span>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-14 w-full"
        role="img"
        aria-label={`Trajetória do placar: de ${signed(first.value)} em ${formatMonthYear(first.date)} para ${signed(last.value)} em ${formatMonthYear(last.date)}.`}
      >
        <line x1={0} y1={geometry.zeroY} x2={WIDTH} y2={geometry.zeroY} className="stroke-ink-muted" strokeWidth={1} strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        <polyline
          points={geometry.polyline}
          fill="none"
          className="stroke-ink-secondary"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={geometry.last.x} cy={geometry.last.y} r={3.5} className="fill-ink-primary" vectorEffect="non-scaling-stroke" />
      </svg>

      <p className="text-xs text-ink-muted">
        Linha tracejada = equilíbrio. {movement === 0 ? 'Sem mudança' : `Movimento de ${signed(movement)}`} no período —
        Selic, IPCA e crédito entram com o dado de cada mês; dívida e colchão de liquidez ficam no valor de hoje, por
        não terem série mensal disponível.
      </p>
    </div>
  )
}
