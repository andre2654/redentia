import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A /carteira de quem assina caía em 500 no SSR (#261): o middleware chamava
// composables depois de um await, fora da instância do Nuxt. O middleware que
// fazia isso decidia o topo azul da moldura nova e saiu com ela (13/12/2026);
// a regra fica: nenhum composable roda solto depois de um await no middleware.
const src = readFileSync(new URL('../app/pages/carteira.vue', import.meta.url), 'utf8')
const meta = src.slice(src.indexOf('definePageMeta'), src.indexOf('const route = useRoute()'))

test('middleware da /carteira roda os composables dentro da instância do Nuxt', () => {
  assert.doesNotMatch(meta, /await useCarteira\(/)
  assert.doesNotMatch(meta, /await useAssinaturaDaPagina\(\)/)
  // depois do primeiro await, todo composable passa pelo runWithContext da instância guardada antes
  const primeiroAwait = meta.search(/\bawait\b/)
  if (primeiroAwait === -1) return
  assert.match(meta, /const nuxtApp = useNuxtApp\(\)/)
  const depois = meta.slice(primeiroAwait)
  for (const m of depois.matchAll(/\buse[A-Z]\w*\(/g)) {
    const antes = depois.slice(Math.max(0, m.index! - 30), m.index!)
    assert.match(antes, /runWithContext\(\(\) => $/, `${m[0]} depois de um await, fora do runWithContext`)
  }
})

test('a página lê a assinatura e a carteira no setup, onde o Nuxt guarda a instância', () => {
  const setup = src.slice(src.indexOf('const route = useRoute()'), src.indexOf('</script>'))
  assert.match(setup, /await useAssinaturaDaPagina\(\)/)
  assert.match(setup, /await useCarteira\(\{ immediate: assinatura\.assinante\.value \}\)/)
})
