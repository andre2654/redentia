/**
 * /calculadora/preco-teto com query (auditoria 17/12/2026, #3): só `ticker` e
 * `price` mudam o conteúdo. Tráfego de campanha (utm_*, gclid, fbclid) volta à
 * política pública da rota. Com sessão, sempre private, no-store.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

;(globalThis as Record<string, unknown>).defineEventHandler = (f: unknown) => f
const { cacheControlDaRequisicao } = await import('../server/middleware/cache-sessao.ts')

const PUBLICO = 'public, s-maxage=900, stale-while-revalidate=3600'
const PRIVADO = 'private, no-store'
const sem = {}
const sessao = { 'nu:token': 'x' }

test('sem query e só com campanha: política pública da rota', () => {
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto', sem), PUBLICO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?utm_source=google&utm_medium=cpc&utm_campaign=teto', sem), PUBLICO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?gclid=abc', sem), PUBLICO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?fbclid=abc&ajustar=1', sem), PUBLICO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?', sem), PUBLICO)
})

test('ticker ou price na query: private, no-store', () => {
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?ticker=PETR4', sem), PRIVADO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?price=10&lpa=1&vpa=1&dividend=1&sectorPL=1', sem), PRIVADO)
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto?utm_source=x&ticker=PETR4', sem), PRIVADO)
})

test('com cookie de sessão: private, no-store em todos os casos', () => {
  for (const c of ['', '?utm_source=x', '?ticker=PETR4', '?price=1', '?utm_source=x&ticker=PETR4']) {
    assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto' + c, sessao), PRIVADO, c)
    assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto' + c, { 'nu:name': 'Ana' }), PRIVADO, c)
  }
})

test('as outras rotas não mudam', () => {
  assert.equal(cacheControlDaRequisicao('/asset/PETR4?utm_source=x', sem), 'public, s-maxage=120, stale-while-revalidate=600')
  assert.equal(cacheControlDaRequisicao('/calculadora/preco-teto/PETR4?ticker=X', sem), PUBLICO)
  assert.equal(cacheControlDaRequisicao('/calculadora/juros-compostos', sessao), PRIVADO)
  assert.equal(cacheControlDaRequisicao('/carteira', sem), null)
})
