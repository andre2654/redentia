/**
 * Papel e justificativa de cada empresa numa tese, guardados por pouco tempo
 * no servidor (auditoria #67).
 *
 * A página do ativo lê do detalhe da tese só o papel e a justificativa da
 * empresa; o detalhe chega a 616 KB (bancos-brasileiros) e era baixado inteiro
 * a cada SSR de cada ativo que está em tese. Aqui fica só o mapa
 * ticker → { role, rationale }, pelo mesmo prazo da lista de teses
 * (theses-feed, 5 min) e da borda do /tese (s-maxage=300). A página do ativo
 * não mostra data nem hora desse trecho. Falha não fica guardada; leituras
 * simultâneas da mesma tese dividem o mesmo pedido.
 */
export interface PapelNaTese { role?: string | null, rationale?: string | null }
export type MapaDePapeis = Map<string, PapelNaTese>
type Empresa = { ticker?: string | null, role?: string | null, rationale?: string | null }

export const PAPEIS_TTL_MS = 5 * 60_000
/**
 * Resposta boa (200) com a lista de empresas vazia: guardada só 30 s. A lista de teses
 * diz que o ticker está na tese, então um detalhe sem empresas é estado de passagem (tese
 * sendo editada), não dado bom para 5 min; 30 s só evita reler a cada SSR.
 */
export const PAPEIS_VAZIO_TTL_MS = 30_000
/** teto de teses guardadas por processo (as mais antigas saem primeiro) */
export const PAPEIS_TETO = 200

export function mapaDePapeis(companies: readonly Empresa[] | null | undefined): MapaDePapeis {
  const m: MapaDePapeis = new Map()
  for (const c of companies ?? []) {
    const t = (c.ticker ?? '').toUpperCase()
    if (t && !m.has(t)) m.set(t, { role: c.role, rationale: c.rationale })
  }
  return m
}

export function memoriaDePapeis(
  ler: (slug: string) => Promise<MapaDePapeis>,
  ttlMs = PAPEIS_TTL_MS,
  agora = () => Date.now(),
  { vazioTtlMs = PAPEIS_VAZIO_TTL_MS, teto = PAPEIS_TETO }: { vazioTtlMs?: number, teto?: number } = {},
) {
  const guardados = new Map<string, { em: number, ttl: number, p: Promise<MapaDePapeis> }>()
  const ler2 = (slug: string): Promise<MapaDePapeis> => {
    const t = agora()
    // vencidas saem (o mapa é pequeno: até `teto` teses)
    for (const [k, v] of guardados) if (t - v.em >= v.ttl) guardados.delete(k)
    const hit = guardados.get(slug)
    if (hit) return hit.p
    const p = ler(slug)
    const entrada = { em: t, ttl: ttlMs, p }
    guardados.set(slug, entrada)
    p.then(
      (m) => { if (m.size === 0) entrada.ttl = Math.min(entrada.ttl, vazioTtlMs) },
      () => { if (guardados.get(slug) === entrada) guardados.delete(slug) },
    )
    // teto: a mais antiga primeiro (ordem de inserção)
    while (guardados.size > teto) guardados.delete(guardados.keys().next().value!)
    return p
  }
  return Object.assign(ler2, { tamanho: () => guardados.size })
}
