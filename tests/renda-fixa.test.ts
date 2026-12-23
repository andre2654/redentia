/**
 * /calculadora/cdb: a conta de CDB, LCI/LCA e poupança (app/utils/rendaFixa.ts).
 * Valores conferidos à mão: R$ 10.000 a 100% de um CDI de 14% ao ano por 365
 * dias corridos = R$ 11.400 brutos, IR de 17,5% sobre R$ 1.400 = R$ 245,
 * R$ 11.155 líquidos.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FAIXAS_IR_RENDA_FIXA,
  TABELA_IOF_REGRESSIVO,
  equivalenciaRf,
  iofRegressivoRf,
  irRegressivoRf,
  mesesCompletosRf,
  numeroBrRf,
  prazoEmDiasRf,
  reaisDoLinkRf,
  simularPoupancaRf,
  simularRendaFixa,
  taxaAnualDoTituloRf,
  taxaMensalPoupancaRf,
  trImplicitaRf,
  type EntradaRf,
} from '../app/utils/rendaFixa.ts'
import { aliquotaIrRendaFixa } from '../app/utils/quanto-rende.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaRf = {
  valor: 10_000,
  dias: 365,
  titulo: 'cdb',
  emissao: 2026,
  indexador: 'cdi',
  taxa: 100,
  premissas: { cdiAnual: 14, ipcaAnual: 4.5 },
}

test('R$ 10.000 a 100% do CDI de 14% por 365 dias: bruto, IR de 17,5% e líquido', () => {
  const c = simularRendaFixa(base)!
  perto(c.taxaAnual, 14)
  perto(c.bruto, 11_400)
  perto(c.rendimentoBruto, 1_400)
  assert.equal(c.aliquotaIr, 0.175)
  perto(c.ir, 245)
  assert.equal(c.iof, 0)
  perto(c.liquido, 11_155)
  perto(c.rentabilidadeLiquidaPeriodo, 0.1155, 1e-6)
  perto(c.rentabilidadeLiquidaAno, 0.1155, 1e-6)
})

test('LCI/LCA emitida até 31/12/2026: sem IR e sem IOF na conta', () => {
  const c = simularRendaFixa({ ...base, titulo: 'lci' })!
  assert.equal(c.ir, 0)
  assert.equal(c.iof, 0)
  perto(c.liquido, 11_400)
})

test('os degraus do IR regressivo: 180, 360 e 720 dias (Lei 11.033/2004)', () => {
  const casos: [number, number][] = [[1, 0.225], [180, 0.225], [181, 0.2], [360, 0.2], [361, 0.175], [720, 0.175], [721, 0.15], [3650, 0.15]]
  for (const [d, a] of casos) {
    assert.equal(irRegressivoRf(d), a, `${d} dias`)
    // a mesma tabela já publicada em /quanto-rende
    assert.equal(aliquotaIrRendaFixa(d), a, `quanto-rende ${d} dias`)
    assert.equal(simularRendaFixa({ ...base, dias: d })!.aliquotaIr, a)
  }
  assert.deepEqual(FAIXAS_IR_RENDA_FIXA.map(([, a]) => a), [0.225, 0.2, 0.175, 0.15])
  // 181 dias rende mais que 180 dias líquido, porque a alíquota cai
  assert.ok(simularRendaFixa({ ...base, dias: 181 })!.liquido > simularRendaFixa({ ...base, dias: 180 })!.liquido)
})

test('IOF regressivo do Decreto 6.306/2007: 96% no dia 1, zero a partir do 30º', () => {
  assert.equal(TABELA_IOF_REGRESSIVO.length, 30)
  assert.equal(iofRegressivoRf(1), 0.96)
  assert.equal(iofRegressivoRf(10), 0.66)
  assert.equal(iofRegressivoRf(29), 0.03)
  assert.equal(iofRegressivoRf(30), 0)
  assert.equal(iofRegressivoRf(365), 0)
  // o IR incide sobre o rendimento já sem o IOF (Lei 8.981/1995, art. 65, § 1º)
  const c = simularRendaFixa({ ...base, dias: 10 })!
  perto(c.iof, c.rendimentoBruto * 0.66, 1e-9)
  perto(c.ir, (c.rendimentoBruto - c.iof) * 0.225, 1e-9)
  perto(c.liquido, c.bruto - c.iof - c.ir, 1e-9)
})

test('prazo em dias corridos: meses × 365 ÷ 12, anos × 365', () => {
  assert.equal(prazoEmDiasRf(365, 'dias'), 365)
  assert.equal(prazoEmDiasRf(1, 'meses'), 30)
  assert.equal(prazoEmDiasRf(6, 'meses'), 183)
  assert.equal(prazoEmDiasRf(12, 'meses'), 365)
  assert.equal(prazoEmDiasRf(2, 'anos'), 730)
  assert.equal(prazoEmDiasRf(0, 'anos'), 0)
  assert.equal(simularRendaFixa({ ...base, dias: 0 }), null)
  assert.equal(simularRendaFixa({ ...base, valor: 0 }), null)
})

test('taxa do título: % do CDI na base 252, prefixado e IPCA +', () => {
  perto(taxaAnualDoTituloRf('cdi', 100, base.premissas)!, 14, 1e-9)
  // 110% do CDI não é 15,4%: o percentual vai sobre a taxa por dia útil
  const t110 = taxaAnualDoTituloRf('cdi', 110, base.premissas)!
  assert.ok(t110 > 15.45 && t110 < 15.55, String(t110))
  assert.equal(taxaAnualDoTituloRf('pre', 12.5, base.premissas), 12.5)
  perto(taxaAnualDoTituloRf('ipca', 6, base.premissas)!, (1.045 * 1.06 - 1) * 100, 1e-9)
})

test('equivalência: a LCI e o CDB que entregam o mesmo líquido', () => {
  const cdb100 = equivalenciaRf(base, 'lci')!
  const lci = simularRendaFixa({ ...base, titulo: 'lci', taxa: cdb100 })!
  perto(lci.liquido, 11_155, 0.01)
  assert.ok(cdb100 > 83 && cdb100 < 84, String(cdb100))
  // o inverso devolve a taxa de partida
  perto(equivalenciaRf({ ...base, titulo: 'lci', taxa: cdb100 }, 'cdb')!, 100, 1e-6)
  // prefixado: a regra simples vale sobre a taxa do período
  const pre = equivalenciaRf({ ...base, titulo: 'lci', indexador: 'pre', taxa: 10 }, 'cdb')!
  perto(pre, 10 / 0.825, 1e-6)
})

test('poupança: 0,5% ao mês com a Selic acima de 8,5%, 70% da meta mensalizada até 8,5%, mais a TR', () => {
  perto(taxaMensalPoupancaRf(15, 0)!, 0.5, 1e-9)
  perto(taxaMensalPoupancaRf(8.5, 0)!, ((1 + 0.7 * 0.085) ** (1 / 12) - 1) * 100, 1e-9)
  perto(taxaMensalPoupancaRf(15, 0.1)!, (1.005 * 1.001 - 1) * 100, 1e-9)
  const p = simularPoupancaRf(10_000, 365, 15, 0)!
  assert.equal(p.meses, 12)
  perto(p.liquido, 10_000 * 1.005 ** 12, 1e-6)
  // só mês completo rende
  assert.equal(mesesCompletosRf(30), 0)
  assert.equal(mesesCompletosRf(31), 1)
  assert.equal(simularPoupancaRf(10_000, 20, 15, 0)!.rendimentoLiquido, 0)
  // a TR embutida na série 195
  perto(trImplicitaRf(0.6698, 15)!, 0.169, 0.0005)
  assert.equal(trImplicitaRf(0.4, 15), 0)
})

test('números no formato brasileiro', () => {
  assert.equal(numeroBrRf('13,65'), 13.65)
  assert.equal(numeroBrRf('13.65'), 13.65)
  assert.equal(numeroBrRf('10.000', true), 10_000)
  assert.equal(numeroBrRf('10.000,50', true), 10_000.5)
  assert.ok(Number.isNaN(numeroBrRf('abc')))
})

test('a página: title, description com o exemplo calculado, H1 e as ligações', () => {
  const src = ler('app/pages/calculadora/cdb/index.vue')
  const title = /title: '([^']+)'/.exec(src)?.[1] ?? ''
  assert.equal(title, 'Calculadora de CDB, LCI e LCA: rendimento líquido')
  assert.ok((title + SUFIXO_MARCA).length <= TETO_TITULO, title)
  const description = /description:\s*'([^']+)'/.exec(src)?.[1] ?? ''
  assert.ok(description.length <= TETO_DESCRICAO, `${description.length}`)
  assert.match(description, /R\$ 1\.155/)
  const comp = ler('app/components/calculadoras/cdb/CalcCdbSection.vue')
  assert.equal(src.match(/<CalcCdbSection\b/g)?.length, 1)
  assert.match(comp, /<CalcConta\b[^>]*>\s*<template #title><span class="nu-sr">Calculadora de <\/span>CDB, LCI e LCA<\/template>/)
  assert.doesNotMatch(src, /<NuConversa|Redentia|!\s*</)
  for (const to of ['/guias/cdb-lci-lca', '/tesouro', '/calculadora/juros-compostos']) assert.ok(src.includes(`to="${to}"`), to)
  assert.match(ler('app/content/guias/cdb-lci-lca.ts'), /<a href="\/calculadora\/cdb">calculadora de CDB, LCI e LCA<\/a>/)
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/cdb'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/cdb'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/cdb\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/cdb'/)
})

// a conta guardada (14/12/2026): CDB, CDI e Selic guardam, compartilham e reabrem a conta

test('o valor do link aceita o formato brasileiro e o número cru da conta guardada', () => {
  assert.equal(reaisDoLinkRf('10.000'), 10000)
  assert.equal(reaisDoLinkRf('10.000,50'), 10000.5)
  assert.equal(reaisDoLinkRf('10000'), 10000)
  // o link da conta guardada escreve o número como o JavaScript escreve: ponto é centavo
  assert.equal(reaisDoLinkRf('10000.5'), 10000.5)
  assert.equal(reaisDoLinkRf('1234.56'), 1234.56)
  // três algarismos depois do ponto continuam milhar
  assert.equal(reaisDoLinkRf('1.234'), 1234)
  assert.ok(Number.isNaN(reaisDoLinkRf('dez')))
})

test('CDB, CDI e Selic têm o guardar, o histórico e o compartilhar, e o botão do fim guarda a conta', () => {
  const contas: [string, string][] = [
    ['cdb', 'app/components/calculadoras/cdb/CalcCdbSection.vue'],
    ['cdi', 'app/components/calculadoras/cdi/CalcCdiSection.vue'],
    ['selic', 'app/components/calculadoras/selic/CalcSelicSection.vue'],
  ]
  for (const [slug, arquivo] of contas) {
    const fonte = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8')
    assert.match(fonte, new RegExp(`variant="history" calculator="${slug}"`), `${slug}: histórico`)
    assert.match(fonte, new RegExp(`variant="save" calculator="${slug}"`), `${slug}: guardar`)
    assert.match(fonte, /:folha="folhaConta"/, `${slug}: o convite na página`)
    assert.match(fonte, /<CalcCompartilhar :link="link"/, `${slug}: compartilhar`)
    // o valor em reais do link passa pelo leitor que entende o número cru
    assert.match(fonte, /reaisDoLinkRf\(txt\(q\.valor\)\)/, `${slug}: valor do link`)
    const pagina = readFileSync(new URL(`../app/pages/calculadora/${slug}/index.vue`, import.meta.url), 'utf8')
    assert.match(pagina, new RegExp(`gesto: 'guardar', comConta: '/assinar\\?quiz=1&de=${slug}'`), `${slug}: o botão do fim`)
  }
})
