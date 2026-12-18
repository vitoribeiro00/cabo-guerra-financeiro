import { AgentForceCard } from './AgentForceCard'
import { TugOfWarCharacters } from './TugOfWarCharacters'
import { Card, Section } from '@/components/shared/Section'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { formatNumber } from '@/services/macro/formatters'
import { useTugOfWar } from '@/hooks/useTugOfWar'

export function TugOfWarStage() {
  const { state, isLoading } = useTugOfWar()

  return (
    <Section
      title="O Cabo de Guerra"
      subtitle="Quatro agentes puxam a corda da política econômica cada um para o próprio interesse. A posição do nó mostra qual lado está ganhando terreno agora, com base nos dados."
    >
      <Card className="flex flex-col gap-6">
        {!state || isLoading ? (
          <p className="text-sm text-ink-muted">Calculando o placar do cabo de guerra…</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs font-medium text-ink-secondary">
                <span>⬅ Estímulo (juro baixo, crédito farto)</span>
                <span>Aperto (juro alto, defesa da moeda) ➡</span>
              </div>
              <TugOfWarCharacters agents={state.agents} netScore={state.netScore} />
              <p className="text-center text-sm font-medium text-ink-primary">
                {state.netLabel} <span className="text-ink-muted">(placar líquido: {formatNumber(state.netScore, 0)})</span>
              </p>
              <InfoTooltip>
                Cada agente tem uma direção fixa (para qual lado puxa no próprio interesse) e uma força 0-100
                calculada a partir dos dados reais (juros, inflação, dívida, crédito). O placar líquido é a média das
                forças assinadas pela direção de cada agente — perto de zero significa equilíbrio tenso, nos extremos
                significa que um lado está dominando. É 3 agentes contra 1 nessa configuração (Governo, Empresários e
                Clientes puxam pro juro baixo; só o Mercado puxa pro juro alto): mesmo quando a Selic está elevada e a
                força do Mercado sobe bastante, ele só vira o jogo sozinho se superar bem a média dos outros três — não
                basta ter uma força individual alta.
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
