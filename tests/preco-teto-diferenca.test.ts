/**
 * O painel compara o teto com a cotação. A página do ticker descreve a
 * posição da cotação sobre a média, sem concluir que o papel está barato.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { metrics } from '../app/utils/preco-teto.ts'
import { montarPrecoTeto } from '../app/utils/preco-teto-pagina.ts'
import { RANKING_COLUMNS } from '../app/utils/rankings.ts'
import {
  diferencaSobreTeto,
  formatarDiferencaPct,
  linhaDiferencaPrecoTeto,
} from '../app/utils/preco-teto-diferenca.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('X é (cotação − preço teto) ÷ preço teto, em pt-BR, com 1 casa e sinal', () => {
  assert.equal(diferencaSobreTeto(28, 35), (28 - 35) / 35)
  assert.equal(diferencaSobreTeto(40, 32), (40 - 32) / 32)
  assert.equal(diferencaSobreTeto(0, 10), null)
  assert.equal(diferencaSobreTeto(10, 0), null)
  const pelaConta = metrics(35, 28)
  assert.ok(Math.abs((pelaConta.ratio - 1) - diferencaSobreTeto(28, 35)!) < 1e-12)

  const como162 = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')}%`
  assert.equal(formatarDiferencaPct(-0.2), '-20,0%')
  assert.equal(formatarDiferencaPct(0.25), '25,0%')
  assert.equal(formatarDiferencaPct(0), '0,0%')
  const pelaLinha = metrics(30, 28)
  assert.equal(
    linhaDiferencaPrecoTeto(28, 30),
    `Diferença entre a cotação informada e o preço teto calculado: ${como162(pelaLinha.ratio - 1)}.`,
  )
  assert.equal(
    linhaDiferencaPrecoTeto(28, 35),
    'Diferença entre a cotação informada e o preço teto calculado: -20,0%.',
  )
  assert.equal(
    linhaDiferencaPrecoTeto(40, 32),
    'Diferença entre a cotação informada e o preço teto calculado: 25,0%.',
  )
  assert.equal(
    linhaDiferencaPrecoTeto(10, 10),
    'Diferença entre a cotação informada e o preço teto calculado: 0,0%.',
  )
})

test('a calculadora distingue os dois percentuais e conserva o título indexável', () => {
  const pagina = ler('app/pages/calculadora/preco-teto/index.vue')
  assert.match(pagina, /title: 'Calculadora de Preço Teto 2026 - Grátis'/)
  assert.match(pagina, /Resultado em segundos, grátis e sem cadastro: é só digitar o ticker\./)
  assert.equal(pagina.includes('robots'), false)
  const painel = ler('app/components/calc/CalcTetoPainel.vue')
  const comparacao = ler('app/components/calc/CalcTetoComparacao.vue')
  assert.match(pagina, /:editando="mostrarCalculo"/)
  assert.match(pagina, /@ajustar="mostrarCalculo = !mostrarCalculo"/)
  assert.match(painel, /:aria-expanded="ativo \? undefined : editando" @click="emit\('ajustar'\)"/)
  assert.match(painel, /<slot v-if="editando" name="editor"[\s\S]*<CalcTetoComparacao v-else-if="teto"/)
  assert.match(comparacao, /distancia: m\.res\.fairPrice - price/)
  assert.match(comparacao, /'--cotacao': escala\(0\)/)
  assert.match(comparacao, /'--teto': escala\(m\.distancia\)/)
  assert.match(pagina, /diferencaSobreTeto\(price\.value, teto\)/)
  assert.match(pagina, /Com o preço como base, o teto fica <strong>{{ comparacao\.teto }}/)
  assert.match(pagina, /Se a base for o teto, o preço fica <strong>{{ comparacao\.preco }}/)
  // Com um teto de 35 e preço de 28, inverter a base troca 25% por 20%.
  assert.equal(metrics(35, 28).margin, 0.25)
  assert.equal(diferencaSobreTeto(28, 35), -0.2)
  assert.doesNotMatch(painel + comparacao, /Abaixo da régua|Na régua|Acima da régua/)
  assert.equal(pagina.includes('linhaDiferencaPrecoTeto'), false)
  assert.equal(pagina.includes('class="pt__diff"'), false)
  const metodo = ler('app/components/calc/CalcPrecoTetoMetodo.vue')
  assert.match(metodo, /linhaDiferencaPrecoTeto\(price\.value, resultado\.value\.fairPrice\)/)
  assert.doesNotMatch(metodo, /rotulo: 'Diferença'/)
  assert.ok(metodo.includes(':explica="diferenca ?? undefined"'))
  assert.equal(metodo.includes('class="ptm__diff"'), false)
  assert.equal(metodo.includes('Abaixo da régua'), false)
})

test('o ticker descreve a distância à média com ressalva e o ranking mantém o sinal do upside', () => {
  const view = montarPrecoTeto({
    ticker: 'PETR4',
    nomeBruto: 'PETROBRAS   PN      N2',
    tipo: 'STOCK',
    preco: 38,
    priceDate: '2026-10-23',
    setorBruto: 'Energy',
    lpa: 8,
    vpa: 35,
    dividendo: 5,
    dividendoFonte: 'soma',
    dyPct: 13.16,
    sectorPL: 6,
    sectorPLFonte: 'setor',
    temPaginaDividendos: true,
  })
  assert.ok(view)
  assert.match(view.paragrafo, /A cotação está 42,3% abaixo da média\. Só essa diferença não basta para concluir que a ação está barata ou subvalorizada\./)
  assert.doesNotMatch(view.description, /barata|subvalorizada/)
  assert.match(view.paragrafo, /Estimativa educacional, não é recomendação/)
  assert.equal(/perto do preço teto|Abaixo da régua|Na régua|Acima da régua/.test(view.paragrafo + view.passos.map((p) => p.linhas.join(' ')).join(' ')), false)
  const media = view.passos.find((p) => p.titulo === 'Média dos métodos')
  assert.match(media?.linhas.join('\n') ?? '', /A cotação está 42,3% abaixo da média/)

  assert.equal(RANKING_COLUMNS.upsidePct.signed, true)
  assert.equal('semCor' in RANKING_COLUMNS.upsidePct, false)
  assert.equal(RANKING_COLUMNS.change.signed, true)
  const tabela = ler('app/components/ranking/RankTable.vue')
  assert.match(tabela, /if \(!def\.signed\) return null/)
  assert.equal(tabela.includes('semCor'), false)
  const lider = ler('app/components/ranking/RankLeader.vue')
  assert.match(lider, /if \(!col\.value\.signed\) return ''/)
  assert.match(lider, /rkl__value--up/)
  assert.match(lider, /rkl__value--down/)
})

test('XPML11 e PRIO3 medem a distância sobre a média, e acima da média não chama de barata', () => {
  const entradas = JSON.parse(ler('tests/fixtures/preco-teto-indexaveis.json')) as Array<Parameters<typeof montarPrecoTeto>[0]>
  const pct = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const distancia = (preco: number, media: number) => pct.format(Math.abs((preco - media) / media * 100))

  const xpml = montarPrecoTeto(entradas.find((e) => e.ticker === 'XPML11')!)
  const prio = montarPrecoTeto(entradas.find((e) => e.ticker === 'PRIO3')!)
  assert.ok(xpml && prio)
  assert.equal(distancia(89.52, 162.25), '44,8')
  assert.equal(distancia(64.49, 70.23), '8,2')
  assert.equal(distancia(xpml.preco, xpml.consenso), '44,8')
  assert.equal(distancia(prio.preco, prio.consenso), '8,2')
  assert.equal(diferencaSobreTeto(xpml.preco, xpml.consenso), (xpml.preco - xpml.consenso) / xpml.consenso)
  for (const [view, p, unidade] of [[xpml, '44,8', 'cota'], [prio, '8,2', 'ação']] as const) {
    assert.ok(view.paragrafo.includes('A cotação está ' + p + '% abaixo da média.'))
    assert.ok(view.paragrafo.includes('Só essa diferença não basta para concluir que a ' + unidade + ' está barata ou subvalorizada.'))
    assert.doesNotMatch(view.description, /barata|subvalorizada/)
    assert.match(view.description, new RegExp(`${p}% abaixo da média`))
    assert.match(view.passos.find((passo) => passo.titulo === 'Média dos métodos')?.linhas.join(' ') ?? '', new RegExp(`${p}% abaixo da média`))
    assert.doesNotMatch(`${view.paragrafo}\n${view.description}`, /\bcara\b|compre|venda/)
  }
  assert.equal(xpml.nome, 'XP Malls')

  const acima = montarPrecoTeto({
    ticker: 'HGLG11',
    nomeBruto: 'CSHG LOG',
    fiiTradingName: 'CSHG Logística',
    tipo: 'REIT',
    preco: 160,
    priceDate: '2026-10-23',
    setorBruto: 'Real Estate',
    lpa: 0,
    vpa: 100,
    dividendo: 1.2,
    dividendoFonte: 'soma',
    dyPct: 10,
    sectorPL: 0,
    sectorPLFonte: 'sem-lpa',
    temPaginaDividendos: true,
  })
  assert.ok(acima)
  assert.equal(distancia(acima.preco, acima.consenso), '88,2')
  assert.match(acima.paragrafo, /A cotação está 88,2% acima da média\. Estimativa educacional, não é recomendação\./)
  assert.match(acima.description, /88,2% acima da média/)
  assert.doesNotMatch(`${acima.paragrafo}\n${acima.description}`, /barata|subvalorizada|\bcara\b|compre|venda/)
})
