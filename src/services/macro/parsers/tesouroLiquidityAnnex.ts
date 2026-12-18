type SheetRow = (string | number | Date | null | undefined)[]

export interface ParsedLiquidityCushion {
  asOf: string
  cushionBRLbi: number
  monthsCovered: number
}

function toFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/**
 * Extrai o ponto mais recente da aba "6.1 - Reserva de Liquidez" do anexo
 * (XLSX) do Relatório Mensal da Dívida do Tesouro Nacional — colunas "Mês",
 * "Reserva de Liquidez (R$ Bilhões)", "Valor Prudencial (3 meses)" (não
 * usada aqui) e "Índice de Liquidez (Meses)", já calculado pelo próprio
 * Tesouro. Busca pela última linha com os 4 campos preenchidos, em vez de
 * uma posição fixa, pois o número de linhas cresce a cada mês publicado.
 */
export function extractLiquidityCushion(rows: SheetRow[]): ParsedLiquidityCushion {
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]
    const date = row[0]
    const cushion = toFiniteNumber(row[1])
    const monthsCovered = toFiniteNumber(row[3])
    if (date instanceof Date && cushion !== null && monthsCovered !== null) {
      return { asOf: date.toISOString().slice(0, 10), cushionBRLbi: cushion, monthsCovered }
    }
  }
  throw new Error('Nenhuma linha de dados encontrada na aba "6.1 - Reserva de Liquidez" do anexo do RMD.')
}
