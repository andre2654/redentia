/**
 * Revisão da leva 2a, item 5: o teste de controles alternáveis tem de afirmar
 * (código ≠ 0 com diferença contra a referência ou erro de console novo).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// @ts-expect-error módulo .mjs sem tipos
import { compararControles } from '../scripts/desempenho/controles-comparar.mjs'

const passo = (nome: string, escondidos = 'A,B') => ({ nome, cartoes: 'A', linhas: '', vazio: false, escondidos, texto: 1 })
const ok = { passos: [passo('Ações'), passo('redimensionado para 1440')], erros: ['x'] }

test('igual à referência e sem erro novo: passa', () => {
  const r = compararControles({ '1@390': ok, '2@390': structuredClone(ok) }, '1')
  assert.equal(r.falhou, false)
})

test('forma escondida diferente depois da troca: falha', () => {
  const c = structuredClone(ok); c.passos[0]!.escondidos = 'A'
  assert.equal(compararControles({ '1@390': ok, '2@390': c }, '1').falhou, true)
})

test('passo a menos (travessia que não aconteceu): falha', () => {
  const c = structuredClone(ok); c.passos.pop()
  assert.equal(compararControles({ '1@390': ok, '2@390': c }, '1').falhou, true)
})

test('erro de console que a referência não tem: falha; o mesmo erro da referência não', () => {
  const c = structuredClone(ok); c.erros.push('pageerror y')
  assert.equal(compararControles({ '1@390': ok, '2@390': c }, '1').falhou, true)
  assert.equal(compararControles({ '1@390': ok, '2@390': structuredClone(ok) }, '1').falhou, false)
})

test('o script usa o veredito e sai com código 1', () => {
  const src = readFileSync(new URL('../scripts/desempenho/controles-alternaveis.mjs', import.meta.url), 'utf8')
  assert.match(src, /if \(falhou\) process\.exitCode = 1/)
  assert.match(src, /escondidos:/)
  assert.match(src, /de volta a/)
})
