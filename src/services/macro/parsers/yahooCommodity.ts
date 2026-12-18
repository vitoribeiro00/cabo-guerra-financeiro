import type { CommodityId } from '../types.ts'

export interface YahooChartResult {
  meta: { currency?: string; regularMarketPrice?: number }
  timestamp?: number[]
  indicators: { quote: { close?: (number | null)[] }[] }
}

export interface YahooChartResponse {
  chart: { result: YahooChartResult[] | null }
}

export interface ParsedYahooQuote {
  price: number
  changePct30d: number
}

/**
 * Extrai preço mais recente e variação ~30d a partir da resposta do endpoint
 * não-documentado `query1.finance.yahoo.com/v8/finance/chart/{symbol}`
 * (sem chave, mas instável/não suportado oficialmente — ver `commodityTickers`).
 *
 * O preço usa `meta.regularMarketPrice`, não o último valor da série de
 * fechamentos: para contratos pouco líquidos (ex.: minério de ferro) a série
 * de `close` do gráfico pode ficar presa num contrato antigo/com buracos,
 * bem defasada do preço de mercado real — `regularMarketPrice` reflete o
 * último negócio de verdade. A série de fechamentos ainda serve para achar a
 * referência de ~30 pregões atrás e calcular a variação.
 */
export function parseYahooChartResponse(response: YahooChartResponse): ParsedYahooQuote {
  const result = response.chart.result?.[0]
  if (!result) throw new Error('Yahoo Finance não retornou resultado para este símbolo.')

  const price = result.meta.regularMarketPrice
  if (price == null) throw new Error('Yahoo Finance não retornou regularMarketPrice para este símbolo.')

  const closes = (result.indicators.quote[0]?.close ?? []).filter((v): v is number => v != null)
  const refIndex = Math.max(0, closes.length - 1 - 21) // ~21 pregões/mês
  const ref = closes[refIndex]
  const changePct30d = ref ? ((price - ref) / ref) * 100 : 0

  return { price, changePct30d }
}

export interface CommodityTickerConfig {
  commodity: CommodityId
  ticker: string
  /** Contratos futuros de grãos/soft commodities cotam em USX (centavos) — precisa dividir por 100. */
  divisor: number
}

export const YAHOO_COMMODITY_TICKERS: CommodityTickerConfig[] = [
  { commodity: 'brent', ticker: 'BZ=F', divisor: 1 },
  { commodity: 'iron_ore', ticker: 'TIO=F', divisor: 1 },
  { commodity: 'soybean', ticker: 'ZS=F', divisor: 100 },
  { commodity: 'corn', ticker: 'ZC=F', divisor: 100 },
  { commodity: 'coffee', ticker: 'KC=F', divisor: 100 },
  { commodity: 'sugar', ticker: 'SB=F', divisor: 100 },
  // 'pulp' fica de fora: nenhum ticker público/gratuito encontrado — sempre mock.
]
