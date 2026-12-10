/**
 * Régua do sitemap de ativos e o orçamento de title/description.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SETORES } from '../app/content/setores.ts'
import {
  SUFIXO_MARCA,
  TETO_DESCRICAO,
  TETO_TITULO,
  descricaoQueCabe,
  juntaAte,
  tituloQueCabe,
  tituloSetor,
} from '../app/utils/serp.ts'
import {
  pregaoMaisRecente,
  tickerDePaginaAtivo,
  tickerDoSitemapDeAtivos,
} from '../app/utils/tickerSitemap.ts'
import { semPrecoTetoPorTicker } from '../server/utils/sitemap-cache.ts'
import { tipoDoSitemap } from '../server/utils/sitemap-xml.ts'

test('o sitemap anuncia só o preço teto da allowlist e tira o resto', () => {
  const xml = [
    '<url><loc>https://aportou.com.br/calculadora/preco-teto</loc></url>',
    '<url><loc>https://aportou.com.br/calculadora/preco-teto/bazin</loc></url>',
    '<url><loc>https://aportou.com.br/calculadora/preco-teto/PETR4</loc><lastmod>2026-11-13</lastmod></url>',
    '<url><loc>https://aportou.com.br/calculadora/preco-teto/HGLG11</loc></url>',
    '<url><loc>https://aportou.com.br/calculadora/preco-teto/PETR3</loc><lastmod>2026-11-13</lastmod></url>',
    '<sitemap><loc>https://aportou.com.br/sitemaps/preco-teto.xml</loc><lastmod>2026-11-13</lastmod></sitemap>',
  ].join('\n')
  const out = semPrecoTetoPorTicker(xml)
  assert.match(out, /\/calculadora\/preco-teto</)
  assert.match(out, /\/bazin</)
  assert.match(out, /\/calculadora\/preco-teto\/PETR4</)
  assert.match(out, /sitemaps\/preco-teto\.xml/)
  assert.doesNotMatch(out, /HGLG11|PETR3/)
})

test('ticker de página 200 entra; alias, símbolo inválido e tipo de fora ficam de fora', () => {
  assert.equal(tickerDePaginaAtivo({ ticker: 'bbdc3', type: 'STOCK' }), 'BBDC3')
  assert.equal(tickerDePaginaAtivo({ ticker: 'SANB4', type: 'STOCK' }), 'SANB4')
  assert.equal(tickerDePaginaAtivo({ ticker: 'ALUP11', type: 'STOCK' }), 'ALUP11')
  assert.equal(tickerDePaginaAtivo({ ticker: 'HGLG11', type: 'REIT' }), 'HGLG11')
  assert.equal(tickerDePaginaAtivo({ ticker: 'AAPL34', type: 'BDR' }), 'AAPL34')
  assert.equal(tickerDePaginaAtivo({ ticker: 'BOVA11', type: 'ETF' }), 'BOVA11')
  assert.equal(tickerDePaginaAtivo({ ticker: 'MRSA3B', type: 'STOCK' }), null)
  assert.equal(tickerDePaginaAtivo({ ticker: 'AAPL', type: 'US_STOCK' }), null)
  assert.equal(tickerDePaginaAtivo({ ticker: 'EMBR3', type: 'STOCK', alias_of: 'EMBJ3' }), null)
  assert.equal(tickerDePaginaAtivo({ ticker: 'XYZ', type: 'UNKNOWN' }), null)
})

test('sitemap de ativos deixa BDR de fora, pelo tipo ou pelo código', () => {
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'AAPL34', type: 'BDR' }), null)
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'XPBR31', type: 'STOCK' }), null)
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'AURA33', type: 'STOCK' }), null)
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'BAAX39', type: 'ETF' }), null)
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'A1AP34', type: 'BDR' }), null)
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'PETR4', type: 'STOCK' }), 'PETR4')
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'HGLG11', type: 'REIT' }), 'HGLG11')
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'BOVA11', type: 'ETF' }), 'BOVA11')
  assert.equal(tickerDoSitemapDeAtivos({ ticker: 'EMBR3', type: 'STOCK', alias_of: 'EMBJ3' }), null)
})

test('sitemap de ativos tira quem está sem pregão há mais de 15 dias', () => {
  const linhas = [
    { ticker: 'PETR4', type: 'STOCK', price_date: '2026-12-03' },
    { ticker: 'AAPL34', type: 'BDR', price_date: '2026-12-04' },
    { ticker: 'AAPL', type: 'US_STOCK', price_date: '2026-12-05' },
    { ticker: 'CASN4', type: 'STOCK', price_date: '2026-11-09' },
    { ticker: 'ARND3', type: 'STOCK', price_date: '2026-11-18' },
    { ticker: 'AMBP3', type: 'STOCK', price_date: '2026-11-17' },
    { ticker: 'SEMD3', type: 'STOCK', price_date: null },
  ]
  // A referência é a própria lista, só com o que vira página (US_STOCK não conta).
  const ref = pregaoMaisRecente(linhas)
  assert.equal(ref, '2026-12-04')
  const ficam = linhas.map((l) => tickerDoSitemapDeAtivos(l, ref)).filter(Boolean)
  // 18/11 está a 16 dias de 04/12 e sai; com a referência em 03/12 ficaria.
  assert.deepEqual(ficam, ['PETR4', 'SEMD3'])
  assert.equal(tickerDoSitemapDeAtivos(linhas[4]!, '2026-12-03'), 'ARND3')
  // Sem referência (backend sem data), a régua de pregão não corta ninguém.
  assert.equal(tickerDoSitemapDeAtivos(linhas[3]!), 'CASN4')
})

test('data de pregão no futuro não vira referência do sitemap', () => {
  const linhas = [
    { ticker: 'PETR4', type: 'STOCK', price_date: '2026-12-04' },
    { ticker: 'VALE3', type: 'STOCK', price_date: '2027-12-04' },
  ]
  assert.equal(pregaoMaisRecente(linhas, '2026-12-06'), '2026-12-04')
})

test('tipo de sitemap aceita o sufixo .xml e rejeita o resto', () => {
  assert.equal(tipoDoSitemap('ativos.xml'), 'ativos')
  assert.equal(tipoDoSitemap('dividendos'), 'dividendos')
  assert.equal(tipoDoSitemap('preco-teto.xml'), 'preco-teto')
  assert.equal(tipoDoSitemap('busca.xml'), null)
  assert.equal(tipoDoSitemap(undefined), null)
})

test('título de setor cabe em 60 com a marca, e a description em 155', () => {
  for (const setor of SETORES) {
    const full = tituloSetor(setor.ptSlug, setor.name) + SUFIXO_MARCA
    assert.ok(full.length <= TETO_TITULO, `${setor.ptSlug} title ${full.length}: ${full}`)
    assert.equal(full.includes('Setor Serviços'), false)
    const desc = descricaoQueCabe(setor.blurb)
    assert.ok(desc.length <= TETO_DESCRICAO, `${setor.ptSlug} desc ${desc.length}`)
  }
  assert.equal(tituloSetor('financeiro', 'Serviços financeiros'), 'Financeiro na B3: bancos e cotações')
})

test('title e description cortam no espaço e respeitam o teto', () => {
  const longo = 'Tesouro Renda+ Aposentadoria Extra 2065: taxa IPCA + 6,71% hoje e mais texto'
  const title = tituloQueCabe(longo)
  assert.ok(title.length <= TETO_TITULO - SUFIXO_MARCA.length)
  assert.equal(title.endsWith(' '), false)
  const desc = juntaAte([
    'Cotação de um nome muito comprido que sozinho já não cabe na meta description do Google porque passa de cento e cinquenta e cinco caracteres com folga de propósito para o corte.',
    'Esta frase não entra.',
  ])
  assert.ok(desc.length <= TETO_DESCRICAO, String(desc.length))
})

test('metas reescritas para CTR cabem no SERP', () => {
  const metas: Array<[string, string]> = [
    ['Quanto investir por mês para sua meta', 'Calcule o aporte mensal para juntar R$ 100 mil, R$ 500 mil ou R$ 1 milhão. Com taxa, prazo e patrimônio. Grátis.'],
    ['Calculadora de juros compostos com aporte mensal', 'Simule juros compostos com aporte mensal, taxa ao mês ou ao ano e inflação. Exemplo: R$ 1.000 a 1% ao mês por 12 meses viram R$ 1.126,83. Tabela ano a ano.'],
    ['Simulador de ações com dividendos reinvestidos', 'Simule quanto PETR4, ITUB4, VALE3 e outras ações da B3 teriam rendido com dividendos reinvestidos, com o histórico real da B3. Grátis.'],
    ['IR swing trade e day trade: calcule o DARF 2026', 'Swing trade paga 15% de IR e day trade 20%, com isenção de R$ 20 mil em vendas de ações no mês no swing trade. Calcule o DARF 6015. Grátis.'],
    ['Quem lucrou mais na B3 em 2026', 'Ranking das empresas com maior lucro líquido na B3: Petrobras, Itaú, Vale e os bancos. Atualizado com o último balanço.'],
    ['Ações que mais caíram no mês na B3', 'As 50 ações e FIIs que mais caíram em 30 dias na B3, com a variação e o valor de mercado. Atualizado após o pregão.'],
  ]
  const guia = 'Como investir em ações do zero: abrir conta, escolher a ação por fundamento e enviar a primeira ordem. Guia da Aportou.'
  assert.ok(guia.length <= TETO_DESCRICAO, String(guia.length))
  for (const [title, description] of metas) {
    assert.ok(title.length + SUFIXO_MARCA.length <= TETO_TITULO, `${title} (${title.length + SUFIXO_MARCA.length})`)
    assert.ok(description.length <= TETO_DESCRICAO, `${description.length}`)
  }
})

test('title e description das calculadoras de CTR estão na página, sem o sufixo da marca', () => {
  const paginas: Array<[string, string, string]> = [
    [
      'app/pages/calculadora/juros-compostos/index.vue',
      'Calculadora de juros compostos com aporte mensal',
      'Simule juros compostos com aporte mensal, taxa ao mês ou ao ano e inflação. Exemplo: R$ 1.000 a 1% ao mês por 12 meses viram R$ 1.126,83. Tabela ano a ano.',
    ],
    [
      'app/pages/calculadora/acoes.vue',
      'Simulador de ações com dividendos reinvestidos',
      'Simule quanto PETR4, ITUB4, VALE3 e outras ações da B3 teriam rendido com dividendos reinvestidos, com o histórico real da B3. Grátis.',
    ],
    [
      'app/pages/calculadora/imposto-renda.vue',
      'IR swing trade e day trade: calcule o DARF 2026',
      'Swing trade paga 15% de IR e day trade 20%, com isenção de R$ 20 mil em vendas de ações no mês no swing trade. Calcule o DARF 6015. Grátis.',
    ],
  ]
  for (const [arquivo, title, description] of paginas) {
    const src = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8')
    assert.ok(src.includes(`title: '${title}'`), arquivo)
    assert.ok(src.includes(description), arquivo)
    assert.equal(title.includes(SUFIXO_MARCA), false, title)
    assert.ok(title.length + SUFIXO_MARCA.length <= TETO_TITULO, `${title} (${title.length + SUFIXO_MARCA.length})`)
    assert.ok(description.length <= TETO_DESCRICAO, `${description.length}`)
  }
})
