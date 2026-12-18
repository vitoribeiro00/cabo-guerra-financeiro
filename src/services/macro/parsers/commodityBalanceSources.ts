import { computeExportCoverage } from '../calculations.ts'
import type { CommodityBalancePoint, CommodityId } from '../types.ts'

export interface CommodityBalanceSourceConfig {
  commodity: CommodityId
  label: string
  unit: string
  /** Códigos de produto (D4C) da LSPA/IBGE-SIDRA (tabela 6588) a somar; `null` = sem fonte de produção ao vivo encontrada. */
  ibgeVariableCodes: number[] | null
  /** Códigos NCM do Comex Stat a somar para exportação; array vazio = sem fonte de exportação ao vivo. */
  comexNcmCodes: string[]
  /** Converte toneladas para a unidade de exibição da commodity (Mt, milhões de sacas, milhões de barris/dia). */
  tonnesToUnit: (tonnes: number) => number
  /** Consumo interno — estimativa (sem série pública simples para nenhuma das sete commodities). */
  mockDomesticConsumption: number
}

const BAGS_60KG_PER_TONNE = 1000 / 60
const BARRELS_PER_TONNE_CRUDE = 7.33 // fator médio EIA p/ óleo cru ~37.5° API, usado para agregados
const DAYS_PER_YEAR = 365

export const COMMODITY_BALANCE_SOURCES: CommodityBalanceSourceConfig[] = [
  {
    commodity: 'soybean',
    label: 'Soja',
    unit: 'milhões de toneladas (safra 2026/27, IBGE/Comex Stat ao vivo)',
    ibgeVariableCodes: [39443],
    comexNcmCodes: ['12019000'],
    tonnesToUnit: (t) => t / 1_000_000,
    mockDomesticConsumption: 58,
  },
  {
    commodity: 'corn',
    label: 'Milho',
    unit: 'milhões de toneladas (safra 2026/27, IBGE/Comex Stat ao vivo)',
    ibgeVariableCodes: [39441, 39442], // 1ª + 2ª safra
    comexNcmCodes: ['10059010'],
    tonnesToUnit: (t) => t / 1_000_000,
    mockDomesticConsumption: 88,
  },
  {
    commodity: 'coffee',
    label: 'Café',
    unit: 'milhões de sacas de 60kg (safra 2026/27, IBGE/Comex Stat ao vivo)',
    ibgeVariableCodes: [39454, 39455], // arábica + canephora
    comexNcmCodes: ['09011110'],
    tonnesToUnit: (t) => (t * BAGS_60KG_PER_TONNE) / 1_000_000,
    mockDomesticConsumption: 24,
  },
  {
    commodity: 'sugar',
    label: 'Açúcar',
    unit: 'milhões de toneladas (Comex Stat ao vivo; produção estimada — IBGE só cobre a cana-de-açúcar, não o açúcar processado)',
    ibgeVariableCodes: null,
    comexNcmCodes: ['17011400', '17019900'],
    tonnesToUnit: (t) => t / 1_000_000,
    mockDomesticConsumption: 11,
  },
  {
    commodity: 'iron_ore',
    label: 'Minério de Ferro',
    unit: 'milhões de toneladas (Comex Stat ao vivo; produção estimada — sem fonte pública simples)',
    ibgeVariableCodes: null,
    comexNcmCodes: ['26011100', '26011200'],
    tonnesToUnit: (t) => t / 1_000_000,
    mockDomesticConsumption: 55,
  },
  {
    commodity: 'pulp',
    label: 'Celulose',
    unit: 'milhões de toneladas (Comex Stat ao vivo; produção estimada — sem fonte pública simples)',
    ibgeVariableCodes: null,
    comexNcmCodes: ['47032100', '47032900'],
    tonnesToUnit: (t) => t / 1_000_000,
    mockDomesticConsumption: 7,
  },
  {
    commodity: 'brent',
    label: 'Petróleo',
    unit: 'milhões de barris/dia (Comex Stat ao vivo; produção/consumo estimados — ANP não integrada)',
    ibgeVariableCodes: null,
    comexNcmCodes: ['27090010'],
    tonnesToUnit: (t) => (t * BARRELS_PER_TONNE_CRUDE) / DAYS_PER_YEAR / 1_000_000,
    mockDomesticConsumption: 2.3,
  },
]

/** Estimativas usadas quando a fonte ao vivo não existe (produção de açúcar/minério/celulose/petróleo) ou falha, já na unidade final de exibição. */
export const MOCK_PRODUCTION_FALLBACK: Record<CommodityId, number> = {
  soybean: 172,
  corn: 138,
  coffee: 66,
  sugar: 46,
  iron_ore: 440,
  pulp: 24,
  brent: 4.3,
}

export const MOCK_EXPORTS_FALLBACK: Record<CommodityId, number> = {
  soybean: 105,
  corn: 42,
  coffee: 40,
  sugar: 33,
  iron_ore: 390,
  pulp: 17.5,
  brent: 1.7,
}

export interface CommodityBalanceSourceResult {
  productionTonnes: number | null
  exportsTonnes: number | null
}

/**
 * Monta um `CommodityBalancePoint` a partir dos valores brutos (em toneladas)
 * já somados pelos conectores — produção e/ou exportação podem ser `null`
 * quando a fonte ao vivo falhou ou não existe para aquela commodity; nesses
 * casos usa a estimativa correspondente (já na unidade final), mantendo o
 * cálculo do saldo sempre consistente (`computeExportCoverage`).
 */
export function buildCommodityBalancePoint(
  config: CommodityBalanceSourceConfig,
  result: CommodityBalanceSourceResult,
): { point: CommodityBalancePoint; anyLive: boolean } {
  const productionVolume =
    result.productionTonnes !== null ? config.tonnesToUnit(result.productionTonnes) : MOCK_PRODUCTION_FALLBACK[config.commodity]
  const exportsVolume =
    result.exportsTonnes !== null ? config.tonnesToUnit(result.exportsTonnes) : MOCK_EXPORTS_FALLBACK[config.commodity]

  const { surplusVolume, exportCoveragePct } = computeExportCoverage(productionVolume, config.mockDomesticConsumption, exportsVolume)
  const anyLive = result.productionTonnes !== null || result.exportsTonnes !== null

  return {
    point: {
      commodity: config.commodity,
      label: config.label,
      unit: config.unit,
      productionVolume,
      exportsVolume,
      domesticConsumption: config.mockDomesticConsumption,
      surplusVolume,
      exportCoveragePct,
      source: anyLive ? 'live' : 'fallback',
      sourceLabel: anyLive
        ? `IBGE-SIDRA/Comex Stat (produção${result.productionTonnes === null ? ' estimada' : ''}, exportação${result.exportsTonnes === null ? ' estimada' : ''}) · consumo interno estimado`
        : 'Dados demonstrativos — produção, exportação e consumo interno estimados (fallback)',
    },
    anyLive,
  }
}
