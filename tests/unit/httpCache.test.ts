import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cachedFetchJson, resetHttpCache } from '@/services/macro/httpCache'

const URL_A = 'https://api.exemplo/serie/a'
const URL_B = 'https://api.exemplo/serie/b'

function okOnce(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 })
}

beforeEach(() => {
  resetHttpCache()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('cachedFetchJson', () => {
  it('junta chamadas simultâneas numa requisição só — o caso que o cache de valor não pega', async () => {
    const fetchSpy = vi.fn(async () => okOnce([1, 2]))
    vi.stubGlobal('fetch', fetchSpy)

    const [first, second] = await Promise.all([cachedFetchJson(URL_A), cachedFetchJson(URL_A)])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(first).toEqual([1, 2])
    expect(second).toEqual([1, 2])
  })

  it('serve a segunda chamada do cache quando a primeira já terminou', async () => {
    const fetchSpy = vi.fn(async () => okOnce({ valor: 13.75 }))
    vi.stubGlobal('fetch', fetchSpy)

    await cachedFetchJson(URL_A)
    await cachedFetchJson(URL_A)

    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('volta a buscar depois da janela de 60s', async () => {
    const fetchSpy = vi.fn(async () => okOnce({ valor: 13.75 }))
    vi.stubGlobal('fetch', fetchSpy)

    await cachedFetchJson(URL_A)
    vi.setSystemTime(new Date('2026-12-22T12:01:01Z'))
    await cachedFetchJson(URL_A)

    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('não cacheia falha: uma 400 transitória não gruda na URL por 60s', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 400 }))
      .mockResolvedValueOnce(okOnce({ valor: 13.75 }))
    vi.stubGlobal('fetch', fetchSpy)

    await expect(cachedFetchJson(URL_A)).rejects.toThrow()
    await expect(cachedFetchJson(URL_A)).resolves.toEqual({ valor: 13.75 })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('um consumidor que cancela não derruba os outros que compartilham a requisição', async () => {
    // Regressão: a promessa compartilhada herdava o signal do primeiro
    // chamador. No StrictMode o React Query aborta as queries da primeira
    // montagem, e a segunda montagem recebia a promessa já abortada — toda
    // a tela caía para dados demonstrativos.
    const fetchSpy = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      expect(init?.signal?.aborted).toBe(false)
      return okOnce({ valor: 13.75 })
    })
    vi.stubGlobal('fetch', fetchSpy)

    const abortado = new AbortController()
    const primeiro = cachedFetchJson(URL_A, { signal: abortado.signal })
    abortado.abort()
    const segundo = cachedFetchJson(URL_A)

    await expect(primeiro).resolves.toEqual({ valor: 13.75 })
    await expect(segundo).resolves.toEqual({ valor: 13.75 })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('não mistura URLs diferentes', async () => {
    const fetchSpy = vi.fn(async (url: string | URL) => okOnce({ url: String(url) }))
    vi.stubGlobal('fetch', fetchSpy)

    const [a, b] = await Promise.all([cachedFetchJson(URL_A), cachedFetchJson(URL_B)])

    expect(fetchSpy).toHaveBeenCalledTimes(2)
    expect(a).toEqual({ url: URL_A })
    expect(b).toEqual({ url: URL_B })
  })
})
