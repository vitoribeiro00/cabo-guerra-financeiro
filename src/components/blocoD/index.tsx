import { Section } from '@/components/shared/Section'
import { CommodityBalanceCard } from './CommodityBalanceCard'
import { CommoditiesPriceTable } from './CommoditiesPriceTable'
import { FxPanel } from './FxPanel'

export function BlocoD() {
  return (
    <div className="flex flex-col gap-8">
      <Section title="Setor externo, câmbio e commodities" subtitle="Câmbio entre moedas, preços internacionais e o balanço físico das principais commodities do Brasil.">
        <FxPanel />
      </Section>
      <Section title="Commodities">
        <div className="grid grid-cols-1 gap-4">
          <CommoditiesPriceTable />
          <CommodityBalanceCard />
        </div>
      </Section>
    </div>
  )
}
