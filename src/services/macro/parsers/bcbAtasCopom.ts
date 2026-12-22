/**
 * Parsing da lista de atas publicadas no site do BCB — a única fonte pública
 * em JSON com as datas das reuniões do Copom (nem o SGS nem a API de
 * Expectativas expõem o calendário; Expectativas usa códigos "R1/2027", sem
 * data). Sem ela, uma reunião de manutenção é invisível: a série 432 não
 * muda e a decisão derivada "pula" para o último corte/alta.
 *
 * Mora em `parsers/` e não em `connectors/` porque quem busca é o proxy
 * `api/copom-meetings.ts` — ver lá o motivo de não dar para chamar direto do
 * browser.
 */
const BCB_SITE_ORIGIN = 'https://www.bcb.gov.br'

export interface BcbAtaRaw {
  DataReferencia?: string
  Titulo?: string
  LinkPagina?: string
}

export interface BcbAtasResponse {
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

export function normalizeAtas(raw: BcbAtasResponse): CopomMeeting[] {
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
