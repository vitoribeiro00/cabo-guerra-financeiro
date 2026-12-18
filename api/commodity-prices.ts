import type { VercelRequest, VercelResponse } from '@vercel/node'
import { parseYahooChartResponse, YAHOO_COMMODITY_TICKERS, type YahooChartResponse } from '../src/services/macro/parsers/yahooCommodity.ts'

// Endpoint não-documentado do Yahoo Finance — sem chave, mas instável/fora
// dos termos de uso para automação (decisão explícita do usuário de usar
// mesmo assim). Qualquer ticker que falhar fica de fora da resposta; o
// cliente completa com o mock para as commodities ausentes.
async function fetchQuote(ticker: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=3mo`
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!response.ok) throw new Error(`Yahoo Finance respondeu ${response.status} para ${ticker}`)
  const json = (await response.json()) as YahooChartResponse
  return parseYahooChartResponse(json)
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const results = await Promise.allSettled(
    YAHOO_COMMODITY_TICKERS.map(async (config) => {
      const quote = await fetchQuote(config.ticker)
      return { commodity: config.commodity, price: quote.price / config.divisor, changePct30d: quote.changePct30d }
    }),
  )

  const items = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))

  if (items.length === 0) {
    res.status(502).json({ error: 'Nenhuma cotação de commodity pôde ser obtida do Yahoo Finance.' })
    return
  }

  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=300')
  res.status(200).json({ asOf: new Date().toISOString().slice(0, 10), items })
}
