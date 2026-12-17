import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conversasCalculadoras } from '../app/utils/conversasCalculadoras.ts'

const cenas = Object.values(conversasCalculadoras)
test('Cada jornada da calculadora tem pergunta, benefício e continuação próprios', () => {
  for (const campo of ['chamada', 'beneficio', 'pergunta', 'acao', 'pessoal'] as const) {
    assert.equal(new Set(cenas.map(c => c[campo])).size, cenas.length, campo)
  }
  for (const c of cenas) {
    assert.ok(c.chamada.endsWith('?'))
    assert.ok(c.destaque && c.detalhe)
    assert.doesNotMatch(c.acao, /^(Ver|Abrir|Testar)( no)? WhatsApp$/i)
  }
})
test('A pergunta de assinante não assume saldo, banco ou valores do exemplo', () => {
  for (const c of cenas) {
    assert.doesNotMatch(c.pessoal, /R\$|Banco [AB]\b|exemplo|wa\.me|https?:/i)
    assert.notEqual(c.pessoal, c.pergunta)
  }
})
