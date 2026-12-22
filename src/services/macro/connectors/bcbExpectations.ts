import { cachedFetchJson } from '../httpCache.ts'

const OLINDA_BASE = 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata'

interface OlindaExpectativaAnual {
  Indicador: string
  Data: string
  DataReferencia: string
  Mediana: number
}

interface OlindaResponse<T> {
  value: T[]
}

function buildExpectativasAnuaisUrl(indicador: 'Selic' | 'IPCA', referenceYear: string): string {
  const filter = `Indicador eq '${indicador}' and DataReferencia eq '${referenceYear}'`
  const params = new URLSearchParams({
    $top: '1',
    $filter: filter,
    $orderby: 'Data desc',
    $format: 'json',
  })
  // URLSearchParams codifica espaço como "+", mas o parser OData da Olinda
  // só aceita "%20" — com "+" ele interpreta mal o "and" do $filter e
  // responde 400 ("Edm.Boolean"/"Edm.String" incompatíveis).
  const query = params.toString().replace(/\+/g, '%20')
  return `${OLINDA_BASE}/ExpectativasMercadoAnuais?${query}`
}

/** Mediana do Focus (anual) para um indicador num ano de referência; `null` se a API não retornar nada. */
export async function fetchFocusAnnualMedian(
  indicador: 'Selic' | 'IPCA',
  referenceYear: string,
  signal?: AbortSignal,
): Promise<number | null> {
  const url = buildExpectativasAnuaisUrl(indicador, referenceYear)
  const response = await cachedFetchJson<OlindaResponse<OlindaExpectativaAnual>>(url, { signal })
  const entry = response.value[0]
  return entry ? entry.Mediana : null
}

export interface FocusRawSnapshot {
  selic: { horizon: string; median: number }[]
  ipca: { horizon: string; median: number }[]
}

/** Projeções Focus para o ano corrente e os dois seguintes, para Selic e IPCA. */
export async function fetchFocusSnapshot(referenceYears: string[], signal?: AbortSignal): Promise<FocusRawSnapshot> {
  const [selicMedians, ipcaMedians] = await Promise.all([
    Promise.all(referenceYears.map((year) => fetchFocusAnnualMedian('Selic', year, signal))),
    Promise.all(referenceYears.map((year) => fetchFocusAnnualMedian('IPCA', year, signal))),
  ])

  const toEstimates = (medians: (number | null)[]) =>
    referenceYears
      .map((year, index) => ({ horizon: year, median: medians[index] }))
      .filter((item): item is { horizon: string; median: number } => item.median !== null)

  const selic = toEstimates(selicMedians)
  const ipca = toEstimates(ipcaMedians)
  if (selic.length === 0 || ipca.length === 0) {
    throw new Error('Focus/Olinda não retornou medianas para nenhum dos anos solicitados.')
  }
  return { selic, ipca }
}
