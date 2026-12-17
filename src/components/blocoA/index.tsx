import { Section } from '@/components/shared/Section'
import { CapitalFlightCard } from './CapitalFlightCard'
import { CopomDecisionCard } from './CopomDecisionCard'
import { EttjCurveChart } from './EttjCurveChart'
import { FixedIncomeVsRiskCard } from './FixedIncomeVsRiskCard'
import { SelicFocusCard } from './SelicFocusCard'
import { TripeMacroCards } from './TripeMacroCards'

export function BlocoA() {
  return (
    <div className="flex flex-col gap-8">
      <Section title="Decisões de juros: atual, futuro e curva" subtitle="Selic, Focus e a curva de juros futura (ETTJ/DI futuro).">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SelicFocusCard />
          <EttjCurveChart />
        </div>
      </Section>

      <Section title="Última decisão do Copom">
        <CopomDecisionCard />
      </Section>

      <Section title="Tripé macroeconômico" subtitle="Meta de inflação, câmbio flutuante e resultado fiscal lado a lado.">
        <TripeMacroCards />
      </Section>

      <Section title="Renda fixa vs. risco, e fuga de capital vs. proteção cambial">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <FixedIncomeVsRiskCard />
          <CapitalFlightCard />
        </div>
      </Section>
    </div>
  )
}
