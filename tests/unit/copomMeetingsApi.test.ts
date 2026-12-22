import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from '../../api/copom-meetings.ts'

interface FakeRes {
  statusCode?: number
  body?: unknown
  headers: Record<string, string>
}

function fakeRes() {
  const res: FakeRes = { headers: {} }
  const api = {
    setHeader: (name: string, value: string) => {
      res.headers[name] = value
    },
    status: (code: number) => {
      res.statusCode = code
      return api
    },
    json: (body: unknown) => {
      res.body = body
      return api
    },
  }
  return { res, api }
}

const ATAS_FIXTURE = {
  conteudo: [
    { DataReferencia: '2026-12-09T03:00:00Z', Titulo: '283ª Reunião - 8-9 dezembro, 2026', LinkPagina: '/publicacoes/atascopom/09122026' },
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api/copom-meetings', () => {
  it('devolve as reuniões normalizadas e deixa a resposta cacheável na borda', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(ATAS_FIXTURE), { status: 200 })))
    const { res, api } = fakeRes()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await handler({ query: {} } as any, api as any)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ meetings: [expect.objectContaining({ date: '2026-12-09', number: 283 })] })
    expect(res.headers['Cache-Control']).toContain('s-maxage')
  })

  it('limita quantidade a 20 — o teto do endpoint do BCB', async () => {
    const fetchSpy = vi.fn(async (_url: string | URL) => new Response(JSON.stringify(ATAS_FIXTURE), { status: 200 }))
    vi.stubGlobal('fetch', fetchSpy)
    const { api } = fakeRes()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await handler({ query: { quantidade: '500' } } as any, api as any)

    expect(String(fetchSpy.mock.calls[0][0])).toContain('quantidade=20')
  })

  it('responde 502 quando o BCB falha, em vez de vazar o erro cru', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })))
    const { res, api } = fakeRes()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await handler({ query: {} } as any, api as any)

    expect(res.statusCode).toBe(502)
    expect(res.body).toEqual({ error: 'BCB respondeu 503' })
  })
})
