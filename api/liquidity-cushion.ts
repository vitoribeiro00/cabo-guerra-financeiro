import type { VercelRequest, VercelResponse } from '@vercel/node'
import { unzipSync } from 'fflate'
import * as XLSX from 'xlsx'
import { extractLiquidityCushion } from '../src/services/macro/parsers/tesouroLiquidityAnnex.ts'

// Sem year/month na URL, o Tesouro Transparente redireciona (302) para a
// publicação mais recente do RMD — não há API estruturada para a Reserva de
// Liquidez, só o anexo em planilha que acompanha cada relatório mensal.
const RMD_INDEX_URL = 'https://www.tesourotransparente.gov.br/publicacoes/relatorio-mensal-da-divida-rmd'
const RMD_LIQUIDITY_SHEET = '6.1'

/** O href do anexo muda a cada mês (id opaco); localizado pelo texto do link ("Anexo RMD_<mês>.zip"), não por posição. */
function findAnnexZipUrl(html: string): string {
  const match = html.match(/<a[^>]*href="([^"]*publicacao-anexo\/\d+)"[^>]*>\s*Anexo RMD[^<]*\.zip\s*<\/a>/i)
  if (!match) throw new Error('Link do anexo ZIP do RMD não encontrado na página do Tesouro Transparente.')
  return match[1]
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const indexPage = await fetch(RMD_INDEX_URL)
    if (!indexPage.ok) throw new Error(`Índice do RMD respondeu ${indexPage.status}`)
    const zipUrl = findAnnexZipUrl(await indexPage.text())

    const zipResponse = await fetch(zipUrl)
    if (!zipResponse.ok) throw new Error(`Anexo do RMD respondeu ${zipResponse.status}`)
    const files = unzipSync(new Uint8Array(await zipResponse.arrayBuffer()))
    const xlsxName = Object.keys(files).find((name) => name.toLowerCase().endsWith('.xlsx'))
    if (!xlsxName) throw new Error('Nenhum XLSX encontrado dentro do anexo ZIP do RMD.')

    const workbook = XLSX.read(files[xlsxName], { type: 'array', cellDates: true })
    const sheet = workbook.Sheets[RMD_LIQUIDITY_SHEET]
    if (!sheet) throw new Error(`Aba "${RMD_LIQUIDITY_SHEET}" (Reserva de Liquidez) não encontrada no anexo do RMD.`)
    const rows = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(sheet, { header: 1, raw: true })

    const parsed = extractLiquidityCushion(rows)

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=1800')
    res.status(200).json(parsed)
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Falha ao processar o anexo do RMD.' })
  }
}
