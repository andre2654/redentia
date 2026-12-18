/**
 * Revisão final do front, B2: 401 no meio da espera da visão encerrava a espera (B9 da leva 2a)
 * mas deixava a pessoa na tela antiga, com o cookie morto, sem saber que saiu da conta. Agora
 * faz o mesmo que um 401 faz no resto do site (useApi, authFetch): limpa a sessão e leva ao
 * login com a volta para a página. O composable de verdade, com dublês na API e no runtime.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { ref } from 'vue'
import { globais } from './montar-sfc.ts'

registerHooks({
  load(url, contexto, proximo) {
    if (!url.includes('useVisaoQueChega.ts')) return proximo(url, contexto)
    const r = proximo(url, contexto)
    return { format: 'module', source: stripTypeScriptTypes(String(r.source).replaceAll('import.meta.client', 'true')), shortCircuit: true }
  },
})

type Resp = { status: number; corpo?: unknown; antes?: () => void } | 'pendurar'
function ambiente() {
  const fila: Resp[] = []
  const token = ref<string | null>('t')
  const saidas: string[] = []
  let limpezas = 0
  let desmontar: (() => void) | null = null
  ;(globalThis as Record<string, unknown>).requestAnimationFrame = (cb: () => void) => setTimeout(cb, 0)
  ;(globalThis as Record<string, unknown>).document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  const raw = async (_url: string, o: { signal: AbortSignal }) => {
    const r = fila.shift() ?? 'pendurar'
    if (r === 'pendurar') return await new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(Object.assign(new Error('abort'), { statusCode: 0 }))))
    r.antes?.()
    if (r.status >= 400) throw Object.assign(new Error(String(r.status)), { statusCode: r.status })
    return { status: r.status, _data: r.corpo }
  }
  globais({
    useAuthState: () => ({ token, clearSession: () => { limpezas++; token.value = null } }),
    useRoute: () => ({ fullPath: '/carteira?aba=agora' }),
    navigateTo: (url: string) => { saidas.push(url) },
    $fetch: Object.assign(async () => null, { raw }),
    onMounted: (fn: () => void) => fn(),
    onBeforeUnmount: (fn: () => void) => { desmontar = fn },
  })
  return { fila, token, saidas, limpezas: () => limpezas, desmontar: () => desmontar?.() }
}
const ate = async (cond: () => boolean, ms = 5000) => {
  const fim = Date.now() + ms
  while (!cond()) { if (Date.now() > fim) throw new Error('tempo'); await new Promise((r) => setTimeout(r, 5)) }
}

test('202 e depois 401: limpa a sessão e leva ao login com a volta, uma vez', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?b2a')
  amb.fila.push({ status: 202, corpo: { pendente: true } }, { status: 401 })
  const c = useVisaoQueChega(() => true)
  await ate(() => c.fim.value != null)
  assert.equal(c.fim.value, 'desistiu')
  assert.equal(amb.limpezas(), 1)
  assert.deepEqual(amb.saidas, ['/login?redirect=%2Fcarteira%3Faba%3Dagora'])
  assert.equal(c.visao.value, null, 'nada da visão entra')
  amb.desmontar()
})

test('401 de uma sessão que já mudou (entrou de novo no meio): não apaga a sessão nova', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?b2b')
  amb.fila.push({ status: 401, antes: () => { amb.token.value = 'nova' } })
  const c = useVisaoQueChega(() => true)
  await ate(() => c.fim.value != null)
  assert.equal(amb.limpezas(), 0)
  assert.deepEqual(amb.saidas, [])
  assert.equal(amb.token.value, 'nova')
  amb.desmontar()
})

test('503 e rede continuam esperando sem sair da conta', async () => {
  const amb = ambiente()
  const { useVisaoQueChega } = await import('../app/composables/useVisaoQueChega.ts?b2c')
  amb.fila.push({ status: 503 }, { status: 200, corpo: { patrimonio: 10, posicoes: [], conexoes: [], avisos: { itens: [] }, geradoEm: '2026-12-17T09:30:00-03:00' } })
  const c = useVisaoQueChega(() => true)
  await ate(() => c.fim.value != null)
  assert.equal(c.fim.value, 'atual')
  assert.equal(amb.limpezas(), 0)
  assert.deepEqual(amb.saidas, [])
  amb.desmontar()
})
