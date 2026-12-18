/**
 * Revisão final do front, M1: o "voltar ao ativo" (#87) usa `getCachedData` próprio, e com ele o
 * Nuxt 4 deixa de apagar o dado ao desmontar (`_off` só limpa com o getter padrão). Sem teto,
 * cada ativo visitado ficava em `nuxtApp.payload.data` e em `nuxtApp._asyncData` enquanto a aba
 * existisse. Este teste roda o `useAsyncData` DE VERDADE (node_modules/nuxt/dist/app/composables/
 * asyncData.js, com `import.meta.client` e as opções padrão do Nuxt 4.4) dentro de um effectScope
 * por página, com dublês só no `useNuxtApp` e nos módulos de erro/pronto do Nuxt.
 */
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { effectScope } from 'vue'
import type { EffectScope } from 'vue'

const ASYNC_DATA = new URL('../node_modules/nuxt/dist/app/composables/asyncData.js', import.meta.url).href
const dataUrl = (codigo: string) => 'data:text/javascript,' + encodeURIComponent(codigo)
// opções padrão do Nuxt 4.4 (@nuxt/schema: purgeCachedData e granularCachedData true, pendingWhenIdle false)
const CONFIG = dataUrl('export const asyncDataDefaults = {"deep":false}; export const purgeCachedData = true; export const granularCachedData = true; export const pendingWhenIdle = false;')
const NUXT = dataUrl('export function useNuxtApp() { return globalThis.__nuxtApp }')
const ERRO = dataUrl('export function createError(e) { return e instanceof Error ? e : Object.assign(new Error(String(e?.message ?? e)), e) }')
const PRONTO = dataUrl('export function onNuxtReady(fn) { fn() }')
const CLIENT_ONLY = dataUrl('export const clientOnlySymbol = Symbol.for("nuxt:client-only")')

registerHooks({
  resolve(especificador, contexto, proximo) {
    if (contexto.parentURL === ASYNC_DATA) {
      if (especificador === '#build/nuxt.config.mjs') return { url: CONFIG, shortCircuit: true }
      if (especificador === '../nuxt.js') return { url: NUXT, shortCircuit: true }
      if (especificador === './error.js') return { url: ERRO, shortCircuit: true }
      if (especificador === './ready.js') return { url: PRONTO, shortCircuit: true }
      if (especificador === '../components/client-only.js') return { url: CLIENT_ONLY, shortCircuit: true }
      if (especificador === '../../compiler/runtime') return { url: new URL('../node_modules/nuxt/dist/compiler/runtime/index.js', import.meta.url).href, shortCircuit: true }
    }
    return proximo(especificador, contexto)
  },
  load(url, contexto, proximo) {
    const r = proximo(url, contexto)
    if (url !== ASYNC_DATA) return r
    const fonte = String(r.source)
      .replace(/import\.meta\.client\b/g, 'true')
      .replace(/import\.meta\.(server|dev|prerender)\b/g, 'false')
    return { format: 'module', source: fonte, shortCircuit: true }
  },
})

;(globalThis as Record<string, unknown>).window = globalThis
const { useAsyncData } = await import(ASYNC_DATA) as { useAsyncData: (k: string, h: unknown, o: unknown) => Promise<unknown> & { data: { value: unknown } } }
const { lidoAgora, reaproveitarPor, esquecerLeituras, GUARDADOS_NO_MAXIMO } = await import('../app/utils/reaproveitarAoVoltar.ts')

type App = {
  isHydrating: boolean
  payload: { data: Record<string, unknown>; _errors: Record<string, unknown>; serverRendered: boolean }
  static: { data: Record<string, unknown> }
  _asyncData: Record<string, { data: { value: unknown }; _init?: boolean } | undefined>
  _asyncDataPromises: Record<string, unknown>
  hook: (nome: string, fn: unknown) => () => void
  hooks: { callHookParallel: () => Promise<void> }
  runWithContext: <T>(fn: () => T) => T
}
function novoApp(): App {
  const app: App = {
    isHydrating: false,
    payload: { data: {}, _errors: {}, serverRendered: true },
    static: { data: {} },
    _asyncData: {},
    _asyncDataPromises: {},
    hook: () => () => {},
    hooks: { callHookParallel: async () => {} },
    runWithContext: (fn) => fn(),
  }
  ;(globalThis as Record<string, unknown>).__nuxtApp = app
  return app
}

let relogio = 5_000_000
const agora = () => relogio
const PRAZO = 120_000
let pedidos = 0
const tick = () => new Promise((r) => setTimeout(r, 0))

/** Abre a página do ativo como o `useAcao` faz (mesma chave, mesmo embrulho, mesmo getter). */
async function abrir(ticker: string) {
  const chave = `acao:${ticker}`
  const scope: EffectScope = effectScope()
  let r!: Promise<unknown> & { data: { value: unknown } }
  scope.run(() => {
    r = useAsyncData(
      chave,
      lidoAgora(chave, async () => { pedidos++; return { ticker, serie: new Array(50).fill(1) } }, agora, { maxMs: PRAZO }),
      { getCachedData: reaproveitarPor(PRAZO, agora) },
    )
  })
  await r
  return { scope, dado: r.data.value }
}
/** Sai da página: desmonta e deixa o `nextTick` do `_off` do Nuxt rodar. */
async function sair(p: { scope: EffectScope }) { p.scope.stop(); await tick() }

/** Ativos cujo dado continua na memória da aba (payload ou entrada do useAsyncData). */
function guardados(app: App): string[] {
  const k = new Set<string>()
  for (const [c, v] of Object.entries(app.payload.data)) if (c.startsWith('acao:') && v !== undefined) k.add(c)
  for (const [c, e] of Object.entries(app._asyncData)) if (c.startsWith('acao:') && e?.data.value !== undefined) k.add(c)
  return [...k].sort()
}

const TICKERS = Array.from({ length: 20 }, (_, i) => `ATV${String(i).padStart(2, '0')}3`)

test(`20 ativos visitados em sequência: no máximo ${GUARDADOS_NO_MAXIMO} ficam na memória`, async () => {
  esquecerLeituras(); const app = novoApp(); pedidos = 0
  for (const t of TICKERS) { relogio += 2_000; await sair(await abrir(t)) }
  assert.equal(pedidos, 20)
  const g = guardados(app)
  assert.ok(g.length <= GUARDADOS_NO_MAXIMO, `guardados: ${g.length} (${g.join(', ')})`)
  // ficam os mais recentes
  assert.deepEqual(g, TICKERS.slice(-GUARDADOS_NO_MAXIMO).map((t) => `acao:${t}`).sort())
})

test('voltar dentro do prazo: 0 pedidos e o mesmo objeto', async () => {
  esquecerLeituras(); novoApp(); pedidos = 0
  const ida = await abrir('PETR4'); await sair(ida)
  relogio += 30_000
  await sair(await abrir('VALE3'))
  relogio += 30_000
  const antes = pedidos
  const volta = await abrir('PETR4')
  assert.equal(pedidos - antes, 0, 'voltar não busca de novo')
  assert.equal(volta.dado, ida.dado, 'o mesmo objeto que estava na tela')
  await sair(volta)
})

test('vencido: o dado sai da memória e voltar busca de novo', async () => {
  esquecerLeituras(); const app = novoApp(); pedidos = 0
  await sair(await abrir('PETR4'))
  relogio += PRAZO + 1
  await sair(await abrir('VALE3'))
  assert.ok(!('acao:PETR4' in app.payload.data), 'payload do vencido apagado')
  assert.equal(app._asyncData['acao:PETR4'], undefined, 'entrada do useAsyncData do vencido apagada')
  const antes = pedidos
  await sair(await abrir('PETR4'))
  assert.equal(pedidos - antes, 1)
})

test('a própria chave vencida, ao voltar: apagada antes de buscar de novo', async () => {
  esquecerLeituras(); const app = novoApp(); pedidos = 0
  const ida = await abrir('ITUB4'); await sair(ida)
  relogio += PRAZO + 1
  const volta = await abrir('ITUB4')
  assert.equal(pedidos, 2)
  assert.notEqual(volta.dado, ida.dado)
  assert.equal(app.payload.data['acao:ITUB4'], volta.dado)
  await sair(volta)
})

test('a página montada nunca é apagada, mesmo vencida e passando do teto', async () => {
  esquecerLeituras(); const app = novoApp(); pedidos = 0
  const aberta = await abrir('BBAS3')
  for (const t of TICKERS) { relogio += PRAZO + 1; await sair(await abrir(t)) }
  assert.equal(app.payload.data['acao:BBAS3'], aberta.dado)
  assert.equal(app._asyncData['acao:BBAS3']?.data.value, aberta.dado)
  await sair(aberta)
  // depois de desmontar, a próxima poda a leva (vencida)
  relogio += 1
  await sair(await abrir('WEGE3'))
  assert.ok(!('acao:BBAS3' in app.payload.data))
  assert.ok(guardados(app).length <= GUARDADOS_NO_MAXIMO)
})

test('hidratação: o payload do SSR, sem pedido; conta no teto como as outras', async () => {
  esquecerLeituras(); const app = novoApp(); pedidos = 0
  const ssr = { ticker: 'PETR4', ssr: true }
  app.payload.data['acao:PETR4'] = ssr
  app.isHydrating = true
  const p = await abrir('PETR4')
  app.isHydrating = false
  assert.equal(pedidos, 0)
  assert.equal(p.dado, ssr)
  await sair(p)
  for (const t of TICKERS.slice(0, GUARDADOS_NO_MAXIMO)) { relogio += 1_000; await sair(await abrir(t)) }
  assert.ok(!('acao:PETR4' in app.payload.data), 'o mais antigo (o do SSR) saiu pelo teto')
})
