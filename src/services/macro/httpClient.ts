export class HttpError extends Error {
  readonly status: number
  readonly url: string

  constructor(message: string, status: number, url: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.url = url
  }
}

interface FetchJsonOptions {
  timeoutMs?: number
  retries?: number
  retryDelayMs?: number
  /** AbortSignal externo (ex.: vindo do queryFn do React Query), combinado com o timeout interno. */
  signal?: AbortSignal
  headers?: Record<string, string>
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

/** Fetch JSON com timeout, retry controlado (apenas rede/5xx/429) e combinação de AbortSignal interno+externo. */
export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const { timeoutMs = 8000, retries = 2, retryDelayMs = 500, signal: externalSignal, headers } = options

  let lastError: unknown

  for (let attempt = 0; attempt <= retries; attempt++) {
    const timeoutController = new AbortController()
    const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs)

    const onExternalAbort = () => timeoutController.abort()
    externalSignal?.addEventListener('abort', onExternalAbort)

    try {
      const response = await fetch(url, { signal: timeoutController.signal, headers })
      if (!response.ok) {
        const error = new HttpError(`HTTP ${response.status} em ${url}`, response.status, url)
        if (isRetryableStatus(response.status) && attempt < retries) {
          lastError = error
          await sleep(retryDelayMs * (attempt + 1))
          continue
        }
        throw error
      }
      return (await response.json()) as T
    } catch (error) {
      if (externalSignal?.aborted) throw error
      lastError = error
      if (attempt < retries && !(error instanceof HttpError)) {
        await sleep(retryDelayMs * (attempt + 1))
        continue
      }
      if (error instanceof HttpError) throw error
      throw lastError
    } finally {
      clearTimeout(timeoutId)
      externalSignal?.removeEventListener('abort', onExternalAbort)
    }
  }

  throw lastError
}
