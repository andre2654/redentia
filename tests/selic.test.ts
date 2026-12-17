/**
 * /calculadora/selic: quanto rende o Tesouro Selic com aporte mensal (app/utils/selic.ts).
 * Valores conferidos à mão: R$ 10.000 numa Selic de 14% ao ano por 12 meses
 * (365 dias) = R$ 11.400 brutos, IR de 17,5% sobre R$ 1.400 = R$ 245; a
 * custódia só pega o saldo acima de R$ 10.000, uns R$ 1,25 no ano.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CUSTODIA_ANUAL_SELIC,
  LIMITE_ISENTO_CUSTODIA_SELIC,
  MESES_MAX_SELIC,
  evolucaoSelic,
  poupancaComAportes,
  simularSelic,
  taxasTesouroSelic,
  type EntradaSelic,
} from '../app/utils/selic.ts'
import { simularCdi } from '../app/utils/cdi.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaSelic = { inicial: 10_000, mensal: 0, meses: 12, selicAnual: 14, adicional: 0, custodia: true }

test('sem aporte e sem custódia, é a mesma conta de 100% do CDI na calculadora de CDI', () => {
  const s = simularSelic({ ...base, custodia: false })!
  assert.equal(s.dias, 365)
  perto(s.bruto, 11_400, 1e-6)
  perto(s.ir, 245, 1e-6)
  perto(s.liquido, 11_155, 1e-6)
  assert.equal(s.custodia, 0)
  perto(s.liquido, simularCdi({ inicial: 10_000, mensal: 0, meses: 12, percentual: 100, cdiAnual: 14, isento: false })!.liquido, 1e-6)
})

test('custódia: isenta até R$ 10.000, 0,20% ao ano sobre o que passa', () => {
  assert.equal(simularSelic({ ...base, inicial: 9_000, meses: 6 })!.custodia, 0)
  const c = simularSelic({ ...base, inicial: 110_000 })!
  // o excedente cresce de R$ 100.000 a uns R$ 115.000 no ano: a custódia fica entre 0,20% de cada ponta
  assert.ok(c.custodia > 100_000 * CUSTODIA_ANUAL_SELIC && c.custodia < 116_000 * CUSTODIA_ANUAL_SELIC, String(c.custodia))
  perto(c.liquido, c.bruto - c.ir - c.iof - c.custodia, 1e-9)
  assert.equal(LIMITE_ISENTO_CUSTODIA_SELIC, 10_000)
  // a custódia não mexe no IR (sai à parte)
  perto(c.ir, simularSelic({ ...base, inicial: 110_000, custodia: false })!.ir, 1e-9)
})

test('a taxa: Selic composta com a taxa da compra', () => {
  perto(taxasTesouroSelic(14, 0)!.anual, 14, 1e-9)
  perto(taxasTesouroSelic(14, 0.1)!.anual, (1.14 * 1.001 - 1) * 100, 1e-9)
  const t = taxasTesouroSelic(14, 0)!
  perto(t.mensal, (1.14 ** (1 / 12) - 1) * 100, 1e-12)
  assert.ok(taxasTesouroSelic(14, -0.05)!.anual < 14)
  assert.equal(taxasTesouroSelic(Number.NaN, 0), null)
})

test('aportes: o último não rende, cada um tem o próprio IR', () => {
  const so1 = simularSelic({ ...base, inicial: 0, mensal: 1_000, meses: 1 })!
  perto(so1.liquido, 1_000, 1e-9)
  const c = simularSelic({ ...base, inicial: 0, mensal: 1_000, meses: 12, custodia: false })!
  const cdi = simularCdi({ inicial: 0, mensal: 1_000, meses: 12, percentual: 100, cdiAnual: 14, isento: false })!
  perto(c.bruto, cdi.bruto, 1e-6)
  perto(c.ir + c.iof, cdi.ir + cdi.iof, 1e-6)
  assert.equal(c.aplicacoes, 12)
})

test('poupança com aportes', () => {
  perto(poupancaComAportes(10_000, 0, 12, 0.5)!, 10_000 * 1.005 ** 12, 1e-6)
  perto(poupancaComAportes(0, 100, 2, 0.5)!, 100 * 1.005 + 100, 1e-9)
  assert.equal(poupancaComAportes(0, 0, 12, 0.5), null)
})

test('entradas inválidas não fazem conta', () => {
  assert.equal(simularSelic({ ...base, inicial: 0, mensal: 0 }), null)
  assert.equal(simularSelic({ ...base, meses: 0 }), null)
  assert.equal(simularSelic({ ...base, meses: MESES_MAX_SELIC + 1 }), null)
  assert.equal(simularSelic({ ...base, inicial: -1 }), null)
  assert.equal(simularSelic({ ...base, adicional: Number.NaN }), null)
})

test('a evolução: mês a mês até 24 meses, depois ano a ano e o último mês', () => {
  assert.deepEqual(evolucaoSelic({ ...base, meses: 30 }).map((l) => l.mes), [12, 24, 30])
  const l = evolucaoSelic({ ...base, mensal: 500, meses: 60 })
  perto(l.at(-1)!.liquido, simularSelic({ ...base, mensal: 500, meses: 60 })!.liquido, 1e-9)
  for (let k = 1; k < l.length; k++) assert.ok(l[k]!.liquido > l[k - 1]!.liquido)
})

test('a página preserva os metadados, a tabela de saldos, o exemplo de aportes e os links', () => {
  const src = ler('app/pages/calculadora/selic/index.vue')
  const title = /title: '([^']+)'/.exec(src)?.[1] ?? ''
  assert.equal(title, 'Simulador do Tesouro Selic: rendimento líquido')
  assert.ok((title + SUFIXO_MARCA).length <= TETO_TITULO, title)
  const description = /description:\s*'([^']+)'/.exec(src)?.[1] ?? ''
  assert.ok(description.length <= TETO_DESCRICAO, `${description.length}`)
  assert.equal(description, 'Calcule quanto rendem R$ 1.000 ou R$ 10 mil no Tesouro Selic em um mês e um ano. Simule aportes mensais com IR, IOF e taxa de custódia.')
  // Os dois valores e prazos descritos correspondem à tabela de aplicações únicas.
  assert.match(src, /const aplicacoes = \[1_000, 5_000, 10_000, 50_000\]/)
  assert.match(src, /return \[reaisRf\(inicial\), saldo\(1\), saldo\(12\)\]/)
  assert.match(src, /<CalcTableCard\b[^>]*:rows="saldos"/)
  // O exemplo de cinco anos está no corpo, calculado com a taxa de exemplo.
  const ex = simularSelic({ inicial: 0, mensal: 1_000, meses: 60, selicAnual: 14, adicional: 0, custodia: true })!
  perto(ex.liquido, 80_263.45)
  assert.match(src, /const SELIC_EXEMPLO = 14\b/)
  assert.match(src, /inicial: 0, mensal: 1_000, meses: 60, selicAnual: SELIC_EXEMPLO, adicional: 0, custodia: true/)
  assert.match(src, /const exemplo5Anos = simularSelic\(base\)/)
  assert.match(src, /R\$ 1\.000 por mês por 5 anos[^<]*<strong>{{ reaisRf\(exemplo5Anos\.liquido\) }} líquidos<\/strong>/)
  const comp = ler('app/components/calculadoras/selic/CalcSelicSection.vue')
  assert.equal(src.match(/<CalcSelicSection\b/g)?.length, 1)
  assert.match(comp, /<CalcConta\b[^>]*>\s*<template #title><span class="nu-sr">Simulador do <\/span>Tesouro Selic<\/template>/)
  for (const f of [src, comp]) {
    assert.doesNotMatch(f, /Redentia|<NuConversa/)
    assert.doesNotMatch(f, /—/)
    assert.doesNotMatch(f, /19,99|3 dias grátis/)
    assert.doesNotMatch(f, /\b(compre|venda|recomendamos|vale a pena investir)\b/i)
  }
  for (const to of ['/calculadora/cdi', '/calculadora/cdb', '/tesouro']) assert.ok(src.includes(`to="${to}"`), to)
  assert.ok(ler('app/pages/calculadora/cdi/index.vue').includes('to="/calculadora/selic"'))
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/selic'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/selic'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/selic\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/selic'/)
})
