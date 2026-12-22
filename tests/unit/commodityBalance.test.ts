import { describe, expect, it } from 'vitest'
import {
  computeEttjSlopeBps,
  computeExportCoverage,
  computeIpca12m,
  computeMonthsCovered,
  computeSelicReal,
  findLastRateChange,
  resolveMeetingOutcome,
  valueAsOf,
} from '@/services/macro/calculations'

describe('computeExportCoverage', () => {
  it('calcula saldo e cobertura quando há saldo exportável positivo', () => {
    const result = computeExportCoverage(172, 58, 105)
    expect(result.surplusVolume).toBe(114)
    expect(result.exportCoveragePct).toBeCloseTo((105 / 114) * 100, 6)
  })

  it('retorna exportCoveragePct nulo em déficit estrutural (consumo >= produção)', () => {
    expect(computeExportCoverage(50, 60, 10).exportCoveragePct).toBeNull()
    expect(computeExportCoverage(50, 50, 10).exportCoveragePct).toBeNull()
  })
})

describe('computeIpca12m', () => {
  it('compõe geometricamente, não soma simples', () => {
    const monthly = [1, 1, 1] // 1% ao mês por 3 meses
    const expected = (1.01 ** 3 - 1) * 100
    expect(computeIpca12m(monthly)).toBeCloseTo(expected, 6)
    expect(computeIpca12m(monthly)).toBeGreaterThan(3) // > soma simples (3%)
  })

  it('lida com meses de deflação (variação negativa)', () => {
    const monthly = [2, -1, 2, -1]
    const expected = (1.02 * 0.99 * 1.02 * 0.99 - 1) * 100
    expect(computeIpca12m(monthly)).toBeCloseTo(expected, 6)
  })
})

describe('computeSelicReal', () => {
  it('usa Fisher, não subtração simples', () => {
    const real = computeSelicReal(15, 4.3)
    const naiveSubtraction = 15 - 4.3
    expect(real).not.toBeCloseTo(naiveSubtraction, 1)
    expect(real).toBeCloseTo(((1.15 / 1.043 - 1) * 100), 6)
  })

  it('não quebra com inflação zero', () => {
    expect(computeSelicReal(10, 0)).toBeCloseTo(10, 6)
  })
})

describe('computeMonthsCovered', () => {
  it('calcula meses de cobertura normalmente', () => {
    expect(computeMonthsCovered(670, 230)).toBeCloseTo(670 / 230, 6)
  })

  it('retorna Infinity (não NaN) quando a despesa média é zero ou negativa', () => {
    expect(computeMonthsCovered(670, 0)).toBe(Infinity)
    expect(computeMonthsCovered(670, -10)).toBe(Infinity)
  })
})

describe('findLastRateChange', () => {
  it('encontra a última mudança varrendo de trás para frente', () => {
    const series = [
      { date: '2026-09-01', value: 14.0 },
      { date: '2026-10-01', value: 13.75 },
      { date: '2026-11-01', value: 13.75 },
      { date: '2026-12-01', value: 13.75 },
    ]
    expect(findLastRateChange(series)).toEqual({ date: '2026-10-01', before: 14.0, after: 13.75 })
  })

  it('retorna null quando a série é constante ou tem menos de 2 pontos', () => {
    expect(findLastRateChange([{ date: '2026-12-01', value: 13.75 }])).toBeNull()
    expect(
      findLastRateChange([
        { date: '2026-11-01', value: 13.75 },
        { date: '2026-12-01', value: 13.75 },
      ]),
    ).toBeNull()
  })
})

describe('resolveMeetingOutcome', () => {
  // Série diária da meta Selic em torno de duas reuniões: a de 16/09 cortou
  // (vigente a partir de 17/09) e a de 09/12 manteve.
  const series = [
    { date: '2026-09-15', value: 14.0 },
    { date: '2026-09-16', value: 14.0 },
    { date: '2026-09-17', value: 13.75 },
    { date: '2026-12-09', value: 13.75 },
    { date: '2026-12-10', value: 13.75 },
  ]

  it('lê o corte usando o dia seguinte ao último dia da reunião', () => {
    expect(resolveMeetingOutcome(series, '2026-09-16')).toEqual({
      meetingDate: '2026-09-16',
      rateBefore: 14.0,
      rateAfter: 13.75,
    })
  })

  it('identifica manutenção, caso invisível para findLastRateChange', () => {
    expect(resolveMeetingOutcome(series, '2026-12-09')).toEqual({
      meetingDate: '2026-12-09',
      rateBefore: 13.75,
      rateAfter: 13.75,
    })
    // a varredura por mudança de valor ainda aponta para setembro
    expect(findLastRateChange(series)?.date).toBe('2026-09-17')
  })

  it('retorna null quando a série não cobre os dois lados da reunião', () => {
    expect(resolveMeetingOutcome(series, '2026-12-10')).toBeNull()
    expect(resolveMeetingOutcome(series, '2026-09-01')).toBeNull()
  })
})

describe('valueAsOf', () => {
  const series = [
    { date: '2026-09-17', value: 13.75 },
    { date: '2026-10-01', value: 13.75 },
    { date: '2026-11-03', value: 13.5 },
  ]

  it('devolve o valor que estava valendo na data, não o mais próximo', () => {
    expect(valueAsOf(series, '2026-10-31')).toBe(13.75)
    expect(valueAsOf(series, '2026-11-03')).toBe(13.5)
    expect(valueAsOf(series, '2027-01-01')).toBe(13.5)
  })

  it('devolve null quando a série começa depois da data pedida', () => {
    expect(valueAsOf(series, '2026-01-01')).toBeNull()
    expect(valueAsOf([], '2026-10-01')).toBeNull()
  })
})

describe('computeEttjSlopeBps', () => {
  it('calcula a diferença entre o vértice mais longo e o mais curto, em bps', () => {
    const slope = computeEttjSlopeBps([
      { vertexMonths: 12, rate: 13.0 },
      { vertexMonths: 3, rate: 14.0 },
      { vertexMonths: 120, rate: 12.5 },
    ])
    expect(slope).toBeCloseTo((12.5 - 14.0) * 100, 6)
  })

  it('retorna 0 em vez de lançar com menos de 2 vértices', () => {
    expect(computeEttjSlopeBps([])).toBe(0)
    expect(computeEttjSlopeBps([{ vertexMonths: 3, rate: 10 }])).toBe(0)
  })
})
