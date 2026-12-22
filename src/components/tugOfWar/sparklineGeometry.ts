import type { DataPoint } from '@/services/macro/types'

/**
 * Amplitude mínima do eixo Y. Sem isso, uma série que varia de -2 a +3 seria
 * esticada até ocupar toda a altura e pareceria uma montanha-russa — ruído
 * virando narrativa.
 */
const MIN_SPAN = 30

/**
 * Margem vertical em px. Sem ela, uma série toda positiva empurra a linha do
 * equilíbrio para a borda inferior, onde ela se confunde com a moldura do
 * card em vez de parecer uma referência.
 */
const PADDING_Y = 6

export interface SparklineGeometry {
  /** Pontos "x,y" prontos para o atributo `points` de um <polyline>. */
  polyline: string
  /** Posição do último ponto, para o marcador de "hoje". */
  last: { x: number; y: number }
  /** Altura do zero no eixo — a linha do equilíbrio. */
  zeroY: number
}

/**
 * Converte a série do placar em coordenadas de um sparkline de `width` x
 * `height`. O domínio sempre inclui o zero: num gráfico de quem-está-ganhando,
 * a linha do equilíbrio é a referência que dá sentido ao resto.
 */
export function buildSparkline(points: DataPoint<number>[], width: number, height: number): SparklineGeometry | null {
  if (points.length < 2) return null

  const values = points.map((point) => point.value)
  const rawMin = Math.min(0, ...values)
  const rawMax = Math.max(0, ...values)
  const center = (rawMin + rawMax) / 2
  const span = Math.max(MIN_SPAN, rawMax - rawMin)
  const min = Math.min(rawMin, center - span / 2)
  const max = Math.max(rawMax, center + span / 2)

  const toX = (index: number) => (index / (points.length - 1)) * width
  const usable = height - PADDING_Y * 2
  const toY = (value: number) => height - PADDING_Y - ((value - min) / (max - min)) * usable

  const coords = points.map((point, index) => ({ x: toX(index), y: toY(point.value) }))

  return {
    polyline: coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' '),
    last: coords[coords.length - 1],
    zeroY: toY(0),
  }
}
