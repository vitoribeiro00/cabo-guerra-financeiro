import { describe, expect, it } from 'vitest'
import {
  formatCompactBRLbi,
  formatDateShort,
  formatDeltaBps,
  formatMonthYear,
  formatPercent,
} from '@/services/macro/formatters'

describe('formatDateShort / formatMonthYear', () => {
  it('faz o parsing manual da data ISO, sem sofrer o bug de fuso horário de `new Date(iso)`', () => {
    // new Date('2026-12-17') é UTC-meia-noite e pode virar 16/12 em fusos negativos
    // se formatado com Intl.DateTimeFormat local — por isso o parsing é manual.
    expect(formatDateShort('2026-12-17')).toBe('17/12/2026')
    expect(formatDateShort('2026-01-05')).toBe('05/01/2026')
    expect(formatMonthYear('2026-12-17')).toBe('dez/2026')
    expect(formatMonthYear('2026-01-05')).toBe('jan/2026')
  })
})

describe('formatPercent', () => {
  it('formata em pt-BR com vírgula decimal', () => {
    expect(formatPercent(13.8, 1)).toBe('13,8%')
    expect(formatPercent(-0.34, 2)).toBe('-0,34%')
    expect(formatPercent(0, 1)).toBe('0,0%')
  })
})

describe('formatCompactBRLbi', () => {
  it('usa bi abaixo de 1000 e tri a partir de 1000', () => {
    expect(formatCompactBRLbi(820)).toBe('R$ 820,0 bi')
    expect(formatCompactBRLbi(8200)).toBe('R$ 8,20 tri')
  })
})

describe('formatDeltaBps', () => {
  it('prefixa com sinal explícito', () => {
    expect(formatDeltaBps(45)).toBe('+45 bps')
    expect(formatDeltaBps(-25)).toBe('-25 bps')
    expect(formatDeltaBps(0)).toBe('±0 bps')
  })
})
