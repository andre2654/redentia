// Só os campos da conta entram no link. Nunca replique a URL da sessão.
export function linkSimulacao(caminho: string, campos: Record<string, number | string | null | undefined>) {
  const query = new URLSearchParams()
  for (const [chave, valor] of Object.entries(campos)) {
    if (valor == null || valor === '' || (typeof valor === 'number' && !Number.isFinite(valor))) continue
    query.set(chave, String(valor))
  }
  return query.size ? caminho + '?' + query.toString() : caminho
}

export function numeroSimulacao(valor: unknown, minimo = 0) {
  if (typeof valor !== 'string' || !/^-?\d+(?:[.,]\d+)?$/.test(valor)) return null
  const n = Number(valor.replace(',', '.'))
  return Number.isFinite(n) && n >= minimo ? n : null
}
