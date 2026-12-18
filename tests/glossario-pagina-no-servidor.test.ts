/**
 * Auditoria #91: o termo do glossário, os relacionados e anterior/próximo montados no
 * servidor. Mesmos termos e mesma ordem da conta de antes (feita no navegador sobre o índice
 * `termos`, que é `allTerms` com slug, term, short e letter), em TODOS os termos.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createJiti } from 'jiti'
import type { GlossaryTerm } from '../app/types/glossario.ts'

const jiti = createJiti(import.meta.url, { interopDefault: true, alias: { '~': new URL('../app/', import.meta.url).pathname } })
const { allTerms } = await jiti.import('../app/content/glossario/index.ts') as { allTerms: GlossaryTerm[] }
const { navegacao } = await jiti.import('../app/content/glossario/navegacao.ts') as typeof import('../app/content/glossario/navegacao.ts')
const { paginaDoTermo } = await jiti.import('../app/content/glossario/pagina.ts') as typeof import('../app/content/glossario/pagina.ts')

const nav = navegacao(allTerms)
// a conta de antes: o índice leve (modules/catalogos.ts, template `termos`) e a mesma navegacao
const antes = navegacao(allTerms.map(({ slug, term, short, letter }) => ({ slug, term, short, letter })))

test('em todos os termos: o mesmo termo, os mesmos relacionados e vizinhos, na mesma ordem', () => {
  assert.ok(allTerms.length > 50)
  for (const t of allTerms) {
    const p = paginaDoTermo(t.slug, nav)!
    assert.deepEqual(JSON.parse(JSON.stringify(p.term)), JSON.parse(JSON.stringify(t)), t.slug)
    assert.deepEqual(p.related, antes.relatedTerms(t).map(({ slug, term }) => ({ slug, term })), t.slug)
    const { prev, next } = antes.neighbors(t.slug)
    assert.deepEqual(p.prev, prev && { slug: prev.slug, term: prev.term })
    assert.deepEqual(p.next, next && { slug: next.slug, term: next.term })
  }
})

test('slug inexistente: nada (a página dá 404)', () => {
  assert.equal(paginaDoTermo('nao-existe', nav), null)
  assert.equal(paginaDoTermo('', nav), null)
})

test('a página do termo não importa mais o índice nem o mapa de carregadores', () => {
  const src = readFileSync(new URL('../app/pages/glossario/[slug].vue', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /#build\/biblioteca\/glossario|content\/glossario\/resumos/)
})
