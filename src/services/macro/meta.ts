import type { SourceMeta } from './types.ts'

type MetaInput<T> = Omit<T, 'source' | 'fetchedAt'>

/** Carimba um resultado como vindo de fonte ao vivo, no instante da chamada. */
export function withLiveMeta<T extends SourceMeta>(partial: MetaInput<T>): T {
  return { ...partial, source: 'live', fetchedAt: new Date().toISOString() } as T
}

/** Carimba um resultado como fallback/mock, no instante da chamada. */
export function withFallbackMeta<T extends SourceMeta>(partial: MetaInput<T>): T {
  return { ...partial, source: 'fallback', fetchedAt: new Date().toISOString() } as T
}
