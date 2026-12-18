import type { VercelRequest, VercelResponse } from '@vercel/node'
import { parseAnbimaEttjCsv } from '../src/services/macro/parsers/anbimaEttj.ts'

// Proxy server-to-server para a estimação diária da ETTJ da ANBIMA — o site
// não libera CORS para fetch direto do browser, mas um servidor não tem essa
// restrição (CORS é uma regra do navegador, não da API).
const ANBIMA_ETTJ_URL = 'https://www.anbima.com.br/informacoes/est-termo/CZ-down.asp'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const upstream = await fetch(ANBIMA_ETTJ_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!upstream.ok) throw new Error(`ANBIMA respondeu ${upstream.status}`)
    const csvText = await upstream.text()
    const parsed = parseAnbimaEttjCsv(csvText)

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=900')
    res.status(200).json(parsed)
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Falha ao buscar ETTJ da ANBIMA.' })
  }
}
