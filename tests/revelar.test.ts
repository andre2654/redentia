/**
 * A entrada ao rolar (v-revelar, 11/11/2026, robustez): as contas puras que
 * decidem SE um bloco anima e QUANDO cada filho entra. A regra que não pode se
 * desfazer: o que já está na tela (ou acima dela) nunca anima, e quem pede
 * menos movimento não vê animação nenhuma.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { atrasoDoFilho, deveRevelar, REVELACAO } from '../app/utils/revelar.ts'

test('só anima o que nasceu abaixo da dobra', () => {
  assert.equal(deveRevelar(1200, 900, false), true)
  assert.equal(deveRevelar(900, 900, false), true) // o topo exatamente na borda de baixo: ainda não aparece
  assert.equal(deveRevelar(899, 900, false), false) // um pixel na tela: fica como está
  assert.equal(deveRevelar(120, 900, false), false)
  assert.equal(deveRevelar(-400, 900, false), false) // já passou (rolou para baixo e voltou)
})

test('movimento reduzido: nada anima, nem abaixo da dobra', () => {
  assert.equal(deveRevelar(5000, 900, true), false)
})

test('medida estranha não anima (janela sem altura, topo indefinido)', () => {
  assert.equal(deveRevelar(Number.NaN, 900, false), false)
  assert.equal(deveRevelar(1200, 0, false), false)
  assert.equal(deveRevelar(Number.POSITIVE_INFINITY, 900, false), false)
})

test('a cascata dos filhos: passo a cada um, parando no 8º', () => {
  assert.deepEqual([0, 1, 2, 7].map((i) => atrasoDoFilho(i, 60)), [0, 60, 120, 420])
  // do 8º em diante, todos entram junto com ele
  assert.equal(atrasoDoFilho(8, 60), 420)
  assert.equal(atrasoDoFilho(30, 60), 420)
  assert.equal(atrasoDoFilho(3), 3 * REVELACAO.passo)
  assert.equal(atrasoDoFilho(-1, 60), 0)
  assert.equal(atrasoDoFilho(2, Number.NaN), 0)
})

test('os números da entrada são os do roteiro (720ms, a curva de saída, 14px, 20% da tela)', () => {
  assert.equal(REVELACAO.duracao, 720)
  assert.equal(REVELACAO.curva, 'cubic-bezier(.16, 1, .3, 1)')
  assert.equal(REVELACAO.y, 14)
  assert.equal(REVELACAO.margem, '0px 0px 20% 0px')
  // a curva escrita é a mesma do token (var() não vale numa Web Animation)
  const tokens = readFileSync(new URL('../app/assets/css/tokens.css', import.meta.url), 'utf8')
  assert.match(tokens, /--nu-ease-saida: cubic-bezier\(\.16, 1, \.3, 1\)/)
  assert.match(tokens, /--nu-dur-entrada: 720ms/)
})

test('a diretiva não esconde nada no servidor e anima com fill backwards', () => {
  const plugin = readFileSync(new URL('../app/plugins/revelar.ts', import.meta.url), 'utf8')
  assert.match(plugin, /getSSRProps: \(\) => \(\{\}\)/)
  assert.match(plugin, /fill: 'backwards'/)
  assert.match(plugin, /prefers-reduced-motion: reduce/)
  assert.match(plugin, /unobserve\(e\.target\)/)
})

test('o atraso pedido soma ao da cascata (escalona a fileira) e o inválido vira zero', async () => {
  const { atrasoDe } = await import('../app/utils/revelar.ts')
  assert.equal(atrasoDe(0), 0)
  assert.equal(atrasoDe(2), 120)
  assert.equal(atrasoDe(0, { atraso: 120 }), 120)
  assert.equal(atrasoDe(1, { atraso: 120, passo: 40 }), 160)
  assert.equal(atrasoDe(0, { atraso: -50 }), 0)
  assert.equal(atrasoDe(0, { atraso: Number.NaN }), 0)
})

// Revisão da leva 2c: o caso do #89 lia o fonte; agora roda a diretiva de verdade (o plugin),
// com um IntersectionObserver de mentira que entrega quando o teste manda.
async function diretiva({ reduzido = false } = {}) {
  await import('./montar-sfc.ts') // resolve o `~/` do plugin
  const g = globalThis as Record<string, unknown>
  const observadores: Array<{ cb: (e: unknown[]) => void, vistos: Set<unknown> }> = []
  g.defineNuxtPlugin = (fn: unknown) => fn
  g.window = { innerHeight: 900, matchMedia: () => ({ matches: reduzido }), addEventListener: () => {} }
  g.getComputedStyle = () => ({ opacity: '1', filter: 'none' })
  g.IntersectionObserver = class {
    vistos = new Set<unknown>()
    constructor(cb: (e: unknown[]) => void) { observadores.push({ cb, vistos: this.vistos }) }
    observe(el: unknown) { this.vistos.add(el) }
    unobserve(el: unknown) { this.vistos.delete(el) }
  }
  const { default: plugin } = await import(`../app/plugins/revelar.ts?v=${Math.random()}`)
  let dir: { mounted: (el: unknown, b: { value: unknown }) => void, unmounted: (el: unknown) => void } | undefined
  ;(plugin as (n: unknown) => void)({ vueApp: { directive: (_: string, d: typeof dir) => { dir = d } } })
  const elemento = () => {
    const el = { medidas: 0, animacoes: [] as Array<{ delay: number, fill: string }>, children: [] as unknown[],
      getBoundingClientRect() { el.medidas++; return { top: 1500, width: 10, height: 10 } },
      animate(_k: unknown, o: { delay: number, fill: string }) { el.animacoes.push(o); return { addEventListener() {} } } }
    return el
  }
  const entregar = (el: unknown, top: number, isIntersecting: boolean, vazio = false) =>
    observadores[0]!.cb([{ target: el, isIntersecting, boundingClientRect: { top, width: vazio ? 0 : 300, height: vazio ? 0 : 40 } }])
  return { dir: dir!, elemento, entregar, observado: (el: unknown) => observadores[0]?.vistos.has(el) ?? false }
}

test('v-revelar: o mounted não mede layout; nasceu abaixo da dobra, anima ao entrar, com fill backwards (auditoria #89)', async () => {
  const d = await diretiva()
  const el = d.elemento()
  d.dir.mounted(el, { value: { atraso: 120 } })
  assert.equal(el.medidas, 0)
  assert.equal(d.observado(el), true)
  d.entregar(el, 1200, false) // 1ª entrega: abaixo da dobra, ainda fora
  assert.equal(el.animacoes.length, 0)
  d.entregar(el, 800, true) // entrou
  assert.deepEqual(el.animacoes, [{ duration: REVELACAO.duracao, easing: REVELACAO.curva, delay: 120, fill: 'backwards' }].map((o) => ({ ...el.animacoes[0], ...o })))
  assert.equal(el.animacoes[0]!.fill, 'backwards')
  assert.equal(d.observado(el), false)
  assert.equal(el.medidas, 0)
})

test('v-revelar: o que nasceu na tela (ou acima) nunca anima, nem quando volta a entrar', async () => {
  const d = await diretiva()
  const el = d.elemento()
  d.dir.mounted(el, { value: undefined })
  d.entregar(el, 300, true)
  assert.equal(el.animacoes.length, 0)
  assert.equal(d.observado(el), false)
})

test('v-revelar: caixa vazia na 1ª entrega (content-visibility) mede como antes, uma vez', async () => {
  const d = await diretiva()
  const el = d.elemento()
  d.dir.mounted(el, { value: {} })
  d.entregar(el, 0, false, true) // o observador não calculou: getBoundingClientRect dá 1500
  assert.equal(el.medidas, 1)
  d.entregar(el, 700, true)
  assert.equal(el.animacoes.length, 1)
})

test('v-revelar: movimento reduzido e valor false não observam', async () => {
  const d = await diretiva({ reduzido: true })
  const el = d.elemento()
  d.dir.mounted(el, { value: {} })
  assert.equal(d.observado(el), false)
  const d2 = await diretiva()
  const el2 = d2.elemento()
  d2.dir.mounted(el2, { value: false })
  assert.equal(d2.observado(el2), false)
})
