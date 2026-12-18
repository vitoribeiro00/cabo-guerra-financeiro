import { computeExportCoverage } from '../calculations.ts'
import type { CommodityBalancePoint, CommodityId, CommodityPricePoint } from '../types.ts'

export const COMMODITY_PRICES_MOCK_ASOF = '2026-12-16'
export const COMMODITY_BALANCES_MOCK_ASOF = '2026-12-01'
export const COMMODITY_MOCK_SOURCE_LABEL_PRICES = 'Dados demonstrativos — cotações internacionais (fallback)'
export const COMMODITY_MOCK_SOURCE_LABEL_BALANCES = 'Dados demonstrativos — Conab/Comex Stat/USDA (fallback)'

const FALLBACK_PRICE_SOURCE_LABEL = COMMODITY_MOCK_SOURCE_LABEL_PRICES

export const COMMODITY_PRICES_MOCK: CommodityPricePoint[] = [
  { commodity: 'brent', label: 'Petróleo Brent', unit: 'US$/barril', currency: 'USD', price: 78.4, changePct30d: -2.1, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'iron_ore', label: 'Minério de Ferro', unit: 'US$/tonelada', currency: 'USD', price: 102.5, changePct30d: 1.4, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'soybean', label: 'Soja', unit: 'US$/bushel', currency: 'USD', price: 11.85, changePct30d: 3.2, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'corn', label: 'Milho', unit: 'US$/bushel', currency: 'USD', price: 4.62, changePct30d: -0.8, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'coffee', label: 'Café Arábica', unit: 'US$/libra-peso', currency: 'USD', price: 2.34, changePct30d: 6.7, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'sugar', label: 'Açúcar', unit: 'US$/libra-peso', currency: 'USD', price: 0.21, changePct30d: -1.5, source: 'fallback', sourceLabel: FALLBACK_PRICE_SOURCE_LABEL },
  { commodity: 'pulp', label: 'Celulose', unit: 'US$/tonelada', currency: 'USD', price: 615, changePct30d: 0.9, source: 'fallback', sourceLabel: 'Dados demonstrativos — sem ticker público/gratuito encontrado para celulose (fallback)' },
]

interface BalanceSeed {
  commodity: CommodityId
  label: string
  unit: string
  productionVolume: number
  domesticConsumption: number
  exportsVolume: number
}

const BALANCE_SEEDS: BalanceSeed[] = [
  { commodity: 'soybean', label: 'Soja', unit: 'milhões de toneladas (safra 2026/27 est.)', productionVolume: 172, domesticConsumption: 58, exportsVolume: 105 },
  { commodity: 'corn', label: 'Milho', unit: 'milhões de toneladas (safra 2026/27 est.)', productionVolume: 138, domesticConsumption: 88, exportsVolume: 42 },
  { commodity: 'coffee', label: 'Café', unit: 'milhões de sacas de 60kg (safra 2026/27 est.)', productionVolume: 66, domesticConsumption: 24, exportsVolume: 40 },
  { commodity: 'sugar', label: 'Açúcar', unit: 'milhões de toneladas (safra 2026/27 est.)', productionVolume: 46, domesticConsumption: 11, exportsVolume: 33 },
  { commodity: 'pulp', label: 'Celulose', unit: 'milhões de toneladas (2026 est.)', productionVolume: 24, domesticConsumption: 7, exportsVolume: 17.5 },
  { commodity: 'iron_ore', label: 'Minério de Ferro', unit: 'milhões de toneladas (2026 est.)', productionVolume: 440, domesticConsumption: 55, exportsVolume: 390 },
  { commodity: 'brent', label: 'Petróleo', unit: 'milhões de barris/dia (2026 est.)', productionVolume: 4.3, domesticConsumption: 2.3, exportsVolume: 1.7 },
]

export const COMMODITY_BALANCES_MOCK: CommodityBalancePoint[] = BALANCE_SEEDS.map((seed) => {
  const { surplusVolume, exportCoveragePct } = computeExportCoverage(
    seed.productionVolume,
    seed.domesticConsumption,
    seed.exportsVolume,
  )
  return {
    commodity: seed.commodity,
    label: seed.label,
    unit: seed.unit,
    productionVolume: seed.productionVolume,
    domesticConsumption: seed.domesticConsumption,
    exportsVolume: seed.exportsVolume,
    surplusVolume,
    exportCoveragePct,
    source: 'fallback',
    sourceLabel: COMMODITY_MOCK_SOURCE_LABEL_BALANCES,
  }
})
