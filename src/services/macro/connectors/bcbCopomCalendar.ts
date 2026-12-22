import { fetchJson } from '../httpClient.ts'

/**
 * Lista de atas publicadas no site do BCB. É a única fonte pública em JSON
 * com as datas das reuniões do Copom — nem o SGS nem a API de Expectativas
 * expõem o calendário (Expectativas usa códigos "R1/2027", sem data). Sem
 * ela, uma reunião de manutenção é invisível: a série 432 não muda e a
 * decisão derivada "pula" para o último corte/alta (ver `getCopomDecision`).
 */
const BCB_ATAS_URL = 'https://www.bcb.gov.br/api/servico/sitebcb/atascopom/ultimas'
const BCB_SITE_ORIGIN = 'https://www.bcb.gov.br'

interface BcbAtaRaw {
  DataReferencia?: string
  Titulo?: string
  LinkPagina?: string
}

interface BcbAtasResponse {
  conteudo?: BcbAtaRaw[]
}

export interface CopomMeeting {
  /** Data do último dia da reunião (dia do anúncio), em ISO. */
  date: string
  /** Número da reunião ("283ª Reunião — 8-9 dezembro, 2026" -> 283), null se o título mudar de formato. */
  number: number | null
  /** Título como publicado pelo BCB, usado direto na UI. */
  title: string
  /** URL absoluta da página da ata no site do BCB, quando informada. */
  minutesUrl: string | null
}

/**
 * "2026-12-09T03:00:00Z" -> "2026-12-09". O BCB carimba meia-noite de
 * Brasília como 03:00Z, então os 10 primeiros caracteres já são a data
 * local correta — `new Date(...)` daria o dia anterior em fusos a oeste.
 */
export function parseAtaReferenceDate(raw: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw)
  return match ? match[1] : null
}

/** "283ª Reunião - 8-9 dezembro, 2026" -> 283 */
export function parseAtaMeetingNumber(title: string): number | null {
  const match = /^(\d+)\s*ª/.exec(title.trim())
  return match ? Number(match[1]) : null
}

function normalizeAtas(raw: BcbAtasResponse): CopomMeeting[] {
  return (raw.conteudo ?? [])
    .map((item) => {
      const date = item.DataReferencia ? parseAtaReferenceDate(item.DataReferencia) : null
      if (!date) return null
      const title = (item.Titulo ?? '').trim()
      return {
        date,
        number: parseAtaMeetingNumber(title),
        title,
        minutesUrl: item.LinkPagina ? `${BCB_SITE_ORIGIN}${item.LinkPagina}` : null,
      }
    })
    .filter((meeting): meeting is CopomMeeting => meeting !== null)
    // A API devolve mais recente primeiro, mas a ordem não é contratual.
    .sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Reuniões já encerradas, da mais recente para a mais antiga. A ata sai ~1
 * semana depois da decisão, então a reunião mais recente aqui pode estar
 * alguns dias atrás do comunicado — aceitável, já que o efeito na Selic já
 * aparece na série 432 e o fallback cobre a janela.
 */
export async function fetchRecentCopomMeetings(count = 8, signal?: AbortSignal): Promise<CopomMeeting[]> {
  const params = new URLSearchParams({ quantidade: String(count), filtro: '' })
  const raw = await fetchJson<BcbAtasResponse>(`${BCB_ATAS_URL}?${params.toString()}`, { signal })
  return normalizeAtas(raw)
}
