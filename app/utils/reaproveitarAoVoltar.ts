/**
 * Voltar para uma página sem refazer as leituras (auditoria 17/12/2026, #87):
 * o `getCachedData` padrão do Nuxt 4 só reaproveita o payload na hidratação e
 * `purgeCachedData` apaga o dado quando a página desmonta, então voltar ao
 * ativo refazia 12 GETs. Com estas duas peças, o `useAsyncData` reaproveita o
 * dado que a página já tinha (o mesmo objeto, com a mesma data) por no máximo
 * `maxMs` (o s-maxage da própria página) contados de quando ele foi lido;
 * depois disso, ou num refresh pedido, busca de novo. O dado guardado é o
 * público da página (sem sessão: o mesmo que a borda serve a todos); o que
 * depende da conta é lido de novo a cada montagem, fora daqui.
 *
 * Memória (revisão final, M1): com `getCachedData` próprio o Nuxt deixa de
 * apagar o dado ao desmontar (`asyncData.js`, `_off`: só com o getter padrão).
 * Por isso quem apaga é este módulo: a leitura vencida sai de
 * `nuxtApp.payload.data` e de `nuxtApp._asyncData`, e só as `maximo` leituras
 * mais recentes ficam guardadas (a da página montada nunca é apagada).
 *
 *   const { data } = await useAsyncData(chave, lidoAgora(chave, handler), { getCachedData: reaproveitarPor(120_000) })
 */
type EntradaAsync = { _init?: boolean }
export type NuxtComPayload = {
  isHydrating?: boolean
  payload: { data: Record<string, unknown>; _errors?: Record<string, unknown> }
  static?: { data: Record<string, unknown> }
  _asyncData?: Record<string, EntradaAsync | undefined>
  _asyncDataPromises?: Record<string, unknown>
}

/** Quantos dados de página ficam guardados para o "voltar", no máximo. */
export const GUARDADOS_NO_MAXIMO = 5

/** Quando cada chave foi lida; ordem de inserção = da leitura mais antiga para a mais nova. */
const lidoEm = new Map<string, number>()

function marcar(chave: string, em: number) {
  lidoEm.delete(chave)
  lidoEm.set(chave, em)
}

/** Tira a chave da memória da aba, como o `clearNuxtData` do Nuxt, sem mexer em página montada. */
function esquecer(nuxtApp: NuxtComPayload, chave: string): void {
  // montada ou em voo: fica marcada para a próxima poda (senão o dado sairia do controle)
  if (montada(nuxtApp, chave)) return
  lidoEm.delete(chave)
  const entrada = nuxtApp._asyncData?.[chave]
  delete nuxtApp.payload.data[chave]
  if (nuxtApp.payload._errors) delete nuxtApp.payload._errors[chave]
  if (entrada && nuxtApp._asyncData) delete nuxtApp._asyncData[chave]
}

function montada(nuxtApp: NuxtComPayload, chave: string): boolean {
  return nuxtApp._asyncData?.[chave]?._init === true || nuxtApp._asyncDataPromises?.[chave] != null
}

/**
 * Apaga as leituras vencidas e as que passam do teto (as mais antigas primeiro),
 * deixando lugar para `atual`. Página montada ou leitura em voo não sai.
 */
function podar(nuxtApp: NuxtComPayload, atual: string, maxMs: number, maximo: number, agora: number): void {
  for (const [chave, em] of [...lidoEm]) {
    if (chave !== atual && agora - em > maxMs) esquecer(nuxtApp, chave)
  }
  const outras = [...lidoEm.keys()].filter((c) => c !== atual)
  let sobra = outras.length - Math.max(0, maximo - 1)
  for (const chave of outras) {
    if (sobra <= 0) break
    if (montada(nuxtApp, chave)) continue
    esquecer(nuxtApp, chave)
    sobra--
  }
}

/**
 * Embrulha o handler: grava quando o dado da chave foi lido (só no navegador)
 * e poda o que venceu ou passou do teto. O Nuxt chama o handler com o `nuxtApp`.
 */
export function lidoAgora<T>(
  chave: string,
  handler: () => Promise<T>,
  agora: () => number = Date.now,
  opcoes: { maxMs?: number; maximo?: number } = {},
): (nuxtApp?: NuxtComPayload) => Promise<T> {
  const { maxMs = Infinity, maximo = GUARDADOS_NO_MAXIMO } = opcoes
  return async (nuxtApp?: NuxtComPayload) => {
    const r = await handler()
    if (typeof window !== 'undefined') {
      marcar(chave, agora())
      if (nuxtApp?.payload) podar(nuxtApp, chave, maxMs, maximo, agora())
    }
    return r
  }
}

/** `getCachedData` que devolve o dado da página por até `maxMs` depois de lido. */
export function reaproveitarPor<T = unknown>(
  maxMs: number,
  agora: () => number = Date.now,
  opcoes: { maximo?: number } = {},
) {
  const { maximo = GUARDADOS_NO_MAXIMO } = opcoes
  return (chave: string, nuxtApp: NuxtComPayload, ctx?: { cause?: string }): T | undefined => {
    // hidratação: o payload do SSR, como o padrão do Nuxt; a idade conta daqui
    if (nuxtApp.isHydrating) {
      const d = nuxtApp.payload.data[chave]
      if (d !== undefined && !lidoEm.has(chave)) marcar(chave, agora())
      return d as T | undefined
    }
    // refresh pedido (botão, watch): sempre busca
    if (ctx?.cause && ctx.cause !== 'initial') return undefined
    podar(nuxtApp, chave, maxMs, maximo, agora())
    const quando = lidoEm.get(chave)
    if (quando == null) return undefined
    // vencido: apaga e busca de novo
    if (agora() - quando > maxMs) {
      esquecer(nuxtApp, chave)
      return undefined
    }
    // dado ausente (falha, página que caiu) nunca conta como guardado
    return (nuxtApp.payload.data[chave] ?? undefined) as T | undefined
  }
}

/** Só para teste. */
export function esquecerLeituras(): void { lidoEm.clear() }
/** Só para teste: as chaves com leitura marcada, da mais antiga para a mais nova. */
export function chavesLidas(): string[] { return [...lidoEm.keys()] }
