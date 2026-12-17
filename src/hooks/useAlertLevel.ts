import { useMemo } from 'react'
import { worstAlertLevel, type AlertLevel } from '@/services/macro/rules'

/** Combina vários níveis de alerta já calculados no pior deles (red > amber > green). */
export function useOverallAlertLevel(levels: AlertLevel[]): AlertLevel {
  return useMemo(() => worstAlertLevel(levels), [levels])
}
