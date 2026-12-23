/**
 * O ano dos títulos das listas vivas (rankings, setores, ações baratas) sai de
 * uma função só, pela data de São Paulo. Relógio parado nas duas pontas da
 * virada: até 31/12 às 23h59 o HTML é o de sempre; à 0h01 de 1º de janeiro o
 * título já traz o ano novo, e o navegador repete o que o servidor escreveu.
 *
 * As páginas, o usePageSeo e o head (unhead) são os de verdade. Dublês só no
 * runtime do Nuxt (rota, estado, dados) e nos componentes filhos.
 */
import { after, before, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { createSSRApp, defineComponent, h, ref, toValue, type Ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useHead, useSeoMeta } from '@unhead/vue'
import { createHead, renderSSRHead } from '@unhead/vue/server'
import { globais, urlDe } from './montar-sfc.ts'
import { ACOES_BARATAS_PATH, acoesBaratasTitulo } from '../app/content/seo/acoes-baratas.ts'
import { RANKINGS } from '../app/content/rankings/registry.ts'
import { anoDaEdicao, textoDaEdicao } from '../app/utils/anoDaEdicao.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { SUFIXO_MARCA } from '../app/utils/serp.ts'
import { MARCA } from '../shared/utils/marca.ts'

const HOJE = '2026-12-23T12:00:00-03:00'
const ULTIMO_MINUTO = '2026-12-31T23:59:59-03:00'
const PRIMEIRO_MINUTO = '2027-01-01T00:01:00-03:00'
/** Em UTC, o fuso da Vercel, já é 1º de janeiro; em São Paulo ainda são 21h01 do dia 31. */
const PRIMEIRO_MINUTO_UTC = '2027-01-01T00:01:00Z'
const quando = (iso: string) => mock.timers.setTime(Date.parse(iso))

/** Os títulos no ar em 23/12/2026. */
const TITULOS: Record<string, string> = {
  '/rankings': 'Rankings da B3 2026: Top Ações, FIIs, BDRs e Tesouro',
  '/setor': 'Setores da B3 2026: Ações e Fundos por Setor da Bolsa',
  '/ranking/acoes-baratas': 'Ações Baratas 2026: Graham, Bazin e P/VP',
  '/ranking/redentia-score': 'Aportou Score 2026: Score 0-100 para Ações da B3',
  '/ranking/buy-and-hold': 'Melhores Ações Buy and Hold 2026 | Score 0-10',
  '/ranking/maiores-roe': 'Maiores ROEs da Bolsa Brasileira 2026',
  '/ranking/maiores-margem-liquida': 'Maiores Margens Líquidas da B3 2026',
  '/ranking/nunca-tiveram-prejuizo': 'Empresas que Nunca Tiveram Prejuízo na B3 2026',
  '/ranking/maiores-dividend-yield': 'Maiores Dividend Yields da Bolsa 2026',
  '/ranking/mais-baratas-graham': 'Ações Mais Baratas pela Fórmula de Graham 2026',
  '/ranking/mais-baratas-bazin': 'Ações Mais Baratas pela Fórmula de Bazin 2026',
  '/ranking/menores-pl': 'Menores P/Ls da Bolsa Brasileira 2026',
  '/ranking/maior-potencial-upside': 'Maior Potencial de Upside da Bolsa B3 2026',
  '/ranking/maiores-valor-mercado': 'Maiores Valor de Mercado da B3 2026',
  '/ranking/maiores-receitas': 'Maiores Receitas da Bolsa Brasileira 2026',
  '/ranking/maiores-lucros': 'Quem lucrou mais na B3 em 2026',
  '/ranking/maiores-caixa': 'Maiores Posições de Caixa da Bolsa B3 2026',
  '/ranking/crescimento-receita-5-anos': 'Maior Crescimento de Receita em 5 Anos na B3 2026',
  '/ranking/crescimento-lucro-5-anos': 'Maior Crescimento de Lucro em 5 Anos na B3 2026',
  '/ranking/maiores-altas-mes': 'Maiores Altas do Mês na Bolsa Brasileira 2026',
  '/ranking/maiores-baixas-mes': 'Ações que mais caíram no mês na B3',
  '/ranking/maiores-altas-12-meses': 'Maiores Altas em 12 Meses da Bolsa B3 2026',
  '/ranking/maiores-baixas-12-meses': 'Maiores Baixas em 12 Meses da Bolsa B3 2026',
  '/ranking/mais-aparece-noticias': 'Ações Mais Citadas em Notícias da B3 2026',
  '/ranking/tesouro-direto': 'Ranking do Tesouro Direto 2026: Melhores Taxas de Hoje',
}
/** Não viram: a primeira diz o ano do lucro, um fato; a segunda não tem ano. */
const FIXOS = new Set(['/ranking/maiores-lucros', '/ranking/maiores-baixas-mes'])
/**
 * "Melhores pagadoras em 2026", num texto de lista viva: o título viraria e o
 * texto não. "Desde 2026" (uma lei) e "em 2020" (uma conta de exemplo) são fatos.
 */
const EDICAO_A_MAO = /\bem 20(?:2[6-9]|[3-9]\d)\b/i
const em2027 = (endereco: string) => FIXOS.has(endereco) ? TITULOS[endereco]! : TITULOS[endereco]!.replace('2026', '2027')

// o guia de cada ranking entra por import.meta.glob, que só existe no Vite, e o
// catálogo dos guias da busca é um arquivo que o Nuxt gera no prepare
registerHooks({
  resolve(especificador, contexto, proximo) {
    if (!especificador.startsWith('#build/')) return proximo(especificador, contexto)
    return { url: new URL(`../.nuxt/${especificador.slice(7)}.ts`, import.meta.url).href, shortCircuit: true }
  },
  load(url, contexto, proximo) {
    const r = proximo(url, contexto)
    if (!decodeURIComponent(url).endsWith('/ranking/[slug].vue')) return r
    return { ...r, source: String(r.source).replace('import.meta.glob', 'globalThis.guiasDosRankings') }
  },
})

const ORIGEM = 'https://aportou.com.br'
const linhas = [{ ticker: 'PETR4', name: 'Petrobras', market_price: 40, price_date: '2026-12-22', change_percent: 1 }]
const Casca = defineComponent({
  inheritAttrs: false,
  setup: (_p, { slots }) => () => h('div', Object.values(slots).map(s => s?.({}))),
})
const todos = <T>(valor: T) => new Proxy({}, { get: () => valor }) as Record<string, T>

// carregados depois do montar-sfc, que resolve os imports sem extensão do Nuxt
const autoImportados = await Promise.all([
  'app/composables/usePageSeo.ts', 'app/composables/useAnoDaEdicao.ts',
  'app/utils/anoDaEdicao.ts', 'app/utils/rankings.ts', 'app/utils/podioRanking.ts',
].map(m => import(urlDe(m))))

function arquivoDe(endereco: string): string {
  if (endereco === '/rankings' || endereco === '/setor') return `app/pages${endereco}/index.vue`
  return endereco === ACOES_BARATAS_PATH ? 'app/pages/ranking/acoes-baratas.vue' : 'app/pages/ranking/[slug].vue'
}

/** O HTML da página. `payload` é o estado que o servidor manda junto e o navegador reaproveita. */
async function abrir(endereco: string, payload: Record<string, unknown> = {}) {
  const head = createHead()
  // o mesmo sufixo do app.vue
  head.push({ titleTemplate: (t?: string | null) => t ? `${t}${SUFIXO_MARCA}` : MARCA.titulo })
  const estado = new Map<string, Ref<unknown>>(Object.entries(payload).map(([k, v]) => [k, ref(v)]))
  globais(...autoImportados, {
    MARCA, toValue,
    guiasDosRankings: () => Object.fromEntries(Object.keys(RANKINGS).map(slug => [
      `../../content/rankings/copy/${slug}.ts`, () => import(urlDe(`app/content/rankings/copy/${slug}.ts`)),
    ])),
    useHead: (i: never) => useHead(i, { head }),
    useSeoMeta: (i: never) => useSeoMeta(i, { head }),
    useState: (chave: string, inicial: () => unknown) => {
      if (!estado.has(chave)) estado.set(chave, ref(inicial()))
      return estado.get(chave)
    },
    useRoute: () => ({ path: endereco, query: {}, params: { slug: endereco.split('/').at(-1) } }),
    useRouter: () => ({ replace: () => {} }),
    useSiteOrigin: () => ORIGEM,
    useRuntimeConfig: () => ({ public: { siteUrl: ORIGEM } }),
    useAsyncData: () => ({ data: ref(null), pending: ref(false), error: ref(null) }),
    useRanking: () => ({
      rows: ref(linhas), tesouroRows: ref([]), indice: ref('prefixado'), count: ref(1), columns: ref(['change']),
      pending: ref(false), unavailable: ref(false), activeType: ref('todos'), setType: () => {}, isTesouro: false,
    }),
    proverSobreDoContexto: () => {},
    rotuloCurto: (t: string) => t,
  })
  const app = createSSRApp((await import(urlDe(arquivoDe(endereco)))).default)
  // todo componente e toda diretiva da casa existem (os filhos não leem o ano)
  Object.assign(app._context, { components: todos(Casca), directives: todos({}) })
  const avisos: string[] = []
  app.config.warnHandler = m => { avisos.push(m) }
  const corpo = await renderToString(app)
  assert.deepEqual(avisos, [], endereco)
  const { headTags } = await renderSSRHead(head)
  const cabeca = headTags.replaceAll('&amp;', '&').replaceAll('&#x2F;', '/')
  return { corpo, cabeca, payload: Object.fromEntries([...estado].map(([k, r]) => [k, r.value])) }
}

/** Os títulos que saem no HTML: o da aba (e da busca do Google) e os da prévia do link. */
function titulosDe(cabeca: string) {
  const meta = (nome: string) => new RegExp(`<meta (?:property|name)="${nome}" content="([^"]*)">`).exec(cabeca)?.[1]
  return { aba: /<title>([^<]*)<\/title>/.exec(cabeca)?.[1], og: meta('og:title'), twitter: meta('twitter:title') }
}
const esperados = (titulo: string) => ({ aba: titulo + SUFIXO_MARCA, og: titulo, twitter: titulo })

const fusoDaMaquina = process.env.TZ
before(() => mock.timers.enable({ apis: ['Date'], now: Date.parse(HOJE) }))
after(() => {
  mock.timers.reset()
  if (fusoDaMaquina === undefined) delete process.env.TZ
  else process.env.TZ = fusoDaMaquina
})

test('o ano vira à meia-noite de São Paulo, com o servidor em qualquer fuso', () => {
  for (const fuso of ['UTC', 'America/Sao_Paulo', 'Asia/Tokyo']) {
    process.env.TZ = fuso
    // o fuso trocou de verdade: o ano do relógio da máquina erraria aqui em UTC e em Tóquio
    quando(PRIMEIRO_MINUTO_UTC)
    assert.equal(new Date().getFullYear(), fuso === 'America/Sao_Paulo' ? 2026 : 2027)

    for (const [instante, ano] of [
      [HOJE, 2026],
      ['2026-12-31T23:59:00-03:00', 2026],
      [ULTIMO_MINUTO, 2026],
      ['2027-01-01T00:00:00-03:00', 2027],
      [PRIMEIRO_MINUTO, 2027],
      ['2026-12-31T23:59:00Z', 2026],
      [PRIMEIRO_MINUTO_UTC, 2026],
      ['2027-01-01T02:59:00Z', 2026],
      ['2027-01-01T03:01:00Z', 2027],
      // o Réveillon seguinte, sem ninguém mexer no código
      ['2027-12-31T23:59:00-03:00', 2027],
      ['2028-01-01T00:01:00-03:00', 2028],
    ] as const) {
      quando(instante)
      assert.equal(anoDaEdicao(), ano, `${instante} com o servidor em ${fuso}`)
    }
  }
})

test('a lista cobre todos os rankings, e só fica sem virar o que está escrito como fixo', () => {
  assert.deepEqual(
    Object.keys(TITULOS).filter(e => e.startsWith('/ranking/') && e !== ACOES_BARATAS_PATH).sort(),
    Object.keys(RANKINGS).map(slug => `/ranking/${slug}`).sort(),
  )
  for (const m of Object.values(RANKINGS)) {
    const fixo = FIXOS.has(`/ranking/${m.slug}`)
    assert.equal(textoDaEdicao(m.metaTitle, 2031).includes('2031'), !fixo, m.slug)
    // ano escrito à mão num título que deveria virar envelhece calado
    if (!fixo) assert.doesNotMatch(textoDaEdicao(m.metaTitle, 2031), /20(?!31)\d\d/, m.slug)
    assert.doesNotMatch(textoDaEdicao(m.h1, 2031), /20(?!31)\d\d/, m.slug)
  }
  assert.equal(acoesBaratasTitulo(2031), 'Ações Baratas 2031: Graham, Bazin e P/VP')
})

for (const endereco of Object.keys(TITULOS)) {
  test(`${endereco}: igual até 31/12 às 23h59, ano novo à 0h01`, async () => {
    for (const fuso of ['UTC', 'America/Sao_Paulo']) {
      process.env.TZ = fuso
      quando(HOJE)
      const hoje = await abrir(endereco)
      assert.deepEqual(titulosDe(hoje.cabeca), esperados(TITULOS[endereco]!), fuso)

      for (const instante of [PRIMEIRO_MINUTO_UTC, ULTIMO_MINUTO]) {
        quando(instante)
        const antes = await abrir(endereco)
        assert.equal(antes.cabeca, hoje.cabeca, `${fuso}: o head mudou antes da virada (${instante})`)
        assert.equal(antes.corpo, hoje.corpo, `${fuso}: o corpo mudou antes da virada (${instante})`)
      }

      quando(PRIMEIRO_MINUTO)
      const depois = await abrir(endereco)
      assert.deepEqual(titulosDe(depois.cabeca), esperados(em2027(endereco)), fuso)
      // só o título muda: o resto do head e o corpo inteiro são os mesmos
      assert.equal(depois.cabeca, hoje.cabeca.replaceAll(TITULOS[endereco]!, em2027(endereco)), fuso)
      assert.equal(depois.corpo, hoje.corpo, fuso)
      // e o corpo não fica com a edição velha embaixo do título novo
      if (!FIXOS.has(endereco)) assert.doesNotMatch(depois.corpo, EDICAO_A_MAO, fuso)
    }
  })
}

test('nenhum guia traz a edição escrita à mão, nem nas perguntas', async () => {
  for (const slug of Object.keys(RANKINGS)) {
    const { default: guia } = await import(urlDe(`app/content/rankings/copy/${slug}.ts`))
    assert.doesNotMatch(JSON.stringify(guia), EDICAO_A_MAO, slug)
  }
})

test('HTML gerado às 23h59 e aberto depois da meia-noite: o navegador mantém o ano do servidor', async () => {
  for (const endereco of ['/rankings', '/setor', ACOES_BARATAS_PATH, '/ranking/maiores-roe']) {
    quando(ULTIMO_MINUTO)
    const servidor = await abrir(endereco)
    quando(PRIMEIRO_MINUTO)
    const navegador = await abrir(endereco, servidor.payload)
    assert.equal(navegador.cabeca, servidor.cabeca, endereco)
    assert.equal(navegador.corpo, servidor.corpo, endereco)
  }
})

test('a busca do site acha as listas do mês pelo ano da edição, sem mostrar o ano', () => {
  const achadas = (q: string, ano: number) => paginasQueCasam(q, indiceDePaginas(ano)).map(p => p.href)
  assert.deepEqual(achadas('maiores altas 2026', 2026), ['/ranking/maiores-altas-mes'])
  assert.deepEqual(achadas('maiores baixas 2027', 2027), ['/ranking/maiores-baixas-mes'])
  assert.deepEqual(achadas('maiores altas 2026', 2027), [])
  for (const p of indiceDePaginas(2027)) assert.doesNotMatch(`${p.titulo} ${p.sub} ${p.kw ?? ''}`, /2026|=>|\$\{/, p.href)
})

test('a caixa de busca vira junto com o título', async () => {
  globais(...autoImportados, ...await Promise.all([
    'app/utils/buscaRanking.ts', 'app/utils/format.ts', 'app/utils/nomeB3.ts', 'app/composables/useTesouro.ts',
  ].map(m => import(urlDe(m)))), {
    useAuthState: () => ({ isAuthenticated: ref(false) }),
    useState: (_chave: string, inicial: () => unknown) => ref(inicial()),
  })
  const { useBuscaIndex } = await import(urlDe('app/composables/useBuscaIndex.ts'))
  const achadas = (q: string, instante: string) => {
    quando(instante)
    const { grupos } = useBuscaIndex().search(q, 'todos')
    return grupos.flatMap((g: { itens: { href: string }[] }) => g.itens.map(i => i.href))
  }
  assert.deepEqual(achadas('maiores altas 2026', ULTIMO_MINUTO), ['/ranking/maiores-altas-mes'])
  assert.deepEqual(achadas('maiores altas 2027', PRIMEIRO_MINUTO), ['/ranking/maiores-altas-mes'])
  assert.deepEqual(achadas('maiores altas 2026', PRIMEIRO_MINUTO), [])
})
