import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BlocoA } from '@/components/blocoA'
import { BlocoB } from '@/components/blocoB'
import { BlocoC } from '@/components/blocoC'
import { BlocoD } from '@/components/blocoD'
import { HeroKpiRow } from '@/components/hero/HeroKpiRow'
import { Header } from '@/components/layout/Header'
import { Tabs, type TabItem } from '@/components/shared/Tabs'
import { TugOfWarStage } from '@/components/tugOfWar/TugOfWarStage'
import { useTugOfWar } from '@/hooks/useTugOfWar'
import { formatNumber } from '@/services/macro/formatters'
import { queryClient } from './lib/queryClient'

const TABS: TabItem[] = [
  { id: 'a', label: 'Cabo de guerra monetário/fiscal' },
  { id: 'b', label: 'Dívida & liquidez' },
  { id: 'c', label: 'Moeda & crédito' },
  { id: 'd', label: 'Câmbio & commodities' },
]

function DashboardContent() {
  const [activeTab, setActiveTab] = useState<string>('a')
  const { state } = useTugOfWar()

  const summaryLine = state
    ? `${state.netLabel} — placar líquido ${formatNumber(state.netScore, 0)} (de -100 a +100).`
    : 'Calculando o estado atual da tensão entre fiscal, monetário, crédito e setor externo…'

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
      <Header summaryLine={summaryLine} />
      <HeroKpiRow />
      <TugOfWarStage />

      <div className="flex flex-col gap-6">
        <Tabs tabs={TABS} activeId={activeTab} onChange={setActiveTab} />
        {activeTab === 'a' && <BlocoA />}
        {activeTab === 'b' && <BlocoB />}
        {activeTab === 'c' && <BlocoC />}
        {activeTab === 'd' && <BlocoD />}
      </div>

      <footer className="border-t border-line-hairline pt-6 text-xs text-ink-muted">
        Dados oficiais via API pública (BCB SGS/Olinda, Tesouro Transparente, frankfurter.app) quando disponíveis;
        caem automaticamente para dados demonstrativos datados quando a fonte está indisponível ou bloqueia a
        requisição do navegador — veja o selo de origem em cada indicador.
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent />
    </QueryClientProvider>
  )
}
