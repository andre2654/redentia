/**
 * A página da Preço Teto geral (`app/pages/calculadora/preco-teto/index.vue`)
 * montada no `node --test` (tests/montar-sfc.ts), para testes de comportamento.
 * Dublês só na fronteira: o runtime do Nuxt (rota, payload do useAsyncData,
 * cabeçalho da resposta) e a API (`$fetch` por URL, ou a função de base
 * inteira). A página, a conta e os utils são os de verdade.
 */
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
export const composable = await import(urlDe('app/composables/usePrecoTetoTicker.ts')) as typeof import('../app/composables/usePrecoTetoTicker.ts')

export type Cenario = {
  lado: 'server' | 'client'
  hidratando: boolean
  query?: Record<string, string>
  /** o que o useAsyncData devolve (o payload do SSR, na hidratação) */
  payload?: { mercado: BaseDaCalculadora | null }
  /** a base inteira do navegador, por ticker (dublê de baseDaCalculadora e da versão com completude) */
  api?: (t: string) => Promise<BaseDaCalculadora>
  /** ou a API por URL: as funções de base são as de verdade, só o `$fetch` é dublê */
  fetch?: (url: string) => Promise<unknown>
  servidor?: { mercado: BaseDaCalculadora | null; completa: boolean }
}

/** O que a página passou ao painel e aos campos no último render. */
export const tela = { painel: {} as Record<string, unknown>, campos: {} as Record<string, Record<string, unknown>> }

const Painel = defineComponent({
  props: ['ticker', 'nome', 'dados', 'data', 'origem', 'estimado', 'link', 'editando', 'podeExemplo'],
  setup(p, { slots }) {
    return () => {
      tela.painel = { ...p }
      return h('div', [`${p.ticker}|${p.origem}|${(p.dados as { price: number }).price}`, slots.editor?.()])
    }
  },
})
const Campo = defineComponent({
  props: ['modelValue', 'rotulo', 'max', 'min', 'texto'],
  setup(p) {
    return () => {
      tela.campos[String(p.rotulo)] = { ...p }
      return h('span', String(p.texto))
    }
  },
})
// o resto da página: casca que só renderiza o conteúdo (os testes olham o painel e os campos)
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
export const registrados: Record<string, Component> = { CalcTetoPainel: Painel, CalcFraseCampo: Campo }
for (const nome of ['CalcAtivoIcone', 'NuxtLink', 'NuWhatsApp', 'NuLinkSeta', 'CalcSplit', 'CalcSteps', 'CalcBand',
  'CalcFormulaCard', 'CalcGlossaryLinks', 'CalcGuia', 'NuFaqAccordion', 'CalcDuvidas', 'NuVejaTambem', 'AssinaturaCenarios']) registrados[nome] = Casca

export function preparar(c: Cenario) {
  const chamadas = { asyncData: [] as string[], api: [] as string[], urls: [] as string[], servidor: 0 }
  ladoDoNuxt(c.lado)
  const cacheControl = ref<string | undefined>(undefined)
  const dubleDaBase = (raiz: string, t: string) => {
    chamadas.api.push(`${raiz} ${t}`)
    return c.api ? c.api(t) : Promise.reject(new Error('sem api no cenário'))
  }
  globais(tickerClass, linkSim, precoTeto, diferenca, aporte, veja, { MARCA, mesmaBaseDaCalculadora: composable.mesmaBaseDaCalculadora }, {
    useRoute: () => ({ query: c.query ?? {}, path: '/calculadora/preco-teto' }),
    useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api', precoTetoEsperaMs: 1500 }),
    useNuxtApp: () => ({ isHydrating: c.hidratando }),
    useResponseHeader: () => cacheControl,
    usePageSeo: () => {},
    navigateTo: () => {},
    useAsyncData: async (chave: string, fn: () => Promise<unknown>) => {
      chamadas.asyncData.push(chave)
      // hidratação: o Nuxt devolve o payload do SSR sem rodar o handler
      const data = c.lado === 'client' && c.hidratando ? c.payload : await fn()
      return { data: ref(data) }
    },
    $fetch: async (url: string) => {
      chamadas.urls.push(url)
      if (!c.fetch) throw Object.assign(new Error('sem fetch no cenário'), { statusCode: 599 })
      return c.fetch(url)
    },
    baseDaCalculadora: c.fetch ? composable.baseDaCalculadora : dubleDaBase,
    baseDaCalculadoraComCompletude: c.fetch
      ? composable.baseDaCalculadoraComCompletude
      : async (r: string, t: string) => ({ base: await dubleDaBase(r, t), completa: true }),
    baseDaAberturaNoServidor: async () => {
      chamadas.servidor++
      return c.servidor ?? { mercado: null, completa: false }
    },
  })
  return { chamadas, cacheControl }
}

export const Pagina = (await import(urlDe('app/pages/calculadora/preco-teto/index.vue'))).default as Component
export const montar = () => montarNoCliente(Pagina, registrados)
export const renderizarNoServidor = () => renderizar(Pagina, {}, registrados)
export const esperar = () => new Promise(r => setTimeout(r, 0))
export { ladoDoNuxt }
