/**
 * /calculadora/preco-teto/fii e /planilha/preco-teto: páginas indexáveis,
 * no sitemap de calculadoras e no llms.txt. A conta do FII é a de Bazin
 * com yield editável. A planilha só tem fórmula e exemplo hipotético.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PLANILHA_CSV_PATH, PLANILHA_PRECO_TETO_DESCRIPTION, PLANILHA_PRECO_TETO_FAQ, PLANILHA_PRECO_TETO_H1, PLANILHA_PRECO_TETO_PATH, PLANILHA_PRECO_TETO_TITLE, PLANILHA_XLSX_PATH } from '../app/content/seo/planilha-preco-teto.ts'
import { PRECO_TETO_FII_DESCRIPTION, PRECO_TETO_FII_FAQ, PRECO_TETO_FII_H1, PRECO_TETO_FII_PATH, PRECO_TETO_FII_TITLE } from '../app/content/seo/preco-teto-fii.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { bazinPrice, projectivePrice } from '../app/utils/preco-teto.ts'
import {
  YIELD_EXEMPLO_PERCENTUAL,
  lerFiiDaBase,
  precoTetoBazin,
  precoTetoGraham,
  precoTetoProjetivo,
} from '../app/utils/preco-teto-fii.ts'
import { SEMENTES_SITEMAP } from '../server/data/sitemap-semente.ts'
import { semPrecoTetoPorTicker } from '../server/utils/sitemap-cache.ts'
import { paginasDoGrupo } from '../server/utils/sitemap-xml.ts'

function ler(caminho: string): string {
  return readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8')
}

function semComentario(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
}

const PROIBIDO = /\b(compre|comprar|venda|vender|garantid\w*|melhor investimento|melhores|barat\w*|oportunidade|imperd[ií]vel)\b/i

test('title, description e canonical cabem no SERP e não levam noindex', () => {
  for (const item of [
    { path: PRECO_TETO_FII_PATH, title: PRECO_TETO_FII_TITLE, description: PRECO_TETO_FII_DESCRIPTION, h1: PRECO_TETO_FII_H1, pagina: 'app/pages/calculadora/preco-teto/fii.vue', constante: 'PRECO_TETO_FII' },
    { path: PLANILHA_PRECO_TETO_PATH, title: PLANILHA_PRECO_TETO_TITLE, description: PLANILHA_PRECO_TETO_DESCRIPTION, h1: PLANILHA_PRECO_TETO_H1, pagina: 'app/pages/planilha/preco-teto.vue', constante: 'PLANILHA_PRECO_TETO' },
  ]) {
    assert.equal(item.title.includes(SUFIXO_MARCA), false, item.path)
    assert.ok(item.title.length + SUFIXO_MARCA.length <= TETO_TITULO, `${item.path} ${item.title.length + SUFIXO_MARCA.length}`)
    assert.ok(item.description.length >= 120 && item.description.length <= TETO_DESCRICAO, `${item.path} ${item.description.length}`)
    assert.match(item.description, /Não é recomendação/)
    const pagina = ler(item.pagina)
    assert.match(pagina, new RegExp(`path: ${item.constante}_PATH`))
    assert.match(pagina, /breadcrumbs: trilha/)
    if (item.pagina.includes('/calculadora/')) {
      assert.match(pagina, /<CalcConta\b[\s\S]*?<template #title>{{ PRECO_TETO_FII_H1 }}<\/template>[\s\S]*?<\/CalcConta>/)
      assert.doesNotMatch(pagina, /<NuTrilha/)
    } else {
      assert.match(pagina, /NuPageHero/)
      assert.match(pagina, /NuTrilha/)
    }
    const topo = ler(item.pagina.includes('/calculadora/') ? 'app/components/calc/CalcConta.vue' : 'app/components/nu/NuPageHero.vue')
    assert.equal(topo.match(/<h1\b/g)?.length, 1)
    assert.match(topo, /<h1[^>]*>\s*<slot name="title" \/>\s*<\/h1>/)
    assert.equal(pagina.match(/<template #title>/g)?.length, 1)
    assert.ok(item.h1.trim())
    assert.ok(pagina.includes('description: ' + item.constante + '_DESCRIPTION'))
    assert.match(pagina, /NuFaqAccordion/)
    assert.match(pagina, /NuVejaTambem/)
    assert.doesNotMatch(pagina, /<h1[\s>]/)
    assert.doesNotMatch(pagina, /noindex/)
    assert.match(pagina, new RegExp(`\\{\\{ ${item.constante}_H1 \\}\\}`))
    assert.match(pagina, new RegExp(`title: ${item.constante}_TITLE`))
  }
})

test('a página de FII mostra a fórmula, o passo a passo e o yield como parâmetro', () => {
  const pagina = ler('app/pages/calculadora/preco-teto/fii.vue') + ler('app/content/seo/preco-teto-fii.ts')
  assert.match(pagina, /Como calcular preço-teto de um FII/)
  assert.match(pagina, /rendimentos de 12 meses ÷ yield desejado/)
  assert.match(pagina, /YIELD_EXEMPLO_PERCENTUAL/)
  assert.equal(YIELD_EXEMPLO_PERCENTUAL, 6)
  assert.match(pagina, /Parâmetro seu, não é recomendação/)
  assert.match(pagina, /Faça Fortuna com Ações/)
  assert.match(pagina, /\/api\/backend\/tickers\//)
  assert.match(pagina, /\/api\/backend\/dividends\//)
  assert.match(pagina, /avisos de proventos da B3/)
  assert.match(pagina, /Brapi \(B3\)/)
  assert.match(pagina, /to="\/planilha\/preco-teto"/)
  assert.match(pagina, /to="\/glossario\/preco-teto-bazin"/)
  assert.match(pagina, /to="\/glossario\/graham"/)
  assert.match(pagina, /to="\/glossario\/fii"/)
  assert.doesNotMatch(pagina, /font-family/)
})

test('FAQ visível do FII cobre a conta, a fonte, a amortização e a fórmula de Graham', () => {
  assert.equal(PRECO_TETO_FII_FAQ.length, 6)
  const perguntas = PRECO_TETO_FII_FAQ.map((f) => f.q).join(' ')
  assert.match(perguntas, /Como calcular o preço-teto de um FII/)
  assert.match(perguntas, /6%/)
  assert.match(perguntas, /ticker/)
  assert.match(perguntas, /Amortização/)
  assert.match(perguntas, /recomendação/)
  assert.match(perguntas, /Graham/)
  for (const item of PRECO_TETO_FII_FAQ) {
    if (!item.link) continue
    assert.ok(item.a.includes(item.link.texto), item.q)
  }
  const fonte = PRECO_TETO_FII_FAQ.find((f) => /ticker/.test(f.q))!
  assert.equal(fonte.link?.to, '/fiis')
})

test('a planilha explica os três métodos, aponta os verbetes e oferece o arquivo estático', () => {
  const pagina = ler('app/pages/planilha/preco-teto.vue')
  assert.match(pagina, /preço-teto = rendimentos de 12 meses ÷ yield desejado/)
  assert.match(pagina, /√\(22,5 × LPA × VPA\)/)
  assert.match(pagina, /DPA projetado ÷ yield desejado/)
  assert.match(pagina, /precoTetoBazin\(1\.2, YIELD_EXEMPLO_PERCENTUAL\)/)
  assert.match(pagina, /precoTetoGraham\(3\.5, 18\)/)
  assert.match(pagina, /precoTetoProjetivo\(3\.3, YIELD_EXEMPLO_PERCENTUAL\)/)
  assert.match(pagina, /to="\/calculadora\/preco-teto"/)
  assert.match(pagina, /to="\/calculadora\/preco-teto\/fii"/)
  assert.match(pagina, /to="\/glossario\/preco-teto-bazin"/)
  assert.match(pagina, /to="\/glossario\/graham"/)
  assert.match(pagina, /to="\/calculadora\/preco-teto\/projetivo"/)
  assert.match(pagina, /:href="PLANILHA_XLSX_PATH"/)
  assert.match(pagina, /:href="PLANILHA_CSV_PATH"/)
  assert.equal(PLANILHA_XLSX_PATH, '/planilhas/preco-teto.xlsx')
  assert.equal(PLANILHA_CSV_PATH, '/planilhas/preco-teto.csv')
  assert.match(pagina, /Não há cadastro/)
  assert.equal(PLANILHA_PRECO_TETO_FAQ.length, 6)
  for (const item of PLANILHA_PRECO_TETO_FAQ) {
    if (!item.link) continue
    assert.ok(item.a.includes(item.link.texto), item.q)
  }
  assert.doesNotMatch(pagina, /font-family/)
})

test('sitemap de calculadoras e llms.txt incluem as duas URLs', () => {
  const miolo = ler('server/utils/site-pages.ts')
  assert.match(miolo, /PRECO_TETO_FII_PATH/)
  assert.match(miolo, /PLANILHA_PRECO_TETO_PATH/)
  assert.match(miolo, /lastmod: '2026-11-29'/)
  const pages = paginasDoGrupo([
    {
      id: 'calculadoras',
      title: 'Calculadoras',
      pages: [
        { path: PRECO_TETO_FII_PATH, title: PRECO_TETO_FII_TITLE },
        { path: PLANILHA_PRECO_TETO_PATH, title: PLANILHA_PRECO_TETO_TITLE },
      ],
    },
  ], 'calculadoras')
  assert.deepEqual(pages.map((p) => p.path), [PRECO_TETO_FII_PATH, PLANILHA_PRECO_TETO_PATH])
  const xml = SEMENTES_SITEMAP.calculadoras?.xml ?? ''
  assert.match(xml, /\/calculadora\/preco-teto\/fii</)
  assert.match(xml, /\/planilha\/preco-teto</)
  assert.equal(SEMENTES_SITEMAP.calculadoras?.urls, xml.split('<loc>').length - 1)
  assert.match(semPrecoTetoPorTicker(xml), /\/calculadora\/preco-teto\/fii</)
  const llms = ler('server/routes/llms.txt.ts')
  assert.match(llms, /\/calculadora\/preco-teto\/fii\)/)
  assert.match(llms, /\/planilha\/preco-teto\)/)
})

test('as calculadoras e o hub de preço teto apontam para as duas páginas', () => {
  const hub = ler('app/pages/calculadoras.vue')
  const teto = ler('app/pages/calculadora/preco-teto/index.vue')
  for (const pagina of [hub, teto]) {
    assert.match(pagina, /\/calculadora\/preco-teto\/fii/)
    assert.match(pagina, /\/planilha\/preco-teto/)
  }
  assert.match(teto, /pagina: 'preco-teto'/)
  assert.match(teto, /title: 'Calculadora de Preço Teto 2026 - Grátis'/)
})

test('Bazin de FII, Graham e projetivo usam as fórmulas já publicadas', () => {
  assert.equal(precoTetoBazin(1.2, 6), 20)
  assert.equal(precoTetoBazin(1.2, 6), bazinPrice(1.2, 0.06))
  assert.equal(precoTetoBazin(0, 6), null)
  assert.equal(precoTetoBazin(1.2, 0), null)
  assert.equal(precoTetoBazin(1.2, -1), null)
  const graham = precoTetoGraham(3.5, 18)
  assert.ok(graham != null)
  assert.ok(Math.abs(graham - Math.sqrt(22.5 * 3.5 * 18)) < 1e-12)
  assert.equal(precoTetoGraham(-1, 18), null)
  assert.equal(precoTetoGraham(3.5, 0), null)
  assert.equal(precoTetoProjetivo(3.3, 6), 55)
  assert.equal(precoTetoProjetivo(3.3, 6), projectivePrice(3.3, 0, 0.06))
  assert.equal(precoTetoProjetivo(1.2, 6), precoTetoBazin(1.2, 6))
  assert.equal(precoTetoProjetivo(0, 6), null)
})

test('a leitura do FII soma renda de 12 meses, tira amortização e exige data na cotação', () => {
  const hoje = '2026-11-29'
  const proventos = [
    { ex_date: '2026-06-01', payment_date: '2026-06-15', rate: '0.50', label: 'Rendimento' },
    { ex_date: '2026-09-01', payment_date: '2026-09-15', rate: '0.70', 'label ': 'Rendimento' },
    { ex_date: '2026-08-01', payment_date: '2026-08-15', rate: '0.30', label: 'Amortização' },
    { ex_date: '2024-01-01', payment_date: '2024-01-15', rate: '9.00', label: 'Rendimento' },
  ]
  const lido = lerFiiDaBase({
    ticker: 'abcd11',
    perfil: { type: 'REIT', name: 'Fundo Exemplo', market_price: 100.5, price_date: '2026-11-28' },
    proventos,
    hoje,
  })
  assert.equal(lido.ok, true)
  if (!lido.ok) return
  assert.equal(lido.leitura.ticker, 'ABCD11')
  assert.equal(lido.leitura.rendimentos12m, 1.2)
  assert.equal(lido.leitura.amortizacao12m, 0.3)
  assert.equal(lido.leitura.eventos, 2)
  assert.equal(lido.leitura.cotacao, 100.5)
  assert.equal(lido.leitura.dataCotacao, '2026-11-28')
  assert.match(lido.leitura.fonteRendimentos, /avisos de proventos da B3/)
  assert.match(lido.leitura.fonteRendimentos, /29 nov 2026/)
  assert.match(lido.leitura.fonteCotacao ?? '', /Brapi \(B3\)/)
  assert.match(lido.leitura.fonteCotacao ?? '', /28 nov 2026/)
  assert.equal(precoTetoBazin(lido.leitura.rendimentos12m, 6), 20)

  const semData = lerFiiDaBase({
    ticker: 'ABCD11',
    perfil: { type: 'REIT', name: 'Fundo Exemplo', market_price: 100.5, price_date: null },
    proventos,
    hoje,
  })
  assert.equal(semData.ok, true)
  if (semData.ok) assert.equal(semData.leitura.cotacao, null)

  assert.equal(lerFiiDaBase({ ticker: 'PETR4', perfil: { type: 'STOCK', name: 'Petrobras' }, proventos, hoje }).ok, false)
  assert.equal(lerFiiDaBase({ ticker: 'abc', perfil: { type: 'REIT', name: 'Fundo' }, proventos, hoje }).ok, false)
  assert.equal(lerFiiDaBase({ ticker: 'ABCD11', perfil: null, proventos, hoje }).ok, false)
  const semRenda = lerFiiDaBase({
    ticker: 'ABCD11',
    perfil: { type: 'REIT', name: 'Fundo Exemplo' },
    proventos: [{ ex_date: '2026-08-01', rate: '0.30', label: 'Amortização' }],
    hoje,
  })
  assert.equal(semRenda.ok, false)
  if (!semRenda.ok) {
    assert.equal(semRenda.motivo, 'sem-renda')
    assert.equal(semRenda.amortizacao12m, 0.3)
  }
})

test('os arquivos da planilha trazem fórmula e exemplo, sem ticker', () => {
  const csv = ler('public/planilhas/preco-teto.csv')
  const xlsx = readFileSync(new URL('../public/planilhas/preco-teto.xlsx', import.meta.url))
  const planilha = xlsx.toString('utf8')
  assert.match(csv, /=SE\(D9>0;D8\/D9;/)
  assert.match(csv, /\(22,5\*D12\*D13\)\^0,5/)
  assert.match(csv, /=SE\(D17>0;D16\/D17;/)
  assert.match(csv, /1,2/)
  assert.match(csv, /0,06/)
  assert.match(csv, /Você preenche/)
  assert.match(csv, /Exemplo hipotético/)
  assert.match(planilha, /22\.5\*D12\*D13/)
  assert.match(planilha, /IF\(D9&gt;0,D8\/D9,&quot;&quot;\)/)
  assert.match(planilha, /IF\(D17&gt;0,D16\/D17,&quot;&quot;\)/)
  const ticker = /\b[A-Z]{4}\d{1,2}\b/
  assert.doesNotMatch(csv, ticker)
  assert.doesNotMatch(planilha, ticker)
  assert.doesNotMatch(csv, /PETR|HGLG|MXRF|VALE3|ITUB/)
})

test('as páginas novas não recomendam ativo nem prometem rendimento', () => {
  const texto = [
    'app/pages/calculadora/preco-teto/fii.vue',
    'app/pages/planilha/preco-teto.vue',
    'app/content/seo/preco-teto-fii.ts',
    'app/content/seo/planilha-preco-teto.ts',
    'public/planilhas/preco-teto.csv',
  ].map((caminho) => semComentario(ler(caminho))).join('\n')
  const semAviso = texto
    .replace(/Não é recomendação/g, '')
    .replace(/não é recomendação/g, '')
    .replace(/é uma recomendação/g, '')
    .replace(/recomenda algum ativo/g, '')
  assert.doesNotMatch(semAviso, PROIBIDO)
  assert.doesNotMatch(semAviso, /\brecomend/i)
  assert.match(texto, /Não é recomendação/)
  assert.match(texto, /parâmetro de estudo/i)
})
