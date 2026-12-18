/**
 * A conta da calculadora de juros compostos (10/12/2026) e os números que as
 * páginas escrevem: cada valor citado no texto tem de sair da mesma função.
 * Convenção: juros compostos todo mês; aporte no fim de cada mês.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  anosParaDobrar, anualDeMensal, aporteParaMeta, jcCentavos, jcMontante, jcPct, jcReais, jurosSimples,
  mensalDeAnual, mesesDoPrazo, simularJuros,
} from '../app/utils/juros-compostos.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

test('R$ 1.000 a 1% ao mês por 12 meses = R$ 1.126,83', () => {
  const r = simularJuros({ inicial: 1000, mensal: 0, taxa: 1, unidadeTaxa: 'mes', prazo: 12, unidadePrazo: 'meses' })
  assert.equal(jcCentavos(r.total), 'R$ 1.126,83')
  assert.equal(jcCentavos(r.juros), 'R$ 126,83')
  assert.equal(r.meses, 12)
  assert.equal(r.porMes.length, 12)
})

test('aporte no fim do mês: o primeiro aporte não rende no próprio mês', () => {
  const um = simularJuros({ inicial: 0, mensal: 100, taxa: 1, unidadeTaxa: 'mes', prazo: 1, unidadePrazo: 'meses' })
  assert.equal(um.total, 100)
  const dois = simularJuros({ inicial: 0, mensal: 100, taxa: 1, unidadeTaxa: 'mes', prazo: 2, unidadePrazo: 'meses' })
  perto(dois.total, 201)
  const ex = simularJuros({ inicial: 1000, mensal: 500, taxa: 1, unidadeTaxa: 'mes', prazo: 12, unidadePrazo: 'meses' })
  assert.equal(jcCentavos(ex.total), 'R$ 7.468,08')
  assert.equal(jcCentavos(ex.investido), 'R$ 7.000,00')
  assert.equal(jcCentavos(ex.juros), 'R$ 468,08')
})

test('o laço mês a mês bate com a fórmula fechada', () => {
  for (const [ini, men, taxa, anos] of [[1000, 500, 11, 20], [0, 500, 10.5, 30], [50000, 0, 10, 20], [10000, 2000, 0, 15]] as const) {
    const r = simularJuros({ inicial: ini, mensal: men, taxa, prazo: anos })
    perto(r.total, jcMontante(ini, men, mensalDeAnual(taxa), anos * 12), 1e-4)
    assert.equal(r.investido, ini + men * anos * 12)
  }
})

test('o padrão da página: R$ 1.000 + R$ 500/mês a 11% ao ano por 20 anos', () => {
  const r = simularJuros({ inicial: 1000, mensal: 500, taxa: 11, prazo: 20, inflacao: 3 })
  assert.equal(jcReais(r.total), 'R$ 412.335')
  assert.equal(jcReais(r.investido), 'R$ 121.000')
  assert.equal(jcReais(r.juros), 'R$ 291.335')
  perto(r.totalHoje, r.total / Math.pow(1.03, 20), 1e-6)
  assert.equal(jcReais(r.totalHoje), 'R$ 228.300')
  assert.equal(r.porAno.length, 20)
  assert.equal(r.porAno.at(-1)!.saldo, r.total)
})

test('taxa ao mês ↔ ao ano é equivalência composta, não divisão por 12', () => {
  assert.equal(jcPct(anualDeMensal(1)), '12,68%')
  assert.equal(jcPct(anualDeMensal(0.5)), '6,17%')
  assert.equal(jcPct(mensalDeAnual(12)), '0,95%')
  perto(anualDeMensal(mensalDeAnual(11) * 100), 0.11, 1e-12)
  // a mesma conta, informada ao mês ou ao ano, dá o mesmo total
  const aoAno = simularJuros({ inicial: 1000, mensal: 300, taxa: anualDeMensal(1) * 100, prazo: 3 })
  const aoMes = simularJuros({ inicial: 1000, mensal: 300, taxa: 1, unidadeTaxa: 'mes', prazo: 36, unidadePrazo: 'meses' })
  perto(aoAno.total, aoMes.total, 1e-6)
})

test('prazo em meses: o ano quebrado entra como a última linha', () => {
  assert.equal(mesesDoPrazo(30, 'meses'), 30)
  assert.equal(mesesDoPrazo(2, 'anos'), 24)
  const r = simularJuros({ inicial: 1000, mensal: 100, taxa: 1, unidadeTaxa: 'mes', prazo: 30, unidadePrazo: 'meses' })
  assert.deepEqual(r.porAno.map((l) => l.mes), [12, 24, 30])
  assert.equal(r.porAno[2]!.aportePeriodo, 600)
  const somaJuros = r.porAno.reduce((s, l) => s + l.jurosPeriodo, 0)
  perto(somaJuros, r.juros, 1e-6)
})

test('correção do aporte: sobe pela inflação uma vez por ano, a partir do 13º mês', () => {
  const r = simularJuros({ inicial: 0, mensal: 500, taxa: 0, prazo: 2, inflacao: 3, corrigirAporte: true })
  assert.equal(r.porMes[11]!.aportePeriodo, 500)
  perto(r.porMes[12]!.aportePeriodo, 515)
  perto(r.investido, 500 * 12 + 515 * 12)
  const sem = simularJuros({ inicial: 0, mensal: 500, taxa: 0, prazo: 2, inflacao: 3 })
  assert.equal(sem.investido, 12000)
  // sem inflação, o valor de hoje é o próprio total
  const zero = simularJuros({ inicial: 1000, mensal: 0, taxa: 10, prazo: 5 })
  assert.equal(zero.totalHoje, zero.total)
})

test('taxa zero é linear; juros simples e regra do 72', () => {
  const r = simularJuros({ inicial: 1000, mensal: 100, taxa: 0, prazo: 1 })
  assert.equal(r.total, 2200)
  assert.equal(jurosSimples(10000, 0.1, 10), 20000)
  assert.equal(jcReais(10000 * Math.pow(1.1, 10)), 'R$ 25.937')
  assert.equal(anosParaDobrar(10).toFixed(2), '7.27')
  assert.equal(anosParaDobrar(8).toFixed(2), '9.01')
})

// ——— os números escritos nas páginas ———

/** [aporte, anos, taxa, total escrito] */
const CENARIOS: Array<[number, number, number, string]> = [
  [500, 5, 10.5, 'R$ 38.745'], [500, 10, 10.5, 'R$ 102.576'], [500, 20, 10.5, 'R$ 380.976'], [500, 30, 10.5, 'R$ 1.136.577'],
  [1000, 10, 10.5, 'R$ 205.152'], [1000, 20, 10.5, 'R$ 761.953'], [1000, 30, 10.5, 'R$ 2.273.154'],
]

test('cenários: os totais escritos saem da função da calculadora', () => {
  const src = ler('app/pages/calculadora/juros-compostos/[scenario].vue')
  for (const [men, anos, taxa, escrito] of CENARIOS) {
    const r = simularJuros({ inicial: 0, mensal: men, taxa, prazo: anos })
    assert.equal(jcReais(r.total), escrito, `${men}×${anos}`)
    assert.ok(src.includes(escrito), `${escrito} no texto`)
    assert.ok(src.includes(jcReais(r.juros)), `juros ${jcReais(r.juros)} no texto`)
  }
  // os aportes para a meta: o menor inteiro que chega lá
  const metas: Array<[number, number, number, number]> = [
    [1e6, 5, 10.5, 12905], [1e6, 10, 10.5, 4875], [1e6, 15, 10.5, 2407], [1e6, 20, 10.5, 1313], [1e6, 25, 10.5, 751], [1e6, 30, 10.5, 440],
    [1e6, 5, 12, 12447], [1e5, 3, 10.5, 2393], [1e5, 5, 10.5, 1291], [1e5, 10, 10.5, 488],
  ]
  for (const [meta, anos, taxa, aporte] of metas) {
    assert.equal(Math.ceil(aporteParaMeta(meta, 0, mensalDeAnual(taxa), anos * 12)), aporte, `${meta} em ${anos}`)
    assert.ok(src.includes(jcReais(aporte)), `${jcReais(aporte)} no texto`)
    const r = simularJuros({ inicial: 0, mensal: aporte, taxa, prazo: anos })
    assert.ok(r.total >= meta, `${aporte} chega a ${meta}`)
  }
  // os inputs dos cenários de meta são o aporte que chega lá
  assert.match(src, /inputs: \{ initial: 0, monthly: 1313, rate: 10\.5, years: 20 \}/)
  assert.match(src, /inputs: \{ initial: 0, monthly: 1291, rate: 10\.5, years: 5 \}/)
  // regra do 72: R$ 10 mil a 10% por 8 anos
  assert.equal(jcReais(simularJuros({ inicial: 10000, mensal: 0, taxa: 10, prazo: 8 }).total), 'R$ 21.436')
  assert.ok(src.includes('R$ 21.436'))
  // os erros de antes não voltam
  const semComentario = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')
  for (const velho of ['R$ 410 mil', 'R$ 820 mil', 'R$ 2,24 milhões', 'R$ 1.300/mês', 'R$ 1.280', 'R$ 11.500', 'R$ 4.825'])
    assert.equal(semComentario.includes(velho), false, velho)
})

test('cenários e página-mãe: sem recomendação, sem ticker, sem taxa atribuída a produto', () => {
  const PROIBIDO = /HGLG11|KNRI11|MXRF11|TAEE11|ITSA4|DIVO11|BOVA11|IVVB11|WRLD11|BTLG11|regra dos 4%|Tesouro Selic 2030|Tesouro IPCA\+ 2035|Ibovespa|Escolha Bons Investimentos|considere 10-13%|90-100% do CDI|Selic em 12%|Einstein|Sugestão de alocação|recomendad[ao]/i
  for (const p of ['app/pages/calculadora/juros-compostos/index.vue', 'app/pages/calculadora/juros-compostos/[scenario].vue', 'app/components/calc/CalcCompoundSection.vue']) {
    const src = ler(p).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')
    assert.doesNotMatch(src, PROIBIDO, p)
    assert.doesNotMatch(src, /Redentia|3 dias grátis|!\s*['"`<]/, p)
  }
})

test('página-mãe: os números do texto e do FAQ batem com a função; title e description cabem', () => {
  const src = ler('app/pages/calculadora/juros-compostos/index.vue')
  assert.ok(src.includes('R$ 7.468,08'))
  assert.ok(src.includes('R$ 412.335') && src.includes('R$ 228.300'))
  assert.ok(src.includes('dá 6,1 anos a 12% ao ano'))
  // os números do FAQ
  const m = (men: number, anos: number, ini = 0) => jcReais(simularJuros({ inicial: ini, mensal: men, taxa: 10, prazo: anos }).total)
  const t = (men: number, anos: number) => simularJuros({ inicial: 0, mensal: men, taxa: 10, prazo: anos }).total
  for (const v of [
    m(0, 10, 60000), m(500, 10), m(500, 20), m(600, 20), jcReais(t(600, 20) - t(500, 20)), jcReais(t(600, 30) - t(500, 30)),
    m(300, 20), m(300, 30), m(300, 40), jcReais(1000 * Math.pow(1.1, 10)), jcPct(mensalDeAnual(12)), jcPct(anualDeMensal(1)),
  ]) assert.ok(src.includes(v), v)
  assert.deepEqual([m(0, 10, 60000), m(500, 20), m(300, 40)], ['R$ 155.625', 'R$ 359.130', 'R$ 1.665.104'])
  assert.equal((Math.log(3) / Math.log(1.1)).toFixed(1), '11.5')
  assert.equal(anosParaDobrar(12).toFixed(1), '6.1')
  const title = /title: '([^']+)'/.exec(src)![1]!
  assert.equal(title, 'Calculadora de juros compostos com aporte mensal')
  assert.ok(title.length + SUFIXO_MARCA.length <= TETO_TITULO)
  const desc = /description:\s*'([^']+)'/.exec(src)![1]!
  assert.ok(desc.length <= TETO_DESCRICAO, String(desc.length))
  assert.match(desc, /aportes mensais e taxa ao mês ou ao ano.*efeito da inflação ano a ano/)
  // A conta do exemplo aparece no guia e no FAQ da página.
  const exemplo = simularJuros({ inicial: 1000, mensal: 0, taxa: 1, unidadeTaxa: 'mes', prazo: 12, unidadePrazo: 'meses' })
  assert.match(src, /M = 1\.000 × 1,01¹² = <strong>{{ jcCentavos\(ex1\.total\) }}<\/strong>/)
  assert.ok(src.includes(`R$ 1.000 a 1% ao mês por 12 meses dão ${jcCentavos(exemplo.total)}`))
  for (const h2 of ['Juros compostos com aporte mensal', 'Taxa ao mês ou ao ano: como converter', 'Juros simples × juros compostos', 'Regra do 72'])
    // O H2 é o title da faixa (CalcBand) ou o #title do CalcSplit.
    assert.ok(src.includes(`title="${h2}"`) || src.includes(`<template #title>${h2}</template>`), h2)
  assert.match(src, /to="\/calculadora\/cdb">calculadora de CDB, LCI e LCA</)
  assert.match(src, /\/calculadora\/aposentadoria/)
  assert.match(src, /\/calculadora\/quanto-investir/)
})
