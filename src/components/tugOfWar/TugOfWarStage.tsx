import { AgentForceCard } from './AgentForceCard'
import { TugOfWarBar } from './TugOfWarBar'
import { Card, Section } from '@/components/shared/Section'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { formatNumber } from '@/services/macro/formatters'
import { useTugOfWar } from '@/hooks/useTugOfWar'

export function TugOfWarStage() {
  const { state, isLoading } = useTugOfWar()

  return (
    <Section
      title="O Cabo de Guerra"
      subtitle="Quatro agentes puxam a corda da política econômica, cada um para o próprio interesse. O tamanho de cada bloco é a força com que ele puxa agora, calculada a partir dos dados."
    >
      <Card className="flex flex-col gap-6">
        {!state || isLoading ? (
          <p className="text-sm text-ink-muted">Calculando o placar do cabo de guerra…</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <TugOfWarBar agents={state.agents} netScore={state.netScore} />
              <p className="text-center text-sm font-medium text-ink-primary">
                {state.netLabel} <span className="text-ink-muted">(placar líquido: {formatNumber(state.netScore, 0)})</span>
              </p>
              <InfoTooltip>
                Cada agente tem uma direção fixa (para qual lado puxa no próprio interesse) e uma força 0-100
                calculada a partir dos dados reais (juros, inflação, dívida, crédito). O placar líquido compara a
                intensidade média de cada lado, não a soma: o lado do Estímulo tem 3 agentes (Governo, Empresários e
                Clientes) e o do Aperto tem 1 (Mercado), então somar faria a maioria numérica decidir o jogo sozinha.
                Comparando a média, zero significa que os dois lados puxam com a mesma intensidade e ±100 significa que
                só um lado está puxando — qualquer um dos dois pode vencer.
              </InfoTooltip>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {state.agents.map((force) => (
                <AgentForceCard key={force.id} force={force} />
              ))}
            </div>
          </>
        )}
      </Card>
    </Section>
  )
}
