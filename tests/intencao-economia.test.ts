/**
 * Revisão final do front, B1: a folha de cadastro descia em ocioso depois do `load` para todo
 * visitante (+39 KB), sem olhar Save-Data nem a conexão. O plugin de verdade
 * (app/plugins/intencao.client.ts), com o import das peças trocado por um contador e um
 * navegador de mentira; o gesto continua adiantando o chunk.
 */
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais, urlDe } from './montar-sfc.ts'

const pedidos: string[] = []
;(globalThis as Record<string, unknown>).__pecaPedida = (p: string) => pedidos.push(p)
registerHooks({
  resolve(especificador, contexto, proximo) {
    const m = /\/components\/(?:espiar|assinatura|chat|cadastro)\/(\w+)\.vue$/.exec(especificador)
    if (m && contexto.parentURL?.includes('/plugins/intencao.client.ts')) {
      return { url: 'data:text/javascript,' + encodeURIComponent(`globalThis.__pecaPedida(${JSON.stringify(m[1])}); export default {} // ${Math.random()}`), shortCircuit: true }
    }
    return proximo(especificador, contexto)
  },
})

type Ouvinte = (e: { target: unknown }) => void
function navegador(connection: unknown) {
  const ouvintes: Record<string, Ouvinte[]> = {}
  globais({
    defineNuxtPlugin: (f: () => void) => f,
    useAuthState: () => ({ isAuthenticated: { value: false } }),
    document: { readyState: 'complete', addEventListener: (t: string, f: Ouvinte) => { (ouvintes[t] ??= []).push(f) } },
    window: { requestIdleCallback: (f: () => void) => { f(); return 1 }, addEventListener: () => {} },
  })
  // o Node já tem um `navigator` só de leitura
  Object.defineProperty(globalThis, 'navigator', { value: { connection }, configurable: true, writable: true })
  return ouvintes
}
class ElementoFalso {}
;(globalThis as Record<string, unknown>).Element = ElementoFalso
const espera = () => new Promise((r) => setTimeout(r, 10))
let n = 0
async function rodar(connection: unknown) {
  pedidos.length = 0
  const ouvintes = navegador(connection)
  const plugin = (await import(urlDe('app/plugins/intencao.client.ts') + `?v=${n++}`)).default as () => void
  plugin()
  await espera()
  return ouvintes
}

test('conexão normal (ou sem a API): a folha de cadastro desce em ocioso, como no #17', async () => {
  await rodar({ effectiveType: '4g', saveData: false })
  assert.deepEqual(pedidos, ['CadastroFolha'])
  await rodar(undefined)
  assert.deepEqual(pedidos, ['CadastroFolha'])
})

for (const [nome, c] of [['Save-Data', { saveData: true, effectiveType: '4g' }], ['3g', { effectiveType: '3g' }], ['2g', { effectiveType: '2g' }], ['slow-2g', { effectiveType: 'slow-2g' }]] as const) {
  test(`${nome}: nada desce em ocioso; o gesto ainda adianta`, async () => {
    const ouvintes = await rodar(c)
    assert.deepEqual(pedidos, [], 'nada em ocioso')
    const botao: Record<string, unknown> = Object.assign(new ElementoFalso(), {
      closest: (s: string) => (/button/.test(s) ? botao : null), getAttribute: () => null, textContent: 'Criar conta',
    })
    for (const f of ouvintes.pointerover ?? []) f({ target: botao })
    await espera()
    assert.deepEqual(pedidos, ['CadastroFolha'], 'no gesto, sim')
  })
}
