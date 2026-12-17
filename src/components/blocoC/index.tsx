import { Section } from '@/components/shared/Section'
import { CreditHealthIndicators } from './CreditHealthIndicators'
import { CreditLeverageCard } from './CreditLeverageCard'
import { ReservesVsBaseChart } from './ReservesVsBaseChart'

export function BlocoC() {
  return (
    <div className="flex flex-col gap-8">
      <Section title="Moeda, reservas e alavancagem dos bancos" subtitle="Reservas internacionais, base monetária e o multiplicador de crédito do sistema bancário.">
        <ReservesVsBaseChart />
      </Section>
      <Section title="Alavancagem e saúde do crédito">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CreditLeverageCard />
          <CreditHealthIndicators />
        </div>
      </Section>
    </div>
  )
}
