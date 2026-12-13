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
  evolucaoCdi,
  mesesPorExtensoCdi,
  simularCdi,
  taxasDoPercentualCdi,
  type EntradaCdi,
} from '../app/utils/cdi.ts'
import { simularRendaFixa } from '../app/utils/rendaFixa.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)

const base: EntradaCdi = { inicial: 10_000, mensal: 0, meses: 12, percentual: 100, cdiAnual: 14, isento: false }

test('sem aporte, é a mesma conta da calculadora de CDB', () => {
  const c = simularCdi(base)!
  assert.equal(c.dias, 365)
  perto(c.bruto, 11_400, 1e-6)
  perto(c.ir, 245, 1e-6)
  perto(c.liquido, 11_155, 1e-6)
  perto(c.aliquotaMediaIr, 0.175, 1e-12)
  const cdb = simularRendaFixa({ valor: 10_000, dias: 365, titulo: 'cdb', indexador: 'cdi', taxa: 110, premissas: { cdiAnual: 14, ipcaAnual: 0 } })!
  perto(simularCdi({ ...base, percentual: 110 })!.liquido, cdb.liquido, 1e-6)
})

test('isento: sem IR e sem IOF, líquido = bruto', () => {
  const c = simularCdi({ ...base, isento: true, meses: 1 })!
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

test('a página: title, description com o exemplo calculado, H1, ligações e vetos', () => {
  const src = ler('app/pages/calculadora/cdi/index.vue')
  const title = /title: '([^']+)'/.exec(src)?.[1] ?? ''
  assert.ok(title.startsWith('Calculadora de CDI'), title)
  assert.ok((title + SUFIXO_MARCA).length <= TETO_TITULO, title)
  const description = /description:\s*'([^']+)'/.exec(src)?.[1] ?? ''
  assert.ok(description.length <= TETO_DESCRICAO, `${description.length}`)
  // visual de antes (13/12/2026): sem o topo azul; o H1 é o do CalcTopo
  assert.doesNotMatch(src, /azul: true/)
  assert.match(src, /<CalcTopo /)
  assert.equal(src.match(/<CalcTopo /g)?.length ?? 0, 1)
  // vetos: sem a marca Redentia, sem travessão no texto, sem preço da assinatura, sem recomendar
  const comp = ler('app/components/calculadoras/cdi/CalcCdiSection.vue')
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
