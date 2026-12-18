/**
 * Viver de renda (revisão de SEO, 10/12/2026): a resposta e a tabela da
 * /calculadora/aposentadoria saem da mesma função da calculadora, e a página
 * diz "viver de renda" no title, no H1 e na seção da resposta.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { linhasViverDeRenda, patrimonioParaRenda, reaisInteiros } from '../app/utils/aposentadoria.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('patrimônio = renda mensal × 12 ÷ taxa de saque, e a volta fecha', () => {
  assert.equal(patrimonioParaRenda(5000, 4), 1_500_000)
  assert.equal(patrimonioParaRenda(5000, 6), 1_000_000)
  for (const [renda, taxa] of [[2000, 4], [3000, 6], [20000, 4]] as const) {
    assert.equal(Math.round((patrimonioParaRenda(renda, taxa) * taxa) / 100 / 12), renda)
  }
  assert.equal(reaisInteiros(1_500_000), 'R$ 1.500.000')
  assert.deepEqual(linhasViverDeRenda().map((l) => l[0]), ['R$ 2.000', 'R$ 3.000', 'R$ 5.000', 'R$ 10.000', 'R$ 20.000'])
  assert.deepEqual(linhasViverDeRenda()[2], ['R$ 5.000', 'R$ 1.500.000', 'R$ 1.000.000'])
})

test('a calculadora e a página usam a mesma função', () => {
  const calc = ler('app/components/calculadoras/aposentadoria/CalcRetirementSection.vue')
  assert.match(calc, /requiredWealth = patrimonioParaRenda\(netIncome, withdrawalRate\.value\)/)
  assert.match(calc, /PADRAO = \{[^}]*withdrawal: 6/)
  const pagina = ler('app/pages/calculadora/aposentadoria/index.vue')
  assert.match(pagina, /title: 'Calculadora de aposentadoria e viver de renda'/)
  assert.ok('Calculadora de aposentadoria e viver de renda'.length + SUFIXO_MARCA.length <= TETO_TITULO)
  // O título curto e a pergunta acessível compõem o mesmo H1 do CalcConta.
  assert.match(pagina, /<CalcRetirementSection\b[^>]*\/>/)
  assert.match(calc, /<CalcConta\b[^>]*>\s*<template #title><slot name="title">Aposentadoria<span class="nu-sr">\. Quanto preciso ter para viver de renda e me aposentar\?<\/span><\/slot><\/template>/)
  assert.match(pagina, /title="Quanto preciso ter para viver de renda"/)
  assert.match(pagina, /const viverDeRendaLinhas = linhasViverDeRenda\(\)/)
  assert.match(pagina, /<CalcTableCard[^>]*\s+:rows="viverDeRendaLinhas"/)
  assert.match(pagina, /cinco4: reaisInteiros\(patrimonioParaRenda\(5000, TAXA_REGRA_4\)\)/)
  const modelo = /description:\s*`([^`]+)`/.exec(pagina)?.[1] ?? ''
  const desc = modelo.replace(/\$\{viverDeRenda\.cinco4\}/, linhasViverDeRenda()[2]![1]!)
  assert.equal(desc, 'Para viver de R$ 5.000 por mês, você precisa de cerca de R$ 1.500.000 pela regra dos 4% (renda × 12 ÷ 0,04). Simule com sua idade, aporte, inflação e INSS.')
  assert.ok(desc.length <= TETO_DESCRICAO, String(desc.length))
  // um FAQPage por página: as perguntas novas entram no mesmo acordeão
  assert.equal((pagina.match(/<NuFaqAccordion/g) ?? []).length, 1)
})

test('o cenário de R$ 5.000 abre com o número e a premissa, e não lista ativo para comprar', () => {
  const cen = ler('app/pages/calculadora/aposentadoria/[scenario].vue')
  assert.match(cen, /'Para ter renda passiva de R\$ 5\.000 por mês, você precisa de cerca de R\$ 1,5 milhão investidos, com a premissa de sacar 4% ao ano/)
  assert.match(cen, /eduH2: 'Renda passiva de 5 mil por mês: o plano detalhado'/)
  const bloco = cen.slice(cen.indexOf("'aposentar-com-5000-mes': {"), cen.indexOf("'aposentar-com-10000-mes': {"))
  assert.equal(/HGLG11|KNRI11|MXRF11|TAEE11|ITSA4|BBSE3/.test(bloco), false)
})
