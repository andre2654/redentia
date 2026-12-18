/**
 * Preço Teto geral: a navegação interna não espera a API (auditoria 17/12/2026, #15).
 * A base embutida no HTML só é lida no SSR e na hidratação dele; numa navegação
 * no navegador a página troca na hora e o número entra pelo seedFromBackend, como em A.
 *
 * Teste de comportamento (revisão da leva 2a, item 6b): monta a própria
 * `index.vue` com o compilador do Vue (tests/montar-sfc.ts), com o que o Nuxt
 * auto-importa trocado por dublês que contam as chamadas, nos três lados:
 * servidor, hidratação e navegação no cliente. Só a fronteira com a API e o
 * runtime do Nuxt são dublês; a página, a conta e os utils são os de verdade.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defineComponent, h, ref, type Component } from 'vue'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import * as tickerClass from '../app/utils/tickerClass.ts'
import * as linkSim from '../app/utils/linkSimulacao.ts'
import * as precoTeto from '../app/utils/preco-teto.ts'
import * as diferenca from '../app/utils/preco-teto-diferenca.ts'
import * as aporte from '../app/utils/aporteCarteira.ts'
import * as veja from '../app/utils/vejaTambemCtr.ts'
import type { BaseDaCalculadora } from '../app/composables/usePrecoTetoTicker.ts'
import { MARCA } from '../shared/utils/marca.ts'

// depois do gancho de montar-sfc (alias `~/`)
const { mesmaBaseDaCalculadora } = await import(urlDe('app/composables/usePrecoTetoTicker.ts'))

function base(price: number): BaseDaCalculadora {
  return {
    price, lpa: 3.6, vpa: 19.5, dividend: 3.17, pl: 9.1, nome: 'ITAU UNIBANCO', data: '2026-12-17', estimado: false,
    brutos: { price, lpa: 3.6, vpa: 19.5, dividend: 3.17, pl: 9.1 },
  } as BaseDaCalculadora
}

type Cenario = {
  lado: 'server' | 'client'
  hidratando: boolean
  query?: Record<string, string>
  /** o que o useAsyncData devolve (o payload do SSR, na hidratação) */
  payload?: { mercado: BaseDaCalculadora | null }
  /** o que a API do navegador devolve, por ticker */
  api?: (t: string) => Promise<BaseDaCalculadora>
  servidor?: { mercado: BaseDaCalculadora | null; completa: boolean }
}

let painel: Record<string, unknown> = {}
const Painel = defineComponent({
  props: ['ticker', 'nome', 'dados', 'data', 'origem', 'estimado', 'link', 'editando', 'podeExemplo'],
  setup(p) {
    return () => {
      painel = { ...p }
      return h('div', `${p.ticker}|${p.origem}|${(p.dados as { price: number }).price}`)
    }
  },
})

function preparar(c: Cenario) {
  const chamadas = { asyncData: [] as string[], api: [] as string[], servidor: 0, cache: [] as string[] }
  ladoDoNuxt(c.lado)
  const cacheControl = ref<string | undefined>(undefined)
  globais(tickerClass, linkSim, precoTeto, diferenca, aporte, veja, { MARCA, mesmaBaseDaCalculadora }, {
    useRoute: () => ({ query: c.query ?? {}, path: '/calculadora/preco-teto' }),
    useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api', precoTetoEsperaMs: 1500 }),
    useNuxtApp: () => ({ isHydrating: c.hidratando }),
    useResponseHeader: () => {
      chamadas.cache.push('pegou')
      return cacheControl
    },
    usePageSeo: () => {},
    navigateTo: () => {},
    useAsyncData: async (chave: string, fn: () => Promise<unknown>) => {
      chamadas.asyncData.push(chave)
      // hidratação: o Nuxt devolve o payload do SSR sem rodar o handler
      const data = c.lado === 'client' && c.hidratando ? c.payload : await fn()
      return { data: ref(data) }
    },
    baseDaCalculadora: (raiz: string, t: string) => {
      chamadas.api.push(`${raiz} ${t}`)
      return c.api ? c.api(t) : Promise.reject(new Error('sem api no cenário'))
    },
    baseDaAberturaNoServidor: async () => {
      chamadas.servidor++
      return c.servidor ?? { mercado: null, completa: false }
    },
  })
  return { chamadas, cacheControl }
}

const Pagina = (await import(urlDe('app/pages/calculadora/preco-teto/index.vue'))).default as Component
// o resto da página: casca que só renderiza o conteúdo (o teste olha o painel)
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
const registrados: Record<string, Component> = { CalcTetoPainel: Painel }
for (const nome of ['CalcFraseCampo', 'CalcAtivoIcone', 'NuxtLink', 'NuWhatsApp', 'NuLinkSeta', 'CalcSplit', 'CalcSteps', 'CalcBand',
  'CalcFormulaCard', 'CalcGlossaryLinks', 'CalcGuia', 'NuFaqAccordion', 'CalcDuvidas', 'NuVejaTambem', 'AssinaturaCenarios']) registrados[nome] = Casca
const esperar = () => new Promise(r => setTimeout(r, 0))

test('navegação interna no cliente: não roda o useAsyncData da abertura e busca o ativo na hora', async () => {
  let soltar!: (b: BaseDaCalculadora) => void
  const { chamadas } = preparar({ lado: 'client', hidratando: false, api: () => new Promise(r => { soltar = r }) })
  const m = await montarNoCliente(Pagina, registrados)
  await esperar()
  assert.deepEqual(chamadas.asyncData, [], 'a abertura embutida é só do SSR e da hidratação')
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'], 'o número entra pelo seedFromBackend')
  assert.equal(painel.origem, 'carregando', 'a página já está na tela, esperando o número')
  soltar(base(39.9))
  await esperar()
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 39.9)
  m.desmontar()
})

test('navegação interna com ?ticker: busca o ativo pedido, sem a abertura do ITUB4', async () => {
  const { chamadas } = preparar({ lado: 'client', hidratando: false, query: { ticker: 'petr4' }, api: async () => base(30) })
  const m = await montarNoCliente(Pagina, registrados)
  await esperar()
  assert.deepEqual(chamadas.asyncData, [])
  assert.deepEqual(chamadas.api, ['/api/backend PETR4'])
  assert.equal(painel.ticker, 'PETR4')
  m.desmontar()
})

test('hidratação: usa a base do HTML; depois de montar, só a releitura única (P1)', async () => {
  const doHtml = base(38.48)
  const { chamadas } = preparar({ lado: 'client', hidratando: true, payload: { mercado: doHtml }, api: async () => base(38.48) })
  const m = await montarNoCliente(Pagina, registrados)
  assert.deepEqual(chamadas.asyncData, ['teto:abertura:ITUB4'])
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 38.48)
  await esperar()
  // depois de montar, a releitura única da revisão P1 (mesma base: nada muda)
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'])
  assert.equal((painel.dados as { price: number }).price, 38.48)
  m.desmontar()
})

test('SSR sem mercado: o cliente tenta uma vez no onMounted (auditoria #16a)', async () => {
  const { chamadas } = preparar({ lado: 'client', hidratando: true, payload: { mercado: null }, api: async () => base(43.02) })
  const m = await montarNoCliente(Pagina, registrados)
  await esperar()
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'], 'uma tentativa só, depois de montar')
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 43.02)
  m.desmontar()
})

test('servidor: a abertura sai no HTML pela leitura do servidor; incompleta → private, no-store', async () => {
  const ok = preparar({ lado: 'server', hidratando: false, servidor: { mercado: base(38.48), completa: true } })
  const html = await renderizar(Pagina, {}, registrados).catch(e => { throw e })
  assert.deepEqual(ok.chamadas.asyncData, ['teto:abertura:ITUB4'])
  assert.equal(ok.chamadas.servidor, 1)
  assert.deepEqual(ok.chamadas.api, [], 'o servidor não usa o proxy do navegador')
  assert.match(html, /ITUB4\|mercado\|38\.48/)
  assert.equal(ok.cacheControl.value, undefined, 'completa: a política pública do middleware fica')

  const falha = preparar({ lado: 'server', hidratando: false, servidor: { mercado: base(38.48), completa: false } })
  await renderizar(Pagina, {}, registrados)
  assert.equal(falha.cacheControl.value, 'private, no-store')
  ladoDoNuxt(null)
})
