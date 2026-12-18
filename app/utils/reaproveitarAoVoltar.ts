/**
 * Voltar para uma página sem refazer as leituras (auditoria 17/12/2026, #87):
 * o `getCachedData` padrão do Nuxt 4 só reaproveita o payload na hidratação e
 * `purgeCachedData` apaga o dado quando a página desmonta, então voltar ao
 * ativo refazia 12 GETs. Com estas duas peças, o `useAsyncData` reaproveita o
 * dado que a página já tinha (o mesmo objeto, com a mesma data) por no máximo
 * `maxMs` (o s-maxage da própria página) contados de quando ele foi lido;
 * depois disso, ou num refresh pedido, busca de novo.
 *
 *   const { data } = await useAsyncData(chave, lidoAgora(chave, handler), { getCachedData: reaproveitarPor(120_000) })
 */
type NuxtComPayload = { isHydrating?: boolean; payload: { data: Record<string, unknown> }; static?: { data: Record<string, unknown> } }

const lidoEm = new Map<string, number>()

/** Embrulha o handler: grava quando o dado da chave foi lido (só no navegador). */
export function lidoAgora<T>(chave: string, handler: () => Promise<T>, agora: () => number = Date.now): () => Promise<T> {
  return async () => {
    const r = await handler()
    if (typeof window !== 'undefined') lidoEm.set(chave, agora())
    return r
  }
}

/** `getCachedData` que devolve o dado da página por até `maxMs` depois de lido. */
export function reaproveitarPor<T = unknown>(maxMs: number, agora: () => number = Date.now) {
  return (chave: string, nuxtApp: NuxtComPayload, ctx?: { cause?: string }): T | undefined => {
    // hidratação: o payload do SSR, como o padrão do Nuxt; a idade conta daqui
    if (nuxtApp.isHydrating) {
      const d = nuxtApp.payload.data[chave]
      if (d !== undefined && !lidoEm.has(chave)) lidoEm.set(chave, agora())
      return d as T | undefined
    }
    // refresh pedido (botão, watch): sempre busca
    if (ctx?.cause && ctx.cause !== 'initial') return undefined
    const quando = lidoEm.get(chave)
    if (quando == null || agora() - quando > maxMs) return undefined
    // dado ausente (falha, página que caiu) nunca conta como guardado
    return (nuxtApp.payload.data[chave] ?? undefined) as T | undefined
  }
}

/** Só para teste. */
export function esquecerLeituras(): void { lidoEm.clear() }
