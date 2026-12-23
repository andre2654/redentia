/**
 * /estudos e os caminhos até as páginas novas. Estudo na lista sem página, sem
 * data ou sem fonte é um link quebrado para quem ia citar, e página nova sem
 * link de dentro do site ninguém acha.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { globais, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import { ESTUDOS, ESTUDOS_DESCRIPTION, ESTUDOS_PATH, ESTUDOS_TITLE, achadoNaTela, dataDoDado } from '../app/content/estudos/index.ts'
import { ESTUDO_LINKS, ESTUDO_PATH } from '../app/content/estudos/imposto-dividendos-2026.ts'
import { PLANILHA_PRECO_TETO_PATH } from '../app/content/seo/planilha-preco-teto.ts'
import { PRECO_TETO_FII_PATH } from '../app/content/seo/preco-teto-fii.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { spISODate } from '../app/utils/format.ts'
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

const paginaDe = (path: string) => [`app/pages${path}.vue`, `app/pages${path}/index.vue`].find((p) => existsSync(new URL(p, raiz)))
const temPagina = (path: string) => !!paginaDe(path)

/** 'AAAA-MM-DD' ou 'AAAA-MM' de um dia (ou mês) que existe no calendário e já chegou. */
function dataQueJaChegou(iso: string): boolean {
  const [, ano, mes, dia = '01'] = /^(20\d\d)-(\d\d)(?:-(\d\d))?$/.exec(iso) ?? []
  const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)))
  return d.getUTCMonth() + 1 === Number(mes) && d.getUTCDate() === Number(dia) && iso <= spISODate()
}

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
    assert.ok(dataQueJaChegou(e.dadoAte), `${e.path}: data do dado ${e.dadoAte}`)
  }
  // do mais novo para o mais antigo: o estudo do imposto foi o primeiro
  assert.equal(ESTUDOS.at(-1)!.path, ESTUDO_PATH)
  for (const iso of ['2026-02-31', '2026-13', '2026-00', '22/12/2026', '', `${Number(spISODate().slice(0, 4)) + 1}-01-01`]) assert.equal(dataQueJaChegou(iso), false, iso)
  assert.equal(dataDoDado('2026-12-22'), '22/12/2026')
  assert.equal(dataDoDado('2026-11'), 'novembro de 2026')
})

test('o achado diz de quem é a conta: a frase vai ser citada sozinha', () => {
  const achado = (path: string) => ESTUDOS.find((e) => e.path === path)!.achado
  // mais de um terço só entre quem já investiu; entre todos os que se cadastraram no Tesouro em 2026 são 17,7%
  assert.match(achado(CIDADES), /^Mais de um(?: terço|a? em cada três)\b.*\b2026\b.*\bjá investi(?:u|ram)\b.* de 16 a 19 anos$/)
  // o estudo mede a retenção do mês; a tributação mínima anual, da mesma lei, olha a renda toda e ficou de fora
  assert.match(achado(ESTUDO_PATH), /^A retenção de 10% sobre dividendos /)
  // a carteira do índice muda no começo de janeiro: a lista tem data
  assert.match(achado(BOLSA), /76 ações que estavam no Ibovespa em \d\d\/\d\d\/\d{4} /)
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
    assert.ok(html.includes(achadoNaTela(e.achado)), e.achado)
    assert.ok(html.includes(e.fonte) && html.includes(`Dados até ${dataDoDado(e.dadoAte)}`), e.path)
  }
  // número e faixa de idade não se partem no fim da linha do celular
  assert.match(html, /R\$\u00a0[\d.,]+\u00a0milhões/)
  assert.match(html, /16\u00a0a\u00a019\u00a0anos/)
  assert.match(html, /levantamento da Aportou, com a fonte do dado e o link da página/)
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
})

test('cada página vizinha leva à página nova do mesmo assunto', () => {
  // um a um: tirar um destes ainda deixaria dois links para o endereço
  const caminhos = {
    'app/pages/tesouro/index.vue': CIDADES,
    'app/pages/rankings/index.vue': BOLSA,
    'app/pages/acoes-que-pagam-dividendos.vue': BOLSA,
    'app/pages/dividendos/agenda/index.vue': '/dividendos/hoje',
    'app/pages/noticias.vue': '/hoje',
    'app/pages/calculadora/imposto-renda.vue': '/imposto-de-renda',
  }
  for (const [arquivo, destino] of Object.entries(caminhos)) assert.ok(quemLeva(destino).includes(arquivo), `${arquivo} não leva a ${destino}`)
  // em /rankings o link obedece ao filtro da página, como os vizinhos dele
  assert.match(ler('app/pages/rankings/index.vue'), /\n    bolsa: acoes && inclui\('/)
  // do estudo se volta para a lista: no fim da página e na trilha que o Google lê
  assert.ok(ESTUDO_LINKS.some((l) => l.to === ESTUDOS_PATH))
  for (const e of ESTUDOS) {
    const pagina = paginaDe(e.path)
    if (pagina) assert.match(ler(pagina), /\{ name: 'Estudos', path: (?:'\/estudos'|ESTUDOS_PATH) \}/, `${pagina}: a trilha não passa por ${ESTUDOS_PATH}`)
  }
})

/** O mapa do rodapé antes dos links de 23/12/2026: 25 links. */
const RODAPE_DE_ANTES = [
  'Produto: Mercado /, Rankings /rankings, Teses /teses, Aportou MCP /mcp',
  'Calculadoras: Preço teto /calculadora/preco-teto, Simulador de ações e dividendos /calculadora/acoes, Dividend yield /calculadora/dividend-yield, Juros compostos /calculadora/juros-compostos, Imposto de renda /calculadora/imposto-renda',
  'Conteúdo: Notícias /noticias, Guias /guias, Glossário /glossario, Tesouro Direto /tesouro',
  'Bolsa: Fundos imobiliários /fiis, Rankings de FIIs /rankings/fiis, Small caps /rankings/small-caps, Ações que pagam dividendos /acoes-que-pagam-dividendos, Setores da B3 /setor',
  'Empresa: Sobre /institucional/about, Como funciona /institucional/how-works, Metodologia /metodologia, Contato /institucional/contact',
  'Legal: Privacidade /institucional/privacy, Cookies /institucional/cookies, Termos de Uso /institucional/terms',
]

test('as páginas de preço teto não mudam até 25/01/2027: nenhum caminho novo, nem pelo rodapé', async () => {
  const novos = ['/hoje', ESTUDOS_PATH, '/dividendos/hoje', '/imposto-de-renda', '/excluir-conta']
  for (const path of [BOLSA, CIDADES, ...novos])
    for (const arquivo of quemLeva(path)) assert.doesNotMatch(arquivo, /preco-?teto/i, path)

  const rota = reactive({ path: '/' })
  const isAuthenticated = ref(false)
  globais({ useRuntimeConfig: () => ({ public: {} }), useAuthState: () => ({ isAuthenticated }), useRoute: () => rota })
  const NuFooter = (await import(urlDe('app/components/nu/NuFooter.vue'))).default
  let mapa: string[] = []
  const NuFooterAportou = defineComponent({ props: ['colunas', 'assinatura'], setup: (p) => () => {
    mapa = p.colunas.map((c: { title: string; links: { label: string; to: string }[] }) => `${c.title}: ${c.links.map((l) => `${l.label} ${l.to}`).join(', ')}`)
    return h('footer')
  } })
  const mapaEm = async (path: string) => { rota.path = path; await renderizar(NuFooter, {}, { NuFooterAportou }); return mapa }

  const congeladas = ['/calculadora/preco-teto', '/calculadora/preco-teto/PETR4', '/calculadora/preco-teto/bazin', PRECO_TETO_FII_PATH, PLANILHA_PRECO_TETO_PATH]
  for (const path of congeladas) assert.deepEqual(await mapaEm(path), RODAPE_DE_ANTES, path)
  for (const path of ['/', '/calculadora/acoes', '/calculadora/imposto-renda', '/guias/como-calcular-preco-teto'])
    for (const novo of novos) assert.ok((await mapaEm(path)).some((c) => c.split(', ').some((l) => l.endsWith(` ${novo}`))), `${path} sem ${novo}`)

  isAuthenticated.value = true
  assert.deepEqual(await mapaEm(congeladas[0]!), ['Produto: Início /, Carteira /carteira, Rankings /rankings, Teses /teses, Aportou MCP /mcp', ...RODAPE_DE_ANTES.slice(1)])
  isAuthenticated.value = false

  // o rodapé é do layout e não remonta: quem chega de outra página também encontra o mapa de antes
  rota.path = '/'
  const tela = await montarNoCliente(NuFooter, { NuFooterAportou })
  assert.equal(tela.erro(), null)
  assert.notDeepEqual(mapa, RODAPE_DE_ANTES)
  rota.path = congeladas[1]!
  await nextTick()
  assert.deepEqual(mapa, RODAPE_DE_ANTES)
  tela.desmontar()
})

test('no celular, "Excluir a conta" não abre uma linha a mais no rodapé', () => {
  // as políticas e o link dos escritórios passam a dividir as linhas, e só onde o link existe
  const css = ler('app/components/nu/NuFooterAportou.vue')
  assert.match(css, /@media \(max-width: 600px\) \{\s*\.nfa__servicos:has\(a\[href="\/excluir-conta"\]\) \{[^}]*gap: 0 16px;[^}]*\}\s*\.nfa__servicos:has\(a\[href="\/excluir-conta"\]\) nav \{ display: contents; \}/)
})

test('a página do ativo leva ao imposto de renda só de quem tem a página', () => {
  const ativo = ler('app/pages/asset/[ticker].vue')
  assert.match(ativo, /tickerNaListaImpostoRenda\(ticker\) \? \[\{ href: `\/imposto-de-renda\/\$\{ticker\}`/)
  assert.match(ativo, /relacionadosComProventos\(\s*\[[^\n]*\.\.\.irDoPapel\b/, 'o link não entra na lista da página')
  assert.equal(tickerNaListaImpostoRenda('ITSA4'), true)
  assert.equal(tickerNaListaImpostoRenda('BOVA11'), false)
})
