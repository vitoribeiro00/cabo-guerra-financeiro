import { describe, expect, it } from 'vitest'
import { normalizeAtas, parseAtaMeetingNumber, parseAtaReferenceDate } from '@/services/macro/parsers/bcbAtasCopom'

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

describe('normalizeAtas', () => {
  it('converte a resposta do BCB em reuniões ordenadas da mais recente para a mais antiga', () => {
    const meetings = normalizeAtas({
      conteudo: [
        { DataReferencia: '2026-11-04T03:00:00Z', Titulo: '282ª Reunião - 3-4 novembro, 2026', LinkPagina: '/publicacoes/atascopom/04112026' },
        { DataReferencia: '2026-12-09T03:00:00Z', Titulo: '283ª Reunião - 8-9 dezembro, 2026', LinkPagina: '/publicacoes/atascopom/09122026' },
      ],
    })
    expect(meetings.map((m) => m.date)).toEqual(['2026-12-09', '2026-11-04'])
    expect(meetings[0].number).toBe(283)
    expect(meetings[0].minutesUrl).toBe('https://www.bcb.gov.br/publicacoes/atascopom/09122026')
  })

  it('descarta itens sem data utilizável e aguenta resposta vazia, em vez de quebrar o card', () => {
    expect(normalizeAtas({ conteudo: [{ Titulo: 'sem data' }] })).toEqual([])
    expect(normalizeAtas({})).toEqual([])
  })

  it('deixa minutesUrl nulo quando o BCB não informa a página da ata', () => {
    const [meeting] = normalizeAtas({ conteudo: [{ DataReferencia: '2026-12-09T03:00:00Z', Titulo: '283ª Reunião' }] })
    expect(meeting.minutesUrl).toBeNull()
  })
})
