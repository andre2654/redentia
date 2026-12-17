/**
 * "Meus ativos" sem re-render por lote nem por movimento do mouse (auditoria 17/12/2026, N14).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import * as vue from 'vue'
import { globais } from './montar-sfc.ts'
import { registrarContextoChat, contextoChatDoElemento } from '../app/utils/contexto-chat-registro.ts'
import { statusHttpDoErro } from '../app/utils/assinatura.ts'

// o composable importa './useLoteDaCarteira' sem extensão, como o Vite aceita
registerHooks({
  resolve(especificador, contexto, proximo) {
    if (especificador === './useLoteDaCarteira') return proximo('./useLoteDaCarteira.ts', contexto)
    return proximo(especificador, contexto)
  },
})

function elementoFalso() {
  const attrs = new Map<string, string>()
  const escritas: string[] = []
  return {
    escritas,
    getAttribute: (n: string) => attrs.get(n) ?? null,
    hasAttribute: (n: string) => attrs.has(n),
    setAttribute: (n: string, v: string) => { escritas.push(`set ${n}=${v}`); attrs.set(n, v) },
    removeAttribute: (n: string) => { escritas.push(`del ${n}`); attrs.delete(n) },
  }
}

test('o atributo do chat só é reescrito quando muda', () => {
  const el = elementoFalso()
  const v = { id: 'ativo:PETR4', tipo: 'ativo', rotulo: 'PETR4' }
  registrarContextoChat(el as unknown as Element, v)
  registrarContextoChat(el as unknown as Element, { ...v })
  registrarContextoChat(el as unknown as Element, { ...v })
  assert.deepEqual(el.escritas, ['set data-chat-contexto=ativo'])
  assert.equal(contextoChatDoElemento(el as unknown as Element)?.rotulo, 'PETR4')
  registrarContextoChat(el as unknown as Element, { ...v, tipo: 'carteira' })
  registrarContextoChat(el as unknown as Element, null)
  registrarContextoChat(el as unknown as Element, null)
  assert.deepEqual(el.escritas, ['set data-chat-contexto=ativo', 'set data-chat-contexto=carteira', 'del data-chat-contexto'])
  assert.equal(contextoChatDoElemento(el as unknown as Element), undefined)
})

test('P/L: até 4 lotes de 30 em paralelo e uma atribuição por rodada, sem inventar zero', async () => {
  let emVoo = 0
  let pico = 0
  const pedidos: string[][] = []
  globais({
    shallowRef: vue.shallowRef,
    onMounted: (fn: () => void) => { queueMicrotask(fn) }, // como no Vue: depois do setup
    useAuthState: () => ({ token: vue.ref('sessao') }),
    statusHttpDoErro,
    $fetch: async (_url: string, o: { body: { grupo: string, tickers: string[] } }) => {
      pedidos.push(o.body.tickers)
      emVoo++; pico = Math.max(pico, emVoo)
      await new Promise(r => setTimeout(r, 5))
      emVoo--
      // um ativo sem P/L na fonte vem null; nunca vira zero
      return { data: Object.fromEntries(o.body.tickers.map(t => [t, t === 'T0007' ? null : Number(t.slice(1))])) }
    },
  })
  const { usePlAtivos } = await import('../app/composables/usePlAtivos.ts')
  const posicoes = Array.from({ length: 200 }, (_, i) => ({ ticker: `T${String(i).padStart(4, '0')}`, classe: i % 2 ? 'STOCK' : 'BDR' }))
  const valores = usePlAtivos(vue.ref(undefined), () => posicoes as never)
  let atribuicoes = 0
  vue.watch(valores, () => { atribuicoes++ }, { flush: 'sync' })
  for (let i = 0; i < 50 && Object.keys(valores.value).length < 200; i++) await new Promise(r => setTimeout(r, 10))
  assert.equal(Object.keys(valores.value).length, 200)
  assert.equal(pedidos.length, 7)
  assert.ok(pedidos.every(p => p.length <= 30))
  assert.equal(pico, 4)
  assert.equal(atribuicoes, 2, 'uma atribuição por rodada de até 4 lotes (7 lotes = 2 rodadas)')
  assert.equal(valores.value.T0007, null)
  assert.equal(valores.value.T0012, 12)
})

test('o foco do mouse é lido só dentro do AtivosExposicao', () => {
  const lista = readFileSync(new URL('../app/components/carteira/visao/VisaoAtivos.vue', import.meta.url), 'utf8')
  assert.match(lista, /const focoAtual = \(\) => emFoco\.value \?\? focoTeclado\.value/)
  assert.match(lista, /:em-foco-de="focoAtual"/)
  assert.doesNotMatch(lista, /:em-foco="/)
  const mapa = readFileSync(new URL('../app/components/carteira/visao/AtivosExposicao.vue', import.meta.url), 'utf8')
  assert.match(mapa, /const focoDoAtivo = \(\) => props\.emFocoDe\?\.\(\) \?\? props\.emFoco/)
  assert.doesNotMatch(mapa, /props\.emFoco[?.]/)
})
