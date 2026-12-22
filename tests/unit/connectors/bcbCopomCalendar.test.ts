import { describe, expect, it } from 'vitest'
import { parseAtaMeetingNumber, parseAtaReferenceDate } from '@/services/macro/connectors/bcbCopomCalendar'

describe('parseAtaReferenceDate', () => {
  it('usa a data local do carimbo do BCB sem converter fuso', () => {
    // 03:00Z é meia-noite de Brasília: `new Date()` devolveria 08/12 em UTC-3.
    expect(parseAtaReferenceDate('2026-12-09T03:00:00Z')).toBe('2026-12-09')
  })

  it('retorna null em formato inesperado, em vez de uma data inválida', () => {
    expect(parseAtaReferenceDate('dezembro/2026')).toBeNull()
    expect(parseAtaReferenceDate('')).toBeNull()
  })
})

describe('parseAtaMeetingNumber', () => {
  it('extrai o número da reunião do título publicado', () => {
    expect(parseAtaMeetingNumber('283ª Reunião - 8-9 dezembro, 2026')).toBe(283)
    expect(parseAtaMeetingNumber('  99ª Reunião - 1-2 janeiro, 2020')).toBe(99)
  })

  it('retorna null quando o título muda de formato', () => {
    expect(parseAtaMeetingNumber('Reunião extraordinária')).toBeNull()
  })
})
