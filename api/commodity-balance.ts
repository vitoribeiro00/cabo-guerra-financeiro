import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  buildCommodityBalancePoint,
  COMMODITY_BALANCE_SOURCES,
  type CommodityBalanceSourceResult,
} from '../src/services/macro/parsers/commodityBalanceSources.ts'
import { sumComexStatExportsKg, type ComexStatResponse } from '../src/services/macro/parsers/comexStat.ts'
import { sumSidraTonnes, type SidraRow } from '../src/services/macro/parsers/ibgeSidra.ts'

const SIDRA_TABLE = 6588 // LSPA — Levantamento Sistemático da Produção Agrícola (IBGE), sem chave, CORS liberado
const COMEX_STAT_URL = 'https://api-comexstat.mdic.gov.br/general'

async function fetchIbgeRows(): Promise<SidraRow[]> {
  const codes = COMMODITY_BALANCE_SOURCES.flatMap((c) => c.ibgeVariableCodes ?? [])
  if (codes.length === 0) return []
  const url = `https://apisidra.ibge.gov.br/values/t/${SIDRA_TABLE}/n1/all/v/35/p/last%201/c48/${codes.join(',')}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`IBGE-SIDRA respondeu ${response.status}`)
  const rows = (await response.json()) as SidraRow[]
  return rows.slice(1) // primeira linha é o cabeçalho de nomes de coluna
}

async function fetchComexStatExports(): Promise<ComexStatResponse> {
  const allNcm = COMMODITY_BALANCE_SOURCES.flatMap((c) => c.comexNcmCodes)
  const currentYear = new Date().getFullYear()
  const response = await fetch(COMEX_STAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      flow: 'export',
      monthDetail: false,
      period: { from: `${currentYear - 1}-01`, to: `${currentYear - 1}-12` },
      filters: [{ filter: 'ncm', values: allNcm }],
      details: ['ncm'],
      metrics: ['metricKG'],
    }),
  })
  if (!response.ok) throw new Error(`Comex Stat respondeu ${response.status}`)
  return (await response.json()) as ComexStatResponse
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const [ibgeResult, comexResult] = await Promise.allSettled([fetchIbgeRows(), fetchComexStatExports()])
  const ibgeRows = ibgeResult.status === 'fulfilled' ? ibgeResult.value : null
  const comexResponse = comexResult.status === 'fulfilled' ? comexResult.value : null

  const items = COMMODITY_BALANCE_SOURCES.map((config) => {
    let productionTonnes: number | null = null
    if (config.ibgeVariableCodes && ibgeRows) {
      try {
        productionTonnes = sumSidraTonnes(
          ibgeRows,
          config.ibgeVariableCodes.map(String),
        )
      } catch {
        productionTonnes = null
      }
    }

    let exportsTonnes: number | null = null
    if (comexResponse) {
      try {
        exportsTonnes = sumComexStatExportsKg(comexResponse, config.comexNcmCodes) / 1000
      } catch {
        exportsTonnes = null
      }
    }

    const result: CommodityBalanceSourceResult = { productionTonnes, exportsTonnes }
    return buildCommodityBalancePoint(config, result)
  })

  const anyLive = items.some((item) => item.anyLive)
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=1800')
  res.status(200).json({
    asOf: new Date().toISOString().slice(0, 10),
    anyLive,
    items: items.map((item) => item.point),
  })
}
