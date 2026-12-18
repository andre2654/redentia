/**
 * Revisão da leva 2a, P1: o número da Preço Teto geral vem no HTML, que pode
 * ter a idade da borda. Depois de hidratar, o cliente relê a base uma vez
 * (como a página publicada lia a cada visita) e só troca os números se ela
 * mudou; edição, outra consulta ou saída descartam a releitura.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import './montar-sfc.ts'

const fx = JSON.parse(readFileSync(new URL('./fixtures/preco-teto-calculadora-ITUB4.json', import.meta.url), 'utf8'))
const AGORA = Date.parse('2026-12-17T15:00:00-03:00')

test('mesmaBaseDaCalculadora: iguais com os mesmos dados; qualquer número, data ou estimado diferente muda', async () => {
  const { montarBaseCalculadora, mesmaBaseDaCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const a = montarBaseCalculadora({ overview: fx.overview, quote: fx.quote, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  const b = montarBaseCalculadora({ overview: fx.overview, quote: fx.quote, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  assert.equal(mesmaBaseDaCalculadora(a, b), true)
  const outraCotacao = montarBaseCalculadora({ overview: fx.overview, quote: { data: { ...fx.quote.data, market_price: 38.5 } }, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  assert.equal(mesmaBaseDaCalculadora(a, outraCotacao), false)
  // diferença só no bruto (mesmo arredondado) também conta: os tetos dos controles mudam
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, brutos: { ...a.brutos, lpa: a.brutos.lpa + 0.0001 } }), false)
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, data: '2026-12-16' }), false)
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, estimado: !a.estimado }), false)
})

test('a página relê uma vez depois de montar, só na abertura com o número do HTML, e descarta com edição', () => {
  const src = readFileSync(new URL('../app/pages/calculadora/preco-teto/index.vue', import.meta.url), 'utf8')
  const m = src.slice(src.indexOf('onMounted(() => {'), src.indexOf('// A matemática'))
  assert.match(m, /else if \(inicial\?\.mercado && origemDados\.value === 'mercado' && activeTicker\.value === 'ITUB4'\) \{\s*void relerAbertura\(inicial\.mercado\)/)
  const f = m.slice(m.indexOf('async function relerAbertura'))
  assert.match(f, /const id = requisicao/)
  assert.match(f, /id !== requisicao \|\| origemDados\.value !== 'mercado'/)
  assert.match(f, /if \(mesmaBaseDaCalculadora\(base, daPagina\)\) return\s*aplicarBase\(base\)/)
  assert.equal((src.match(/relerAbertura\(/g) ?? []).length, 2, 'uma chamada e a definição')
})
