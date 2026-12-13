/**
 * O convite dos 2.000 cenários (AssinaturaCenarios, 10/12/2026): o leque vira a
 * chamada da assinatura na conta do preço teto e na home aberta, sem preço,
 * cartão nem cobrança, com a origem curta que o quiz e o GA4 leem.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const semComentarios = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

test('o convite leva o visitante ao quiz, a conta ao quiz na página e quem assina à carteira', () => {
  const src = ler('app/components/assinatura/AssinaturaCenarios.vue')
  assert.match(src, /`\/assinar\?quiz=1&de=\$\{props\.de\}`/)
  assert.match(src, /quiz\.abrir\(origem\(props\.de\)\)/)
  assert.match(src, /perfil\.value === 'assinante'\) return '\/carteira'/)
  assert.match(src, /<HomeLeque tom="carvao" \/>/)
  assert.match(src, /'cenarios_convite_view'/)
  assert.match(src, /'cenarios_convite_click'/)
})

test('o convite não fala de preço, cartão nem cobrança', () => {
  const src = semComentarios(ler('app/components/assinatura/AssinaturaCenarios.vue'))
  assert.doesNotMatch(src, /R\$|\/mês|cartão|cobran|grátis|19,99/i)
})

test('o convite mora no fim da conta do preço teto e na home aberta, com origens curtas', () => {
  const hub = ler('app/pages/calculadora/preco-teto/index.vue')
  const home = ler('app/components/home/HomeContent.vue')
  assert.match(hub, /<AssinaturaCenarios\s+de="preco-teto-cenarios"/)
  assert.match(home, /<AssinaturaCenarios de="inicio-cenarios"/)
  // depois da calculadora e antes dos papéis
  assert.ok(hub.indexOf('<AssinaturaCenarios') > hub.indexOf('id="teto"'))
  assert.ok(hub.indexOf('<AssinaturaCenarios') < hub.indexOf('title="Ações populares para calcular preço teto"'))
  // home do visual de antes (07/12): depois da bolsa e dos rankings, antes das ferramentas abertas
  assert.ok(home.indexOf('<HomeRankings') > -1 && home.indexOf('<AssinaturaCenarios') > home.indexOf('<HomeRankings'))
  assert.ok(home.indexOf('<AssinaturaCenarios') < home.indexOf('<HomeMais'))
  for (const de of ['preco-teto-cenarios', 'inicio-cenarios']) assert.ok(de.length <= 24, de)
})
