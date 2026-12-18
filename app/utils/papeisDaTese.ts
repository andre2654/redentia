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

export function mapaDePapeis(companies: readonly Empresa[] | null | undefined): MapaDePapeis {
  const m: MapaDePapeis = new Map()
  for (const c of companies ?? []) {
    const t = (c.ticker ?? '').toUpperCase()
    if (t && !m.has(t)) m.set(t, { role: c.role, rationale: c.rationale })
  }
  return m
}

export function memoriaDePapeis(ler: (slug: string) => Promise<MapaDePapeis>, ttlMs = PAPEIS_TTL_MS, agora = () => Date.now()) {
  const guardados = new Map<string, { em: number, p: Promise<MapaDePapeis> }>()
  return (slug: string): Promise<MapaDePapeis> => {
    const hit = guardados.get(slug)
    if (hit && agora() - hit.em < ttlMs) return hit.p
    const p = ler(slug)
    guardados.set(slug, { em: agora(), p })
    p.catch(() => { if (guardados.get(slug)?.p === p) guardados.delete(slug) })
    return p
  }
}
