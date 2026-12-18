/**
 * Revisão da leva 1, R-M1: os escopos protegidos saem do entry.css do build que
 * está rodando, exatamente um arquivo, sem unir pastas (um .nuxt/dist velho daria
 * escopos errados; pasta ausente no preset da Vercel quebrava o build).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { escoposDoEntry, lerEntryCss } from '../scripts/escopos-do-entry.mjs'
import { problemasDosEscopos } from '../scripts/conferir-manifesto-cliente.mjs'

function pasta(arquivos: Record<string, string>) {
  const d = mkdtempSync(join(tmpdir(), 'escopos-'))
  for (const [n, c] of Object.entries(arquivos)) writeFileSync(join(d, n), c)
  return d
}

test('um entry.css: os escopos dele, sem repetição', () => {
  const d = pasta({ 'entry.AbC1.css': '.a[data-v-0123abcd]{x:1}.b[data-v-0123abcd]{}.c[data-v-89abcdef]{}', 'outro.css': '.z[data-v-ffffffff]{}' })
  assert.deepEqual(escoposDoEntry(lerEntryCss(d)).sort(), ['data-v-0123abcd', 'data-v-89abcdef'])
  rmSync(d, { recursive: true })
})

test('zero ou dois entry.css, ou pasta ausente: erro claro (nunca lista vazia nem união)', () => {
  const zero = pasta({ 'outro.css': '.z{}' })
  assert.throws(() => lerEntryCss(zero), /exatamente 1 entry\.\*\.css .* achei 0/)
  const dois = pasta({ 'entry.A.css': '.a{}', 'entry.B.css': '.b{}' })
  assert.throws(() => lerEntryCss(dois), /achei 2: entry\.A\.css, entry\.B\.css/)
  assert.throws(() => lerEntryCss(join(zero, 'nao-existe')), /pasta do cliente não existe/)
  assert.throws(() => escoposDoEntry('   '), /vazio/)
  rmSync(zero, { recursive: true }); rmSync(dois, { recursive: true })
})

test('a conferência pós-build acusa escopos injetados diferentes dos publicados', () => {
  assert.deepEqual(problemasDosEscopos({ escopos: ['data-v-1', 'data-v-2'] }, ['data-v-2', 'data-v-1']), [])
  assert.equal(problemasDosEscopos({ escopos: ['data-v-1'] }, ['data-v-1', 'data-v-2']).length, 1)
  assert.equal(problemasDosEscopos(null, ['data-v-1']).length, 1)
})

test('build no preset da Vercel: o buildDir do Nuxt 4 (node_modules/.cache) é lido, não .nuxt/dist nem .output', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'raiz-'))
  const velho = join(raiz, '.nuxt/dist/client/_nuxt'); mkdirSync(velho, { recursive: true })
  writeFileSync(join(velho, 'entry.VELHO.css'), '.v[data-v-00000000]{}')
  const real = join(raiz, 'node_modules/.cache/nuxt/.nuxt/dist/client/_nuxt'); mkdirSync(real, { recursive: true })
  writeFileSync(join(real, 'entry.NOVO.css'), '.n[data-v-11111111]{}')
  assert.deepEqual(escoposDoEntry(lerEntryCss(real)), ['data-v-11111111'])
  rmSync(raiz, { recursive: true })
})
