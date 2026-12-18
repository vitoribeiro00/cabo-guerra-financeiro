import { describe, expect, it } from 'vitest'
import { sumComexStatExportsKg } from '@/services/macro/parsers/comexStat'
import {
  buildCommodityBalancePoint,
  COMMODITY_BALANCE_SOURCES,
  MOCK_EXPORTS_FALLBACK,
  MOCK_PRODUCTION_FALLBACK,
} from '@/services/macro/parsers/commodityBalanceSources'
import { sumSidraTonnes } from '@/services/macro/parsers/ibgeSidra'
import { parseAnbimaEttjCsv } from '@/services/macro/parsers/anbimaEttj'
import { extractDpfComposition, monthLabelToIso } from '@/services/macro/parsers/tesouroDpfXlsx'
import { extractLiquidityCushion } from '@/services/macro/parsers/tesouroLiquidityAnnex'
import { parseYahooChartResponse } from '@/services/macro/parsers/yahooCommodity'

describe('parseAnbimaEttjCsv', () => {
  const fixture = [
    '16/12/2026;Beta 1;Beta 2;Beta 3;Beta 4;Lambda 1;Lambda 2',
    'PREFIXADOS;0,1;0,1;0,1;0,1;0,9;0,2',
    'IPCA;0,1;0,1;0,1;0,1;1,6;0,4',
    '',
    'ETTJ Inflacao Implicita (IPCA)',
    'Vertices;ETTJ IPCA;ETTJ PREF;Inflacao Implicita',
    '126;3,63;13,60;9,62',
    '252;5,62;13,55;7,51',
    '2.520;7,35;;',
  ].join('\n')

  it('lê a data de referência e os vértices da curva PREF, convertendo dias úteis para meses', () => {
    const result = parseAnbimaEttjCsv(fixture)
    expect(result.asOf).toBe('2026-12-16')
    expect(result.vertices).toEqual([
      { vertexMonths: 6, rate: 13.6 },
      { vertexMonths: 12, rate: 13.55 },
    ])
  })

  it('lança erro claro quando não encontra a data ou a tabela de vértices', () => {
    expect(() => parseAnbimaEttjCsv('texto qualquer sem formato esperado')).toThrow()
  })
})

describe('parseYahooChartResponse', () => {
  it('usa meta.regularMarketPrice como preço (não o último close) e os closes só para a variação ~30 pregões', () => {
    const closes = Array.from({ length: 40 }, (_, i) => 100 + i) // 100..139
    const response = {
      chart: { result: [{ meta: { currency: 'USD', regularMarketPrice: 150 }, indicators: { quote: [{ close: closes }] } }] },
    }
    const parsed = parseYahooChartResponse(response)
    expect(parsed.price).toBe(150)
    // referência = 40-1-21 = índice 18 -> valor 118
    expect(parsed.changePct30d).toBeCloseTo(((150 - 118) / 118) * 100, 6)
  })

  it('variação fica em 0 quando não há closes suficientes, mas o preço ainda é retornado', () => {
    const response = { chart: { result: [{ meta: { regularMarketPrice: 150 }, indicators: { quote: [{ close: [] }] } }] } }
    expect(parseYahooChartResponse(response)).toEqual({ price: 150, changePct30d: 0 })
  })

  it('lança erro quando não há resultado ou regularMarketPrice', () => {
    expect(() => parseYahooChartResponse({ chart: { result: null } })).toThrow()
    expect(() => parseYahooChartResponse({ chart: { result: [{ meta: {}, indicators: { quote: [{ close: [] }] } }] } })).toThrow()
  })
})

describe('sumSidraTonnes', () => {
  it('soma valores válidos e ignora células sem dado (".." ou "-")', () => {
    const rows = [
      { D4C: '39441', V: '29582869' },
      { D4C: '39442', V: '115800401' },
      { D4C: '99999', V: '..' },
    ]
    expect(sumSidraTonnes(rows, ['39441', '39442'])).toBe(29582869 + 115800401)
  })

  it('lança erro quando nenhum código solicitado tem valor numérico', () => {
    expect(() => sumSidraTonnes([{ D4C: '1', V: '..' }], ['1'])).toThrow()
  })
})

describe('sumComexStatExportsKg', () => {
  it('soma metricKG dos NCMs solicitados', () => {
    const response = {
      success: true,
      data: { list: [{ coNcm: '17011400', metricKG: '29456266787' }, { coNcm: '17019900', metricKG: '4299414930' }] },
    }
    expect(sumComexStatExportsKg(response, ['17011400', '17019900'])).toBe(29456266787 + 4299414930)
  })

  it('lança erro quando success é false', () => {
    expect(() => sumComexStatExportsKg({ success: false, data: { list: [] } }, ['x'])).toThrow()
  })
})

describe('monthLabelToIso', () => {
  it('converte rótulos pt-BR de mês/ano para ISO (dia fixo em 01)', () => {
    expect(monthLabelToIso('Out/26')).toBe('2026-10-01')
    expect(monthLabelToIso('Jan/27')).toBe('2027-01-01')
  })
})

describe('extractDpfComposition', () => {
  // Estrutura reduzida da planilha real "ANEXO 2.1 - ESTOQUE DA DPF":
  // mês como cabeçalho de coluna, rótulos de título na coluna A.
  const rows = [
    ['ANEXO 2.1 - ESTOQUE DA DPF'],
    [],
    ['(R$ Bilhões)'],
    [],
    [null, 'Ago/26', 'Set/26', 'Out/26'],
    [],
    ['DPF EM PODER DO PÚBLICO', 7600, 7700, 7850],
    [],
    ['   LFT ', 2850, 2900, 2983],
    ['   LTN', 1750, 1800, 1848],
    ['   NTN-B', 2050, 2100, 2159],
    ['   NTN-F', 480, 500, 514],
    ['   NBC-E', 95, 100, 103],
    ['   Dívida Securitizada ', 310, 300, 243],
  ]

  it('agrupa por indexador e calcula percentuais a partir do mês mais recente', () => {
    const result = extractDpfComposition(rows)
    expect(result.asOfLabel).toBe('Out/26')
    expect(result.totalStockBRLbi).toBeCloseTo(2983 + 1848 + 514 + 2159 + 103 + 243, 6)

    const byIndexer = Object.fromEntries(result.slices.map((s) => [s.indexer, s.shareOfTotalPct]))
    const total = 2983 + 1848 + 514 + 2159 + 103 + 243
    expect(byIndexer.Selic).toBeCloseTo((2983 / total) * 100, 6)
    expect(byIndexer.Prefixado).toBeCloseTo(((1848 + 514) / total) * 100, 6)
    expect(byIndexer.Câmbio).toBeCloseTo((103 / total) * 100, 6)
  })

  it('lança erro quando não encontra a linha de cabeçalho de meses', () => {
    expect(() => extractDpfComposition([['sem cabeçalho de mês aqui']])).toThrow()
  })

  it('usa a primeira ocorrência de um rótulo repetido (ex.: posição do BC, mais abaixo no arquivo)', () => {
    const rowsWithDuplicateLabels = [
      ...rows,
      [],
      ['DPMFi EM PODER DO BANCO CENTRAL', 1000, 1000, 1000],
      ['   LFT', 500, 500, 500], // mesmo rótulo após trim, valor bem diferente — não pode vencer
    ]
    const result = extractDpfComposition(rowsWithDuplicateLabels)
    const selicShare = result.slices.find((s) => s.indexer === 'Selic')!.shareOfTotalPct
    const total = 2983 + 1848 + 514 + 2159 + 103 + 243
    expect(selicShare).toBeCloseTo((2983 / total) * 100, 6) // segue usando 2983, não 500
  })
})

describe('extractLiquidityCushion', () => {
  // Estrutura reduzida da aba "6.1 - Reserva de Liquidez" do anexo do RMD:
  // Mês (Date) | Reserva de Liquidez (R$ bi) | Valor Prudencial (3 meses) | Índice de Liquidez (meses).
  const rows = [
    ['ANEXO 6.1 -  RESERVA DE LIQUIDEZ'],
    [],
    [],
    ['Mês', 'Reserva de Liquidez', 'Valor Prudencial (3 meses)', 'Índice de Liquidez'],
    [null, '(R$ Bilhões)', '(R$ Bilhões)', '(Meses)'],
    [new Date('2026-08-31'), 1208.12, 336.35, 7.18],
    [new Date('2026-09-30'), 1272.56, 141.06, 7.71],
    [new Date('2026-10-31'), 1254.09, 220.53, 8.1],
    [],
    [],
  ]

  it('lê a última linha com dados (mês mais recente), não a primeira', () => {
    const result = extractLiquidityCushion(rows)
    expect(result.asOf).toBe('2026-10-31')
    expect(result.cushionBRLbi).toBe(1254.09)
    expect(result.monthsCovered).toBe(8.1)
  })

  it('lança erro quando nenhuma linha tem os 4 campos preenchidos', () => {
    expect(() => extractLiquidityCushion([['sem dados aqui'], []])).toThrow()
  })
})

describe('buildCommodityBalancePoint', () => {
  const soybeanConfig = COMMODITY_BALANCE_SOURCES.find((c) => c.commodity === 'soybean')!

  it('usa valores ao vivo quando disponíveis', () => {
    const { point, anyLive } = buildCommodityBalancePoint(soybeanConfig, {
      productionTonnes: 175_000_000,
      exportsTonnes: 108_000_000,
    })
    expect(anyLive).toBe(true)
    expect(point.productionVolume).toBeCloseTo(175, 3)
    expect(point.exportsVolume).toBeCloseTo(108, 3)
  })

  it('cai para a estimativa quando a fonte ao vivo falha (null)', () => {
    const { point, anyLive } = buildCommodityBalancePoint(soybeanConfig, { productionTonnes: null, exportsTonnes: null })
    expect(anyLive).toBe(false)
    expect(point.productionVolume).toBe(MOCK_PRODUCTION_FALLBACK.soybean)
    expect(point.exportsVolume).toBe(MOCK_EXPORTS_FALLBACK.soybean)
  })
})
