import { cachedFetchJson } from '../httpCache.ts'

interface BrapiQuoteResult {
  symbol: string
  regularMarketPrice: number
  regularMarketChangePercent: number
}

interface BrapiQuoteResponse {
  results: BrapiQuoteResult[]
}

export interface IbovespaQuote {
  price: number
  changeDayPct: number
}

/**
 * brapi.dev — cotação pública sem chave, cota gratuita limitada (melhor
 * esforço). Qualquer falha (rede, 401/429, shape inesperado) cai no
 * fallback em repository.ts normalmente.
 */
export async function fetchIbovespaQuote(signal?: AbortSignal): Promise<IbovespaQuote> {
  const url = 'https://brapi.dev/api/quote/%5EBVSP'
  const response = await cachedFetchJson<BrapiQuoteResponse>(url, { signal })
  const result = response.results[0]
  if (!result) throw new Error('brapi.dev não retornou cotação para o Ibovespa.')
  return { price: result.regularMarketPrice, changeDayPct: result.regularMarketChangePercent }
}
