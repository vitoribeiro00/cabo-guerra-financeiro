import { useQuery } from '@tanstack/react-query'
import * as repository from '@/services/macro/repository'
import { macroQueryKeys } from './queryKeys'

export function useSelicMetaSeries() {
  return useQuery({
    queryKey: macroQueryKeys.selicMeta,
    queryFn: ({ signal }) => repository.getSelicMetaSeries(signal),
  })
}

export function useIpca12mSeries() {
  return useQuery({
    queryKey: macroQueryKeys.ipca12m,
    queryFn: ({ signal }) => repository.getIpca12mSeries(signal),
  })
}

export function useFocusSnapshot() {
  return useQuery({
    queryKey: macroQueryKeys.focus,
    queryFn: ({ signal }) => repository.getFocusSnapshot(signal),
  })
}

export function useEttjSnapshot() {
  return useQuery({
    queryKey: macroQueryKeys.ettj,
    queryFn: ({ signal }) => repository.getEttjSnapshot(signal),
  })
}

export function useCopomDecision() {
  return useQuery({
    queryKey: macroQueryKeys.copom,
    queryFn: ({ signal }) => repository.getCopomDecision(signal),
  })
}

export function useFiscalSnapshot() {
  return useQuery({
    queryKey: macroQueryKeys.fiscal,
    queryFn: ({ signal }) => repository.getFiscalSnapshot(signal),
  })
}

export function useDpfComposition() {
  return useQuery({
    queryKey: macroQueryKeys.dpfComposition,
    queryFn: ({ signal }) => repository.getDpfComposition(signal),
  })
}

export function useDebtDynamics() {
  return useQuery({
    queryKey: macroQueryKeys.debtDynamics,
    queryFn: () => repository.getDebtDynamics(),
  })
}

export function useLiquidityCushion() {
  return useQuery({
    queryKey: macroQueryKeys.liquidityCushion,
    queryFn: ({ signal }) => repository.getLiquidityCushion(signal),
  })
}

export function useReservesSeries() {
  return useQuery({
    queryKey: macroQueryKeys.reserves,
    queryFn: ({ signal }) => repository.getReservesSeries(signal),
  })
}

export function useMonetaryAggregatesSeries() {
  return useQuery({
    queryKey: macroQueryKeys.monetaryAggregates,
    queryFn: ({ signal }) => repository.getMonetaryAggregatesSeries(signal),
  })
}

export function useCreditHealthSeries() {
  return useQuery({
    queryKey: macroQueryKeys.creditHealth,
    queryFn: ({ signal }) => repository.getCreditHealthSeries(signal),
  })
}

export function useFxBasket() {
  return useQuery({
    queryKey: macroQueryKeys.fxBasket,
    queryFn: ({ signal }) => repository.getFxBasket(signal),
  })
}

export function useCommodityPrices() {
  return useQuery({
    queryKey: macroQueryKeys.commodityPrices,
    queryFn: ({ signal }) => repository.getCommodityPrices(signal),
  })
}

export function useCommodityBalances() {
  return useQuery({
    queryKey: macroQueryKeys.commodityBalances,
    queryFn: ({ signal }) => repository.getCommodityBalances(signal),
  })
}

export function useFixedIncomeVsRisk() {
  return useQuery({
    queryKey: macroQueryKeys.fixedIncomeVsRisk,
    queryFn: ({ signal }) => repository.getFixedIncomeVsRisk(signal),
  })
}

export function useCapitalFlowSnapshot() {
  return useQuery({
    queryKey: macroQueryKeys.capitalFlow,
    queryFn: () => repository.getCapitalFlowSnapshot(),
  })
}
