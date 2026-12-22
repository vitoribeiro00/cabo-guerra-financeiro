import { useMemo } from 'react'
import { computeNetScoreFor, computeTugOfWarState, type TugOfWarInputs } from '@/services/macro/agents/tugOfWar'
import { valueAsOf } from '@/services/macro/calculations'
import { IPCA_TARGET } from '@/services/macro/rules'
import type { DataPoint, TugOfWarState } from '@/services/macro/types'
import {
  useCreditHealthSeries,
  useDebtDynamics,
  useFiscalSnapshot,
  useIpca12mSeries,
  useLiquidityCushion,
  useSelicMetaSeries,
} from './useMacroSeries'

interface UseTugOfWarResult {
  state: TugOfWarState | undefined
  /** Placar recalculado mês a mês — vazio enquanto as séries não chegam. */
  netHistory: DataPoint<number>[]
  isLoading: boolean
}

export function useTugOfWar(): UseTugOfWarResult {
  const selic = useSelicMetaSeries()
  const ipca12m = useIpca12mSeries()
  const debtDynamics = useDebtDynamics()
  const liquidityCushion = useLiquidityCushion()
  const fiscal = useFiscalSnapshot()
  const creditHealth = useCreditHealthSeries()

  const queries = [selic, ipca12m, debtDynamics, liquidityCushion, fiscal, creditHealth]
  const isLoading = queries.some((q) => q.isLoading)

  const currentInputs = useMemo<TugOfWarInputs | undefined>(() => {
    if (!selic.data || !ipca12m.data || !debtDynamics.data || !liquidityCushion.data || !fiscal.data || !creditHealth.data) {
      return undefined
    }
    const latestDebt = debtDynamics.data.points[debtDynamics.data.points.length - 1]

    return {
      selicMetaPct: selic.data.latest.value,
      ipca12mPct: ipca12m.data.latest.value,
      ipcaTargetPct: IPCA_TARGET,
      debtTrajectoryRatio: latestDebt.appropriatedInterest_BRLbi / latestDebt.netIssuance_BRLbi,
      monthsCovered: liquidityCushion.data.monthsCovered,
      fiscalPrimaryGapPct: fiscal.data.metaPrimarioPctGDP - fiscal.data.primarioGovCentralPctGDP,
      bankingSpreadPct: creditHealth.data.latest.value.bankingSpreadPct,
      avgCreditInterestRatePct: creditHealth.data.latest.value.avgInterestRatePct,
      defaultRatePct: creditHealth.data.latest.value.defaultRatePct,
      householdDebtServiceRatioPct: creditHealth.data.latest.value.householdDebtServiceRatioPct,
    }
  }, [selic.data, ipca12m.data, debtDynamics.data, liquidityCushion.data, fiscal.data, creditHealth.data])

  const state = useMemo<TugOfWarState | undefined>(
    () => (currentInputs && selic.data ? computeTugOfWarState(currentInputs, selic.data.asOf) : undefined),
    [currentInputs, selic.data],
  )

  /**
   * Série histórica do placar: para cada mês da série de crédito (a de menor
   * alcance, ~6 pontos), recalcula o placar com a Selic e o IPCA que estavam
   * valendo naquela data.
   *
   * Nem todo input tem histórico: dívida, colchão de liquidez e
   * comprometimento de renda ficam no valor atual — o primeiro porque
   * `getDebtDynamics` é fallback-only e trimestral, os outros porque a fonte
   * só publica o ponto corrente. Na prática Mercado, Empresários e Clientes
   * variam com dado real e o Governo fica fixo, o que a UI declara em texto
   * em vez de deixar implícito num gráfico.
   */
  const netHistory = useMemo<DataPoint<number>[]>(() => {
    const selicSeries = selic.data?.data
    const ipcaSeries = ipca12m.data?.data
    if (!currentInputs || !selicSeries || !ipcaSeries || !creditHealth.data) return []

    return creditHealth.data.data
      .map((month) => {
        const selicAt = valueAsOf(selicSeries, month.date)
        const ipcaAt = valueAsOf(ipcaSeries, month.date)
        if (selicAt === null || ipcaAt === null) return null

        return {
          date: month.date,
          value: computeNetScoreFor({
            ...currentInputs,
            selicMetaPct: selicAt,
            ipca12mPct: ipcaAt,
            bankingSpreadPct: month.value.bankingSpreadPct,
            avgCreditInterestRatePct: month.value.avgInterestRatePct,
            defaultRatePct: month.value.defaultRatePct,
            householdDebtServiceRatioPct: month.value.householdDebtServiceRatioPct,
          }),
        }
      })
      .filter((point): point is DataPoint<number> => point !== null)
  }, [currentInputs, selic.data, ipca12m.data, creditHealth.data])

  return { state, netHistory, isLoading }
}
