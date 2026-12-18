import type { DpfCompositionSlice } from '../types.ts'

export const DPF_COMPOSITION_MOCK: DpfCompositionSlice[] = [
  { indexer: 'Selic', shareOfTotalPct: 38 },
  { indexer: 'IPCA', shareOfTotalPct: 28 },
  { indexer: 'Prefixado', shareOfTotalPct: 24 },
  { indexer: 'Outros', shareOfTotalPct: 7 },
  { indexer: 'Câmbio', shareOfTotalPct: 3 },
]

export const DPF_COMPOSITION_MOCK_TOTAL_STOCK_BRLBI = 8200
export const DPF_COMPOSITION_MOCK_ASOF = '2026-11-30'
export const DPF_COMPOSITION_MOCK_SOURCE_LABEL = 'Mock — Tesouro Transparente/RMD (fallback)'
