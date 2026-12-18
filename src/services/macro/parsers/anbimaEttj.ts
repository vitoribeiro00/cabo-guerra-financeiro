import type { EttjVertex } from '../types.ts'

export interface ParsedAnbimaEttj {
  asOf: string
  vertices: EttjVertex[]
}

/** "16/12/2026" -> "2026-12-16" */
function parseBrDate(ddmmyyyy: string): string {
  const [day, month, year] = ddmmyyyy.split('/')
  return `${year}-${month}-${day}`
}

function parseBrNumber(raw: string): number {
  return Number(raw.trim().replace(/\./g, '').replace(',', '.'))
}

/**
 * Parseia o CSV de "Estimação da ETTJ" da ANBIMA
 * (`https://www.anbima.com.br/informacoes/est-termo/CZ-down.asp`, texto
 * latin-1, separado por `;`). A primeira linha traz a data de referência; a
 * segunda tabela do arquivo ("ETTJ Inflação Implícita") tem as colunas
 * Vertices (dias úteis) / ETTJ IPCA / ETTJ PREF / Inflação Implícita — usamos
 * a coluna ETTJ PREF (curva nominal) como curva de juros futura do app.
 * Vértices em dias úteis convertidos para meses (÷21, padrão do mercado
 * brasileiro de 21 dias úteis/mês).
 */
export function parseAnbimaEttjCsv(csvText: string): ParsedAnbimaEttj {
  const lines = csvText.split(/\r?\n/)
  const firstLine = lines[0] ?? ''
  const dateMatch = firstLine.match(/^(\d{2}\/\d{2}\/\d{4})/)
  if (!dateMatch) throw new Error('Não foi possível ler a data de referência do arquivo ANBIMA.')
  const asOf = parseBrDate(dateMatch[1])

  const headerIndex = lines.findIndex((line) => line.replace(/\s/g, '').toLowerCase().startsWith('vertices;'))
  if (headerIndex === -1) throw new Error('Não foi possível localizar a tabela de vértices no arquivo ANBIMA.')

  const vertices: EttjVertex[] = []
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const cols = line.split(';')
    const days = Number(cols[0]?.replace(/\./g, ''))
    const prefRaw = cols[2]?.trim()
    if (!Number.isFinite(days) || !prefRaw) continue
    const rate = parseBrNumber(prefRaw)
    if (!Number.isFinite(rate)) continue
    vertices.push({ vertexMonths: Math.round(days / 21), rate })
  }

  if (vertices.length === 0) throw new Error('Nenhum vértice válido encontrado no arquivo ANBIMA.')
  return { asOf, vertices }
}
