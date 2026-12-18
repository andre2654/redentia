/**
 * A configuração com o ambiente aplicado sai uma vez por processo (auditoria 17/12/2026, N8):
 * cada evento recebe uma cópia própria, mutável e igual à do processo, sem o Nitro refazer o applyEnv.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

type Evento = { context: { nitro?: { errors: unknown[], runtimeConfig?: Record<string, any> } } }

const congelada = Object.freeze({
  backendDirectBase: 'http://127.0.0.1:39698/api',
  public: Object.freeze({ siteUrl: 'https://aportou.com.br', gaId: '' }),
})
let chamadas = 0
const g = globalThis as Record<string, unknown>
g.defineNitroPlugin = (fn: unknown) => fn
g.useRuntimeConfig = (event?: unknown) => {
  assert.equal(event, undefined, 'o plugin lê só a cópia do processo, sem evento')
  chamadas++
  return congelada
}
const plugin = (await import('../server/plugins/00.config-do-processo.ts')).default as (app: unknown) => void
const ganchos: Array<(e: Evento) => void> = []
plugin({ hooks: { hook: (nome: string, fn: (e: Evento) => void) => { assert.equal(nome, 'request'); ganchos.push(fn) } } })

const novoEvento = (): Evento => ({ context: {} })
const rodar = (e: Evento) => { for (const fn of ganchos) fn(e); return e }

test('lê a configuração do processo uma vez, na partida, e não por evento', () => {
  assert.equal(chamadas, 1)
  for (let i = 0; i < 5; i++) rodar(novoEvento())
  assert.equal(chamadas, 1)
})

test('cada evento recebe uma cópia igual à do processo, mutável e só dele', () => {
  const a = rodar(novoEvento())
  const b = rodar(novoEvento())
  assert.deepEqual(a.context.nitro!.runtimeConfig, congelada)
  assert.notEqual(a.context.nitro!.runtimeConfig, b.context.nitro!.runtimeConfig)
  assert.equal(Object.isFrozen(a.context.nitro!.runtimeConfig), false)
  a.context.nitro!.runtimeConfig!.public.siteUrl = 'mudada'
  assert.equal(b.context.nitro!.runtimeConfig!.public.siteUrl, 'https://aportou.com.br')
  assert.equal(congelada.public.siteUrl, 'https://aportou.com.br')
  assert.deepEqual(a.context.nitro!.errors, [])
})

test('não troca a configuração que o evento já tiver', () => {
  const propria = { marcador: 1 }
  const e: Evento = { context: { nitro: { errors: ['x'], runtimeConfig: propria } } }
  rodar(e)
  assert.equal(e.context.nitro!.runtimeConfig, propria)
  assert.deepEqual(e.context.nitro!.errors, ['x'])
})
