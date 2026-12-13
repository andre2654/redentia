/**
 * Páginas do Tesouro ligam para /calculadora/selic e /tesouro (item A3 do
 * agente de busca, 11/12/2026): a calculadora da Selic nasceu sem link de
 * entrada além de /calculadoras e /calculadora/cdi.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classeDeTesouro } from '../app/utils/quanto-rende.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('título atrelado à Selic leva à calculadora da Selic; os outros não', () => {
  const slug = ler('app/pages/tesouro/[slug].vue')
  assert.match(slug, /classeDeTesouro\(/)
  assert.match(slug, /=== 'selic'/)
  // o visual de antes (13/12/2026) escreve o cartão no template (to="..."); o de 08/12, num item (to: '...')
  assert.match(slug, /to(?:="|: ')\/calculadora\/selic["']/)
  assert.equal(classeDeTesouro({ slug: 'tesouro-selic-2029', name: 'Tesouro Selic 2029', indexer: 'Indexados a SELIC' }), 'selic')
  assert.equal(classeDeTesouro({ slug: 'tesouro-reserva-2036', name: 'Tesouro Reserva 2036', indexer: 'Indexados a SELIC' }), 'selic')
  assert.notEqual(classeDeTesouro({ slug: 'tesouro-ipca-2029', name: 'Tesouro IPCA+ 2029', indexer: 'Indexados ao IPCA' }), 'selic')
})

test('o hub do Tesouro e o ranking ligam para a calculadora da Selic; o ranking liga para /tesouro', () => {
  assert.match(ler('app/pages/tesouro/index.vue'), /to(?:="|: ')\/calculadora\/selic["']/)
  const ranking = ler('app/content/rankings/copy/tesouro-direto.ts')
  assert.match(ranking, /href: '\/tesouro',/)
  assert.match(ranking, /href: '\/calculadora\/selic'/)
})

test('o texto novo respeita os vetos da seção 3.1', () => {
  for (const p of ['app/pages/tesouro/[slug].vue', 'app/pages/tesouro/index.vue', 'app/content/rankings/copy/tesouro-direto.ts']) {
    const s = ler(p)
    assert.doesNotMatch(s, /19,99|3 dias grátis/)
    assert.doesNotMatch(s, /\b(compre|venda agora|recomendamos)\b/i)
  }
})
