/**
 * O catálogo da /busca (auditoria 17/12/2026, #76): o navegador decodificava o
 * /tickers-full inteiro (461 KB) e o /crypto (203 KB) para ler meia dúzia de
 * campos. Estas projeções guardam só os campos que `useBuscaIndex` lê, com os
 * MESMOS nomes e valores (a montagem no cliente não muda), e a resposta sai
 * com o `cache-control` que o backend mandou (o mesmo que o proxy
 * /api/backend/** repassava). Falha do backend = o mesmo status, sem corpo
 * inventado: a busca cai no estado de erro, como antes.
 */
type Linha = Record<string, unknown>

/** /tickers-full → as linhas que a busca usa (sem os apelidos `alias_of`), só com os campos lidos. */
export function projetarAtivos(corpo: unknown): { data: Linha[] } | Linha[] {
  const lista = Array.isArray(corpo) ? corpo : Array.isArray((corpo as { data?: unknown })?.data) ? (corpo as { data: unknown[] }).data : []
  const data: Linha[] = []
  for (const a of lista as Linha[]) {
    if (!a?.ticker || a.alias_of) continue
    const aliases = Array.isArray(a.aliases)
      ? (a.aliases as Linha[]).filter(x => x?.event_type === 'rename' && typeof x.old_symbol === 'string').map(x => ({ event_type: 'rename', old_symbol: x.old_symbol }))
      : undefined
    const l: Linha = { ticker: a.ticker }
    for (const k of ['name', 'price_date', 'market_price', 'change_percent', 'type', 'market_cap', 'currency'] as const) if (k in a) l[k] = a[k]
    if (aliases) l.aliases = aliases
    data.push(l)
  }
  return Array.isArray(corpo) ? data : { data }
}

/** /crypto → só os campos lidos (símbolo, nome, slug, preço em reais, variação, valor de mercado). */
export function projetarCripto(corpo: unknown): unknown {
  const c = corpo as { data?: unknown }
  if (!Array.isArray(c?.data)) return corpo
  return {
    data: (c.data as Linha[]).map((x) => {
      const l: Linha = {}
      for (const k of ['symbol', 'name', 'slug', 'price_brl', 'change_24h_pct', 'change_24h', 'market_cap_brl'] as const) if (x && k in x) l[k] = x[k]
      return l
    }),
  }
}
