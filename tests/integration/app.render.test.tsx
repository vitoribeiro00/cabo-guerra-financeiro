import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { queryClient } from '@/lib/queryClient'

describe('App — fluxo principal (e2e simples)', () => {
  beforeEach(() => {
    // Força todos os conectores ao caminho de fallback — determinístico, sem rede real em CI.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('rede desabilitada em teste')))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    queryClient.clear()
  })

  it('renderiza o hero, mostra fallback, troca de aba e calcula o alerta de liquidez corretamente', async () => {
    // httpClient.ts faz retry com backoff antes de desistir e cair no fallback;
    // com `fetch` sempre falhando, a cadeia de retries de todos os domínios
    // pode levar alguns segundos reais.
    render(<App />)

    expect(await screen.findByText(/Termômetro Macro BR/i)).toBeInTheDocument()

    // Bloco A (aba padrão) visível.
    expect(await screen.findByText('Tripé macroeconômico')).toBeInTheDocument()

    // Com fetch sempre falhando, todo indicador cai para fallback — o selo aparece em vários cards.
    const fallbackBadges = await screen.findAllByText('Dados demonstrativos')
    expect(fallbackBadges.length).toBeGreaterThan(0)

    // Troca para o Bloco B (Dívida & liquidez).
    fireEvent.click(screen.getByRole('tab', { name: 'Dívida & liquidez' }))

    expect(await screen.findByText('Composição da Dívida Pública Federal')).toBeInTheDocument()
    expect(screen.queryByText('Tripé macroeconômico')).not.toBeInTheDocument()

    // Colchão mockado (670/230 ≈ 2,91 meses) cai abaixo de 3 meses -> crítico (red).
    const liquidityBadge = await screen.findByTestId('alert-badge-liquidity')
    expect(liquidityBadge).toHaveAttribute('data-level', 'red')
  }, 15000)
})
