import { Section } from '@/components/shared/Section'
import { DebtDynamicsChart } from './DebtDynamicsChart'
import { DpfCompositionChart } from './DpfCompositionChart'
import { LiquidityGauge } from './LiquidityGauge'

export function BlocoB() {
  return (
    <div className="flex flex-col gap-8">
      <Section title="Dívida pública, juros e caixa do governo" subtitle="Colchão de liquidez, composição por indexador e a dinâmica entre emissão e juros.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <LiquidityGauge />
          <DpfCompositionChart />
        </div>
      </Section>
      <Section title="Dinâmica da dívida">
        <DebtDynamicsChart />
      </Section>
    </div>
  )
}
