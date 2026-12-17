import { describe, expect, it } from 'vitest'
import {
  computeEttjSlopeBps,
  computeExportCoverage,
  computeIpca12m,
  computeMonthsCovered,
  computeSelicReal,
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
