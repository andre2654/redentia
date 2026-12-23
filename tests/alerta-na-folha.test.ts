/**
 * Criar alerta do preço teto sem conta (22/12/2026): a folha sobe na própria
 * página, com o papel e o valor que a pessoa viu, em vez de mandar ao /login. O
 * alerta nasce assim que a sessão abre, e a folha só diz "pronto" se o aviso
 * tiver para onde ir.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computed, defineComponent, h, ref } from 'vue'
import { globais, ladoDoNuxt, montarNoCliente, urlDe } from './montar-sfc.ts'

/* ——— o Nuxt de mentira: sessão, folha e rede anotada ——— */
const token = ref<string | null>(null)
const isAuthenticated = computed(() => !!token.value)
type Aberta = { contexto: Record<string, unknown>; acao: () => Promise<unknown>; voltar: string }
let aberta: Aberta | null = null
let idas: string[] = []
let rede: Array<{ url: string; method: string; body: unknown }> = []
let responder: (url: string, method: string) => unknown = () => ({})
const estados = new Map<string, ReturnType<typeof ref>>()

function zerar() {
  token.value = null
  aberta = null
  idas = []
  rede = []
  estados.clear()
  responder = () => ({})
}
const authFetch = async (url: string, o: { method?: string; body?: unknown } = {}) => {
  rede.push({ url, method: o.method ?? 'GET', body: o.body ?? null })
  return responder(url, o.method ?? 'GET')
}
globais({
  toValue: (v: unknown) => (typeof v === 'function' ? v() : (v as { value?: unknown })?.value ?? v),
  useAuthState: () => ({ token, isAuthenticated, clearSession: () => { token.value = null } }),
  useApi: () => ({ authFetch, publicFetch: authFetch }),
  useState: (k: string, inicial: () => unknown) => { if (!estados.has(k)) estados.set(k, ref(inicial())); return estados.get(k) },
  useRoute: () => ({ path: '/calculadora/preco-teto/ITUB4', query: {}, hash: '', params: {} }),
  useRouter: () => ({ replace: async () => {} }),
  navigateTo: async (p: string) => { idas.push(p) },
  useCadastroFolha: () => ({ abrir: (contexto: Aberta['contexto'], acao: Aberta['acao'], voltar: string) => { aberta = { contexto, acao, voltar } } }),
  watchlistFetchAll: async () => ({ items: [] }),
  watchlistSetAlert: async (_b: string, _h: unknown, ticker: string, price: number) => authFetch(`/watchlist/${ticker}`, { method: 'PUT', body: { alert_price: price } }),
})
const { useAlertaPrecoTeto } = await import(urlDe('app/composables/useWatchlist.ts'))

async function usar<T>(montar: () => T): Promise<{ r: T; fim: () => void }> {
  ladoDoNuxt('client')
  let r!: T
  const m = await montarNoCliente(defineComponent({ setup() { r = montar(); return () => h('p') } }))
  return { r, fim: () => { m.desmontar(); ladoDoNuxt(null) } }
}

test('Criar alerta sem conta: a folha sobe na página com o papel e o valor, e ninguém vai ao /login', async () => {
  zerar()
  const { r, fim } = await usar(() => useAlertaPrecoTeto('itub4', () => 40))
  await r.criar()
  assert.deepEqual(aberta?.contexto, { gesto: 'alerta', ticker: 'ITUB4', alvo: 40 })
  assert.equal(aberta?.voltar, '/calculadora/preco-teto/ITUB4?ticker=ITUB4&alerta=40.00', 'quem prefere o /login volta com o pedido')
  assert.deepEqual([idas, rede], [[], []], 'nada sai antes de a conta existir')

  // o código confirmado abre a sessão: o alerta nasce com o valor que a pessoa viu
  token.value = 't'
  responder = () => ({ item: { ticker: 'ITUB4', alert_price: 40 }, alert_delivery: 'email' })
  assert.equal(await aberta!.acao(), true)
  assert.deepEqual(rede[0], { url: '/watchlist/ITUB4', method: 'PUT', body: { alert_price: 40 } })
  assert.equal(r.criado.value.entrega, 'email')
  assert.match(r.confirmacao.value, /Alerta criado\. Você recebe um e-mail no fim do pregão em que ITUB4 cruzar R\$\s40,00/)
  assert.deepEqual(idas, [])
  fim()
})

test('quem já tinha conta com o e-mail desligado religa pela folha; se o alerta não nasce, a folha não diz "pronto"', async () => {
  zerar()
  const { r, fim } = await usar(() => useAlertaPrecoTeto('ITUB4', () => 40))
  await r.criar()
  token.value = 't'
  responder = (url) => (url.startsWith('/watchlist') ? { item: { ticker: 'ITUB4', alert_price: 40 }, alert_delivery: 'desligado' } : {})
  assert.equal(await aberta!.acao(), true)
  assert.deepEqual(rede.at(-1), { url: '/me/notification-preferences', method: 'PUT', body: { topic: 'watchlist', email: true, whatsapp: false } })
  assert.equal(r.criado.value.entrega, 'email')
  fim()

  zerar()
  const outro = await usar(() => useAlertaPrecoTeto('ITUB4', () => 40))
  await outro.r.criar()
  token.value = 't'
  responder = () => { throw Object.assign(new Error('fora'), { statusCode: 500 }) }
  assert.equal(await aberta!.acao(), false)
  assert.match(outro.r.erro.value, /Não conseguimos criar o alerta de ITUB4 agora/)
  outro.fim()
})
