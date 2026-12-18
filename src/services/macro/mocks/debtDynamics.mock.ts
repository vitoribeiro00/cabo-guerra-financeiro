import type { DebtDynamicsPoint } from '../types.ts'

export const DEBT_DYNAMICS_MOCK: DebtDynamicsPoint[] = [
  { periodLabel: '1º tri/2026', stockDPF_BRLbi: 7700, grossIssuance_BRLbi: 650, redemptions_BRLbi: 520, netIssuance_BRLbi: 130, appropriatedInterest_BRLbi: 210 },
  { periodLabel: '2º tri/2026', stockDPF_BRLbi: 7850, grossIssuance_BRLbi: 680, redemptions_BRLbi: 540, netIssuance_BRLbi: 140, appropriatedInterest_BRLbi: 225 },
  { periodLabel: '3º tri/2026', stockDPF_BRLbi: 8020, grossIssuance_BRLbi: 700, redemptions_BRLbi: 545, netIssuance_BRLbi: 155, appropriatedInterest_BRLbi: 240 },
  { periodLabel: '4º tri/2026 (estimativa)', stockDPF_BRLbi: 8200, grossIssuance_BRLbi: 720, redemptions_BRLbi: 555, netIssuance_BRLbi: 165, appropriatedInterest_BRLbi: 255 },
]

export const DEBT_DYNAMICS_MOCK_ASOF = '2026-11-30'
export const DEBT_DYNAMICS_MOCK_SOURCE_LABEL = 'Dados demonstrativos — Relatório Mensal da Dívida/Tesouro (fallback)'
