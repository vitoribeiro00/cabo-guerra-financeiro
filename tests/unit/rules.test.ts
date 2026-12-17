import { describe, expect, it } from 'vitest'
import {
  evaluateBands,
  evaluateCapitalFlightSignal,
  evaluateEttjSlope,
  evaluateFixedIncomeAttractiveness,
  evaluateIpca12m,
  evaluateLiquidityCushion,
  worstAlertLevel,
  type ThresholdBand,
} from '@/services/macro/rules'

describe('evaluateBands', () => {
  const bands: ThresholdBand[] = [
    { level: 'red', label: 'baixo', max: 10 },
    { level: 'amber', label: 'médio', min: 10, max: 20 },
    { level: 'green', label: 'alto', min: 20 },
  ]

  it('respeita min inclusivo / max exclusivo nas fronteiras exatas', () => {
    expect(evaluateBands(9.999, bands).level).toBe('red')
    expect(evaluateBands(10, bands).level).toBe('amber')
    expect(evaluateBands(19.999, bands).level).toBe('amber')
    expect(evaluateBands(20, bands).level).toBe('green')
  })
})

describe('evaluateLiquidityCushion', () => {
  it('marca red abaixo de 3 meses, amber entre 3-6, green a partir de 6', () => {
    expect(evaluateLiquidityCushion(0).level).toBe('red')
    expect(evaluateLiquidityCushion(2.99).level).toBe('red')
    expect(evaluateLiquidityCushion(3).level).toBe('amber')
    expect(evaluateLiquidityCushion(5.999).level).toBe('amber')
    expect(evaluateLiquidityCushion(6).level).toBe('green')
    expect(evaluateLiquidityCushion(100).level).toBe('green')
  })
})

describe('evaluateIpca12m', () => {
  it('fica green perto do centro, amber perto da borda, red fora da banda', () => {
    expect(evaluateIpca12m(3.0).level).toBe('green')
    expect(evaluateIpca12m(3.9).level).toBe('green')
    expect(evaluateIpca12m(4.0).level).toBe('green')
    expect(evaluateIpca12m(4.1).level).toBe('amber')
    expect(evaluateIpca12m(4.5).level).toBe('amber')
    expect(evaluateIpca12m(4.6).level).toBe('red')
    expect(evaluateIpca12m(-1).level).toBe('red')
  })
})

describe('evaluateEttjSlope', () => {
  it('classifica curva normal/achatada/invertida e não lança com 1 vértice', () => {
    expect(evaluateEttjSlope([{ vertexMonths: 3, rate: 10 }, { vertexMonths: 120, rate: 12 }]).level).toBe('green')
    expect(evaluateEttjSlope([{ vertexMonths: 3, rate: 10 }, { vertexMonths: 120, rate: 10.2 }]).level).toBe('amber')
    expect(evaluateEttjSlope([{ vertexMonths: 3, rate: 12 }, { vertexMonths: 120, rate: 10 }]).level).toBe('red')
    expect(() => evaluateEttjSlope([{ vertexMonths: 3, rate: 10 }])).not.toThrow()
    expect(evaluateEttjSlope([{ vertexMonths: 3, rate: 10 }]).level).toBe('amber')
  })
})

describe('worstAlertLevel', () => {
  it('prioriza red > amber > green e retorna green para array vazio', () => {
    expect(worstAlertLevel([])).toBe('green')
    expect(worstAlertLevel(['green', 'amber'])).toBe('amber')
    expect(worstAlertLevel(['green', 'amber', 'red'])).toBe('red')
  })
})

describe('evaluateFixedIncomeAttractiveness', () => {
  it('nunca retorna red — é um trade-off, não uma crise', () => {
    expect(evaluateFixedIncomeAttractiveness(-2).level).toBe('green')
    expect(evaluateFixedIncomeAttractiveness(1.99).level).toBe('green')
    expect(evaluateFixedIncomeAttractiveness(2).level).toBe('amber')
    expect(evaluateFixedIncomeAttractiveness(5.99).level).toBe('amber')
    expect(evaluateFixedIncomeAttractiveness(6).level).toBe('amber')
    expect(evaluateFixedIncomeAttractiveness(15).level).toBe('amber')
  })
})

describe('evaluateCapitalFlightSignal', () => {
  it('distingue fuga real, hedge interno e ausência de pressão', () => {
    expect(evaluateCapitalFlightSignal(5, -2, -3000).level).toBe('red')
    expect(evaluateCapitalFlightSignal(5, -2, -500).level).toBe('amber')
    expect(evaluateCapitalFlightSignal(1, 2, 100).level).toBe('green')
  })
})
