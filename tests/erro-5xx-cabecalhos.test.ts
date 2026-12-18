/** 5xx sai no-store (+ Retry-After no 503) também pelo caminho JSON do Nitro (auditoria 17/12/2026, #34). */
import { test } from 'node:test'
import assert from 'node:assert/strict'

const hooks: Record<string, (...a: unknown[]) => void> = {}
;(globalThis as Record<string, unknown>).defineNitroPlugin = (f: (app: unknown) => void) => f
const mod = await import('../server/plugins/error-status-headers.ts')
;(mod.default as (app: unknown) => void)({ hooks: { hook: (n: string, f: (...a: unknown[]) => void) => { hooks[n] = f } } })

function evento() {
  const h: Record<string, string> = { 'cache-control': 'public, s-maxage=120, stale-while-revalidate=600' }
  return { h, event: { node: { res: { headersSent: false, setHeader: (k: string, v: string) => { h[k] = v } } } } }
}

test('503 pelo hook de erro (qualquer Accept): no-store e Retry-After', () => {
  const { h, event } = evento()
  hooks.error!({ statusCode: 503 }, { event })
  assert.equal(h['cache-control'], 'no-store')
  assert.equal(h['retry-after'], '120')
})

test('500 sem statusCode: no-store, sem Retry-After; 404 não mexe', () => {
  const a = evento(); hooks.error!(new Error('x'), { event: a.event })
  assert.equal(a.h['cache-control'], 'no-store'); assert.equal(a.h['retry-after'], undefined)
  const b = evento(); hooks.error!({ statusCode: 404 }, { event: b.event })
  assert.equal(b.h['cache-control'], 'public, s-maxage=120, stale-while-revalidate=600')
})

test('erro sem evento (fora de requisição) não quebra', () => {
  assert.doesNotThrow(() => hooks.error!({ statusCode: 503 }, {}))
})
