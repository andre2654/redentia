/**
 * Leva 2e, item 3 (revisão da leva 1, R-M3/H1): o teste de CSS atrasado
 * rodava com o atraso igual ao teto do plugin (3 s), corrida na fronteira.
 * Agora os dois casos são separados e o da fronteira é recusado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error módulo .mjs de script, sem tipos
import { casoDoAtraso, passoOk } from '../scripts/desempenho/css-atrasado-veredito.mjs'

test('atraso perto do teto (±500 ms) é recusado; abaixo e acima são casos distintos', () => {
  assert.throws(() => casoDoAtraso(3000, 3000), /fronteira/)
  assert.throws(() => casoDoAtraso(2600, 3000), /fronteira/)
  assert.equal(casoDoAtraso(2000, 3000), 'abaixo')
  assert.equal(casoDoAtraso(4500, 3000), 'acima')
})

test('abaixo do teto: menu aberto sem estilo (captura diferente) falha; igual passa', () => {
  const comum = { caso: 'abaixo', atrasoMs: 2000, limitePct: 0.05, base: {}, candidato: { hidratouEm: 2100 } }
  assert.equal(passoOk({ ...comum, pct: 3.2 }), false)
  assert.equal(passoOk({ ...comum, pct: 0 }), true)
  assert.equal(passoOk({ ...comum, pct: 0, candidato: { erro: 'clique: timeout' } }), false)
})

test('acima do teto: hidratou antes de a folha chegar e o clique respondeu passa, mesmo sem estilo; refém da folha falha', () => {
  const comum = { caso: 'acima', atrasoMs: 4500, limitePct: 0.05, base: {} }
  assert.equal(passoOk({ ...comum, pct: 3.2, candidato: { hidratouEm: 3200 } }), true)
  assert.equal(passoOk({ ...comum, pct: 0, candidato: { hidratouEm: 4700 } }), false)
  assert.equal(passoOk({ ...comum, pct: 0, candidato: { hidratouEm: 3200, erro: 'clique: timeout' } }), false)
})

test('nem a base clica: pulado', () => {
  assert.equal(passoOk({ caso: 'abaixo', atrasoMs: 2000, pct: null, limitePct: 0.05, base: { erro: 'x' }, candidato: { erro: 'y' } }), true)
})
