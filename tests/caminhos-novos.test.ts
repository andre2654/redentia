/**
 * Os caminhos até as páginas novas de 23/12/2026 (/hoje, /imposto-de-renda e
 * /excluir-conta). Página nova sem link de dentro do site ninguém acha, e link
 * para página que não existe é porta fechada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { globais, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import { PLANILHA_PRECO_TETO_PATH } from '../app/content/seo/planilha-preco-teto.ts'
import { PRECO_TETO_FII_PATH } from '../app/content/seo/preco-teto-fii.ts'
import { tickerNaListaImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'

const raiz = new URL('../', import.meta.url)
const ler = (p: string) => readFileSync(new URL(p, raiz), 'utf8')
const NOVOS = ['/hoje', '/imposto-de-renda', '/excluir-conta']

const temPagina = (path: string) => [`app/pages${path}.vue`, `app/pages${path}/index.vue`].some((p) => existsSync(new URL(p, raiz)))

const TELAS = (readdirSync(new URL('app/', raiz), { recursive: true }) as string[])
  .filter((f) => /\.(vue|ts)$/.test(f))
  .map((f) => ({ arquivo: `app/${f}`, fonte: ler(`app/${f}`) }))

/** Os arquivos com um link para o endereço. A busca não conta: quem digita o nome já sabe da página. */
function quemLeva(path: string): string[] {
  const link = new RegExp(`\\b(?:to|href)\\s*[:=]\\s*["'\`]${path}["'\`]`)
  return TELAS.filter((t) => t.arquivo !== 'app/utils/buscaPaginas.ts' && link.test(t.fonte)).map((t) => t.arquivo)
}

test('página nova existe e recebe link de dentro do site', () => {
  for (const path of NOVOS) {
    assert.ok(temPagina(path), path)
    const quem = quemLeva(path)
    // a /conta leva a /excluir-conta por uma âncora, que esta conta não vê
    assert.ok(quem.length >= (path === '/excluir-conta' ? 1 : 2), `${path}: ${quem.join(', ') || 'nenhum'}`)
  }
  assert.ok(quemLeva('/hoje').includes('app/pages/noticias.vue'))
  assert.ok(quemLeva('/imposto-de-renda').includes('app/pages/calculadora/imposto-renda.vue'))
})

test('nada leva às páginas que ainda não subiram', () => {
  // quando uma delas entrar, a linha dela sai daqui
  for (const path of ['/estudos', '/estudos/bolsa-2026', '/estudos/quem-entrou-no-tesouro-direto-por-cidade-2026', '/dividendos/hoje']) {
    assert.equal(temPagina(path), false, `${path} já existe: tire da lista`)
    assert.deepEqual(quemLeva(path), [], path)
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
  for (const path of NOVOS)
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
    for (const novo of NOVOS) assert.ok((await mapaEm(path)).some((c) => c.split(', ').some((l) => l.endsWith(` ${novo}`))), `${path} sem ${novo}`)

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
