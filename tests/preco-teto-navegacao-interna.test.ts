/**
 * Preço Teto geral: a navegação interna não espera a API (auditoria 17/12/2026, #15).
 * A base embutida no HTML só é lida no SSR e na hidratação dele; numa navegação
 * no navegador a página troca na hora e o número entra pelo seedFromBackend, como em A.
 * Teste de forma (a página inteira não monta fora do Nuxt); o comportamento foi
 * medido no navegador (registro da leva 2a).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/pages/calculadora/preco-teto/index.vue', import.meta.url), 'utf8')

test('o useAsyncData da abertura só roda no servidor ou na hidratação', () => {
  const m = /const inicial = ([^\n]+)\n\s+\? \(await useAsyncData\('teto:abertura:ITUB4'/.exec(src)
  assert.ok(m, 'abertura com useAsyncData')
  assert.match(m[1], /import\.meta\.server \|\| nuxtApp\.isHydrating/)
})

test('sem a base embutida, o cliente busca o ativo (nunca fica sem número)', () => {
  assert.match(src, /\} else if \(import\.meta\.client\) void seedFromBackend\(t\)/)
})

test('SSR sem mercado: o cliente tenta uma vez no onMounted (auditoria #16a)', () => {
  const m = /onMounted\(\(\) => \{\n\s+if \(inicial && !inicial\.mercado && origemDados\.value === 'indisponivel' && activeTicker\.value === 'ITUB4'\) \{\n\s+void seedFromBackend\('ITUB4'\)/.exec(src)
  assert.ok(m, 'recuperação no onMounted')
})
