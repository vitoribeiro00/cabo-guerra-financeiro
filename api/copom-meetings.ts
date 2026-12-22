import type { VercelRequest, VercelResponse } from '@vercel/node'
import { normalizeAtas, type BcbAtasResponse } from '../src/services/macro/parsers/bcbAtasCopom.ts'

// Proxy server-to-server para a lista de atas do Copom. A API até reflete o
// Origin em Access-Control-Allow-Origin, mas o CDN do BCB *cacheia esse
// header* e passa a servi-lo a todo mundo: basta uma requisição de outra
// origem (localhost, por exemplo) para a produção ser bloqueada por CORS
// nos minutos seguintes. Servidor não passa por CORS, então o proxy remove
// a dependência de qual origem chegou primeiro.
const BCB_ATAS_URL = 'https://www.bcb.gov.br/api/servico/sitebcb/atascopom/ultimas'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const count = Math.min(Number(req.query.quantidade) || 8, 20)
  try {
    const params = new URLSearchParams({ quantidade: String(count), filtro: '' })
    const upstream = await fetch(`${BCB_ATAS_URL}?${params.toString()}`)
    if (!upstream.ok) throw new Error(`BCB respondeu ${upstream.status}`)
    const raw = (await upstream.json()) as BcbAtasResponse

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=1800')
    res.status(200).json({ meetings: normalizeAtas(raw) })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Falha ao buscar atas do Copom.' })
  }
}
