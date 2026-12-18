import type { CopomBias } from '../types.ts'

export const COPOM_MOCK = {
  meetingDate: '2026-12-10',
  rateBefore: 15.25,
  rateAfter: 15.0,
  changeBps: -25,
  vote: '8 a 1 (um diretor votou por corte de 50 bps)',
  biasSignal: 'afrouxamento' as CopomBias,
  riskBalance: 'Simétrico, com viés de corte gradual e dependente de dados',
  summary:
    'O Copom iniciou o ciclo de corte da Selic, reduzindo a meta de 15,25% para 15,00% a.a. O Comitê avalia que o aperto monetário acumulado já produz desinflação suficiente para justificar o início da flexibilização, mas reforça que o ritmo dos próximos cortes dependerá da evolução das expectativas de inflação e do cenário fiscal.',
  keyDrivers: [
    'Inflação de serviços e núcleos ainda acima do confortável, mas em desaceleração',
    'Expectativas de inflação para 2027 convergindo para a meta',
    'Atividade econômica em moderação gradual, hiato do produto fechando',
    'Cenário fiscal com viés de melhora, mas ainda exigindo cautela',
    'Câmbio relativamente estável no período',
  ],
  nextMeetingDate: '2027-01-28',
}

export const COPOM_MOCK_SOURCE_LABEL = 'Dados demonstrativos — Comunicado/Ata do Copom (fallback)'
