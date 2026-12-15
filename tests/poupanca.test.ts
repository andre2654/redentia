/**
 * /calculadora/poupanca: quanto rende a poupança com depósito mensal
 * (app/utils/poupanca.ts). Valores conferidos à mão: R$ 10.000 a 0,5% ao mês
 * por 12 meses = 10.000 × 1,005^12 = R$ 10.616,78; R$ 100 por mês por 3 meses a
 * 1% ao mês = 100 × 1,01² + 100 × 1,01 + 100 = R$ 303,01 (o depósito do último
 * mês não rende).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  MESES_MAX_POUPANCA,
  evolucaoPoupanca,
  regraDaPoupanca,
  simularPoupanca,
  taxaAnualDaPoupanca,
  taxaMensalPelaRegra,
  type EntradaPoupanca,
} from '../app/utils/poupanca.ts'
import { poupancaComAportes } from '../app/utils/selic.ts'
import { simularPoupancaRf } from '../app/utils/rendaFixa.ts'
import { NAV_DO_TOPO } from '../app/utils/topo.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaPoupanca = { inicial: 10_000, mensal: 0, meses: 12, taxaMensal: 0.5 }

test('valor único: 10.000 a 0,5% ao mês por 12 meses', () => {
  const c = simularPoupanca(base)!
  perto(c.total, 10_616.78)
  perto(c.rendimento, 616.78)
  assert.equal(c.investido, 10_000)
  perto(c.taxaAnual, 6.1678, 0.0001)
})

test('depósito mensal entra no fim do mês: o último não rende', () => {
  const c = simularPoupanca({ inicial: 0, mensal: 100, meses: 3, taxaMensal: 1 })!
  perto(c.total, 303.01, 1e-9)
  assert.equal(c.investido, 300)
  perto(c.rendimento, 3.01, 1e-9)
})

test('é a mesma conta que a calculadora da Selic usa para comparar', () => {
  const e = { inicial: 5_000, mensal: 200, meses: 60, taxaMensal: 0.6109 }
  perto(simularPoupanca(e)!.total, poupancaComAportes(e.inicial, e.mensal, e.meses, e.taxaMensal)!, 1e-9)
})

test('valor único bate com a poupança da calculadora de CDB (0,5% mais a TR)', () => {
  const doCdb = simularPoupancaRf(10_000, 365, 14, 0.1)!
  const aqui = simularPoupanca({ ...base, taxaMensal: taxaMensalPelaRegra(14, 0.1)! })!
  assert.equal(doCdb.meses, 12)
  perto(aqui.total, doCdb.liquido, 1e-9)
})

test('a regra: 0,5% ao mês acima de 8,5% de Selic; 70% da Selic em 8,5% ou menos', () => {
  assert.equal(regraDaPoupanca(13.75), 'meio-por-cento')
  assert.equal(regraDaPoupanca(8.51), 'meio-por-cento')
  assert.equal(regraDaPoupanca(8.5), 'setenta-da-selic')
  assert.equal(regraDaPoupanca(6), 'setenta-da-selic')
  assert.equal(regraDaPoupanca(-1), null)
  perto(taxaMensalPelaRegra(13.75, 0)!, 0.5, 1e-12)
  // 70% de 6% = 4,2% ao ano; ao mês, 1,042^(1/12) − 1 = 0,3434%
  perto(taxaMensalPelaRegra(6, 0)!, 0.3434, 0.0001)
  // com a TR: (1,005 × 1,001103 − 1) = 0,6109%, o rendimento de 11/12/2026 na série 195
  perto(taxaMensalPelaRegra(13.75, 0.1103)!, 0.6109, 0.0001)
})

test('a taxa do ano é a do mês composta 12 vezes', () => {
  perto(taxaAnualDaPoupanca(0.5)!, 6.1678, 0.0001)
  assert.equal(taxaAnualDaPoupanca(0), 0)
  assert.equal(taxaAnualDaPoupanca(-0.1), null)
  assert.equal(taxaAnualDaPoupanca(Number.NaN), null)
})

test('recusa entrada sem dinheiro, prazo fora da faixa e taxa quebrada', () => {
  assert.equal(simularPoupanca({ ...base, inicial: 0 }), null)
  assert.equal(simularPoupanca({ ...base, inicial: -1 }), null)
  assert.equal(simularPoupanca({ ...base, meses: 0 }), null)
  assert.equal(simularPoupanca({ ...base, meses: 1.5 }), null)
  assert.equal(simularPoupanca({ ...base, meses: MESES_MAX_POUPANCA + 1 }), null)
  assert.equal(simularPoupanca({ ...base, taxaMensal: Number.NaN }), null)
  assert.ok(simularPoupanca({ inicial: 0, mensal: 50, meses: 1, taxaMensal: 0.5 }))
})

test('evolução: mês a mês até 24 meses; depois ano a ano e o último mês', () => {
  const curta = evolucaoPoupanca({ ...base, meses: 18 })
  assert.equal(curta.length, 18)
  assert.deepEqual(curta.map((l) => l.mes).slice(0, 3), [1, 2, 3])
  const longa = evolucaoPoupanca({ ...base, mensal: 100, meses: 66 })
  assert.deepEqual(longa.map((l) => l.mes), [12, 24, 36, 48, 60, 66])
  const fim = simularPoupanca({ ...base, mensal: 100, meses: 66 })!
  perto(longa.at(-1)!.total, fim.total, 1e-9)
  assert.equal(longa.at(-1)!.investido, fim.investido)
  assert.deepEqual(evolucaoPoupanca({ ...base, meses: 0 }), [])
})

test('a página está registrada: lista de calculadoras, sitemap, llms.txt, busca e menu', () => {
  const ferramentas = NAV_DO_TOPO.find((i) => i.label === 'Ferramentas')!.children!.map((c) => c.to)
  assert.ok(ferramentas.includes('/calculadora/poupanca'))
  const indice = indiceDePaginas()
  assert.equal(paginasQueCasam('poupança', indice)[0]?.href, '/calculadora/poupanca')
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/poupanca'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/poupanca'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/poupanca\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/poupanca'/)
})

test('título e descrição cabem na SERP', () => {
  const pagina = ler('app/pages/calculadora/poupanca/index.vue')
  const titulo = /usePageSeo\(\{\s*title: '([^']+)'/.exec(pagina)?.[1] ?? ''
  const descricao = /description: '([^']+)',\s*path: '\/calculadora\/poupanca'/.exec(pagina)?.[1] ?? ''
  assert.ok(titulo.length > 0 && (titulo + SUFIXO_MARCA).length <= TETO_TITULO, `título com ${(titulo + SUFIXO_MARCA).length}`)
  assert.ok(descricao.length > 0 && descricao.length <= TETO_DESCRICAO, `descrição com ${descricao.length}`)
})
