/**
 * /estudos e os caminhos até as páginas novas. Estudo na lista sem página, sem
 * data ou sem fonte é um link quebrado para quem ia citar, e página nova sem
 * link de dentro do site ninguém acha.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { defineComponent, h } from 'vue'
import { globais, renderizar, urlDe } from './montar-sfc.ts'
import { ESTUDOS, ESTUDOS_DESCRIPTION, ESTUDOS_PATH, ESTUDOS_TITLE, dataDoDado } from '../app/content/estudos/index.ts'
import { ESTUDO_LINKS } from '../app/content/estudos/imposto-dividendos-2026.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { tickerNaListaImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'
import { EMAIL_SUPORTE } from '../app/utils/json-ld.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const raiz = new URL('../', import.meta.url)
const ler = (p: string) => readFileSync(new URL(p, raiz), 'utf8')

const CIDADES = '/estudos/quem-entrou-no-tesouro-direto-por-cidade-2026'
const BOLSA = '/estudos/bolsa-2026'

/**
 * Páginas de outros ramos que este já liga: nascem na mesma publicação. Cada
 * endereço sai daqui quando a página entra, e no ar a lista tem de estar vazia:
 * o que sobrar é um link para uma página que não existe.
 */
const NASCEM_NA_MESMA_PUBLICACAO: string[] = [BOLSA, CIDADES, '/hoje', '/dividendos/hoje', '/imposto-de-renda', '/excluir-conta']

const temPagina = (path: string) => [`app/pages${path}.vue`, `app/pages${path}/index.vue`].some((p) => existsSync(new URL(p, raiz)))

const TELAS = (readdirSync(new URL('app/', raiz), { recursive: true }) as string[])
  .filter((f) => /\.(vue|ts)$/.test(f))
  .map((f) => ({ arquivo: `app/${f}`, fonte: ler(`app/${f}`) }))

/** Os arquivos com um link para o endereço. A busca não conta: quem digita o nome já sabe da página. */
function quemLeva(path: string): string[] {
  const link = new RegExp(`\\b(?:to|href)\\s*[:=]\\s*["'\`]${path}["'\`]`)
  const naLista = ESTUDOS.some((e) => e.path === path)
  return TELAS
    .filter((t) => t.arquivo !== 'app/utils/buscaPaginas.ts')
    .filter((t) => link.test(t.fonte) || (naLista && t.arquivo === 'app/pages/estudos/index.vue'))
    .map((t) => t.arquivo)
}

test('todo estudo da lista tem página, achado, data do dado e fonte', () => {
  assert.ok(ESTUDOS.length >= 3)
  assert.equal(new Set(ESTUDOS.map((e) => e.path)).size, ESTUDOS.length)
  for (const e of ESTUDOS) {
    assert.match(e.path, /^\/estudos\/[a-z0-9-]+$/)
    assert.ok(temPagina(e.path) || NASCEM_NA_MESMA_PUBLICACAO.includes(e.path), `${e.path}: sem página`)
    assert.ok(e.achado.length >= 30 && e.achado.length <= 130, `${e.path}: ${e.achado.length} letras no achado`)
    assert.match(e.achado, /\d/, `${e.path}: achado sem número`)
    // "Quantas das…" segura o lugar até a página chegar: com ela no ar, a frase diz o número
    if (temPagina(e.path)) assert.doesNotMatch(e.achado, /^Quant[ao]s\b/, `${e.path}: falta o número do achado`)
    assert.doesNotMatch(e.achado, /—|\.$/)
    assert.ok(e.fonte.trim(), `${e.path}: sem fonte`)
    assert.match(e.dadoAte, /^20\d\d-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/, `${e.path}: data do dado`)
    assert.doesNotMatch(dataDoDado(e.dadoAte), /undefined|NaN/)
  }
  assert.equal(dataDoDado('2026-12-22'), '22/12/2026')
  assert.equal(dataDoDado('2026-11'), 'novembro de 2026')
})

test('a lista do que nasce na mesma publicação só tem página que ainda não existe', () => {
  for (const path of NASCEM_NA_MESMA_PUBLICACAO) assert.ok(!temPagina(path), `${path} já existe: tire da lista`)
})

test('/estudos sai pronta do servidor: achado, fonte, data, link e contato', async () => {
  let seo: Record<string, unknown> = {}
  globais({ usePageSeo: (o: Record<string, unknown>) => { seo = o }, useSiteOrigin: () => 'https://aportou.com.br', EMAIL_SUPORTE })
  const Pagina = (await import(urlDe('app/pages/estudos/index.vue'))).default
  const casca = defineComponent({ setup: (_p, { slots }) => () => h('div', [slots.title?.(), slots.default?.()]) })
  const NuxtLink = defineComponent({ props: ['to'], setup: (p, { slots }) => () => h('a', { href: p.to }, slots.default?.()) })
  const html = await renderizar(Pagina, {}, { NuPageHero: casca, CalcSplit: casca, HomeNovaSeta: casca, NuxtLink })
  for (const e of ESTUDOS) {
    assert.ok(html.includes(`href="${e.path}"`), e.path)
    assert.ok(html.includes(e.achado), e.achado)
    assert.ok(html.includes(e.fonte) && html.includes(`Dados até ${dataDoDado(e.dadoAte)}`), e.path)
  }
  assert.ok(html.includes(`href="mailto:${EMAIL_SUPORTE}"`))
  assert.doesNotMatch(html, /<form|<input|em breve|—/i)
  assert.equal(seo.path, ESTUDOS_PATH)
  const [lista] = seo.structuredData as { itemListElement: { position: number; url: string }[] }[]
  assert.deepEqual(lista!.itemListElement.map((i) => i.url), ESTUDOS.map((e) => `https://aportou.com.br${e.path}`))
})

test('/estudos está no sitemap, no llms.txt, na busca e no cache público', () => {
  assert.ok(ESTUDOS_TITLE.length + SUFIXO_MARCA.length <= TETO_TITULO, String(ESTUDOS_TITLE.length))
  assert.ok(ESTUDOS_DESCRIPTION.length >= 120 && ESTUDOS_DESCRIPTION.length <= TETO_DESCRICAO, String(ESTUDOS_DESCRIPTION.length))
  assert.match(ler('server/utils/site-pages.ts'), /path: ESTUDOS_PATH, title: ESTUDOS_TITLE, description: ESTUDOS_DESCRIPTION/)
  assert.match(ler('server/routes/llms.txt.ts'), /\]\(\$\{o\}\/estudos\)/)
  assert.match(ler('server/middleware/cache-sessao.ts'), /'\/estudos': HORA/)
  for (const q of ['estudos', 'estudo', 'pesquisa', 'imprensa']) assert.equal(paginasQueCasam(q, indiceDePaginas())[0]?.href, ESTUDOS_PATH, q)
})

test('toda página nova recebe pelo menos dois links de dentro do site', () => {
  for (const path of [ESTUDOS_PATH, BOLSA, CIDADES, '/hoje', '/dividendos/hoje', '/imposto-de-renda', '/excluir-conta']) {
    const quem = quemLeva(path)
    // o segundo link de /excluir-conta, na política de privacidade, vem com a própria página
    const minimo = path === '/excluir-conta' && NASCEM_NA_MESMA_PUBLICACAO.includes(path) ? 1 : 2
    assert.ok(quem.length >= minimo, `${path}: ${quem.join(', ') || 'nenhum'}`)
  }
  assert.ok(ESTUDO_LINKS.some((l) => l.to === ESTUDOS_PATH))
})

test('nenhum caminho novo passa pelas páginas de preço teto', () => {
  for (const path of [ESTUDOS_PATH, BOLSA, CIDADES, '/hoje', '/dividendos/hoje', '/imposto-de-renda', '/excluir-conta'])
    for (const arquivo of quemLeva(path)) assert.doesNotMatch(arquivo, /preco-?teto/i, path)
})

test('a página do ativo leva ao imposto de renda só de quem tem a página', () => {
  const ativo = ler('app/pages/asset/[ticker].vue')
  assert.match(ativo, /tickerNaListaImpostoRenda\(ticker\) \? \[\{ href: `\/imposto-de-renda\/\$\{ticker\}`/)
  assert.equal(tickerNaListaImpostoRenda('ITSA4'), true)
  assert.equal(tickerNaListaImpostoRenda('BOVA11'), false)
})
