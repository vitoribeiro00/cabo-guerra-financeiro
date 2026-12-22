import type { AgentId } from '../types.ts'

export interface AgentDefinition {
  id: AgentId
  label: string
  /** -1 = quer juro baixo/crédito farto ("Estímulo"); +1 = quer juro alto/defesa da moeda ("Aperto"). */
  direction: -1 | 1
  shortWant: string
  description: string
}

export const AGENT_DEFINITIONS: AgentDefinition[] = [
  {
    id: 'governo',
    label: 'Governo / Tesouro',
    direction: -1,
    shortWant: 'Juro baixo — mas precisa que o leilão seja arrematado',
    description:
      'Quanto mais alta a Selic, mais caro fica rolar e pagar juros da dívida pública — por isso o Tesouro puxa para o lado do juro baixo. Só que ele é o único agente com o interesse dividido: para financiar o déficit precisa vender título no leilão primário, e ninguém arremata papel que não paga prêmio. Juro muito baixo esvazia o leilão, o Tesouro deixa de rolar o que vence e queima colchão de liquidez. Por isso a força dele aqui é amortecida pelo caixa: com colchão folgado ele pode brigar por juro baixo, com colchão apertado ele aceita pagar o que o mercado pedir. E essa briga tem um efeito colateral sobre os outros dois agentes do mesmo lado: cada real que vai para título público é um real que não vai para crédito a empresa ou pessoa — o Tesouro enxuga a liquidez de quem está puxando a corda junto com ele.',
  },
  {
    id: 'mercado',
    label: 'Mercado / Credores',
    direction: 1,
    shortWant: 'Juro alto — remunera melhor quem empresta ao governo',
    description:
      'Poupadores, fundos de renda fixa e compradores de título público ganham quando a Selic real (descontada a inflação) está alta. O Mercado puxa a corda para o lado do aperto com mais força quanto maior o prêmio real pago pela dívida pública.',
  },
  {
    id: 'empresarios',
    label: 'Empresários',
    direction: -1,
    shortWant: 'Juro baixo — crédito barato para investir e produzir',
    description:
      'O setor produtivo toma crédito para capital de giro e investimento. Quanto maior o spread bancário e a taxa média do crédito PJ, mais cara fica a operação — e mais forte fica a pressão dos empresários pelo lado do juro baixo.',
  },
  {
    id: 'clientes',
    label: 'Clientes / Famílias',
    direction: -1,
    shortWant: 'Juro baixo — crédito pessoal mais barato',
    description:
      'Famílias endividadas sentem no bolso o custo do crédito pessoal, cartão e financiamento. Inadimplência e comprometimento de renda altos aumentam a pressão por juro baixo — mas parte dessa pressão é amortecida quando a inflação está acima da meta, porque juro alto também ajuda a conter o IPCA que corrói o salário.',
  },
]

// Referências de escala usadas para normalizar cada driver bruto em um score
// 0-100 — documentadas aqui para serem auditáveis, não "mágicas" no código.
export const AGENT_SCALE_REFERENCES = {
  debtTrajectoryRatioMax: 2.0, // juros apropriados / emissão líquida — acima disso, pressão máxima
  monthsCoveredComfortable: 6, // meses de colchão a partir dos quais o Tesouro rola a dívida sem pressa
  cushionDampingMax: 0.5, // colchão zerado corta pela metade a briga do Tesouro por juro baixo
  fiscalGapMaxPct: 2, // desvio do resultado primário vs. meta, em p.p., que já satura a pressão
  selicRealCeilingPct: 12, // Selic real (Fisher) que já satura o ganho do credor
  nominalGapCeilingPct: 15, // Selic nominal - meta de IPCA, que já satura o ganho nominal do credor
  bankingSpreadCeilingPct: 30,
  avgCreditRateCeilingPct: 40,
  defaultRateCeilingPct: 8,
  householdDsrCeilingPct: 40,
  ipcaDampingMaxDeviationPct: 5, // desvio do IPCA vs. meta que satura o amortecimento da pressão das famílias
} as const
