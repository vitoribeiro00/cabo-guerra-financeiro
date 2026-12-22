import { describe, expect, it } from 'vitest'
import { buildSparkline } from '@/components/tugOfWar/sparklineGeometry'

const WIDTH = 600
const HEIGHT = 60

function ys(polyline: string): number[] {
  return polyline.split(' ').map((pair) => Number(pair.split(',')[1]))
}

describe('buildSparkline', () => {
  it('distribui os pontos de ponta a ponta na largura', () => {
    const geometry = buildSparkline(
      [
        { date: '2026-07-01', value: -20 },
        { date: '2026-08-01', value: 0 },
        { date: '2026-09-01', value: 20 },
      ],
      WIDTH,
      HEIGHT,
    )
    expect(geometry?.polyline.startsWith('0.0,')).toBe(true)
    expect(geometry?.last.x).toBe(WIDTH)
  })

  it('mantém o zero dentro do domínio mesmo quando a série nunca cruza o eixo', () => {
    const geometry = buildSparkline(
      [
        { date: '2026-07-01', value: 30 },
        { date: '2026-08-01', value: 45 },
      ],
      WIDTH,
      HEIGHT,
    )
    expect(geometry!.zeroY).toBeGreaterThanOrEqual(0)
    expect(geometry!.zeroY).toBeLessThanOrEqual(HEIGHT)
    // série toda positiva fica acima da linha do equilíbrio (y menor = mais alto)
    expect(Math.max(...ys(geometry!.polyline))).toBeLessThan(geometry!.zeroY)
  })

  it('não amplifica variação mínima: 5 pontos de oscilação não viram a altura toda', () => {
    const geometry = buildSparkline(
      [
        { date: '2026-07-01', value: 1 },
        { date: '2026-08-01', value: 6 },
      ],
      WIDTH,
      HEIGHT,
    )
    const [y0, y1] = ys(geometry!.polyline)
    // 5 de amplitude num domínio de no mínimo 30 ocupa no máximo 1/6 da altura
    expect(Math.abs(y0 - y1)).toBeLessThanOrEqual(HEIGHT / 6 + 0.1)
  })

  it('deixa margem vertical para a linha do equilíbrio não encostar na borda', () => {
    const geometry = buildSparkline(
      [
        { date: '2026-07-01', value: 9 },
        { date: '2026-08-01', value: 17 },
      ],
      WIDTH,
      HEIGHT,
    )
    expect(geometry!.zeroY).toBeLessThan(HEIGHT)
    expect(Math.min(...ys(geometry!.polyline))).toBeGreaterThan(0)
  })

  it('retorna null com menos de dois pontos, em vez de desenhar uma linha degenerada', () => {
    expect(buildSparkline([], WIDTH, HEIGHT)).toBeNull()
    expect(buildSparkline([{ date: '2026-07-01', value: 10 }], WIDTH, HEIGHT)).toBeNull()
  })
})
