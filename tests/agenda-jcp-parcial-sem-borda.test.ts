/**
 * Revisão da leva 2b, A3 (Auditoria #69): com `retry: 0`, uma falha única de
 * uma das leituras da agenda (`/dividends/recent` ou `/dividends/upcoming`)
 * deixava o hub /dividendos/agenda sem os cartões do mês e o /jcp sem metade
 * dos avisos, publicados na borda (1 h + SWR; 15 min). Agora, com a leitura
 * parcial: as APIs respondem `no-store` e as páginas `private, no-store`; a
 * leitura completa continua pública como antes.
 *
 * Comportamento de ponta a ponta no `node --test`: os handlers de verdade
 * (`server/api/…`), a página de verdade montada (tests/montar-sfc.ts) e só o
 * backend (`$fetch` por caminho) e o runtime do Nitro/Nuxt como dublês.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defineComponent, h, ref } from 'vue'
import { globais, ladoDoNuxt, renderizar, urlDe } from './montar-sfc.ts'

const HOJE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
const item = (ticker: string, payment_date: string, type = 'JCP') => ({
  ticker, type, label: type === 'JCP' ? 'JCP' : 'Dividendo', rate: '0.5', payment_date, last_date_prior: payment_date, name: ticker,
})
let falhar: 'recent' | 'upcoming' | null = null
const backend = async (url: string) => {
  const caminho = url.replace('http://api.teste/api', '')
  if (falhar && caminho.includes(`/dividends/${falhar}`)) throw Object.assign(new Error('503'), { statusCode: 503 })
  if (caminho.startsWith('/dividends/recent')) return { total: 1, data: [{ date: HOJE, count: 1, items: [item('ITSA4', HOJE)] }] }
  if (caminho.startsWith('/dividends/upcoming')) return { total: 1, data: [{ date: HOJE, count: 1, items: [item('BBAS3', HOJE)] }] }
  throw new Error(caminho)
}

type Evento = { cabecalhos: Record<string, string> }
const handlers: Record<string, (e: Evento) => Promise<unknown>> = {}
globais({
  defineEventHandler: (f: unknown) => f,
  setHeader: (e: Evento, k: string, v: string) => { e.cabecalhos[k] = v },
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }),
  $fetch: async (url: string) => (url.startsWith('/api/') ? handlers[url]!({ cabecalhos: {} }) : backend(url)),
})
handlers['/api/dividendos/agenda'] = (await import('../server/api/dividendos/agenda/index.get.ts')).default as never
handlers['/api/jcp'] = (await import('../server/api/jcp.get.ts')).default as never
const { limparCacheAgenda } = await import('../app/utils/agendaDividendos.ts')

async function api(url: string) {
  limparCacheAgenda()
  const e: Evento = { cabecalhos: {} }
  const corpo = await handlers[url]!(e) as Record<string, unknown>
  return { cc: e.cabecalhos['cache-control'], corpo }
}

for (const qual of ['recent', 'upcoming'] as const) {
  test(`APIs com /dividends/${qual} falhando uma vez: no-store e marcadas parciais`, async () => {
    falhar = qual
    const ag = await api('/api/dividendos/agenda')
    assert.equal(ag.cc, 'no-store')
    assert.equal(ag.corpo.parcial, true)
    const jcp = await api('/api/jcp')
    assert.equal(jcp.cc, 'no-store')
    assert.equal(jcp.corpo.ok, true, 'a metade que chegou continua na tela')
    assert.equal(jcp.corpo.parcial, true)
    falhar = null
  })
}

test('APIs com as leituras completas: públicas como antes, sem a marca', async () => {
  falhar = null
  for (const url of ['/api/dividendos/agenda', '/api/jcp']) {
    const r = await api(url)
    assert.equal(r.cc, 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600', url)
    assert.equal(r.corpo.parcial, undefined, url)
  }
})

// as páginas: SSR de verdade, com o useAsyncData chamando o handler pelo $fetch
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
const componentes = Object.fromEntries(['CalcBand', 'CalcSplit', 'NuEyebrow', 'NuFaqAccordion', 'NuxtLink', 'AgendaCartoes', 'AgendaLista', 'AgendaTabela', 'NuLinkSeta', 'NuVejaTambem'].map((n) => [n, Casca]))

async function pagina(arquivo: string) {
  limparCacheAgenda()
  ladoDoNuxt('server')
  const cc = ref<string | undefined>('public, s-maxage=3600, stale-while-revalidate=86400') // o que o middleware pôs
  globais({
    useResponseHeader: () => cc,
    useAsyncData: async (_k: string, fn: () => Promise<unknown>) => ({ data: ref(await fn()), error: ref(null) }),
    usePageSeo: () => {},
    useHead: () => {},
    proverSobreDoContexto: () => {},
    createError: (e: unknown) => Object.assign(new Error('erro'), e as object),
  })
  const Pagina = (await import(urlDe(arquivo))).default
  try {
    await renderizar(Pagina, {}, componentes).catch((e) => { if (!/aviso do Vue/.test(String(e))) throw e })
  } finally { ladoDoNuxt(null) }
  return cc.value
}

for (const arquivo of ['app/pages/dividendos/agenda/index.vue', 'app/pages/jcp.vue']) {
  test(`${arquivo}: leitura parcial → private, no-store; completa → a política do middleware`, async () => {
    falhar = 'upcoming'
    assert.equal(await pagina(arquivo), 'private, no-store')
    falhar = 'recent'
    assert.equal(await pagina(arquivo), 'private, no-store')
    falhar = null
    assert.equal(await pagina(arquivo), 'public, s-maxage=3600, stale-while-revalidate=86400')
  })
}
