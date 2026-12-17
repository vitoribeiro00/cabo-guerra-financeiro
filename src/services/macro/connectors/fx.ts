import { fetchJson } from '../httpClient'

interface FrankfurterResponse {
  amount: number
  base: string
  date: string
  rates: Record<string, number>
}

/**
 * frankfurter.app (BCE, sem chave, CORS liberado) — atualiza 1x/dia. Serve
 * como complemento ao PTAX diário do BCB para EUR/BRL e CNY/BRL.
 */
export async function fetchFrankfurterLatest(
  base: string,
  symbols: string[],
  signal?: AbortSignal,
): Promise<FrankfurterResponse> {
  const params = new URLSearchParams({ from: base, to: symbols.join(',') })
  const url = `https://api.frankfurter.app/latest?${params.toString()}`
  return fetchJson<FrankfurterResponse>(url, { signal })
}

export interface CrossRatesResult {
  date: string
  eurBrl: number
  cnyBrl: number
  usdBrlCross: number
}

/** A partir de EUR como base, deriva EUR/BRL direto e CNY/BRL, USD/BRL por cross-rate. */
export async function fetchEurBasedCrossRates(signal?: AbortSignal): Promise<CrossRatesResult> {
  const response = await fetchFrankfurterLatest('EUR', ['BRL', 'USD', 'CNY'], signal)
  const { BRL, USD, CNY } = response.rates
  if (!BRL || !USD || !CNY) throw new Error('frankfurter.app não retornou todas as taxas esperadas.')
  return {
    date: response.date,
    eurBrl: BRL,
    cnyBrl: BRL / CNY,
    usdBrlCross: BRL / USD,
  }
}
