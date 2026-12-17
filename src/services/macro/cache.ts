interface CacheEntry<T> {
  value: T
  expiresAt: number
}

/** Cache TTL leve e independente de React — evita flapping live↔fallback em falhas transitórias. */
export class TtlCache<T> {
  private store = new Map<string, CacheEntry<T>>()

  get(key: string, now: number = Date.now()): T | undefined {
    const entry = this.store.get(key)
    if (!entry) return undefined
    if (entry.expiresAt <= now) {
      this.store.delete(key)
      return undefined
    }
    return entry.value
  }

  set(key: string, value: T, ttlMs: number, now: number = Date.now()): void {
    this.store.set(key, { value, expiresAt: now + ttlMs })
  }

  clear(): void {
    this.store.clear()
  }
}

/** Envolve `fn` com cache TTL por `key`; chamadas repetidas dentro da janela retornam o valor cacheado sem reexecutar `fn`. */
export function withTtlCache<T>(
  cache: TtlCache<T>,
  key: string,
  ttlMs: number,
  fn: () => Promise<T>,
): () => Promise<T> {
  return async () => {
    const cached = cache.get(key)
    if (cached !== undefined) return cached
    const value = await fn()
    cache.set(key, value, ttlMs)
    return value
  }
}
