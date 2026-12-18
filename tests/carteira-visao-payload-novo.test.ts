/**
 * Revisão da leva 2a, C1: depois de um payload novo da abertura (conectar um
 * banco, atualizar), nada da visão anterior pode ficar na tela como atual. O
 * laço de `useVisaoQueChega` recomeça do zero a cada payload (`reiniciar`).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { ref } from 'vue'
import { globais } from './montar-sfc.ts'

// o composable só age no navegador (import.meta.client): aqui ele é o navegador
registerHooks({
  load(url, contexto, proximo) {
    if (!url.includes('useVisaoQueChega.ts')) return proximo(url, contexto)
    const r = proximo(url, contexto)
    const fonte = String(r.source).replaceAll('import.meta.client', 'true')
    return { format: 'module', source: stripTypeScriptTypes(fonte), shortCircuit: true }
  },
})

const visao = (patrimonio: number, desatualizada = false) => ({
  patrimonio, posicoes: [], conexoes: [], avisos: { itens: [] }, geradoEm: '2026-12-17T09:30:00-03:00',
  ...(desatualizada ? { desatualizada: true } : {}),
})
type Resp = { status: number; corpo?: unknown } | 'pendurar'

function ambiente() {
  const fila: Resp[] = []
  const pedidos: string[] = []
  let desmontar: (() => void) | null = null
  ;(globalThis as Record<string, unknown>).requestAnimationFrame = (cb: () => void) => setTimeout(cb, 0)
  ;(globalThis as Record<string, unknown>).document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  const raw = async (url: string, o: { signal: AbortSignal }) => {
    pedidos.push(url)
    const r = fila.shift() ?? 'pendurar'
    if (r === 'pendurar') return await new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(Object.assign(new Error('abort'), { statusCode: 0 }))))
    if (r.status >= 400) throw Object.assign(new Error(String(r.status)), { statusCode: r.status })
    return { status: r.status, _data: r.corpo }
  }
  globais({
    useAuthState: () => ({ token: ref('t'), clearSession: () => {} }),
    useRoute: () => ({ fullPath: '/carteira' }),
    navigateTo: () => {},
    $fetch: Object.assign(async () => null, { raw }),
    onMounted: (fn: () => void) => fn(),
    onBeforeUnmount: (fn: () => void) => { desmontar = fn },
  })
  return { fila, pedidos, desmontar: () => desmontar?.() }
}
const ate = async (cond: () => boolean, ms = 3000) => {
  const fim = Date.now() + ms
  while (!cond()) { if (Date.now() > fim) throw new Error('tempo'); await new Promise((r) => setTimeout(r, 5)) }
}

test('refresh depois de a visão ter chegado: zera a visão antiga e busca a nova', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?a')
  let pendente = true
  amb.fila.push({ status: 200, corpo: visao(1000) })
  const c = useVisaoQueChega(() => pendente)
  await ate(() => c.fim.value === 'atual')
  assert.equal(c.visao.value?.patrimonio, 1000)
  // payload novo, pendente: a visão de antes some na hora e um pedido novo sai
  amb.fila.push({ status: 200, corpo: visao(1500, true) }, 'pendurar')
  c.reiniciar()
  assert.equal(c.visao.value, null)
  assert.equal(c.fim.value, null)
  await ate(() => c.visao.value?.patrimonio === 1500)
  assert.equal(c.marcada.value, true, 'a nova ainda desatualizada entra marcada')
  assert.ok(amb.pedidos.length >= 2, 'um pedido novo saiu depois do refresh')
  amb.desmontar()
})

test('refresh no meio do laço: o laço antigo não escreve mais; o novo recomeça', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?b')
  amb.fila.push({ status: 200, corpo: visao(900, true) }, 'pendurar')
  const c = useVisaoQueChega(() => true)
  await ate(() => c.visao.value?.patrimonio === 900)
  amb.fila.length = 0
  amb.fila.push({ status: 200, corpo: visao(2000) })
  c.reiniciar()
  assert.equal(c.visao.value, null)
  assert.equal(c.marcada.value, false)
  await ate(() => c.fim.value === 'atual')
  assert.equal(c.visao.value?.patrimonio, 2000)
  assert.equal(c.marcada.value, false)
})

test('dois refreshes seguidos: vale só o último', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?c')
  amb.fila.push('pendurar')
  const c = useVisaoQueChega(() => true)
  await ate(() => amb.pedidos.length === 1)
  amb.fila.push({ status: 200, corpo: visao(3000) })
  c.reiniciar()
  c.reiniciar()
  // o primeiro reiniciar abortou antes do pedido sair: só o último laço pede
  await ate(() => c.fim.value === 'atual')
  assert.equal(c.visao.value?.patrimonio, 3000)
  assert.equal(amb.pedidos.length, 2)
})

test('payload novo sem pendência: zera e não busca', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?d')
  let pendente = true
  amb.fila.push({ status: 200, corpo: visao(1000) })
  const c = useVisaoQueChega(() => pendente)
  await ate(() => c.fim.value === 'atual')
  pendente = false
  c.reiniciar()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(c.visao.value, null)
  assert.equal(amb.pedidos.length, 1)
})

test('sair da página: o laço aborta e não escreve depois', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?e')
  amb.fila.push('pendurar')
  const c = useVisaoQueChega(() => true)
  await ate(() => amb.pedidos.length === 1)
  amb.desmontar()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(c.visao.value, null)
  assert.equal(c.fim.value, null)
})

test('CarteiraContent: todo payload novo reinicia a espera (antes do retorno pela visão do payload)', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../app/components/carteira/CarteiraContent.vue', import.meta.url), 'utf8')
  const w = src.slice(src.indexOf('watch(() => props.payload, (atual, anterior)'))
  const corpo = w.slice(0, w.indexOf('\n})'))
  assert.ok(corpo.indexOf('chegando.reiniciar()') > 0)
  // a regra do legado (revisão da leva 2b, A2) vem depois e nunca pula o reinício
  assert.ok(corpo.indexOf('chegando.reiniciar()') < corpo.indexOf('doLegado.aoTrocar('))
  assert.doesNotMatch(corpo.slice(0, corpo.indexOf('chegando.reiniciar()')), /return/)
})
