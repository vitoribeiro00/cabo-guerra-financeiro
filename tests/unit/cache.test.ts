import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TtlCache, withTtlCache } from '@/services/macro/cache'

describe('TtlCache', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('expira exatamente no limite do TTL, não antes', () => {
    const cache = new TtlCache<number>()
    const start = Date.now()
    cache.set('k', 42, 1000, start)
    expect(cache.get('k', start + 999)).toBe(42)
    expect(cache.get('k', start + 1000)).toBeUndefined()
  })

  it('sobrescrever a chave reinicia o TTL', () => {
    const cache = new TtlCache<number>()
    const start = Date.now()
    cache.set('k', 1, 1000, start)
    cache.set('k', 2, 1000, start + 500)
    expect(cache.get('k', start + 1400)).toBe(2)
  })
})

describe('withTtlCache', () => {
  it('só chama a função subjacente uma vez dentro da janela do TTL', async () => {
    const cache = new TtlCache<number>()
    const fn = vi.fn().mockResolvedValue(10)
    const cached = withTtlCache(cache, 'key', 60_000, fn)

    await cached()
    await cached()
    await cached()

    expect(fn).toHaveBeenCalledTimes(1)
  })
})
