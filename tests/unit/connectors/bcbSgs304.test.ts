import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchBcbSgsSeries, fetchBcbSgsSeriesRange } from '@/services/macro/connectors/bcbSgs'
import { resetHttpCache } from '@/services/macro/httpCache'

function serie(pontos: [string, string][]) {
  return new Response(JSON.stringify(pontos.map(([data, valor]) => ({ data, valor }))), { status: 200 })
}

const NOT_MODIFIED = () => new Response(null, { status: 304 })

beforeEach(() => {
  resetHttpCache()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('304 do CDN do BCB', () => {
  it('ultimos/{n}: refaz com um ponto a mais e devolve exatamente n pontos', async () => {
    const fetchSpy = vi.fn(async (url: string | URL) =>
      String(url).includes('/ultimos/12')
        ? NOT_MODIFIED()
        : serie([
            ['01/10/2026', '1'],
            ['01/11/2026', '2'],
            ['01/12/2026', '3'],
          ]),
    )
    vi.stubGlobal('fetch', fetchSpy)

    const data = await fetchBcbSgsSeries(13621, 12)

    expect(String(fetchSpy.mock.calls[1][0])).toContain('/ultimos/13')
    expect(data).toHaveLength(3)
  })

  it('intervalo: refaz com um dia a mais no início', async () => {
    const fetchSpy = vi.fn(async (url: string | URL) =>
      String(url).includes('dataInicial=22%2F10%2F2025') || String(url).includes('dataInicial=22/10/2025')
        ? NOT_MODIFIED()
        : serie([['01/11/2026', '13,75']]),
    )
    vi.stubGlobal('fetch', fetchSpy)

    const data = await fetchBcbSgsSeriesRange(20783, '2025-10-22', '2026-12-22')

    expect(decodeURIComponent(String(fetchSpy.mock.calls[1][0]))).toContain('dataInicial=21/10/2025')
    expect(data).toEqual([{ date: '2026-11-01', value: 13.75 }])
  })

  it('não insiste quando o n já está no teto que a API aceita', async () => {
    const fetchSpy = vi.fn(async () => NOT_MODIFIED())
    vi.stubGlobal('fetch', fetchSpy)

    await expect(fetchBcbSgsSeries(433, 20)).rejects.toThrow()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })
})
