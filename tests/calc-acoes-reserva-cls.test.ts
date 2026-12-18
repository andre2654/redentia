/**
 * Auditoria #40 (CLS de /calculadora/acoes): o HTML do servidor (a conta ainda "lendo") reserva o
 * lugar do que chega com o resultado — o botão de salvar no topo e a linha do "Ver histórico" — e
 * o esqueleto do gráfico vem numa caixa com a medida da curva. O simulador de verdade renderizado
 * no servidor, com o CalcConta trocado por uma casca que desenha os mesmos slots. A medida do CLS
 * (navegador) está em dados/frontend-final/i6-*.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as vue from 'vue'
import { defineComponent, h, ref } from 'vue'
import { globais, ladoDoNuxt, renderizar, urlDe } from './montar-sfc.ts'

const Conta = defineComponent({
  setup: (_p, { slots }) => () => h('section', [
    h('div', { class: 'topo' }, slots.topo?.()), h('div', { class: 'resultado' }, slots.resultado?.()),
    h('div', { class: 'grafico' }, slots.grafico?.()), h('div', { class: 'acoes' }, slots.acoes?.()),
  ]),
})
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })

test('HTML do servidor (lendo): reserva do botão de salvar, da linha do "Ver histórico" e a caixa do gráfico', async () => {
  ladoDoNuxt('server')
  const { ref: _r, ...vueGlobais } = vue
  globais({ ref: _r, ...vueGlobais }, {
    useRoute: () => ({ query: {}, path: '/calculadora/acoes', params: {}, hash: '' }),
    useRouter: () => ({ replace: () => {} }),
    useAsyncData: async () => ({ data: ref(null), error: ref(null), status: ref('idle'), pending: ref(false), refresh: async () => {} }),
    $fetch: async () => { throw new Error('sem rede no teste') },
    useHead: () => {}, useSeoMeta: () => {}, useRuntimeConfig: () => ({ public: {} }),
  })
  const Sim = (await import(urlDe('app/components/calculadoras/acoes/CalcAcoesSimulator.vue'))).default
  const nomes = ['CalcCompartilhar', 'CalcSimSaves', 'CalcFraseCampo', 'CalcFraseAtivos', 'CalcFraseOpcao', 'CalcFrase', 'CalcNumero', 'NuSkeleton', 'CalcCurva', 'CalcBarras', 'CalcTableCard', 'CalcAcoesAssetResult', 'CalcEse']
  const resolver = { CalcConta: Conta, ...Object.fromEntries(nomes.map(n => [n, Casca])) }
  let html = ''
  try { html = await renderizar(Sim, {}, resolver) } finally { ladoDoNuxt(null) }
  const topo = /<div class="topo">([\s\S]*?)<\/div><div class="resultado">/.exec(html)?.[1] ?? ''
  const acoes = /<div class="acoes">([\s\S]*?)<\/div><\/section>/.exec(html)?.[1] ?? ''
  assert.match(html, /cas__lendo/, 'o servidor entrega o estado "lendo"')
  assert.match(topo, /class="cas__reserva"/, 'o lugar do botão de salvar no topo')
  assert.match(acoes, /class="cas__reserva cas__reserva--linha"/, 'a linha do "Ver histórico"')
  assert.match(html, /class="cas__linhas-caixa"[^>]*><div class="cas__linhas"/, 'o esqueleto do gráfico na caixa com a medida da curva')
})
