/**
 * Auditoria #57: as fontes saíam `max-age=0, must-revalidate` (a Figtree está
 * no preload de toda página). Nome versionado + um ano `immutable` em
 * /fonts/**. Mesma fonte (mesmos bytes); os nomes antigos continuam no ar para
 * HTML/CSS velhos guardados na borda.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url))

test('as três fontes do site apontam para o nome versionado, com os mesmos bytes do original', () => {
  const css = ler('app/assets/css/fontes.css').toString()
  for (const f of ['figtree', 'caveat', 'newsreader']) {
    assert.match(css, new RegExp(`url\\('/fonts/${f}-latin\\.v1\\.woff2'\\)`))
    assert.doesNotMatch(css, new RegExp(`/fonts/${f}-latin\\.woff2`))
    assert.ok(ler(`public/fonts/${f}-latin.v1.woff2`).equals(ler(`public/fonts/${f}-latin.woff2`)), f)
  }
})

test('os preloads usam o nome versionado (o do CSS: um pedido só)', () => {
  assert.match(ler('nuxt.config.ts').toString(), /\{ rel: 'preload', href: '\/fonts\/figtree-latin\.v1\.woff2', as: 'font'/)
  assert.match(ler('app/components/home/HomeNova.vue').toString(), /href: '\/fonts\/newsreader-latin\.v1\.woff2', as: 'font'/)
})

test('/fonts/** um ano, immutable', () => {
  assert.match(ler('nuxt.config.ts').toString(), /'\/fonts\/\*\*': \{ headers: \{ 'cache-control': 'public, max-age=31536000, immutable' \} \}/)
})

test('os nomes antigos continuam no ar (HTML e CSS velhos na borda)', () => {
  for (const f of ['figtree', 'caveat', 'newsreader']) assert.ok(existsSync(new URL(`../public/fonts/${f}-latin.woff2`, import.meta.url)))
})
