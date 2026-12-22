// Contratos de dados da camada macro. Toda série/indicador exibido na UI
// passa por um destes tipos, sempre carregando sua própria rastreabilidade
// (asOf, periodicidade, origem) — nenhum componente visual lê um número cru.

export type Periodicity = 'intraday' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'copom' | 'annual'
export type DataSource = 'live' | 'fallback'

export interface SourceMeta {
  /** Data de referência/competência do dado mais recente (yyyy-mm-dd). */
  asOf: string
  periodicity: Periodicity
  source: DataSource
  /** Nome legível da fonte, ex.: "BCB SGS 432" ou "Mock — dez/2026 (fallback)". */
  sourceLabel: string
  /** Instante em que este resultado foi produzido (ISO datetime). */
  fetchedAt: string
}

export interface DataPoint<T> {
  /** yyyy-mm-dd */
  date: string
  value: T
}

export interface SeriesResult<T> extends SourceMeta {
  data: DataPoint<T>[]
  latest: DataPoint<T>
}

// ---------------------------------------------------------------------------
// Bloco A — Cabo de guerra monetário/fiscal
// ---------------------------------------------------------------------------

export type SelicSeries = SeriesResult<number>
export type IpcaMensalSeries = SeriesResult<number>
export type Ipca12mSeries = SeriesResult<number>

export interface FocusHorizonEstimate {
  horizon: string
  median: number
}

export interface FocusSnapshot extends SourceMeta {
  selic: FocusHorizonEstimate[]
  ipca: FocusHorizonEstimate[]
}

export interface EttjVertex {
  vertexMonths: number
  rate: number
}

export interface EttjSnapshot extends SourceMeta {
  current: EttjVertex[]
  daysAgo30: EttjVertex[]
  daysAgo90: EttjVertex[]
}

export type CopomBias = 'aperto' | 'neutro' | 'afrouxamento'

export interface CopomDecision extends SourceMeta {
  meetingDate: string
  /** Título da reunião como publicado pelo BCB ("283ª Reunião - 8-9 dezembro, 2026"). */
  meetingLabel?: string
  /** Página da ata no site do BCB, quando a reunião veio do calendário ao vivo. */
  minutesUrl?: string
  rateBefore: number
  rateAfter: number
  changeBps: number
  /** Quando a última reunião foi de manutenção, a data da última mudança efetiva da meta. */
  unchangedSinceDate?: string
  vote: string
  biasSignal: CopomBias
  riskBalance: string
  summary: string
  keyDrivers: string[]
  nextMeetingDate?: string
}

export interface FiscalSnapshot extends SourceMeta {
  primarioGovCentralPctGDP: number
  primarioSetorPublicoPctGDP: number
  nominalPctGDP: number
  metaPrimarioPctGDP: number
}

// ---------------------------------------------------------------------------
// Bloco B — Dívida pública
// ---------------------------------------------------------------------------

export type DpfIndexer = 'Prefixado' | 'Selic' | 'IPCA' | 'Câmbio' | 'Outros'

export interface DpfCompositionSlice {
  indexer: DpfIndexer
  shareOfTotalPct: number
}

export interface DpfComposition extends SourceMeta {
  slices: DpfCompositionSlice[]
  totalStockBRLbi: number
}

export interface DebtDynamicsPoint {
  periodLabel: string
  stockDPF_BRLbi: number
  grossIssuance_BRLbi: number
  redemptions_BRLbi: number
  netIssuance_BRLbi: number
  appropriatedInterest_BRLbi: number
}

export interface DebtDynamics extends SourceMeta {
  points: DebtDynamicsPoint[]
}

export interface LiquidityCushion extends SourceMeta {
  cushionBRLbi: number
  monthlyAvgExpenditureBRLbi: number
  monthsCovered: number
}

// ---------------------------------------------------------------------------
// Bloco C — Moeda, reservas e crédito
// ---------------------------------------------------------------------------

export interface MonetaryAggregatesPoint {
  monetaryBase_BRLbi: number
  m1_BRLbi: number
  m2_BRLbi: number
  m4_BRLbi: number
}

export type MonetaryAggregatesSeries = SeriesResult<MonetaryAggregatesPoint>
export type ReservesSeries = SeriesResult<number>

export interface CreditHealthPoint {
  totalCreditBalance_BRLbi: number
  defaultRatePct: number
  avgInterestRatePct: number
  bankingSpreadPct: number
  householdDebtServiceRatioPct: number
}

export type CreditHealthSeries = SeriesResult<CreditHealthPoint>

// ---------------------------------------------------------------------------
// Bloco D — Câmbio e commodities
// ---------------------------------------------------------------------------

export type FxPair = 'USD/BRL' | 'EUR/BRL' | 'CNY/BRL' | 'DXY'

export interface FxQuote {
  pair: FxPair
  rate: number
  changeDayPct: number
  changeMonthPct: number
  changeYearPct: number
  /** Cada cotação tem sua própria origem — nem sempre toda a cesta vem da mesma fonte (ex.: DXY é sempre fallback). */
  source: DataSource
  sourceLabel: string
}

export interface FxBasket extends SourceMeta {
  quotes: FxQuote[]
}

export type CommodityId =
  | 'brent'
  | 'iron_ore'
  | 'soybean'
  | 'corn'
  | 'coffee'
  | 'sugar'
  | 'pulp'

export interface CommodityPricePoint {
  commodity: CommodityId
  label: string
  unit: string
  currency: 'USD' | 'BRL'
  price: number
  changePct30d: number
  source: DataSource
  sourceLabel: string
}

export interface CommodityPrices extends SourceMeta {
  items: CommodityPricePoint[]
}

export interface CommodityBalancePoint {
  commodity: CommodityId
  label: string
  /** Unidade padronizada dos três volumes abaixo (ex.: "milhões de toneladas", "mil barris/dia"). */
  unit: string
  productionVolume: number
  exportsVolume: number
  domesticConsumption: number
  /** = productionVolume - domesticConsumption (ver calculations.ts) */
  surplusVolume: number
  /** = exportsVolume / surplusVolume * 100, guardado contra surplus <= 0 */
  exportCoveragePct: number | null
  source: DataSource
  sourceLabel: string
}

export interface CommodityBalances extends SourceMeta {
  items: CommodityBalancePoint[]
}

// ---------------------------------------------------------------------------
// Cabo de guerra — agentes
// ---------------------------------------------------------------------------

export type AgentId = 'governo' | 'mercado' | 'empresarios' | 'clientes'

export interface AgentDriver {
  label: string
  value: number
  /** Contribuição (0-100) desse driver para o score final do agente. */
  contribution: number
}

export interface AgentForce {
  id: AgentId
  label: string
  /** Para qual lado do cabo esse agente puxa quando quer o próprio interesse: -1 = Estímulo, +1 = Aperto. */
  direction: -1 | 1
  /** 0-100: intensidade da força/pressão atual deste agente, derivada dos dados. */
  score: number
  /**
   * direction * score — a força assinada deste agente no eixo
   * Estímulo(-)/Aperto(+), usada para posicionar e ordenar agentes. O placar
   * líquido não é a soma disso (ver `computeNetScore`).
   */
  pull: number
  drivers: AgentDriver[]
}

export interface TugOfWarState {
  agents: AgentForce[]
  /**
   * -100 (Estímulo domina) a +100 (Aperto domina): participação relativa da
   * pressão de cada lado, simétrica — zero significa intensidade igual dos
   * dois lados, não ausência de pressão.
   */
  netScore: number
  netLabel: string
  /** O que o lado à frente costuma significar na prática — a leitura "e daí?" do placar. */
  netConsequence: string
  asOf: string
}

export interface FixedIncomeVsRisk extends SourceMeta {
  selicRealPct: number
  cdiRealPct: number
  ibovespaReturn12mPct: number
}

export interface CapitalFlowSnapshot extends SourceMeta {
  fxChangePct30d: number
  ibovespaChangePct30d: number
  financialFlowNetUSDmillions: number
}
