import { TtlCache } from './cache.ts'
import { fetchJson } from './httpClient.ts'

/**
 * Janela de deduplicação. 60s espelha o `staleTime` do React Query: dentro
 * dela a UI já considera o dado fresco, então repetir a chamada de rede não
 * mudaria nada na tela.
 */
const DEDUP_TTL_MS = 60_000

const responseCache = new TtlCache<unknown>()
const inFlight = new Map<string, Promise<unknown>>()

/**
 * Uma carga da página dispara a mesma URL várias vezes: as funções do
 * `repository` chamam umas às outras direto (`getCopomDecision` →
 * `getSelicMetaSeries`, `getSelicReal` → idem), passando por fora da
 * deduplicação do React Query, que só enxerga as chamadas feitas pelos
 * hooks. Medido antes desta camada: 36 requisições ao `api.bcb.gov.br` por
 * carregamento para 15 URLs distintas — a série 432 sozinha ia 6 vezes.
 *
 * Isso não era só desperdício: o BCB responde 503 a rajadas e 304 com corpo
 * vazio para URL repetida, e nos dois casos a série inteira cai para o mock.
 * Deduplicar ataca a causa das duas falhas.
 *
 * São duas camadas, porque uma só não cobre os dois padrões: o mapa de
 * promessas em voo junta as chamadas simultâneas (que o cache de valor não
 * veria, já que nenhuma resolveu ainda) e o cache TTL junta as sequenciais,
 * quando a segunda chamada vem depois da primeira ter terminado.
 *
 * Erro não é cacheado: a promessa sai do mapa no `finally` e só o valor
 * resolvido entra no cache, então uma falha transitória não gruda por 60s.
 */
export function cachedFetchJson<T>(url: string, options: Parameters<typeof fetchJson>[1] = {}): Promise<T> {
  const cached = responseCache.get(url)
  if (cached !== undefined) return Promise.resolve(cached as T)

  const existing = inFlight.get(url)
  if (existing) return existing as Promise<T>

  // O `signal` do chamador fica de fora de propósito: a requisição é
  // compartilhada, e deixar um consumidor cancelá-la derruba todos os
  // outros junto. No StrictMode do dev isso é imediato — React monta,
  // desmonta e remonta, o React Query aborta as queries da primeira
  // montagem, e a segunda montagem receberia a promessa já abortada.
  // Perde-se o cancelamento por consumidor; o timeout interno do
  // `fetchJson` continua limitando a requisição.
  const { signal: _ignoredSignal, ...sharedOptions } = options

  const request = fetchJson<T>(url, sharedOptions)
    .then((value) => {
      responseCache.set(url, value, DEDUP_TTL_MS)
      return value
    })
    .finally(() => {
      inFlight.delete(url)
    })

  inFlight.set(url, request)
  return request
}

/** Só para testes — o app nunca precisa invalidar manualmente. */
export function resetHttpCache(): void {
  responseCache.clear()
  inFlight.clear()
}
