/**
 * /calculadora/renda-fixa: o mesmo dinheiro em CDB, LCI/LCA, Tesouro Selic e
 * poupança (app/utils/rendaFixaComparar.ts). A conta de cada produto é a da
 * calculadora dele; aqui se testa que a comparação usa essas contas, ordena
 * pelo líquido e acha o empate entre CDB e LCI.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compararRendaFixa, lciQueEmpata, type EntradaComparar } from '../app/utils/rendaFixaComparar.ts'
import { simularCdi } from '../app/utils/cdi.ts'
import { simularSelic } from '../app/utils/selic.ts'
import { simularPoupanca } from '../app/utils/poupanca.ts'
import { NAV_DO_TOPO } from '../app/utils/topo.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaComparar = { inicial: 10_000, mensal: 0, meses: 12, cdbPct: 100, lciPct: 90, emissao: 2026, inicio: '2026-12-23', cdiAnual: 14, selicAnual: 14, poupancaMensal: 0.6 }
const linha = (e: EntradaComparar, p: string) => compararRendaFixa(e)!.find((l) => l.produto === p)!

test('cada linha é a conta da calculadora do produto', () => {
  const cdb = simularCdi({ inicial: 10_000, mensal: 0, meses: 12, percentual: 100, cdiAnual: 14, titulo: 'cdb' })!
  const lci = simularCdi({ inicial: 10_000, mensal: 0, meses: 12, percentual: 90, cdiAnual: 14, titulo: 'lci', emissao: 2026, inicio: '2026-12-23' })!
  const selic = simularSelic({ inicial: 10_000, mensal: 0, meses: 12, selicAnual: 14, adicional: 0, custodia: true })!
  const poup = simularPoupanca({ inicial: 10_000, mensal: 0, meses: 12, taxaMensal: 0.6 })!
  perto(linha(base, 'cdb').liquido, cdb.liquido, 1e-9)
  perto(linha(base, 'cdb').descontos, cdb.ir + cdb.iof, 1e-9)
  perto(linha(base, 'lci').liquido, lci.liquido, 1e-9)
  assert.equal(linha(base, 'lci').descontos, 0)
  perto(linha(base, 'selic').liquido, selic.liquido, 1e-9)
  perto(linha(base, 'selic').descontos, selic.ir + selic.iof + selic.custodia, 1e-9)
  perto(linha(base, 'poupanca').liquido, poup.total, 1e-9)
  assert.equal(linha(base, 'poupanca').descontos, 0)
})

test('valores conferidos à mão: 10.000 por 12 meses com CDI e Selic a 14%', () => {
  // CDB: 11.400 brutos, IR de 17,5% sobre 1.400 = 245 → 11.155
  perto(linha(base, 'cdb').liquido, 11_155)
  // poupança: 10.000 × 1,006^12 = 10.744,24
  perto(linha(base, 'poupanca').liquido, 10_744.24)
})

test('a ordem é do maior líquido para o menor, e bruto − descontos = líquido', () => {
  const linhas = compararRendaFixa(base)!
  assert.equal(linhas.length, 4)
  for (let i = 1; i < linhas.length; i++) assert.ok(linhas[i - 1]!.liquido >= linhas[i]!.liquido)
  for (const l of linhas) {
    perto(l.bruto - l.descontos, l.liquido, 1e-9)
    perto(l.liquido - l.investido, l.rendimentoLiquido, 1e-9)
    assert.equal(l.investido, 10_000)
  }
  assert.equal(linhas.at(-1)!.produto, 'poupanca')
})

test('o exemplo da página nomeia certo o maior e o menor saldo', () => {
  const pagina = ler('app/pages/calculadora/renda-fixa/index.vue')
  const constante = (nome: string) => Number(pagina.match(new RegExp(`const ${nome} = ([\\d.]+)`))![1])
  const cdi = constante('CDI_EXEMPLO')
  const ordem = compararRendaFixa({
    ...base, cdiAnual: cdi, selicAnual: cdi, cdbPct: constante('CDB_EXEMPLO'), lciPct: constante('LCI_EXEMPLO'), poupancaMensal: constante('POUPANCA_EXEMPLO'),
  })!.map((l) => l.produto)
  assert.match(pagina, /no maior saldo, o da LCI a .+ emitida até 31\/12\/2026, e a .+ no menor, o da poupança\./)
  assert.equal(ordem[0], 'lci')
  assert.equal(ordem.at(-1), 'poupanca')
})

test('com aporte mensal, todos partem do mesmo total investido', () => {
  const linhas = compararRendaFixa({ ...base, mensal: 500, meses: 24 })!
  for (const l of linhas) assert.equal(l.investido, 22_000)
})

test('em empate de líquido vale a ordem CDB, LCI, Tesouro Selic, poupança', () => {
  // prazo e saldo sem custódia: CDB a 100% do CDI e Tesouro Selic com a mesma taxa dão o mesmo líquido
  const linhas = compararRendaFixa({ ...base, inicial: 5_000, lciPct: 50 })!
  const cdb = linhas.findIndex((l) => l.produto === 'cdb')
  const selic = linhas.findIndex((l) => l.produto === 'selic')
  perto(linhas[cdb]!.liquido, linhas[selic]!.liquido, 1e-9)
  assert.ok(cdb < selic)
})

test('a LCI que empata com o CDB: em 12 meses fica perto de 100% × (1 − 17,5%)', () => {
  const pct = lciQueEmpata(base)!
  assert.ok(pct > 82 && pct < 84, String(pct))
  const lci = simularCdi({ inicial: 10_000, mensal: 0, meses: 12, percentual: pct, cdiAnual: 14, titulo: 'lci', emissao: 2026, inicio: '2026-12-23' })!
  perto(lci.liquido, linha(base, 'cdb').liquido, 0.001)
  // prazo mais longo, IR menor: a LCI precisa pagar mais para empatar
  assert.ok(lciQueEmpata({ ...base, meses: 36 })! > pct)
  // prazo mais curto, IR maior: precisa pagar menos
  assert.ok(lciQueEmpata({ ...base, meses: 5 })! < pct)
})

test('recusa prazo fora da faixa, entrada sem dinheiro e taxa quebrada', () => {
  assert.equal(compararRendaFixa({ ...base, meses: 0 }), null)
  assert.equal(compararRendaFixa({ ...base, meses: 601 }), null)
  assert.equal(compararRendaFixa({ ...base, meses: 1.5 }), null)
  assert.equal(compararRendaFixa({ ...base, inicial: 0 }), null)
  assert.equal(compararRendaFixa({ ...base, cdiAnual: Number.NaN }), null)
  assert.equal(compararRendaFixa({ ...base, poupancaMensal: Number.NaN }), null)
  assert.equal(lciQueEmpata({ ...base, cdiAnual: Number.NaN }), null)
})

test('a página está registrada: lista de calculadoras, sitemap, llms.txt, busca e menu', () => {
  const ferramentas = NAV_DO_TOPO.find((i) => i.label === 'Ferramentas')!.children!.map((c) => c.to)
  assert.ok(ferramentas.includes('/calculadora/renda-fixa'))
  const indice = indiceDePaginas()
  assert.equal(paginasQueCasam('renda fixa', indice)[0]?.href, '/calculadora/renda-fixa')
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/renda-fixa'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/renda-fixa'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/renda-fixa\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/renda-fixa'/)
})

test('título e descrição cabem na SERP', () => {
  const pagina = ler('app/pages/calculadora/renda-fixa/index.vue')
  const titulo = /usePageSeo\(\{\s*title: '([^']+)'/.exec(pagina)?.[1] ?? ''
  const descricao = /description: '([^']+)',\s*path: '\/calculadora\/renda-fixa'/.exec(pagina)?.[1] ?? ''
  assert.ok(titulo.length > 0 && (titulo + SUFIXO_MARCA).length <= TETO_TITULO, `título com ${(titulo + SUFIXO_MARCA).length}`)
  assert.ok(descricao.length > 0 && descricao.length <= TETO_DESCRICAO, `descrição com ${descricao.length}`)
})
