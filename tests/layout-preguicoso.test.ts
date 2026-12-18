/**
 * O que o visitante não usa sai do caminho da hidratação (auditoria 17/12/2026, N3, N4, N5):
 * a régua só baixa nas rotas que a mostram, o rodapé hidrata ao aparecer, o recado fora do ar não
 * entra, e a home do visitante não leva o Início logado nem o módulo da carteira.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RECADO, recadoNoAr } from '../app/composables/useRecado.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('régua preguiçosa; o rodapé hidrata com a página', () => {
  const layout = ler('app/layouts/default.vue')
  assert.match(layout, /<LazyNuMarketTicker v-else-if="!semFaixa && mostrarMercado" \/>/)
  assert.doesNotMatch(layout, /<NuMarketTicker/)
  // hydrate-on-visible perdia o primeiro toque num acordeão do rodapé (a hidratação não repete o clique;
  // medido com scripts/desempenho/css-atrasado.mjs em /busca e /assinar a 390 px) e duplicava o GET de
  // preferências em /avisos. O rodapé não pode hidratar sob demanda sem repetir o toque.
  assert.match(layout, /<NuFooter \/>/)
  assert.doesNotMatch(layout, /<LazyNuFooter/)
})

test('faixa e janela do recado só enquanto ele está no ar, ou com ?recado=1', () => {
  const layout = ler('app/layouts/default.vue')
  assert.match(layout, /const recadoVivo = computed\(\(\) => recadoNoAr\(\) \|\| route\.query\.recado === '1'\)/)
  assert.match(layout, /<LazyNuRecadoFaixa v-if="recadoVivo" \/>/)
  assert.match(layout, /<LazyNuRecado v-if="recadoVivo" \/>/)
  assert.doesNotMatch(layout, /<NuRecado(Faixa)? \/>/)
  // a mesma regra que os dois componentes já usavam para não desenhar nada
  assert.equal(recadoNoAr(RECADO.ate), true)
  assert.equal(recadoNoAr(RECADO.ate + 1), false)
  for (const c of ['NuRecadoFaixa', 'NuRecado']) assert.match(ler(`app/components/nu/${c}.vue`), /recadoNoAr\(\)/)
})

test('a home do visitante não leva o Início logado nem o useCarteira', () => {
  const home = ler('app/components/home/HomeContent.vue')
  assert.match(home, /isAuthenticated\.value \? await \(await import\('~\/composables\/useCarteira'\)\)\.useCarteiraResumo\(\) : null/)
  for (const bloco of ['HomeAgoraFrase', 'SeguirFaixa', 'AssinaturaCenarios', 'HomeMais']) {
    assert.match(home, new RegExp(`<Lazy${bloco}[ />]`), bloco)
    assert.doesNotMatch(home, new RegExp(`<${bloco}[ />]`), bloco)
  }
  assert.match(home, /<HomeNova v-if="!isAuthenticated" \/>/)
})
