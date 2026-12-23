/**
 * /graficos: a conta do CDI líquido, a semana de proventos, o recorte de FIIs,
 * o embed com crédito, o JSON-LD e o PNG. Lê o fonte das rotas para travar
 * cache, sitemap e a ausência de cookie no bitmap.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { IncomingMessage, ServerResponse } from 'node:http'
import { createEvent, getResponseHeader } from 'h3'
import { responderGraficoPng } from '../server/routes/graficos/[arquivo].ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { SITEMAP_GRUPOS, paginasDoGrupo } from '../server/utils/sitemap-xml.ts'
import {
  CITACAO_CDI,
  GRAFICOS_DESCRICAO,
  GRAFICOS_PAGINA,
  GRAFICOS_TITULO,
  anualizarCdiDiario,
  assinaturaDoSite,
  codigoEmbed,
  datasetsJsonLd,
  graficoCdi,
  graficoFiis,
  graficoProventos,
  leituraCdi,
  pareceFii,
  semanaCivil,
} from '../app/utils/graficos.ts'
import { alturaDoGrafico, svgDoGrafico } from '../app/utils/graficos-svg.ts'
import { idOrganizacao } from '../app/utils/json-ld.ts'
import { destinoNaAportou } from '../server/utils/destino-b2b.ts'
import { pngDoGrafico } from '../server/utils/graficos-png.ts'
import { globais, renderizar, urlDe } from './montar-sfc.ts'

const ler = (caminho: string) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8')

const SITE = 'https://aportou.com.br'
const ASSINATURA = 'aportou.com.br'

const SERIE_4389 = [{ data: '09/11/2026', valor: '13.65' }]
const SERIE_12 = [{ data: '09/11/2026', valor: '0.050788' }]

test('o CDI líquido aplica a tabela regressiva sobre a série 4389', () => {
  const leitura = leituraCdi(SERIE_4389, SERIE_12)
  assert.equal(leitura?.serie, 4389)
  assert.equal(leitura?.anualPercent, 13.65)
  assert.equal(leitura?.dataIso, '2026-11-09')
  const g = graficoCdi(leitura)
  assert.ok(g)
  assert.deepEqual(g!.barras.map((b) => b.rotulo), [
    'Até 180 dias',
    '181 a 360 dias',
    '361 a 720 dias',
    'Acima de 720 dias',
  ])
  assert.deepEqual(g!.barras.map((b) => b.valorTexto), ['10,58%', '10,92%', '11,26%', '11,60%'])
  assert.ok(g!.fonte.startsWith(CITACAO_CDI))
  assert.match(g!.fonte, /9 nov 2026/)
  assert.equal(g!.dataReferencia, '2026-11-09')
  assert.match(g!.descricao, /Não é recomendação\./)
})

test('sem a série 4389, a série 12 anualiza na base de 252 e chega no mesmo 13,65%', () => {
  assert.equal(anualizarCdiDiario(0.050788), 13.65)
  const leitura = leituraCdi(null, SERIE_12)
  assert.equal(leitura?.serie, 12)
  assert.equal(leitura?.anualPercent, 13.65)
  assert.match(graficoCdi(leitura)!.nota, /Série 12/)
  assert.equal(graficoCdi(leituraCdi([{ data: '09/11/2026', valor: 'nao' }], null)), null)
  assert.equal(anualizarCdiDiario(0), null)
})

test('a semana civil é de segunda a domingo', () => {
  assert.deepEqual(semanaCivil('2026-11-11'), { inicio: '2026-11-09', fim: '2026-11-15' })
  assert.deepEqual(semanaCivil('2026-11-09'), { inicio: '2026-11-09', fim: '2026-11-15' })
  assert.deepEqual(semanaCivil('2026-11-15'), { inicio: '2026-11-09', fim: '2026-11-15' })
  assert.deepEqual(semanaCivil('2026-11-16'), { inicio: '2026-11-16', fim: '2026-11-22' })
})

test('proventos da semana contam renda, pulam amortização e não inventam o dia anterior à agenda', () => {
  const g = graficoProventos({
    hoje: '2026-11-10',
    dias: [
      {
        date: '2026-11-10',
        count: 3,
        items: [
          { label: 'Dividendo', rate: 0.5, payment_date: '2026-11-10' },
          { label: 'Rendimento', rate: 0.1, payment_date: '2026-11-10' },
          { label: 'Amortizacao Rf', rate: 1, payment_date: '2026-11-10' },
        ],
      },
      {
        date: '2026-11-12',
        count: 1,
        items: [{ label: 'JCP', rate: 0.2, payment_date: '2026-11-12' }],
      },
      {
        date: '2026-11-16',
        count: 1,
        items: [{ label: 'Dividendo', rate: 1, payment_date: '2026-11-16' }],
      },
    ],
  })
  assert.ok(g)
  assert.deepEqual(g!.barras.map((b) => [b.rotulo, b.valorTexto]), [
    ['10 nov', '2'],
    ['11 nov', '0'],
    ['12 nov', '1'],
    ['13 nov', '0'],
    ['14 nov', '0'],
    ['15 nov', '0'],
  ])
  assert.equal(g!.barras.some((b) => b.rotulo === '9 nov'), false)
  assert.match(g!.fonte, /Fonte: avisos de proventos da B3/)
  assert.match(g!.fonte, /10 a 15 de novembro de 2026/)
  assert.match(g!.nota, /não a data do anúncio/)
})

test('agenda truncada não vira contagem', () => {
  assert.equal(graficoProventos({
    hoje: '2026-11-10',
    dias: [{ date: '2026-11-10', count: 5, items: [{ label: 'Dividendo', rate: 1, payment_date: '2026-11-10' }] }],
  }), null)
  assert.equal(graficoProventos(null), null)
})

test('FIIs ordenados por DY ficam no fundo imobiliário, com data de pregão e teto de 50%', () => {
  assert.equal(pareceFii('PFIN11', 'FIP PERFIN CI'), false)
  assert.equal(pareceFii('KOPA11', 'FIAGRO KOPA CI'), false)
  assert.equal(pareceFii('HGLG11', 'CSHG LOGISTICA FDO INV IMOB'), true)
  const g = graficoFiis([
    { ticker: 'PFIN11', name: 'FIP PERFIN CI', type: 'REIT', market_price: 10, dividend_yield: 0.4, price_date: '2026-11-10' },
    { ticker: 'KOPA11', name: 'FIAGRO KOPA CI', type: 'REIT', market_price: 10, dividend_yield: 0.45, price_date: '2026-11-10' },
    { ticker: 'ALTO11', name: 'FII ALTO', type: 'REIT', market_price: 10, dividend_yield: 0.6, price_date: '2026-11-10' },
    { ticker: 'SEMD11', name: 'FII SEM DATA', type: 'REIT', market_price: 10, dividend_yield: 0.2, price_date: null },
    { ticker: 'HGLG11', name: 'CSHG LOGISTICA FDO INV IMOB', type: 'REIT', market_price: 160, dividend_yield: 0.089, price_date: '2026-11-10' },
    { ticker: 'MXRF11', name: 'FII MAXI RENDA', type: 'REIT', market_price: 10, dividend_yield: 0.112, price_date: '2026-11-10' },
  ])
  assert.ok(g)
  assert.deepEqual(g!.barras.map((b) => b.rotulo), ['MXRF11', 'HGLG11'])
  assert.equal(g!.barras[0]!.valorTexto, '11,20%')
  assert.equal(g!.titulo, 'FIIs ordenados por DY (12m)')
  assert.doesNotMatch(g!.titulo + g!.descricao + g!.nota, /melhores/i)
  assert.match(g!.fonte, /avisos de proventos da B3 e Brapi \(B3\)/)
  assert.match(g!.fonte, /10 nov 2026/)
  assert.equal(graficoFiis([]), null)
  assert.equal(graficoFiis(null), null)
})

test('o embed é uma imagem e um crédito dofollow para a âncora', () => {
  const g = graficoCdi(leituraCdi(SERIE_4389, null))!
  const codigo = codigoEmbed(g, 640, `${SITE}/`)
  assert.match(codigo, /<img src="https:\/\/aportou\.com\.br\/graficos\/cdi\.png"/)
  assert.match(codigo, /<a href="https:\/\/aportou\.com\.br\/graficos#cdi">Gráfico: Aportou<\/a>/)
  assert.doesNotMatch(codigo, /nofollow|sponsored|ugc/)
})

test('a assinatura é a origem do site, sem protocolo e sem www', () => {
  assert.equal(assinaturaDoSite(SITE), ASSINATURA)
  assert.equal(assinaturaDoSite('https://www.aportou.com.br/'), ASSINATURA)
})

test('o painel assina e monta o código com o endereço da configuração do site', async () => {
  globais({ useRuntimeConfig: () => ({ public: { siteUrl: SITE } }) })
  const { default: GraficoPainel } = await import(urlDe('app/components/graficos/GraficoPainel.vue'))
  const g = graficoCdi(leituraCdi(SERIE_4389, null))!
  const html = await renderizar(GraficoPainel, { grafico: g })
  assert.match(html, /<p class="gp-marca"[^>]*>aportou\.com\.br<\/p>/)
  assert.ok(html.includes('src=&quot;https://aportou.com.br/graficos/cdi.png&quot;'))
  assert.ok(html.includes('Gráfico: Aportou'))
  assert.doesNotMatch(html, /redentia/i)
})

test('quem já incorporou um gráfico com o endereço antigo continua vendo a imagem', () => {
  for (const host of ['www.redentia.com.br', 'redentia.com.br']) {
    for (const id of ['cdi', 'proventos', 'fiis']) {
      assert.equal(destinoNaAportou(`/graficos/${id}.png`, host), `${SITE}/graficos/${id}.png`)
    }
    assert.equal(destinoNaAportou('/graficos', host), `${SITE}/graficos`)
  }
})

test('nada do que /graficos escreve traz a marca antiga nem um endereço fixo', () => {
  for (const arquivo of [
    'app/pages/graficos.vue',
    'app/components/graficos/GraficoPainel.vue',
    'app/utils/graficos.ts',
    'app/utils/graficos-svg.ts',
    'server/routes/graficos/[arquivo].ts',
    'server/utils/graficos-png.ts',
  ]) {
    const codigo = ler(arquivo)
    assert.doesNotMatch(codigo, /redentia/i, arquivo)
    assert.doesNotMatch(codigo, /aportou\.com\.br/i, arquivo)
  }
})

test('o JSON-LD é um Dataset por gráfico, com crédito e o PNG', () => {
  const g = graficoCdi(leituraCdi(SERIE_4389, null))!
  const [dataset] = datasetsJsonLd(`${SITE}/`, [g])
  assert.equal(dataset!['@type'], 'Dataset')
  assert.equal(dataset!.name, g.nome)
  // a autoria aponta para a mesma organização que o app.vue declara
  assert.deepEqual(dataset!.creator, { '@type': 'Organization', name: 'Aportou', '@id': idOrganizacao(SITE) })
  assert.equal(dataset!.url, `${SITE}/graficos#cdi`)
  assert.equal(dataset!.usageInfo, 'uso livre com crédito')
  assert.equal(dataset!.temporalCoverage, '2026-11-09')
  assert.equal(dataset!.dateModified, '2026-11-09')
  const dist = dataset!.distribution as { contentUrl: string, encodingFormat: string }
  assert.equal(dist.encodingFormat, 'image/png')
  assert.equal(dist.contentUrl, `${SITE}/graficos/cdi.png`)
})

test('o SVG leva marca, fonte, data e o aviso, sem caixas sobrepostas', () => {
  for (const g of [
    graficoCdi(leituraCdi(SERIE_4389, null))!,
    graficoProventos({
      hoje: '2026-11-10',
      dias: [{ date: '2026-11-10', count: 1, items: [{ label: 'Dividendo', rate: 1, payment_date: '2026-11-10' }] }],
    })!,
    graficoFiis([{ ticker: 'HGLG11', name: 'FII HGLG', type: 'REIT', market_price: 160, dividend_yield: 0.09, price_date: '2026-11-10' }])!,
  ]) {
    const { svg, height } = svgDoGrafico(g, ASSINATURA)
    // a assinatura é a linha forte do rodapé: maior que a fonte e a data
    assert.match(svg, /font-size="20" font-weight="800" text-anchor="start">aportou\.com\.br<\/text>/)
    assert.equal(alturaDoGrafico(g, ASSINATURA), height)
    assert.match(svg, /Não é recomendação\./)
    assert.ok(svg.includes(g.fonte.split('. ')[0]!))
    assert.match(svg, new RegExp(g.dataTexto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.match(svg, /#2f6aff/)
    assert.match(svg, /#f5f1ea/)
    assert.match(svg, /#0c1524/)
    assert.doesNotMatch(svg, /#148f4e|#d6323b/i)
  }
})

function eventoPng() {
  const req = new IncomingMessage(null as never)
  req.method = 'GET'
  req.url = '/graficos/cdi.png'
  req.headers = {}
  const res = new ServerResponse(req)
  return createEvent(req, res)
}

test('o PNG sai do servidor com a marca em pixels e o cabeçalho de arquivo', async () => {
  const g = graficoCdi(leituraCdi(SERIE_4389, null))!
  const buf = await pngDoGrafico(g, ASSINATURA)
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(buf.readUInt32BE(16), 1200)
  assert.ok(buf.readUInt32BE(20) > 400)
  const { Resvg } = await import('@resvg/resvg-wasm')
  const fonte = readFileSync(new URL('../public/fonts/plus-jakarta-sans-latin.woff2', import.meta.url))
  const { svg, width, height } = svgDoGrafico(g, ASSINATURA)
  const png = new Resvg(svg, {
    font: { fontBuffers: [fonte], defaultFontFamily: 'Plus Jakarta Sans' },
  }).render()
  assert.equal(png.width, width)
  assert.equal(png.height, height)
  const px = png.pixels
  let navy = 0
  let azul = 0
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] ?? 0
    const gv = px[i + 1] ?? 0
    const b = px[i + 2] ?? 0
    if (r < 40 && gv < 55 && b < 80) navy++
    if (r > 30 && r < 80 && gv > 80 && gv < 140 && b > 220) azul++
  }
  assert.ok(navy > 800, `pixels navy ${navy}`)
  assert.ok(azul > 1000, `pixels azuis ${azul}`)
  png.free()
})

test('a rota do PNG devolve a assinatura do arquivo e, se a raster falha, 503 sem HTML', async () => {
  const g = graficoCdi(leituraCdi(SERIE_4389, null))!
  const event = eventoPng()
  const body = await responderGraficoPng(event, g, (x) => pngDoGrafico(x, ASSINATURA))
  assert.ok(Buffer.isBuffer(body))
  assert.equal(body.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(getResponseHeader(event, 'content-type'), 'image/png')
  assert.equal(getResponseHeader(event, 'cache-control'), 'public, max-age=86400, s-maxage=86400')
  assert.equal(getResponseHeader(event, 'set-cookie'), undefined)

  const falha = eventoPng()
  const texto = await responderGraficoPng(falha, g, async () => {
    throw new Error('wasm')
  })
  assert.equal(typeof texto, 'string')
  assert.equal(falha.node.res.statusCode, 503)
  assert.equal(getResponseHeader(falha, 'cache-control'), 'no-store')
  assert.equal(getResponseHeader(falha, 'content-type'), 'text/plain; charset=utf-8')
})

test('a página entra no sitemap de páginas, no llms e no cache de um dia', () => {
  assert.ok(GRAFICOS_TITULO.length + SUFIXO_MARCA.length <= TETO_TITULO, String(GRAFICOS_TITULO.length + SUFIXO_MARCA.length))
  assert.ok(GRAFICOS_DESCRICAO.length <= TETO_DESCRICAO, String(GRAFICOS_DESCRICAO.length))
  assert.match(GRAFICOS_DESCRICAO, /Não é recomendação\./)

  const src = ler('server/utils/site-pages.ts')
  const miolo = src.slice(src.indexOf('const CORE_PAGES'), src.indexOf('const INSTITUCIONAL_PAGES'))
  assert.match(miolo, /GRAFICOS_PAGINA/)
  assert.ok(SITEMAP_GRUPOS.paginas.includes('core'))
  const pages = paginasDoGrupo([
    { id: 'core', title: 'Páginas principais', pages: [GRAFICOS_PAGINA] },
    { id: 'institucional', title: 'Institucional', pages: [] },
  ], 'paginas')
  assert.equal(pages.some((p) => p.path === '/graficos'), true)

  const llms = ler('server/routes/llms.txt.ts')
  assert.match(llms, /\/graficos\)/)
  assert.match(llms, /\/graficos\/cdi\.png/)
  assert.match(llms, /Não é recomendação/)
  assert.match(ler('server/routes/llms-full.txt.ts'), /inventarioLlms/)
  assert.doesNotMatch(ler('server/routes/llms-full.txt.ts'), /getSiteSections/)
  assert.match(ler('server/middleware/cache-sessao.ts'), /'\/graficos': 'public, s-maxage=86400'/)

  const indexnow = ler('scripts/indexnow.mjs')
  assert.match(indexnow, /sitemap\.xml/)
  assert.match(indexnow, /urlset|ehIndice/)

  const pagina = ler('app/pages/graficos.vue')
  const painel = ler('app/components/graficos/GraficoPainel.vue')
  assert.match(pagina, /Não é recomendação|AVISO/)
  assert.match(painel, /:id="grafico\.ancora"/)
  assert.match(painel, /Copiar código/)
  assert.doesNotMatch(pagina + painel, /melhores/i)
  assert.match(pagina, /datasetsJsonLd/)
  assert.match(pagina, /path: GRAFICOS_PATH/)

  const rota = ler('server/routes/graficos/[arquivo].ts')
  const raster = ler('server/utils/graficos-png.ts')
  assert.match(rota, /max-age=86400, s-maxage=86400/)
  assert.match(rota, /no-store/)
  assert.match(rota, /, 503,/)
  assert.match(rota, /assinaturaDoSite\(String\(useRuntimeConfig\(event\)\.public\.siteUrl\)\)/)
  assert.doesNotMatch(rota, /setCookie|gtag|googletagmanager|clarity/)
  assert.match(raster, /from '@resvg\/resvg-wasm'/)
  assert.match(raster, /assets:fonts/)
  assert.doesNotMatch(raster, /from '@resvg\/resvg-js'|require\('wawoff2'\)/)
  assert.match(ler('server/api/graficos.get.ts'), /s-maxage=86400/)
  assert.doesNotMatch(ler('server/api/graficos.get.ts'), /setCookie/)
})
