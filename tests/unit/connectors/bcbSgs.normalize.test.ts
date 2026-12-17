import { describe, expect, it } from 'vitest'
import { parseBcbDate, parseBcbValue } from '@/services/macro/connectors/bcbSgs'

describe('parseBcbDate', () => {
  it('converte dd/mm/yyyy para yyyy-mm-dd', () => {
    expect(parseBcbDate('17/12/2026')).toBe('2026-12-17')
    expect(parseBcbDate('05/01/2026')).toBe('2026-01-05')
  })
})

describe('parseBcbValue', () => {
  it('converte vírgula decimal para número', () => {
    expect(parseBcbValue('13,75')).toBe(13.75)
    expect(parseBcbValue('-0,34')).toBe(-0.34)
  })

  it('retorna null para string vazia em vez de NaN', () => {
    expect(parseBcbValue('')).toBeNull()
  })
})
