import { fetchJson } from '../httpClient'
import type { DpfIndexer } from '../types'

const CKAN_BASE = 'https://www.tesourotransparente.gov.br/ckan/api/3/action/datastore_search'

// ID do recurso CKAN "Composição da Dívida Pública Federal por indexador" no
// Tesouro Transparente. Datasets do CKAN são republicados periodicamente e o
// resource_id pode mudar — verificar antes de confiar em produção. Qualquer
// falha (id desatualizado, shape inesperado, CORS) cai no fallback mockado
// em repository.ts, então um ID defasado não quebra a UI.
const DPF_COMPOSITION_RESOURCE_ID = '3f5bbb33-569e-4c3e-9cf4-d6a9e5b0e7e5'

interface CkanDatastoreSearchResponse {
  success: boolean
  result?: {
    records: Record<string, unknown>[]
  }
}

async function ckanDatastoreSearch(resourceId: string, limit: number, signal?: AbortSignal) {
  const params = new URLSearchParams({ resource_id: resourceId, limit: String(limit) })
  const response = await fetchJson<CkanDatastoreSearchResponse>(`${CKAN_BASE}?${params.toString()}`, { signal })
  if (!response.success || !response.result) {
    throw new Error('CKAN datastore_search retornou success=false ou sem result.')
  }
  return response.result.records
}

export interface DpfCompositionRawSlice {
  indexer: DpfIndexer
  shareOfTotalPct: number
}

const INDEXER_FIELD_MAP: Record<string, DpfIndexer> = {
  prefixado: 'Prefixado',
  selic: 'Selic',
  flutuante: 'Selic',
  ipca: 'IPCA',
  indice_de_precos: 'IPCA',
  cambio: 'Câmbio',
  outros: 'Outros',
}

function normalizeIndexerKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

/**
 * Busca a composição da DPF e normaliza defensivamente — valida o shape de
 * cada registro em vez de fazer cast cego, porque o layout exato das colunas
 * do CKAN pode variar entre republicações do dataset.
 */
export async function fetchDpfCompositionRaw(signal?: AbortSignal): Promise<DpfCompositionRawSlice[]> {
  const records = await ckanDatastoreSearch(DPF_COMPOSITION_RESOURCE_ID, 20, signal)

  const slices: DpfCompositionRawSlice[] = []
  for (const record of records) {
    const indexerRaw = record['indexador'] ?? record['tipo'] ?? record['fator_risco']
    const shareRaw = record['percentual'] ?? record['participacao'] ?? record['pct']
    if (typeof indexerRaw !== 'string' || (typeof shareRaw !== 'number' && typeof shareRaw !== 'string')) continue

    const mapped = INDEXER_FIELD_MAP[normalizeIndexerKey(indexerRaw)]
    if (!mapped) continue

    const shareOfTotalPct = typeof shareRaw === 'number' ? shareRaw : Number(String(shareRaw).replace(',', '.'))
    if (Number.isNaN(shareOfTotalPct)) continue

    slices.push({ indexer: mapped, shareOfTotalPct })
  }

  if (slices.length === 0) {
    throw new Error('Nenhum registro de composição da DPF pôde ser normalizado a partir da resposta do CKAN.')
  }
  return slices
}
