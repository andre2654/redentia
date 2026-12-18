/**
 * Revisão da leva 2b, A3 (varredura das leituras que passaram a `retry: 0`,
 * Auditoria #69): onde uma falha única fazia uma página ou API sair "sem a
 * seção, pública", agora sai sem cache compartilhado.
 *  - /acoes-que-pagam-dividendos e a de mensais: ranking que não carregou ou
 *    incompleto → private, no-store (a API já dizia no-store);
 *  - /graficos e /api/graficos: gráfico que falhou → private/no-store (era
 *    um dia público sem o gráfico);
 *  - /api/theses, /api/setor/{slug}/pares e /api/dividendos-pagador/{t}:
 *    a resposta vazia da falha sai no-store (era pública 5 min a 1 h).
 * Handlers e páginas de verdade; só o backend e o runtime são dublês.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defineComponent, h, ref } from 'vue'
import { globais, ladoDoNuxt, renderizar, urlDe } from './montar-sfc.ts'
import { defineCachedFunction, limpar } from './cache-nitro-dubles.ts'

type Evento = { cabecalhos: Record<string, string>; context: { params: Record<string, string> } }
const ev = (params: Record<string, string> = {}): Evento => ({ cabecalhos: {}, context: { params } })
let backendFalha = true
globais({
  defineCachedFunction,
  defineEventHandler: (f: unknown) => f,
  setHeader: (e: Evento, k: string, v: string) => { e.cabecalhos[k] = v },
  getRouterParam: (e: Evento, k: string) => e.context.params[k],
  getQuery: () => ({ ticker: 'ITUB4' }),
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api', public: {} }),
  $fetch: async () => { if (backendFalha) throw Object.assign(new Error('503'), { statusCode: 503 }); return {} },
  fetchThesesCached: async () => { throw new Error('503') },
  fetchSetorLinhasCached: async () => { throw new Error('503') },
  fetchTesesPainel: async () => ({ teses: {} }),
  FEATURED_TICKERS: ['ITUB4'],
})
const { fetchDividendPayers } = await import('../server/utils/dividend-payers.ts')
globais({ fetchDividendPayers })

test('/api/graficos com os gráficos falhando: parcial e no-store', async () => {
  const handler = (await import('../server/api/graficos.get.ts')).default as unknown as (e: Evento) => Promise<{ parcial?: boolean; graficos: unknown[] }>
  const e = ev()
  const r = await handler(e)
  assert.equal(r.parcial, true)
  assert.equal(e.cabecalhos['cache-control'], 'no-store')
})

test('/api/theses, /api/setor/{slug}/pares e /api/dividendos-pagador/{t} em falha: vazios e no-store', async () => {
  limpar()
  for (const [arquivo, params] of [
    ['../server/api/theses.get.ts', {}],
    ['../server/api/setor/[slug]/pares.get.ts', { slug: 'financeiro' }],
    ['../server/api/dividendos-pagador/[ticker].get.ts', { ticker: 'ITUB4' }],
  ] as const) {
    const handler = (await import(arquivo)).default as (e: Evento) => Promise<unknown>
    const e = ev(params)
    await handler(e)
    assert.equal(e.cabecalhos['cache-control'], 'no-store', arquivo)
  }
})

// páginas: SSR de verdade com a resposta da API dada
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
async function pagina(arquivo: string, resposta: unknown, ccDoMiddleware = 'public, s-maxage=900, stale-while-revalidate=3600') {
  ladoDoNuxt('server')
  const cc = ref<string | undefined>(ccDoMiddleware)
  globais({
    useResponseHeader: () => cc,
    useAsyncData: async (_k: string, fn: () => Promise<unknown>) => ({ data: ref(await fn().catch(() => null)), error: ref(null), status: ref('success') }),
    $fetch: Object.assign(async () => { if (resposta instanceof Error) throw resposta; return resposta }, { raw: async () => ({}) }),
    usePageSeo: () => {}, useHead: () => {}, useSeoMeta: () => {}, useSiteOrigin: () => 'https://aportou.com.br',
    useRoute: () => ({ query: {}, path: '/', params: {} }), useRouter: () => ({ replace: () => {} }),
    proverSobreDoContexto: () => {},
  })
  const Pagina = (await import(urlDe(arquivo))).default
  const resolver = new Proxy({}, { get: (_t, n) => (typeof n === 'string' && /^[A-Z]/.test(n) ? Casca : undefined), has: () => true })
  try {
    await renderizar(Pagina, {}, resolver as never).catch((e) => { if (!/aviso do Vue|is not a function|Cannot read/.test(String(e))) throw e })
  } finally { ladoDoNuxt(null) }
  return cc.value
}

const { resultadoVazio } = await import('../app/utils/acoesDividendos.ts')
for (const arquivo of ['app/pages/acoes-que-pagam-dividendos.vue', 'app/pages/acoes-que-pagam-dividendos-mensais.vue']) {
  test(`${arquivo}: ranking incompleto ou que falhou → private, no-store; completo → a do middleware`, async () => {
    assert.equal(await pagina(arquivo, new Error('503')), 'private, no-store')
    assert.equal(await pagina(arquivo, { ...resultadoVazio('2026-12-17'), ok: true, incompleto: true }), 'private, no-store')
    assert.equal(await pagina(arquivo, { ...resultadoVazio('2026-12-17'), ok: true, incompleto: false }), 'public, s-maxage=900, stale-while-revalidate=3600')
  })
}

test('/graficos: gráfico que faltou → private, no-store; os três → a do middleware', async () => {
  assert.equal(await pagina('app/pages/graficos.vue', { graficos: [], dateModified: null, parcial: true }), 'private, no-store')
  assert.equal(await pagina('app/pages/graficos.vue', { graficos: [], dateModified: null }), 'public, s-maxage=900, stale-while-revalidate=3600')
})

test('/graficos: falta só de fonte externa (o SGS) → cache público curto, não no-store (revisão final, M2)', async () => {
  assert.equal(await pagina('app/pages/graficos.vue', { graficos: [], dateModified: null, parcial: true, soFonteExterna: true }), 'public, max-age=0, s-maxage=300')
  assert.equal(await pagina('app/pages/graficos.vue', null), 'private, no-store')
  // com sessão o middleware já pôs private, no-store (o layout mostra o nome): a página não o troca por público
  assert.equal(await pagina('app/pages/graficos.vue', { graficos: [], dateModified: null, parcial: true, soFonteExterna: true }, 'private, no-store'), 'private, no-store')
})
