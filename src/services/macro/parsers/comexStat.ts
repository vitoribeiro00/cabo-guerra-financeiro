export interface ComexStatListItem {
  coNcm: string
  metricKG: string
}

export interface ComexStatResponse {
  success: boolean
  data: { list: ComexStatListItem[] }
}

/** Soma o volume exportado (kg) do Comex Stat para um conjunto de códigos NCM. */
export function sumComexStatExportsKg(response: ComexStatResponse, ncmCodes: string[]): number {
  if (!response.success) throw new Error('Comex Stat retornou success=false.')
  const codeSet = new Set(ncmCodes)
  let totalKg = 0
  let found = false
  for (const item of response.data.list) {
    if (!codeSet.has(item.coNcm)) continue
    const kg = Number(item.metricKG)
    if (!Number.isFinite(kg)) continue
    totalKg += kg
    found = true
  }
  if (!found) throw new Error('Nenhum NCM solicitado encontrado na resposta do Comex Stat.')
  return totalKg
}
