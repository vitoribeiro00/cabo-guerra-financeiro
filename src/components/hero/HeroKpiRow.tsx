import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Gauge } from '@/components/shared/Gauge'
import { StatCard } from '@/components/shared/StatCard'
import {
  useCreditHealthSeries,
  useFocusSnapshot,
  useFxBasket,
  useLiquidityCushion,
  useMonetaryAggregatesSeries,
  useReservesSeries,
  useSelicMetaSeries,
} from '@/hooks/useMacroSeries'
import { formatCompactBRLbi, formatCompactUSDbi, formatNumber, formatPercent } from '@/services/macro/formatters'
import { LIQUIDITY_CUSHION_THRESHOLDS, evaluateLiquidityCushion, worstAlertLevel } from '@/services/macro/rules'
import { evaluateDefaultRate, evaluateBankingSpread } from '@/services/macro/rules'

function LoadingCard({ label }: { label: string }) {
  return <StatCard label={label} value="…" />
}

export function HeroKpiRow() {
  const selic = useSelicMetaSeries()
  const focus = useFocusSnapshot()
  const liquidity = useLiquidityCushion()
  const fx = useFxBasket()
  const reserves = useReservesSeries()
  const monetary = useMonetaryAggregatesSeries()
  const credit = useCreditHealthSeries()

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1 — Selic atual vs. Focus */}
      {selic.data ? (
        <StatCard
          label="Selic atual vs. expectativa futura"
          value={formatPercent(selic.data.latest.value, 2)}
          badge={
            <DataSourceBadge
              source={selic.data.source}
              sourceLabel={selic.data.sourceLabel}
              asOf={selic.data.asOf}
              periodicity={selic.data.periodicity}
            />
          }
          helpText={
            focus.data
              ? `Focus ${focus.data.selic[1]?.horizon ?? ''}: ${formatPercent(focus.data.selic[1]?.median ?? 0, 2)} · sinal de ${
                  (focus.data.selic[1]?.median ?? selic.data.latest.value) < selic.data.latest.value ? 'afrouxamento' : 'aperto'
                } embutido na curva`
              : 'Carregando projeções do Focus…'
          }
        >
          <InfoTooltip>
            A Selic é o principal instrumento de política monetária. Quando o mercado projeta (via Focus/ETTJ) uma Selic
            futura menor que a atual, está precificando cortes — sinal de afrouxamento. O trade-off: cortar rápido demais
            arrisca reancorar menos a inflação; manter alta demais pesa sobre crédito e atividade.
          </InfoTooltip>
        </StatCard>
      ) : (
        <LoadingCard label="Selic atual vs. expectativa futura" />
      )}

      {/* KPI 2 — Colchão de liquidez */}
      {liquidity.data ? (
        (() => {
          const alert = evaluateLiquidityCushion(liquidity.data.monthsCovered)
          return (
            <StatCard
              label="Colchão de liquidez da dívida"
              value={`${formatCompactBRLbi(liquidity.data.cushionBRLbi)} · ${formatNumber(liquidity.data.monthsCovered, 1)} meses`}
              badge={<AlertBadge level={alert.level} label={alert.label} testId="alert-badge-liquidity-hero" />}
            >
              <Gauge value={liquidity.data.monthsCovered} min={0} max={8} bands={LIQUIDITY_CUSHION_THRESHOLDS} valueLabel={`${formatNumber(liquidity.data.monthsCovered, 1)}m`} />
              <div className="flex items-center justify-between">
                <InfoTooltip>
                  Mostra por quantos meses o caixa do Tesouro cobriria os vencimentos da dívida sem precisar emitir
                  dívida nova. Abaixo de 3 meses é zona crítica; acima de 6-8 meses é confortável.
                </InfoTooltip>
                <DataSourceBadge
                  source={liquidity.data.source}
                  sourceLabel={liquidity.data.sourceLabel}
                  asOf={liquidity.data.asOf}
                  periodicity={liquidity.data.periodicity}
                />
              </div>
            </StatCard>
          )
        })()
      ) : (
        <LoadingCard label="Colchão de liquidez da dívida" />
      )}

      {/* KPI 3 — Câmbio e reservas */}
      {fx.data && reserves.data ? (
        <StatCard
          label="Câmbio (USD/BRL) e reservas"
          value={`R$ ${formatNumber(fx.data.quotes[0].rate, 2)}`}
          badge={
            <DataSourceBadge
              source={fx.data.source}
              sourceLabel={fx.data.sourceLabel}
              asOf={fx.data.asOf}
              periodicity={fx.data.periodicity}
            />
          }
          helpText={`Reservas internacionais: ${formatCompactUSDbi(reserves.data.latest.value)} · variação 30d: ${formatPercent(fx.data.quotes[0].changeMonthPct, 1)}`}
        >
          <InfoTooltip>
            O câmbio flutuante funciona como amortecedor de choques externos, mas a depreciação pode repassar para a
            inflação doméstica. Reservas internacionais altas dão colchão para o Banco Central atuar em momentos de
            estresse cambial.
          </InfoTooltip>
        </StatCard>
      ) : (
        <LoadingCard label="Câmbio (USD/BRL) e reservas" />
      )}

      {/* KPI 4 — Alavancagem bancária / expansão monetária */}
      {monetary.data && credit.data ? (
        (() => {
          const multiplier = credit.data.latest.value.totalCreditBalance_BRLbi / monetary.data.latest.value.monetaryBase_BRLbi
          const alert = worstAlertLevel([
            evaluateDefaultRate(credit.data.latest.value.defaultRatePct).level,
            evaluateBankingSpread(credit.data.latest.value.bankingSpreadPct).level,
          ])
          const alertLabel = alert === 'green' ? 'Expansão saudável' : alert === 'amber' ? 'Atenção' : 'Esticada'
          return (
            <StatCard
              label="Alavancagem bancária / expansão monetária"
              value={`${formatNumber(multiplier, 1)}x`}
              badge={<AlertBadge level={alert} label={alertLabel} />}
              helpText={`Crédito total / base monetária · inadimplência ${formatPercent(credit.data.latest.value.defaultRatePct, 1)} · spread ${formatPercent(credit.data.latest.value.bankingSpreadPct, 1)}`}
            >
              <InfoTooltip>
                Mostra quantas vezes o estoque de crédito na praça é maior que a base monetária emitida pelo BC — o
                efeito multiplicador do sistema bancário. Inadimplência e spread altos sinalizam que essa expansão
                pode estar esticada, não saudável.
              </InfoTooltip>
            </StatCard>
          )
        })()
      ) : (
        <LoadingCard label="Alavancagem bancária / expansão monetária" />
      )}
    </div>
  )
}
