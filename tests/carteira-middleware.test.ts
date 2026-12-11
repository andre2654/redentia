import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A /carteira de quem assina caía em 500 no SSR: o middleware chamava
// composables depois de um await, fora da instância do Nuxt.
test('middleware da /carteira roda os composables dentro da instância do Nuxt', () => {
  const src = readFileSync(new URL('../app/pages/carteira.vue', import.meta.url), 'utf8')
  const meta = src.slice(src.indexOf('definePageMeta'), src.indexOf('const route = useRoute()'))
  assert.match(meta, /const nuxtApp = useNuxtApp\(\)/)
  assert.match(meta, /runWithContext\(\(\) => useAssinaturaDaPagina\(\)\)/)
  assert.match(meta, /runWithContext\(\(\) => useCarteira\(/)
  assert.doesNotMatch(meta, /await useCarteira\(/)
  assert.doesNotMatch(meta, /await useAssinaturaDaPagina\(\)/)
})
