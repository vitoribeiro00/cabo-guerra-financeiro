export interface SidraRow {
  D4C: string // código da variável (produto/classificação)
  V: string // valor, ou ".." / "-" quando não há dado
}

/** Soma valores (em toneladas) da LSPA/IBGE-SIDRA para um conjunto de códigos de produto, ignorando células sem dado ("..", "-"). */
export function sumSidraTonnes(rows: SidraRow[], variableCodes: string[]): number {
  const codeSet = new Set(variableCodes)
  let total = 0
  let found = false
  for (const row of rows) {
    if (!codeSet.has(row.D4C)) continue
    const value = Number(row.V)
    if (!Number.isFinite(value)) continue
    total += value
    found = true
  }
  if (!found) throw new Error('Nenhum valor numérico encontrado no IBGE-SIDRA para os códigos solicitados.')
  return total
}
