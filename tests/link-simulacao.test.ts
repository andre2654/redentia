/**
 * Link de simulação sem resíduo de ponto flutuante (auditoria 17/12/2026, #2 e #129).
 * Só a grafia muda: o valor lido de volta é o mesmo número que a conta usou.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { linkSimulacao, numeroSimulacao } from '../app/utils/linkSimulacao.ts'

test('resíduo de ponto flutuante sai do link', () => {
  const link = linkSimulacao('/calculadora/preco-teto', { ticker: 'ITUB4', dividend: 0.9289440000000001, lpa: 0.1 + 0.2, price: 38.48 })
  assert.equal(link, '/calculadora/preco-teto?ticker=ITUB4&dividend=0.928944&lpa=0.3&price=38.48')
})

test('a precisão que a conta usa é preservada (ida e volta)', () => {
  for (const n of [4.331638, 20.80108, 0.928944, 13.333333333, 1234.56, 0.01, 38.48]) {
    const q = new URLSearchParams(linkSimulacao('/x', { v: n }).split('?')[1])
    assert.equal(numeroSimulacao(q.get('v')), n, String(n))
  }
})

test('vazio, nulo e não finito continuam fora do link', () => {
  assert.equal(linkSimulacao('/x', { a: null, b: undefined, c: '', d: NaN, e: Infinity }), '/x')
  assert.equal(linkSimulacao('/x', { exemplo: 1, ticker: 'PETR4' }), '/x?exemplo=1&ticker=PETR4')
})
