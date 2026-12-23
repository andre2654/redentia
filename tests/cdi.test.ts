/**
 * /calculadora/cdi: quanto rende X% do CDI com aporte mensal (app/utils/cdi.ts).
 * Valores conferidos à mão: R$ 10.000 a 100% de um CDI de 14% ao ano por 12
 * meses (365 dias) = R$ 11.400 brutos, IR de 17,5% sobre R$ 1.400 = R$ 245,
 * R$ 11.155 líquidos (o mesmo número de /calculadora/cdb).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  MESES_MAX_CDI,
  diaDoAporteCdi,
  PERCENTUAIS_TABELA_CDI,
  VALORES_TABELA_CDI,
  evolucaoCdi,
  linhasPorPercentualCdi,
  linhasPorValorCdi,
  mesesPorExtensoCdi,
  simularCdi,
  taxasDoPercentualCdi,
  type EntradaCdi,
} from '../app/utils/cdi.ts'
import { simularRendaFixa } from '../app/utils/rendaFixa.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaCdi = { inicial: 10_000, mensal: 0, meses: 12, percentual: 100, cdiAnual: 14, titulo: 'cdb' }

test('sem aporte, é a mesma conta da calculadora de CDB', () => {
  const c = simularCdi(base)!
  assert.equal(c.dias, 365)
  perto(c.bruto, 11_400, 1e-6)
  perto(c.ir, 245, 1e-6)
  perto(c.liquido, 11_155, 1e-6)
  perto(c.aliquotaMediaIr, 0.175, 1e-12)
  const cdb = simularRendaFixa({ valor: 10_000, dias: 365, titulo: 'cdb', emissao: 2026, indexador: 'cdi', taxa: 110, premissas: { cdiAnual: 14, ipcaAnual: 0 } })!
  perto(simularCdi({ ...base, percentual: 110 })!.liquido, cdb.liquido, 1e-6)
})

test('LCI emitida até 31/12/2026: sem IR e sem IOF, líquido = bruto', () => {
  const c = simularCdi({ ...base, titulo: 'lci', emissao: 2026, inicio: '2026-12-23', meses: 1 })!
  assert.equal(c.ir, 0)
  assert.equal(c.iof, 0)
  perto(c.liquido, c.bruto, 1e-9)
})

test('% do CDI: o CDI por dia útil × X, composto em 252 dias', () => {
  perto(taxasDoPercentualCdi(14, 100)!.anual, 14, 1e-9)
  const t = taxasDoPercentualCdi(14, 110)!
  perto(t.anual, ((1 + 1.1 * (1.14 ** (1 / 252) - 1)) ** 252 - 1) * 100, 1e-9)
  perto(t.mensal, ((1 + t.anual / 100) ** (1 / 12) - 1) * 100, 1e-12)
  // 110% de um CDI de 14% dá 15,50% ao ano, um pouco mais que 1,1 × 14 = 15,4:
  // o percentual vai no CDI de cada dia útil, e o dia rende sobre o dia
  perto(t.anual, 15.5031, 0.0001)
  assert.equal(taxasDoPercentualCdi(14, -1), null)
})

test('aporte no fim do mês: o último não rende, cada aporte tem o próprio IR', () => {
  assert.equal(diaDoAporteCdi(12), 365)
  assert.equal(diaDoAporteCdi(6), 183)
  const so1 = simularCdi({ ...base, inicial: 0, mensal: 1_000, meses: 1 })!
  assert.equal(so1.investido, 1_000)
  perto(so1.liquido, 1_000, 1e-9)

  const c = simularCdi({ ...base, inicial: 0, mensal: 1_000, meses: 12 })!
  assert.equal(c.aplicacoes, 12)
  assert.equal(c.investido, 12_000)
  // a conta à mão, aporte a aporte
  let bruto = 0
  let imposto = 0
  for (let k = 1; k <= 12; k++) {
    const idade = 365 - Math.round((k * 365) / 12)
    const b = 1_000 * 1.14 ** (idade / 365)
    const r = b - 1_000
    const iof = idade < 30 && idade >= 1 ? r * ([96, 93, 90, 86, 83, 80, 76, 73, 70, 66, 63, 60, 56, 53, 50, 46, 43, 40, 36, 33, 30, 26, 23, 20, 16, 13, 10, 6, 3, 0][idade - 1]! / 100) : 0
    const ir = (r - iof) * (idade <= 180 ? 0.225 : idade <= 360 ? 0.2 : idade <= 720 ? 0.175 : 0.15)
    bruto += b
    imposto += iof + ir
  }
  perto(c.bruto, bruto, 1e-6)
  perto(c.iof + c.ir, imposto, 1e-6)
  // o aporte mais novo paga 22,5%: a média fica acima da do valor parado 1 ano
  assert.ok(c.aliquotaMediaIr > 0.2 && c.aliquotaMediaIr < 0.225, String(c.aliquotaMediaIr))
  // perto da fórmula de juros compostos com aporte no fim do mês (os dias diferem por arredondamento)
  const i = 1.14 ** (1 / 12) - 1
  perto(c.bruto, 1_000 * ((1 + i) ** 12 - 1) / i, 1)
})

test('entradas inválidas não fazem conta', () => {
  assert.equal(simularCdi({ ...base, inicial: 0, mensal: 0 }), null)
  assert.equal(simularCdi({ ...base, meses: 0 }), null)
  assert.equal(simularCdi({ ...base, meses: 1.5 }), null)
  assert.equal(simularCdi({ ...base, meses: MESES_MAX_CDI + 1 }), null)
  assert.equal(simularCdi({ ...base, inicial: -1 }), null)
  assert.equal(simularCdi({ ...base, cdiAnual: Number.NaN }), null)
})

test('a evolução: mês a mês até 24 meses, depois ano a ano e o último mês', () => {
  assert.deepEqual(evolucaoCdi({ ...base, meses: 3 }).map((l) => l.mes), [1, 2, 3])
  assert.deepEqual(evolucaoCdi({ ...base, meses: 30 }).map((l) => l.mes), [12, 24, 30])
  const l = evolucaoCdi({ ...base, mensal: 500, meses: 60 })
  assert.deepEqual(l.map((x) => x.mes), [12, 24, 36, 48, 60])
  perto(l.at(-1)!.liquido, simularCdi({ ...base, mensal: 500, meses: 60 })!.liquido, 1e-9)
  for (let k = 1; k < l.length; k++) assert.ok(l[k]!.liquido > l[k - 1]!.liquido)
})

test('meses por extenso', () => {
  assert.equal(mesesPorExtensoCdi(1), '1 mês')
  assert.equal(mesesPorExtensoCdi(12), '1 ano')
  assert.equal(mesesPorExtensoCdi(18), '1 ano e 6 meses')
  assert.equal(mesesPorExtensoCdi(60), '5 anos')
})

test('a página preserva title, description, H1, ligações e vetos', () => {
  const src = ler('app/pages/calculadora/cdi/index.vue')
  const title = /title: '([^']+)'/.exec(src)?.[1] ?? ''
  assert.equal(title, 'Calculadora de CDI: quanto rende por mês e por ano')
  assert.ok((title + SUFIXO_MARCA).length <= TETO_TITULO, title)
  const description = /description:\s*'([^']+)'/.exec(src)?.[1] ?? ''
  assert.equal(description, 'Simule 100%, 110% ou 130% do CDI. Veja o rendimento mensal e anual com ou sem aportes e o valor líquido após IR e IOF.')
  assert.ok(description.length <= TETO_DESCRICAO, String(description.length))
  const comp = ler('app/components/calculadoras/cdi/CalcCdiSection.vue')
  assert.equal(src.match(/<CalcCdiSection\b/g)?.length, 1)
  assert.match(comp, /<CalcConta\b[^>]*>\s*<template #title><span class="nu-sr">Calculadora de <\/span>CDI<\/template>/)
  // vetos: sem a marca Redentia, sem travessão no texto, sem preço da assinatura, sem recomendar
  for (const f of [src, comp]) {
    assert.doesNotMatch(f, /Redentia|<NuConversa/)
    assert.doesNotMatch(f, /—/)
    assert.doesNotMatch(f, /19,99|3 dias grátis/)
    assert.doesNotMatch(f, /\b(compre|venda|recomendamos|vale a pena investir)\b/i)
  }
  for (const to of ['/calculadora/cdb', '/calculadora/juros-compostos', '/tesouro']) assert.ok(src.includes(`to="${to}"`), to)
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/cdi'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/cdi'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/cdi\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/cdi'/)
})

test('quanto rende cada percentual: a taxa da conta e R$ 1.000 em 30 dias com IR de 22,5%', () => {
  const l = linhasPorPercentualCdi(14)
  assert.deepEqual(l.map((x) => x.percentual), [...PERCENTUAIS_TABELA_CDI])
  // conferido à mão: 100% de um CDI de 14% em 30 dias = 1000 × (1,14^(30/365) − 1) = R$ 10,83 brutos; menos 22,5% = R$ 8,39
  const cem = l.find((x) => x.percentual === 100)!
  perto(cem.anual, 14, 1e-9)
  perto(cem.liquido30d, 1000 * (1.14 ** (30 / 365) - 1) * 0.775, 1e-9)
  perto(cem.liquido30d, 8.39)
  // cada linha bate com a função da calculadora e cresce com o percentual
  for (const x of l) {
    const t = taxasDoPercentualCdi(14, x.percentual)!
    perto(x.anual, t.anual, 1e-12)
    perto(x.mensal, t.mensal, 1e-12)
    perto(x.liquido30d, simularCdi({ ...base, inicial: 1000, meses: 1, percentual: x.percentual })!.rendimentoLiquido, 1e-12)
  }
  for (let k = 1; k < l.length; k++) assert.ok(l[k]!.liquido30d > l[k - 1]!.liquido30d)
  // o valor é proporcional; CDI inválido não inventa linha
  perto(linhasPorPercentualCdi(14, 5000)[6]!.liquido30d, cem.liquido30d * 5, 1e-9)
  assert.deepEqual(linhasPorPercentualCdi(Number.NaN), [])
})

test('quanto rende cada valor a 100% do CDI: 30 dias, 1 ano no CDB e 1 ano na LCI de cada emissão', () => {
  const l = linhasPorValorCdi(14)
  assert.deepEqual(l.map((x) => x.valor), [...VALORES_TABELA_CDI])
  // R$ 10.000 por 1 ano: o exemplo do cabeçalho (R$ 1.400 brutos, R$ 1.155 líquidos de 17,5%)
  const dezMil = l.find((x) => x.valor === 10_000)!
  perto(dezMil.liquido1a, 1155, 1e-6)
  perto(dezMil.lci2026, 1400, 1e-6)
  perto(dezMil.lci2027, 1330, 1e-6)
  perto(dezMil.liquido30d, 83.91)
  for (const x of l) {
    assert.ok(x.lci2026 > x.lci2027 && x.lci2027 > x.liquido1a && x.liquido1a > x.liquido30d)
    perto(x.liquido1a / x.valor, 0.1155, 1e-9)
  }
  assert.deepEqual(linhasPorValorCdi(-100), [])
})

test('a página responde as buscas de percentual e de valor com o CDI do Banco Central e cai no exemplo sem ele', () => {
  const src = ler('app/pages/calculadora/cdi/index.vue')
  // a mesma chave do useAsyncData da conta: um pedido só
  assert.match(src, /useAsyncData\(\s*'quanto-rende-taxas'/)
  assert.match(ler('app/components/calculadoras/cdi/CalcCdiSection.vue'), /useAsyncData\(\s*'quanto-rende-taxas'/)
  assert.match(src, /cdiDoBc\.value \?\? CDI_EXEMPLO/)
  assert.match(src, /Com um CDI de exemplo de/)
  assert.match(src, /o último dado do Banco Central/)
  assert.match(src, /linhasPorPercentualCdi\(cdiDaTabela\.value\)/)
  assert.match(src, /linhasPorValorCdi\(cdiDaTabela\.value\)/)
  assert.match(src, /<h3\b[^>]*>Quanto rende R\$ 1\.000 em diferentes percentuais do CDI<\/h3>\s*<CalcTableCard\b[^>]*:rows="linhasPercentual"/)
  assert.match(src, /<h3\b[^>]*>Rendimento líquido a 100% do CDI em reais<\/h3>\s*<CalcTableCard\b[^>]*:rows="linhasValor"/)
  // os atalhos usam os parâmetros que a conta lê da URL
  const comp = ler('app/components/calculadoras/cdi/CalcCdiSection.vue')
  for (const param of ['taxa', 'valor', 'aporte', 'prazo', 'unidade', 'titulo', 'cdi']) {
    assert.match(comp, new RegExp(`q\\.${param}\\b`), param)
    assert.ok(src.includes(`${param}=`), param)
  }
})
