import { useMemo } from 'react'
import { computeTugOfWarState } from '@/services/macro/agents/tugOfWar'
import { IPCA_TARGET } from '@/services/macro/rules'
import type { TugOfWarState } from '@/services/macro/types'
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

  const state = useMemo<TugOfWarState | undefined>(() => {
    if (!selic.data || !ipca12m.data || !debtDynamics.data || !liquidityCushion.data || !fiscal.data || !creditHealth.data) {
      return undefined
    }
    const latestDebt = debtDynamics.data.points[debtDynamics.data.points.length - 1]
    const debtTrajectoryRatio = latestDebt.appropriatedInterest_BRLbi / latestDebt.netIssuance_BRLbi

    return computeTugOfWarState(
      {
        selicMetaPct: selic.data.latest.value,
        ipca12mPct: ipca12m.data.latest.value,
        ipcaTargetPct: IPCA_TARGET,
        debtTrajectoryRatio,
        monthsCovered: liquidityCushion.data.monthsCovered,
        fiscalPrimaryGapPct: fiscal.data.metaPrimarioPctGDP - fiscal.data.primarioGovCentralPctGDP,
        bankingSpreadPct: creditHealth.data.latest.value.bankingSpreadPct,
        avgCreditInterestRatePct: creditHealth.data.latest.value.avgInterestRatePct,
        defaultRatePct: creditHealth.data.latest.value.defaultRatePct,
        householdDebtServiceRatioPct: creditHealth.data.latest.value.householdDebtServiceRatioPct,
      },
      selic.data.asOf,
    )
  }, [selic.data, ipca12m.data, debtDynamics.data, liquidityCushion.data, fiscal.data, creditHealth.data])

  return { state, isLoading }
}
