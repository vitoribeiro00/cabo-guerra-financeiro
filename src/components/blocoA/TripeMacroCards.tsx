import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { AlertBadge } from '@/components/shared/AlertBadge'
import { Card } from '@/components/shared/Section'
import { useFiscalSnapshot, useFxBasket, useIpca12mSeries } from '@/hooks/useMacroSeries'
import { formatPercent } from '@/services/macro/formatters'
import { IPCA_TARGET, IPCA_TOLERANCE, evaluateFiscalPrimary, evaluateIpca12m } from '@/services/macro/rules'

function InflationCard() {
  const ipca = useIpca12mSeries()
  if (!ipca.data) return <Card>Carregando IPCA…</Card>
  const alert = evaluateIpca12m(ipca.data.latest.value)
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-ink-primary">Meta de inflação</h3>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>
      <p className="text-3xl font-semibold text-ink-primary">{formatPercent(ipca.data.latest.value, 2)}</p>
      <p className="text-sm text-ink-muted">
        IPCA 12m · centro da meta {formatPercent(IPCA_TARGET, 1)} · banda {formatPercent(IPCA_TARGET - IPCA_TOLERANCE, 1)} a{' '}
        {formatPercent(IPCA_TARGET + IPCA_TOLERANCE, 1)}
      </p>
      <InfoTooltip>
        O regime de metas define um centro e uma banda de tolerância para o IPCA acumulado em 12 meses. Ficar fora da
        banda pressiona o Copom a agir — para cima (juro sobe) ou para baixo (juro cai), dependendo do desvio.
      </InfoTooltip>
      <DataSourceBadge source={ipca.data.source} sourceLabel={ipca.data.sourceLabel} asOf={ipca.data.asOf} periodicity={ipca.data.periodicity} />
    </Card>
  )
}

function FxCard() {
  const fx = useFxBasket()
  if (!fx.data) return <Card>Carregando câmbio…</Card>
  const usd = fx.data.quotes[0]
  const reading = usd.changeMonthPct > 2 ? 'repasse inflacionário no radar' : 'amortecedor funcionando sem pressão relevante'
  return (
    <Card className="flex flex-col gap-3">
      <h3 className="font-semibold text-ink-primary">Câmbio flutuante</h3>
      <p className="text-3xl font-semibold text-ink-primary">R$ {usd.rate.toFixed(2)}</p>
      <p className="text-sm text-ink-muted">
        Variação 30d: {formatPercent(usd.changeMonthPct, 1)} · 12m: {formatPercent(usd.changeYearPct, 1)}
      </p>
      <p className="text-sm text-ink-secondary">Leitura: {reading}.</p>
      <InfoTooltip>
        Com câmbio flutuante, o Banco Central não defende um valor fixo — a moeda absorve choques externos. O
        trade-off: depreciação forte pode repassar para preços domésticos (inflação importada).
      </InfoTooltip>
      <DataSourceBadge source={fx.data.source} sourceLabel={fx.data.sourceLabel} asOf={fx.data.asOf} periodicity={fx.data.periodicity} />
    </Card>
  )
}

function FiscalCard() {
  const fiscal = useFiscalSnapshot()
  if (!fiscal.data) return <Card>Carregando resultado fiscal…</Card>
  const alert = evaluateFiscalPrimary(fiscal.data.primarioGovCentralPctGDP)
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-ink-primary">Resultado fiscal</h3>
        <AlertBadge level={alert.level} label={alert.label} />
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-ink-muted">Primário (Gov. Central)</p>
          <p className="font-semibold text-ink-primary">{formatPercent(fiscal.data.primarioGovCentralPctGDP, 1)} do PIB</p>
        </div>
        <div>
          <p className="text-ink-muted">Primário (Setor Público)</p>
          <p className="font-semibold text-ink-primary">{formatPercent(fiscal.data.primarioSetorPublicoPctGDP, 1)} do PIB</p>
        </div>
        <div>
          <p className="text-ink-muted">Nominal (c/ juros)</p>
          <p className="font-semibold text-ink-primary">{formatPercent(fiscal.data.nominalPctGDP, 1)} do PIB</p>
        </div>
        <div>
          <p className="text-ink-muted">Meta de primário</p>
          <p className="font-semibold text-ink-primary">{formatPercent(fiscal.data.metaPrimarioPctGDP, 1)} do PIB</p>
        </div>
      </div>
      <InfoTooltip>
        O resultado primário exclui juros da dívida; o nominal os inclui. Com Selic alta, o nominal piora mesmo que o
        primário melhore — é o custo fiscal direto da política monetária apertada.
      </InfoTooltip>
      <DataSourceBadge source={fiscal.data.source} sourceLabel={fiscal.data.sourceLabel} asOf={fiscal.data.asOf} periodicity={fiscal.data.periodicity} />
    </Card>
  )
}

export function TripeMacroCards() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <InflationCard />
      <FxCard />
      <FiscalCard />
    </div>
  )
}
