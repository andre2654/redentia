import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PRECO_TETO_METODOS, PRECO_TETO_METODO_SLUGS as SLUGS_DO_CONTEUDO } from '../app/content/calculadoras/preco-teto-metodos.ts'
import { PRECO_TETO_METODO_SLUGS } from '../app/content/calculadoras/preco-teto-metodo-slugs.ts'

test('a lista leve de slugs é a mesma do conteúdo dos métodos, na mesma ordem', () => {
  assert.deepEqual([...PRECO_TETO_METODO_SLUGS], Object.keys(PRECO_TETO_METODOS))
  assert.deepEqual([...PRECO_TETO_METODO_SLUGS], SLUGS_DO_CONTEUDO)
})

test('[metodo].vue não importa o conteúdo pesado (o middleware vai para o chunk de entrada)', () => {
  const src = readFileSync(new URL('../app/pages/calculadora/preco-teto/[metodo].vue', import.meta.url), 'utf8')
  assert.match(src, /from '~\/content\/calculadoras\/preco-teto-metodo-slugs'/)
  assert.doesNotMatch(src, /from '~\/content\/calculadoras\/preco-teto-metodos'/)
})
