/**
 * `max-image-preview:large` libera a imagem grande da página no Google (busca e
 * Discover). Sai em toda página indexável, pelo usePageSeo. Quem pede noindex
 * continua com a regra que pediu, e as páginas de preço teto ficam sem a meta.
 * O usePageSeo e o head (unhead) são os de verdade.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createSSRApp, toValue } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useHead, useSeoMeta } from '@unhead/vue'
import { createHead, renderSSRHead } from '@unhead/vue/server'
import { globais } from './montar-sfc.ts'
import { robotsDePrecoTeto } from '../app/content/seo/preco-teto-indexaveis.ts'
import { PRECO_TETO_FII_PATH } from '../app/content/seo/preco-teto-fii.ts'
import { PLANILHA_PRECO_TETO_PATH } from '../app/content/seo/planilha-preco-teto.ts'
import { robotsDeDividendos } from '../app/utils/dividendosRobots.ts'
import { MARCA } from '../shared/utils/marca.ts'

const { usePageSeo } = await import('../app/composables/usePageSeo.ts')
const raiz = new URL('../', import.meta.url)
const ler = (p: string) => readFileSync(new URL(p, raiz), 'utf8')

/** As metas de robots que saem no HTML da página. */
async function robotsDe(path: string, extra: { robots?: string; noindex?: boolean } = {}, rota = path) {
  const head = createHead()
  globais({
    MARCA, toValue,
    useHead: (i: never) => useHead(i, { head }),
    useSeoMeta: (i: never) => useSeoMeta(i, { head }),
    useRoute: () => ({ path: rota }),
    useSiteOrigin: () => 'https://aportou.com.br',
    useRuntimeConfig: () => ({ public: { siteUrl: 'https://aportou.com.br' } }),
  })
  const seo = { title: 'Título', description: 'Descrição', ...(path === rota ? {} : { path }), ...extra }
  await renderToString(createSSRApp({ setup: () => { usePageSeo(seo); return () => null } }))
  const { headTags } = await renderSSRHead(head)
  return [...headTags.matchAll(/<meta name="robots" content="([^"]*)">/g)].map(m => m[1])
}

test('página indexável libera a imagem grande, uma vez só', async () => {
  for (const path of ['/', '/rankings', '/ranking/maiores-roe', '/setor', '/asset/PETR4', '/guias/melhores-fiis-2026', '/calculadora/juros-compostos', '/calculadoras']) {
    assert.deepEqual(await robotsDe(path), ['max-image-preview:large'], path)
  }
  // a regra que não pede nada (undefined) também é página indexável
  assert.deepEqual(await robotsDe('/dividendos/PETR4', { robots: robotsDeDividendos(true) }), ['max-image-preview:large'])
})

test('quem pede noindex continua com a regra que pediu, e só com ela', async () => {
  assert.deepEqual(await robotsDe('/simulacao', { noindex: true }), ['noindex, nofollow'])
  assert.deepEqual(await robotsDe('/busca', { robots: 'noindex, follow' }), ['noindex, follow'])
  assert.deepEqual(await robotsDe('/carteira', { robots: 'noindex, nofollow' }), ['noindex, nofollow'])
  assert.deepEqual(await robotsDe('/dividendos/XPTO3', { robots: robotsDeDividendos(false) }), ['noindex, follow'])
})

test('preço teto sai como estava: sem a meta nas indexáveis e com o noindex das outras', async () => {
  for (const path of ['/calculadora/preco-teto', '/calculadora/preco-teto/bazin', '/calculadora/preco-teto/PETR4', PRECO_TETO_FII_PATH, PLANILHA_PRECO_TETO_PATH]) {
    assert.deepEqual(await robotsDe(path), [], path)
    // o caminho que vale é o canônico que a página declara, não o endereço digitado
    assert.deepEqual(await robotsDe(path, {}, '/apelido'), [], path)
  }
  assert.deepEqual(await robotsDe('/ranking/maiores-roe', {}, '/calculadora/preco-teto/petr4'), ['max-image-preview:large'])
  assert.equal(robotsDePrecoTeto('PETR4'), undefined)
  assert.deepEqual(await robotsDe('/calculadora/preco-teto/HGLG11', { robots: robotsDePrecoTeto('HGLG11') }), ['noindex, follow'])
  // um caminho parecido não entra na exceção
  assert.deepEqual(await robotsDe('/glossario/preco-teto-bazin'), ['max-image-preview:large'])
})

test('a diretiva mora num lugar só', () => {
  const donos = readdirSync(new URL('app/', raiz), { recursive: true, encoding: 'utf8' })
    .filter(p => /\.(vue|ts)$/.test(p) && ler(`app/${p}`).includes('max-image-preview'))
  assert.deepEqual(donos, ['composables/usePageSeo.ts'])
})
