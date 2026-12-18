import type { VercelRequest, VercelResponse } from '@vercel/node'
import * as XLSX from 'xlsx'
import { extractDpfComposition, monthLabelToIso } from '../src/services/macro/parsers/tesouroDpfXlsx.ts'

// Arquivo público do Tesouro Transparente — não tem API de dados estruturados
// (o CKAN desse domínio não expõe `datastore_search`), só o XLSX para
// download. Baixado e parseado aqui no servidor; o pacote `xlsx` processa só
// este arquivo fixo e confiável do governo, não upload de terceiros.
const DPF_STOCK_XLSX_URL =
  'https://www.tesourotransparente.gov.br/ckan/dataset/0998f610-bc25-4ce3-b32c-a873447500c2/resource/0402cb77-5e4c-4414-966f-0e87d802a29a/download/estoque-da-divida-publica-federal.xlsx'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const upstream = await fetch(DPF_STOCK_XLSX_URL)
    if (!upstream.ok) throw new Error(`Tesouro Transparente respondeu ${upstream.status}`)
    const buffer = Buffer.from(await upstream.arrayBuffer())

    const workbook = XLSX.read(buffer, { type: 'buffer' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1, raw: true })

    const parsed = extractDpfComposition(rows)

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=1800')
    res.status(200).json({
      asOf: monthLabelToIso(parsed.asOfLabel),
      totalStockBRLbi: parsed.totalStockBRLbi,
      slices: parsed.slices,
    })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Falha ao processar o XLSX do Tesouro.' })
  }
}
