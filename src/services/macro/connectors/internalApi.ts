import { fetchJson } from '../httpClient.ts'
import type { CopomMeeting } from '../parsers/bcbAtasCopom.ts'
import type { CommodityBalancePoint, DpfCompositionSlice, EttjVertex } from '../types.ts'

export interface EttjApiResponse {
  asOf: string
  vertices: EttjVertex[]
}

export function fetchEttjFromApi(signal?: AbortSignal): Promise<EttjApiResponse> {
  return fetchJson<EttjApiResponse>('/api/ettj', { signal, timeoutMs: 10000 })
}

export interface CommodityPriceApiItem {
  commodity: string
  price: number
  changePct30d: number
}

export interface CommodityPricesApiResponse {
  asOf: string
  items: CommodityPriceApiItem[]
}

export function fetchCommodityPricesFromApi(signal?: AbortSignal): Promise<CommodityPricesApiResponse> {
  return fetchJson<CommodityPricesApiResponse>('/api/commodity-prices', { signal, timeoutMs: 10000 })
}

export interface CommodityBalanceApiResponse {
  asOf: string
  anyLive: boolean
  items: CommodityBalancePoint[]
}

export function fetchCommodityBalanceFromApi(signal?: AbortSignal): Promise<CommodityBalanceApiResponse> {
  return fetchJson<CommodityBalanceApiResponse>('/api/commodity-balance', { signal, timeoutMs: 15000 })
}

export interface DpfCompositionApiResponse {
  asOf: string
  totalStockBRLbi: number
  slices: DpfCompositionSlice[]
}

export function fetchDpfCompositionFromApi(signal?: AbortSignal): Promise<DpfCompositionApiResponse> {
  return fetchJson<DpfCompositionApiResponse>('/api/dpf-composition', { signal, timeoutMs: 15000 })
}

export interface LiquidityCushionApiResponse {
  asOf: string
  cushionBRLbi: number
  monthsCovered: number
}

export function fetchLiquidityCushionFromApi(signal?: AbortSignal): Promise<LiquidityCushionApiResponse> {
  return fetchJson<LiquidityCushionApiResponse>('/api/liquidity-cushion', { signal, timeoutMs: 15000 })
}

export interface CopomMeetingsApiResponse {
  meetings: CopomMeeting[]
}

export function fetchCopomMeetingsFromApi(signal?: AbortSignal): Promise<CopomMeetingsApiResponse> {
  return fetchJson<CopomMeetingsApiResponse>('/api/copom-meetings', { signal, timeoutMs: 10000 })
}
