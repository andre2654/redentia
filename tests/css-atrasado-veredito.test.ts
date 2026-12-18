/**
 * Leva 2e, item 3 (revisão da leva 1, R-M3/H1): o teste de CSS atrasado
 * rodava com o atraso igual ao teto do plugin (3 s), corrida na fronteira.
 * Agora os dois casos são separados e o da fronteira é recusado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error módulo .mjs de script, sem tipos
import { casoDoAtraso, folhasDoHtml, modoDoAtraso, passoOk } from '../scripts/desempenho/css-atrasado-veredito.mjs'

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

// Agente fe-final, item 4: medido por HTTP/2, o teto vale para as folhas que o plugin espera; acima
// do teto, atrasar todo .css media o __vitePreload e a fila de 6 conexões do HTTP/1.1, não o plugin.
test('acima do teto, o padrão atrasa só as folhas data-espera; abaixo, todas; SO_HEAD e SO_ESPERA mandam', () => {
  assert.equal(modoDoAtraso('acima', {}), 'espera')
  assert.equal(modoDoAtraso('abaixo', {}), 'todos')
  assert.equal(modoDoAtraso('acima', { SO_ESPERA: '0' }), 'todos')
  assert.equal(modoDoAtraso('abaixo', { SO_ESPERA: '1' }), 'espera')
  assert.equal(modoDoAtraso('acima', { SO_HEAD: '1' }), 'head')
  const html = '<head><link rel="stylesheet" href="/_nuxt/entry.css"><link rel="stylesheet" href="/_nuxt/Menu.css" media="print" data-espera onload="this.media=\'all\'"></head>'
  assert.deepEqual([...folhasDoHtml(html, 'https://127.0.0.1:39931/x', true)], ['https://127.0.0.1:39931/_nuxt/Menu.css'])
  assert.deepEqual([...folhasDoHtml(html, 'http://127.0.0.1:1/x', false)], ['http://127.0.0.1:1/_nuxt/entry.css', 'http://127.0.0.1:1/_nuxt/Menu.css'])
})
