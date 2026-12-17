import { DataSourceBadge } from '@/components/layout/DataSourceBadge'
import { InfoTooltip } from '@/components/layout/InfoTooltip'
import { Card } from '@/components/shared/Section'
import { useFxBasket } from '@/hooks/useMacroSeries'
import { formatNumber, formatPercent } from '@/services/macro/formatters'

export function FxPanel() {
  const fx = useFxBasket()
  if (!fx.data) return <Card>Carregando câmbio…</Card>

  const data = fx.data

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-ink-primary">Câmbio entre as principais moedas</h3>
        <DataSourceBadge source={data.source} sourceLabel={data.sourceLabel} asOf={data.asOf} periodicity={data.periodicity} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-muted">
              <th className="pb-2 font-medium">Par</th>
              <th className="pb-2 font-medium">Cotação</th>
              <th className="pb-2 font-medium">Dia</th>
              <th className="pb-2 font-medium">Mês</th>
              <th className="pb-2 font-medium">Ano</th>
              <th className="pb-2 font-medium">Origem</th>
            </tr>
          </thead>
          <tbody>
            {data.quotes.map((quote) => (
              <tr key={quote.pair} className="border-t border-line-hairline">
                <td className="py-2 font-medium text-ink-primary">{quote.pair}</td>
                <td className="py-2 text-ink-primary">{formatNumber(quote.rate, quote.pair === 'DXY' ? 1 : 2)}</td>
                <td className={`py-2 ${quote.changeDayPct >= 0 ? 'text-status-good' : 'text-status-critical'}`}>{formatPercent(quote.changeDayPct, 1)}</td>
                <td className={`py-2 ${quote.changeMonthPct >= 0 ? 'text-status-good' : 'text-status-critical'}`}>{formatPercent(quote.changeMonthPct, 1)}</td>
                <td className={`py-2 ${quote.changeYearPct >= 0 ? 'text-status-good' : 'text-status-critical'}`}>{formatPercent(quote.changeYearPct, 1)}</td>
                <td className="py-2 text-xs text-ink-muted">{quote.source === 'live' ? 'ao vivo' : 'fallback'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InfoTooltip>
        DXY é o índice do dólar contra uma cesta de moedas fortes — sobe quando o dólar se fortalece globalmente,
        pressionando todas as moedas emergentes, não só o Real. EUR/BRL e CNY/BRL vêm de referência diária do Banco
        Central Europeu (frankfurter.app), não são cotação intradiária como o USD/BRL (PTAX).
      </InfoTooltip>
    </Card>
  )
}
