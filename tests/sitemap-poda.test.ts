/**
 * Glossário, setores do cadastro e quanto rende por ticker saem do sitemap
 * servido (medida de 08/11 a 05/12/2026). As páginas seguem no ar; o índice
 * diz a data do arquivo que cada filho serve.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SEMENTES_SITEMAP } from '../server/data/sitemap-semente.ts'
import { QUANTO_RENDE_EXCECOES_SITEMAP, foraDoSitemap } from '../server/utils/sitemap-poda.ts'
import { resolverSitemapEmCache, xmlNaOrigem, xmlServido } from '../server/utils/sitemap-cache.ts'
import { SITEMAP_ORDEM, entradasDosArquivos, lastmodDoXml, sitemapIndexXml } from '../server/utils/sitemap-xml.ts'

const ORIGEM = 'https://aportou.com.br'

test('as três famílias saem; índices, irmãs e exceções ficam', () => {
  for (const path of ['/glossario/dividend-yield', '/setores/bancos', '/quanto-rende/PETR4', '/quanto-rende/HGLG11', '/quanto-rende/AAPL34']) {
    assert.equal(foraDoSitemap(path), true, path)
  }
  for (const path of [
    '/glossario', '/setores', '/setor/financeiro',
    '/quanto-rende/GRND3', '/quanto-rende/GARE11',
    '/quanto-rende/1-mil', '/quanto-rende/tesouro/tesouro-selic-2031',
    '/calculadora/preco-teto/PETR4', '/dividendos/PETR4', '/asset/PETR4', '/imposto-de-renda/PETR4',
  ]) {
    assert.equal(foraDoSitemap(path), false, path)
  }
  assert.deepEqual([...QUANTO_RENDE_EXCECOES_SITEMAP].sort(), ['GARE11', 'GRND3'])
})

test('o xml servido tira as linhas podadas e mantém o resto intacto', () => {
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${ORIGEM}/quanto-rende/1-mil</loc></url>`,
    `  <url><loc>${ORIGEM}/quanto-rende/GARE11</loc><lastmod>2026-12-05</lastmod></url>`,
    `  <url><loc>${ORIGEM}/quanto-rende/PETR4</loc><lastmod>2026-12-08</lastmod></url>`,
    `  <url><loc>${ORIGEM}/quanto-rende/tesouro/tesouro-selic-2031</loc><lastmod>2026-12-04</lastmod></url>`,
    '</urlset>',
    '',
  ].join('\n')
  const out = xmlServido(xml)
  assert.doesNotMatch(out, /PETR4/)
  assert.match(out, /\n {2}<url><loc>https:\/\/aportou\.com\.br\/quanto-rende\/GARE11<\/loc><lastmod>2026-12-05<\/lastmod><\/url>\n/)
  assert.match(out, /quanto-rende\/1-mil/)
  assert.match(out, /tesouro-selic-2031/)
  assert.equal(lastmodDoXml(out), '2026-12-05')
})

test('a cópia do cache sai podada, como a semente', async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${ORIGEM}/setores/bancos</loc></url>\n  <url><loc>${ORIGEM}/setores</loc><lastmod>2026-11-17</lastmod></url>\n</urlset>\n`
  const r = await resolverSitemapEmCache({
    agora: 10,
    origin: ORIGEM,
    copia: { xml, storedAt: 5, completo: true, origin: ORIGEM },
    frescoMs: 1000,
    staleMs: 1000,
    timeoutMs: 10,
    gerar: async () => { throw new Error('não deve gerar') },
    gravar: async () => {},
  })
  assert.doesNotMatch(r.xml, /setores\/bancos/)
  assert.match(r.xml, /<loc>https:\/\/aportou\.com\.br\/setores<\/loc>/)
})

test('o índice lista o arquivo pelo que ele serve, com a data dele', () => {
  const servidos = {
    paginas: `<urlset>\n  <url><loc>${ORIGEM}/</loc><lastmod>2026-12-08</lastmod></url>\n</urlset>`,
    glossario: xmlServido(`<urlset>\n  <url><loc>${ORIGEM}/glossario/payout</loc></url>\n</urlset>`),
    ativos: `<urlset>\n  <url><loc>${ORIGEM}/asset/PETR4</loc><lastmod>2026-12-05</lastmod></url>\n  <url><loc>${ORIGEM}/asset/VALE3</loc><lastmod>2026-12-08</lastmod></url>\n</urlset>`,
  }
  const entradas = entradasDosArquivos(ORIGEM, servidos)
  assert.deepEqual(entradas, [
    { loc: `${ORIGEM}/sitemaps/paginas.xml`, lastmod: '2026-12-08' },
    { loc: `${ORIGEM}/sitemaps/ativos.xml`, lastmod: '2026-12-08' },
  ])
  assert.doesNotMatch(sitemapIndexXml(entradas), /glossario/)
})

test('na semente servida, as famílias podadas não voltam e as exceções ficam', () => {
  const servidos: Record<string, string> = {}
  for (const tipo of SITEMAP_ORDEM) {
    const item = SEMENTES_SITEMAP[tipo]
    if (item) servidos[tipo] = xmlServido(xmlNaOrigem(item.xml, item.origin, ORIGEM))
  }
  const locs = Object.values(servidos).flatMap((x) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!.slice(ORIGEM.length)))
  assert.equal(locs.filter((p) => p.startsWith('/glossario/')).length, 0)
  assert.equal(locs.filter((p) => p.startsWith('/setores/')).length, 0)
  const tickers = locs.filter((p) => /^\/quanto-rende\/[A-Z]/.test(p)).sort()
  assert.deepEqual(tickers, ['/quanto-rende/GARE11', '/quanto-rende/GRND3'])
  // A semente versionada é de 03/11 e ainda não tem o hub /setores.
  for (const p of ['/glossario', '/quanto-rende/1-mil']) assert.ok(locs.includes(p), p)
  assert.ok(locs.some((p) => p.startsWith('/quanto-rende/tesouro/')))
  assert.ok(locs.some((p) => p.startsWith('/setor/')))
  const indice = entradasDosArquivos(ORIGEM, servidos).map((e) => e.loc)
  assert.equal(indice.includes(`${ORIGEM}/sitemaps/glossario.xml`), false)
  assert.equal(indice.length, SITEMAP_ORDEM.length - 1)
})
