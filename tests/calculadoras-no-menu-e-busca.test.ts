// CDB, CDI e Selic no menu Ferramentas e na /busca (14/12/2026): as
// calculadoras novas de 10/12 não apareciam em nenhum dos dois.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NAV_DO_TOPO } from '../app/utils/topo.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'

const NOVAS = ['/calculadora/cdb', '/calculadora/cdi', '/calculadora/selic']

test('o menu Ferramentas lista CDB, CDI e Selic, logo depois de juros compostos', () => {
  const ferramentas = NAV_DO_TOPO.find((i) => i.label === 'Ferramentas')!.children!.map((c) => c.to)
  const juros = ferramentas.indexOf('/calculadora/juros-compostos')
  assert.deepEqual(ferramentas.slice(juros + 1, juros + 4), NOVAS)
})

test('a busca acha cada calculadora pelo nome, e ticker não traz página', () => {
  const indice = indiceDePaginas()
  assert.equal(paginasQueCasam('cdb', indice)[0]?.href, '/calculadora/cdb')
  assert.equal(paginasQueCasam('cdi', indice)[0]?.href, '/calculadora/cdi')
  assert.ok(paginasQueCasam('selic', indice).some((p) => p.href === '/calculadora/selic'))
  assert.ok(paginasQueCasam('juros', indice).some((p) => p.href === '/calculadora/juros-compostos'))
  assert.equal(paginasQueCasam('petr4', indice).length, 0)
})

test('a /busca mostra o grupo de calculadoras e páginas no "Todos"', () => {
  const src = readFileSync(new URL('../app/composables/useBuscaIndex.ts', import.meta.url), 'utf8')
  assert.match(src, /paginasQueCasam\(q, INDICE_DE_PAGINAS, logado\.value\)/)
  assert.match(src, /id: 'paginas', titulo: 'Calculadoras e páginas'/)
})
