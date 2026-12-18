import type { EttjVertex } from '../types.ts'

// Curva em formato "corcunda": cai nos vértices curtos/médios (mercado
// precifica cortes da Selic) e volta a subir no longo prazo (prêmio de
// risco fiscal/inflacionário). Resultado líquido (120m - 3m) é negativo —
// curva ainda invertida na ponta.
export const ETTJ_CURRENT_MOCK: EttjVertex[] = [
  { vertexMonths: 3, rate: 14.8 },
  { vertexMonths: 6, rate: 14.4 },
  { vertexMonths: 12, rate: 13.6 },
  { vertexMonths: 24, rate: 13.0 },
  { vertexMonths: 36, rate: 13.1 },
  { vertexMonths: 60, rate: 13.4 },
  { vertexMonths: 120, rate: 13.7 },
]

export const ETTJ_30D_AGO_MOCK: EttjVertex[] = [
  { vertexMonths: 3, rate: 15.0 },
  { vertexMonths: 6, rate: 14.7 },
  { vertexMonths: 12, rate: 13.9 },
  { vertexMonths: 24, rate: 13.2 },
  { vertexMonths: 36, rate: 13.2 },
  { vertexMonths: 60, rate: 13.5 },
  { vertexMonths: 120, rate: 13.9 },
]

export const ETTJ_90D_AGO_MOCK: EttjVertex[] = [
  { vertexMonths: 3, rate: 15.2 },
  { vertexMonths: 6, rate: 15.0 },
  { vertexMonths: 12, rate: 14.3 },
  { vertexMonths: 24, rate: 13.6 },
  { vertexMonths: 36, rate: 13.5 },
  { vertexMonths: 60, rate: 13.7 },
  { vertexMonths: 120, rate: 14.2 },
]

export const ETTJ_MOCK_ASOF = '2026-12-16'
export const ETTJ_MOCK_SOURCE_LABEL = 'Dados demonstrativos — ETTJ/DI futuro (fallback)'
