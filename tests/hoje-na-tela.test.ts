/**
 * /hoje de ponta a ponta no `node --test`: a rota de verdade
 * (server/api/hoje.get.ts) com cada fonte fora do ar, e a página de verdade
 * montada no servidor (o que se lê sem JavaScript) e no navegador (a aba que
 * fica aberta). Dublês: o backend e a B3 por caminho, e o runtime do Nitro e do Nuxt.
 *
 * As frases e as contas, caso a caso, estão em tests/pagina-do-dia.test.ts.
 */
import { after, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getQuery, withQuery } from 'ufo'
import { defineComponent, h, ref, resolveComponent } from 'vue'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import { defineCachedFunction, limpar, opcoesPorNome } from './cache-nitro-dubles.ts'
import type { PaginaDoDia } from '../app/utils/paginaDoDia.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/* ————— o backend de cada caso: null é a fonte fora do ar ————— */

/** O número da API, com a hora em que ela leu. */
const ibov = (value: number, change_pct: number, dia: string, as_of: string) => ({ as_of, indices_br: { IBOV: { value, change_pct, as_of_date: dia } } })
/** A série da B3: um ponto por minuto, cada um com a sua hora. */
const serie = (date: string, ...pontos: [string, number, number][]) => ({ TradgFlr: { date, scty: { lstQtn: pontos.map(([dtTm, closPric, prcFlcn]) => ({ dtTm, closPric, prcFlcn })) } } })
const FECHOU_23 = {
  b3: serie('2026-12-23', ['17:59:31', 165990.4, 0.0276], ['18:19:01', 166100.2, 0.0936]),
  indice: ibov(165990.4, 0.03, '2026-12-23', '2026-12-23T17:45:00-03:00'),
}
const textoDe = (date: string) => ({
  data: {
    headline: 'O juro futuro caiu e a bolsa não acompanhou.', date,
    sections: { placar: { blurb: 'Foram 64 quedas e 12 altas.' }, puxou: { title: 'Petróleo.', blurb: 'Prio subiu 1,61%.' }, leitura: { blurb: 'A bolsa quer ver a conta.' } },
  },
})
const paga = (ticker: string, payment_date: string, resto: Record<string, string> = {}) => ({ ticker, type: 'STOCK', label: 'Dividendo', rate: '0.5', payment_date, last_date_prior: '2026-12-10', name: ticker, ...resto })
const PETR4_HOJE = paga('PETR4', '2026-12-23', { label: 'JCP', name: 'PETROBRAS   PN  EJ  N2' })
const APPLE_HOJE = paga('AAPL34', '2026-12-23', { type: 'BDR' })
const ITUB4_NO_DIA_28 = paga('ITUB4', '2026-12-28', { name: 'ITAUUNIBANCOPN  EJ  N1' })
const agenda = (itens: ReturnType<typeof paga>[]) => {
  const dias = [...new Set(itens.map((i) => i.payment_date))].sort()
  return { total: itens.length, data: dias.map((date) => ({ date, count: itens.filter((i) => i.payment_date === date).length, items: itens.filter((i) => i.payment_date === date) })) }
}
interface Fontes { b3: object | string | null; indice: object | string | null; texto: object | string | null; futuros: object | null; recentes: object | null; rota: boolean }
const NORMAL: Fontes = {
  b3: serie('2026-12-23', ['14:38:31', 165301.7, -0.3876], ['14:39:01', 165247.31, -0.4204]),
  indice: ibov(165012.6, -0.56, '2026-12-23', '2026-12-23T14:05:10-03:00'),
  texto: textoDe('2026-12-22'),
  futuros: agenda([PETR4_HOJE, APPLE_HOJE, ITUB4_NO_DIA_28]),
  recentes: agenda([]),
  rota: true,
}
/** O Ibovespa só some com as duas fontes dele fora do ar. */
const SEM_IBOV = { b3: null, indice: null }
let fontes = NORMAL
let pedidos: string[] = []
let pedidoDaB3: { headers?: Record<string, string>; timeout?: number; retry?: number } | undefined

const SERIE = 'https://cotacao.b3.com.br/mds/api/v1/DailyFluctuationHistory/IBOV'
const backend = async (caminho: string, opcoes?: typeof pedidoDaB3) => {
  pedidos.push(caminho)
  if (caminho === SERIE) pedidoDaB3 = opcoes
  const r = caminho === SERIE ? fontes.b3 : caminho.startsWith('/market/snapshot') ? fontes.indice
    : caminho.startsWith('/briefing/today') ? fontes.texto
      : caminho.startsWith('/dividends/upcoming') ? fontes.futuros
        : caminho.startsWith('/dividends/recent') ? fontes.recentes
          : assert.fail(`caminho inesperado: ${caminho}`)
  if (r === null) throw Object.assign(new Error('503'), { statusCode: 503 })
  return r
}

/* ————— o runtime ————— */

type Evento = { cabecalhos: Record<string, string> }
let rota!: (e: Evento) => Promise<PaginaDoDia>
let seo: { path?: string; noindex?: boolean; dateModified?: () => string | undefined } = {}
globais({
  defineEventHandler: (f: unknown) => f,
  defineCachedFunction,
  setHeader: (e: Evento, k: string, v: string) => { e.cabecalhos[k] = v },
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }),
  resolveComponent,
  usePageSeo: (o: typeof seo) => { seo = o },
  useState: (_k: string, inicio: () => unknown) => ref(inicio()),
  $fetch: async (url: string, opcoes?: typeof pedidoDaB3) => {
    if (url !== '/api/hoje') return backend(url.replace('http://api.teste/api', ''), opcoes)
    if (!fontes.rota) throw Object.assign(new Error('504'), { statusCode: 504 })
    return structuredClone(await rota({ cabecalhos: {} }))
  },
})
rota = (await import('../server/api/hoje.get.ts')).default as never
const { limparCacheAgenda } = await import('../app/utils/agendaDividendos.ts')
const { cacheControlDaRequisicao } = await import('../server/middleware/cache-sessao.ts')
const { destinoSemBarra } = await import('../server/utils/sem-barra.ts')
const { ANOS_COM_CALENDARIO } = await import('../app/utils/pregao.ts')

const doArquivo = async (p: string) => (await import(urlDe(p))).default
const componentes = {
  NuPageHero: await doArquivo('app/components/nu/NuPageHero.vue'),
  NuLinkSeta: await doArquivo('app/components/nu/NuLinkSeta.vue'),
  HojePagamentos: await doArquivo('app/components/hoje/HojePagamentos.vue'),
  NuEyebrow: defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) }),
  NuAssetLogo: defineComponent({ inheritAttrs: false, setup: () => () => null }),
  NuxtLink: defineComponent({ props: ['to'], setup: (p, { slots }) => () => h('a', { href: p.to }, slots.default?.()) }),
  MercadoFecho: defineComponent({ props: ['primary', 'integrado'], setup: (p) => () => h('button', { 'data-gesto': p.primary.gesto, 'data-conta': p.primary.comConta }, p.primary.label) }),
}
const Pagina = await doArquivo('app/pages/hoje.vue')

/** Um instante de São Paulo com as fontes daquele caso, e a memória do processo vazia. */
function em(quando: string, mudar: Partial<Fontes> = {}, apis: ('Date' | 'setInterval')[] = ['Date']) {
  mock.timers.reset()
  mock.timers.enable({ apis, now: Date.parse(`${quando}:00-03:00`) })
  limpar()
  limparCacheAgenda()
  fontes = { ...NORMAL, ...mudar }
  pedidos = []
}
after(() => mock.timers.reset())

async function api() {
  const e: Evento = { cabecalhos: {} }
  const corpo = await rota(e)
  return { corpo, cc: e.cabecalhos['cache-control'] }
}

const textoDoHtml = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('\u00a0', ' ').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim()

/** O que chega sem JavaScript: o HTML do servidor, o texto dele e o cache da resposta. */
async function noServidor() {
  ladoDoNuxt('server')
  const cc = ref(cacheControlDaRequisicao('/hoje', {}))
  globais({
    useResponseHeader: () => cc,
    // o que o Nuxt faz: a leitura que falha vira data vazia, sem derrubar a página
    useAsyncData: async (_k: string, fn: () => Promise<unknown>) => ({ data: ref(await fn().catch(() => null)) }),
  })
  try {
    const html = (await renderizar(Pagina, {}, componentes)).replace(/<!--[\s\S]*?-->/g, '')
    const texto = textoDoHtml(html)
    assert.doesNotMatch(texto, /undefined|null|NaN|\[object|\{\/?mark|R\$ 0,00/, texto)
    return { html, texto, cc: cc.value }
  } finally { ladoDoNuxt(null) }
}

function naOrdem(texto: string, trechos: string[]) {
  let de = 0
  for (const t of trechos) {
    const i = texto.indexOf(t, de)
    assert.ok(i >= 0, `falta, ou está fora da ordem: "${t}"\n${texto}`)
    de = i + t.length
  }
}
const PUBLICO = 'public, max-age=0, s-maxage=120, stale-while-revalidate=180'
const TUDO_FORA = { ...SEM_IBOV, texto: null, futuros: null, recentes: null }

/* ————— a rota, com cada fonte fora do ar ————— */

test('a rota inteira: pública e curta, com o último ponto da B3 e a leitura leve do índice', async () => {
  em('2026-12-23T14:40')
  const { corpo, cc } = await api()
  assert.equal(cc, PUBLICO)
  assert.equal(corpo.parcial, undefined)
  assert.equal(corpo.hoje, '2026-12-23')
  assert.deepEqual(corpo.ibov, { pontos: 165247.31, pct: -0.4204, data: '2026-12-23', fonte: 'b3', asOf: '2026-12-23T14:39:01-03:00' })
  assert.equal(corpo.texto?.data, '2026-12-22')
  assert.deepEqual(corpo.pagamentos.hoje.map((x) => x.ticker), ['PETR4', 'AAPL34'])
  assert.equal(corpo.pagamentos.inteira, true)
  assert.deepEqual(corpo.pagamentos.depois?.pagadores.map((x) => x.ticker), ['ITUB4'])
  assert.ok(pedidos.includes('/market/snapshot?scope=ibov&parte=indice'), pedidos.join(' '))
  assert.match(pedidoDaB3?.headers?.['User-Agent'] ?? '', /Mozilla/, 'sem isso a B3 recusa')
  assert.deepEqual([pedidoDaB3?.timeout, pedidoDaB3?.retry], [4_000, 0])
})

test('cada leitura vale um minuto e, vencida, não é entregue: num processo parado ela seria a de ontem', () => {
  for (const nome of ['pagina-do-dia', 'pagina-do-dia-b3']) {
    const { maxAge, swr } = opcoesPorNome[nome] as { maxAge?: number; swr?: boolean }
    assert.deepEqual([maxAge, swr], [60, false], nome)
  }
})

test('a falta de uma das duas fontes do Ibovespa não é falha: a página fica inteira e vai para a borda', async () => {
  for (const b3 of [null, '<html>manutenção</html>', { TradgFlr: { date: 5 } }, serie('2026-12-23')]) {
    em('2026-12-23T14:40', { b3 })
    const { corpo, cc } = await api()
    assert.deepEqual(corpo.ibov, { pontos: 165012.6, pct: -0.56, data: '2026-12-23', fonte: 'api', asOf: '2026-12-23T14:05:10-03:00' })
    assert.deepEqual([corpo.parcial, cc], [undefined, PUBLICO])
    // a falha não fica guardada: a B3 que voltou aparece no pedido seguinte
    fontes = NORMAL
    assert.equal((await api()).corpo.ibov?.fonte, 'b3')
  }
  em('2026-12-23T14:40', { indice: null })
  const { corpo, cc } = await api()
  assert.deepEqual([corpo.ibov?.fonte, corpo.parcial, cc], ['b3', undefined, PUBLICO])
})

test('a série que ficou para trás não segura o número da API', async () => {
  em('2026-12-23T14:40', { b3: serie('2026-12-22', ['18:19:01', 165944.87, -0.86]) })
  assert.deepEqual([(await api()).corpo.ibov?.fonte, (await api()).corpo.ibov?.data], ['api', '2026-12-23'])
})

test('uma parte fora do ar leva só ela, e a resposta não fica guardada', async () => {
  const VAZIOS = { hoje: [], inteira: false, proximaData: null, depois: null }
  for (const [parte, fora, some] of [
    ['ibov', SEM_IBOV, null],
    ['texto', { texto: null }, null],
    ['pagamentos', { futuros: null }, VAZIOS],
  ] as const) {
    em('2026-12-23T14:40')
    const inteira = (await api()).corpo
    em('2026-12-23T14:40', fora)
    const { corpo, cc } = await api()
    assert.deepEqual(corpo, { ...inteira, [parte]: some, parcial: true }, `${parte}: o resto continua igual`)
    assert.equal(cc, 'no-store', parte)
    // a falha não fica na memória: a fonte que voltou aparece no pedido seguinte
    fontes = NORMAL
    limparCacheAgenda()
    assert.equal((await api()).corpo.parcial, undefined, `${parte} de volta`)
  }
})

test('a API que responde 200 sem JSON conta como fora do ar', async () => {
  for (const [qual, parte] of [['indice', 'ibov'], ['texto', 'texto']] as const) {
    em('2026-12-23T14:40', { b3: null, [qual]: '<html>manutenção</html>' })
    const { corpo, cc } = await api()
    assert.equal(corpo[parte], null, qual)
    assert.equal(cc, 'no-store', qual)
  }
})

test('os pagamentos já feitos fora do ar não mudam a página: quem paga hoje vem da outra lista', async () => {
  em('2026-12-23T14:40', { recentes: null })
  const { corpo, cc } = await api()
  assert.deepEqual([corpo.pagamentos.hoje.length, corpo.pagamentos.inteira], [2, true])
  assert.equal(cc, PUBLICO)
})

test('tudo fora do ar: a rota responde, com o dia certo e nada inventado', async () => {
  em('2026-12-23T14:40', TUDO_FORA)
  const { corpo, cc } = await api()
  assert.deepEqual(corpo, { hoje: '2026-12-23', ibov: null, texto: null, pagamentos: { hoje: [], inteira: false, proximaData: null, depois: null }, parcial: true })
  assert.equal(cc, 'no-store')
})

test('o dia é o de São Paulo: 23h58 ainda é hoje, e a borda solta antes da meia-noite', async () => {
  em('2026-12-23T23:58')
  const { corpo, cc } = await api()
  assert.equal(corpo.hoje, '2026-12-23')
  const [, borda, reserva] = cc!.match(/s-maxage=(\d+), stale-while-revalidate=(\d+)/)!
  assert.ok(Number(borda) + Number(reserva) < 120, cc)
})

/* ————— a página sem JavaScript, em cada dia ————— */

test('pregão aberto: o número, a data, o texto, quem paga, amanhã e um pedido só, na ordem', async () => {
  em('2026-12-23T14:40')
  const { html, texto, cc } = await noServidor()
  naOrdem(texto, [
    'A bolsa hoje, quarta-feira, 23 de dezembro de 2026',
    'O Ibovespa cai 0,42% às 14h39, aos 165.247 pontos.',
    'Bolsa aberta, fecha às 18h. O que mexeu', 'Pregão de terça, 22/12', 'O juro futuro caiu e a bolsa não acompanhou.',
    'O placar', 'Foram 64 quedas e 12 altas.', 'Petróleo', 'Prio subiu 1,61%.', 'A leitura', 'A bolsa quer ver a conta.',
    'Quem paga hoje', 'PETR4 Petrobras R$ 0,50 JCP por ação', 'AAPL34 R$ 0,50 dividendo por BDR', 'No JCP, o valor é antes do imposto.', 'Ver todos os pagamentos de hoje',
    'Amanhã', 'Não tem pregão: véspera de Natal. A bolsa volta na segunda, 28 de dezembro, às 10h.', 'O texto novo sai à noite, depois do fechamento.',
    'Quem paga na segunda, 28 de dezembro', 'ITUB4 Itaú Unibanco R$ 0,50 dividendo por ação',
    'É uma leitura dos dados, não uma recomendação.',
    'Receber o resumo',
  ])
  assert.equal(html.match(/<h1/g)?.length, 1)
  assert.match(html, /<h1[^>]*>A bolsa hoje<span class="nu-sr">, <\/span><time class="hj__data" datetime="2026-12-23">/)
  assert.match(html, /href="\/dividendos\/hoje"/)
  assert.match(html, /href="\/dividendos\/PETR4"/)
  assert.equal(html.match(/data-gesto=/g)?.length, 1, 'um pedido só')
  assert.match(html, /data-gesto="resumo" data-conta="\/conta#notificacoes"/)
  assert.equal(cc, PUBLICO)
})

test('sem a B3, o número da API sai como leitura: com o aviso do atraso ou, velho, no passado', async () => {
  em('2026-12-23T14:20', { b3: null })
  naOrdem((await noServidor()).texto, [
    'O Ibovespa cai 0,56% na leitura das 14h05, aos 165.012 pontos.', 'Bolsa aberta, fecha às 18h. Cotações da B3 com 15 min de atraso.',
  ])
  em('2026-12-23T14:40', { b3: null })
  naOrdem((await noServidor()).texto, ['O Ibovespa caía 0,56% na leitura das 14h05, aos 165.012 pontos.', 'Bolsa aberta, fecha às 18h. O que mexeu'])
})

test('pregão fechado: diz que fechou só com o número de depois do leilão', async () => {
  em('2026-12-23T18:25', FECHOU_23)
  naOrdem((await noServidor()).texto, ['O Ibovespa fechou em alta de 0,09% hoje, aos 166.100 pontos.', 'A bolsa fechou às 18h. Dado das 18h19.'])
  em('2026-12-23T18:25', { ...FECHOU_23, b3: null })
  naOrdem((await noServidor()).texto, [
    'O Ibovespa subia 0,03% na leitura das 17h45, aos 165.990 pontos.', 'A bolsa fechou às 18h. O número do fechamento ainda não chegou.',
  ])
  // mais tarde a API também tem o fechamento: a hora que sai continua a do número, a da B3
  const naApi = ibov(166100.2, 0.09, '2026-12-23', '2026-12-23T19:40:00-03:00')
  for (const [b3, hora] of [[FECHOU_23.b3, '18h19'], [null, '19h40']] as const) {
    em('2026-12-23T19:50', { b3, indice: naApi })
    naOrdem((await noServidor()).texto, ['O Ibovespa fechou em alta de 0,09% hoje, aos 166.100 pontos.', `Dado das ${hora}.`])
  }
})

test('24 e 25/12: não tem pregão, o último fechamento com a data dele e a próxima data de pagamento', async () => {
  for (const [dia, feriado] of [['2026-12-24', 'véspera de Natal'], ['2026-12-25', 'Natal']] as const) {
    em(`${dia}T12:00`, { ...FECHOU_23, texto: textoDe('2026-12-23'), futuros: agenda([ITUB4_NO_DIA_28]) })
    const { texto, cc } = await noServidor()
    naOrdem(texto, [
      'O Ibovespa fechou em alta de 0,09% na quarta, 23/12, aos 166.100 pontos.', `Hoje não tem pregão: ${feriado}.`,
      'Pregão de quarta, 23/12',
      'Quem paga hoje', 'Nenhum pagamento anunciado para hoje. O próximo é na segunda, 28 de dezembro.', 'Ver os próximos pagamentos',
      'A bolsa volta na segunda, 28 de dezembro, às 10h.', 'O texto novo sai na segunda à noite, depois do fechamento.', 'ITUB4',
    ])
    assert.doesNotMatch(texto, /Bolsa aberta|abre hoje|fechou às/, dia)
    assert.equal(cc, PUBLICO, dia)
  }
})

test('31/12 e 01/01: nunca diz que a bolsa abriu, quem paga "31/12" não paga hoje, e sem o calendário não há promessa', async () => {
  const COM_2027 = ANOS_COM_CALENDARIO.has(2027)
  const DIA_30 = { b3: serie('2026-12-30', ['18:19:01', 167000, 0.3]), indice: ibov(166900, 0.24, '2026-12-30', '2026-12-30T17:40:00-03:00'), texto: textoDe('2026-12-30') }
  const ITUB4_NO_DIA_4 = paga('ITUB4', '2027-01-04')
  for (const [dia, titulo, futuros] of [
    ['2026-12-31', 'quinta-feira, 31 de dezembro de 2026', [paga('ABEV3', '2026-12-31'), ITUB4_NO_DIA_4]],
    ['2027-01-01', 'sexta-feira, 1º de janeiro de 2027', [ITUB4_NO_DIA_4]],
  ] as const) {
    em(`${dia}T11:00`, { ...DIA_30, futuros: agenda([...futuros]) })
    const { texto } = await noServidor()
    naOrdem(texto, [
      `A bolsa hoje, ${titulo}`, 'O Ibovespa fechou em alta de 0,30% na quarta, 30/12, aos 167.000 pontos.',
      'Nenhum pagamento anunciado para hoje. O próximo é na segunda, 4 de janeiro.', 'Quem paga na segunda, 4 de janeiro', 'ITUB4',
    ])
    assert.doesNotMatch(texto, /Bolsa aberta|abre hoje|fechou às|ABEV3/, dia)
    if (COM_2027) naOrdem(texto, ['Hoje não tem pregão: ', 'Amanhã', 'A bolsa volta na segunda, 4 de janeiro, às 10h.', 'O texto novo sai na segunda à noite, depois do fechamento.'])
    else assert.doesNotMatch(texto, /A bolsa volta|O texto novo/, dia)
    // em 31/12, sem saber se a bolsa abre no dia 1º, não há o que pôr embaixo de "Amanhã"
    if (!COM_2027 && dia === '2026-12-31') assert.doesNotMatch(texto, /Amanhã/)
  }
})

test('sem texto do dia, ou com um de mais de 5 dias: a parte some, e a página continua pública', async () => {
  for (const texto of [{ data: null }, textoDe('2026-12-17')]) {
    em('2026-12-23T14:40', { texto })
    const r = await noServidor()
    assert.doesNotMatch(r.texto, /O que mexeu|Pregão de/)
    naOrdem(r.texto, ['O Ibovespa cai 0,42%', 'Quem paga hoje', 'Amanhã'])
    assert.equal(r.cc, PUBLICO)
  }
})

test('sem pagamento nenhum anunciado: diz que não há para hoje e não inventa a próxima data', async () => {
  em('2026-12-23T14:40', { futuros: agenda([]) })
  const { texto, html } = await noServidor()
  assert.match(texto, /Nenhum pagamento anunciado para hoje\. Amanhã/)
  assert.doesNotMatch(texto, /O próximo é|Quem paga na/)
  assert.doesNotMatch(html, /\/dividendos\/hoje/)
})

test('cada parte fora do ar: a página fica de pé sem ela e não vai para a borda; a lista de pagamentos avisa', async () => {
  const partes = { ibov: /O Ibovespa/, texto: /O que mexeu/, futuros: /Ver todos os pagamentos de hoje|Quem paga na/ }
  const fora = { ibov: SEM_IBOV, texto: { texto: null }, futuros: { futuros: null } }
  for (const qual of Object.keys(partes) as (keyof typeof partes)[]) {
    em('2026-12-23T14:40', fora[qual])
    const { html, texto, cc } = await noServidor()
    for (const [nome, marca] of Object.entries(partes)) {
      if (nome === qual) assert.doesNotMatch(texto, marca, `${qual} fora`)
      else assert.match(texto, marca, `${qual} fora: ${nome} continua`)
    }
    naOrdem(texto, ['A bolsa hoje, quarta-feira, 23 de dezembro de 2026', 'Bolsa aberta, fecha às 18h.', 'Quem paga hoje', 'Amanhã', 'Receber o resumo'])
    assert.equal(cc, 'private, no-store', qual)
    if (qual !== 'futuros') continue
    naOrdem(texto, ['Quem paga hoje', 'A lista de pagamentos não carregou.', 'Ver a agenda de dezembro'])
    assert.match(html, /href="\/dividendos\/agenda\/dezembro-2026"/)
    assert.doesNotMatch(texto, /Nenhum pagamento/)
  }
})

test('lista de hoje que chegou com falta: os nomes aparecem, com o aviso e a agenda do mês no lugar de "todos"', async () => {
  const comFalta = agenda([PETR4_HOJE, ITUB4_NO_DIA_28])
  comFalta.data[0]!.count = 34
  em('2026-12-23T14:40', { futuros: comFalta })
  const { html, texto } = await noServidor()
  naOrdem(texto, ['Quem paga hoje', 'PETR4', 'A lista de hoje não carregou inteira. Podem faltar nomes.', 'Ver a agenda de dezembro', 'Amanhã'])
  assert.match(html, /href="\/dividendos\/agenda\/dezembro-2026"/)
  assert.doesNotMatch(texto, /Ver todos os pagamentos de hoje|Nenhum pagamento|Quem paga na/)
})

test('tudo fora do ar, e a própria leitura fora do ar: a página fica de pé com o dia e o próximo pregão', async () => {
  for (const caso of [TUDO_FORA, { rota: false }]) {
    em('2026-12-23T14:40', caso)
    const { texto, cc } = await noServidor()
    assert.equal(texto, 'Mercado A bolsa hoje, quarta-feira, 23 de dezembro de 2026 Bolsa aberta, fecha às 18h. '
      + 'Quem paga hoje A lista de pagamentos não carregou. Ver a agenda de dezembro '
      + 'Amanhã Não tem pregão: véspera de Natal. A bolsa volta na segunda, 28 de dezembro, às 10h. O texto novo sai à noite, depois do fechamento. '
      + 'É uma leitura dos dados, não uma recomendação. Receber o resumo')
    assert.equal(cc, 'private, no-store')
  }
})

test('o buscador recebe o endereço certo, a página aberta e a data do dado mais novo, nunca uma data que não chegou', async () => {
  em('2026-12-23T14:40')
  await noServidor()
  assert.deepEqual([seo.path, Boolean(seo.noindex), seo.dateModified!()], ['/hoje', false, '2026-12-23'])
  em('2026-12-23T09:00', { b3: null, indice: ibov(165944.87, 0, '2026-12-24', '2026-12-23T08:50:00-03:00') })
  await noServidor()
  assert.equal(seo.dateModified!(), '2026-12-22', 'a do texto')
  em('2026-12-23T14:40', TUDO_FORA)
  await noServidor()
  assert.equal(seo.dateModified!(), undefined)
})

/* ————— a aba que fica aberta ————— */

const MEIO_MINUTO = 30_000
/** Deixa a leitura que a página pediu chegar à tela. */
const assentar = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)) }

/** A página que o servidor montou às `quando`, aberta no navegador `atraso` ms depois. */
async function noNavegador(quando: string, atraso = 0, visivel = true) {
  em(quando, {}, ['Date', 'setInterval'])
  const montadaEm = Date.now()
  const doServidor = structuredClone(await rota({ cabecalhos: {} }))
  if (atraso) mock.timers.tick(atraso)
  const ouvintes = new Set<() => void>()
  const doc = {
    visibilityState: visivel ? 'visible' : 'hidden',
    addEventListener: (t: string, f: () => void) => { if (t === 'visibilitychange') ouvintes.add(f) },
    removeEventListener: (_t: string, f: () => void) => { ouvintes.delete(f) },
  }
  globais({
    document: doc,
    useState: () => ref(montadaEm),
    useAsyncData: async () => ({ data: ref(doServidor) }),
  })
  ladoDoNuxt('client')
  /** O servidor esquece o que guardou: a próxima leitura vai às fontes. */
  const esquecer = () => { limpar(); limparCacheAgenda(); pedidos = [] }
  esquecer()
  const tela = await montarNoCliente(Pagina, componentes)
  await assentar()
  return {
    esquecer,
    texto: () => tela.texto().replaceAll('\u00a0', ' '),
    leu: () => pedidos.some((p) => p.startsWith('/market/snapshot')),
    passar: async (ms: number) => { for (let t = 0; t < ms; t += MEIO_MINUTO) { mock.timers.tick(MEIO_MINUTO); await assentar() } },
    mostrar: async () => { doc.visibilityState = 'visible'; for (const f of ouvintes) f(); await assentar() },
    fechar: () => { tela.desmontar(); ladoDoNuxt(null); return ouvintes.size },
  }
}

test('a aba aberta relê a cada 2 minutos e troca o número; a leitura pela metade não apaga a inteira', async () => {
  const p = await noNavegador('2026-12-23T14:40')
  assert.match(p.texto(), /O Ibovespa cai 0,42% às 14h39, aos 165\.247 pontos\./)
  assert.equal(p.leu(), false, 'acabou de chegar do servidor: não relê')
  await p.passar(90_000)
  assert.equal(p.leu(), false, 'antes de 2 minutos não relê')

  const NOVA = { ...NORMAL, b3: serie('2026-12-23', ['14:41:31', 165900, -0.027]) }
  fontes = NOVA
  await p.passar(MEIO_MINUTO)
  assert.match(p.texto(), /O Ibovespa cai 0,03% às 14h41, aos 165\.900 pontos\./)

  for (const queda of [SEM_IBOV, { texto: null }, { futuros: null }, { rota: false }]) {
    p.esquecer()
    fontes = { ...NOVA, ...queda }
    await p.passar(120_000)
    assert.match(p.texto(), /cai 0,03% às 14h41.*O que mexeu.*Quem paga hoje.*Ver todos os pagamentos de hoje/s, JSON.stringify(queda))
  }

  fontes = NORMAL
  assert.equal(p.fechar(), 0, 'sai sem deixar ouvinte para trás')
  p.esquecer()
  await p.passar(5 * 60_000)
  assert.equal(p.leu(), false, 'nem o relógio')
})

test('na aba aberta o Ibovespa só anda para a frente, mesmo quando o resto chega pela metade', async () => {
  const p = await noNavegador('2026-12-23T14:40')
  // sem a B3, o que volta é a leitura que a API guardou meia hora antes
  p.esquecer()
  fontes = { ...NORMAL, b3: null }
  await p.passar(120_000)
  assert.equal(p.leu(), true)
  assert.match(p.texto(), /cai 0,42% às 14h39/)
  // o texto não veio, e o número novo veio: um fica, o outro troca
  p.esquecer()
  fontes = { ...NORMAL, texto: null, b3: serie('2026-12-23', ['14:43:31', 166300, 0.21]) }
  await p.passar(120_000)
  assert.match(p.texto(), /sobe 0,21% às 14h43.*O que mexeu/s)
  // vinte minutos sem número novo, e ele deixa de ser "agora"
  p.esquecer()
  fontes = { ...NORMAL, b3: null }
  await p.passar(20 * 60_000)
  assert.match(p.texto(), /subia 0,21% às 14h43/)
  p.fechar()
})

test('a página que ficou guardada na borda relê assim que abre', async () => {
  fontes = NORMAL
  const p = await noNavegador('2026-12-23T14:40', 4 * 60_000)
  assert.equal(p.leu(), true)
  p.fechar()
})

test('a aba escondida não relê; ao voltar no dia seguinte, a página é a do dia novo', async () => {
  const p = await noNavegador('2026-12-23T23:50', 0, false)
  await p.passar(12 * 60_000)
  assert.equal(p.leu(), false)
  assert.match(p.texto(), /quarta-feira, 23 de dezembro/)
  // no dia novo vale até a leitura pela metade: ontem não pode continuar no título
  fontes = { ...NORMAL, ...FECHOU_23, texto: null }
  await p.mostrar()
  assert.match(p.texto(), /quinta-feira, 24 de dezembro de 2026.*fechou em alta de 0,09% na quarta, 23\/12/s)
  assert.match(p.texto(), /Hoje não tem pregão: véspera de Natal\./)
  p.fechar()
})

/* ————— os endereços antigos ————— */

const REGRAS = new Map([...ler('nuxt.config.ts').matchAll(/'([^']+)': \{ redirect: \{ to: '([^']+)', statusCode: 301 \} \}/g)].map((m) => [m[1]!, m[2]!]))

test('/mercado e /mercado-completo chegam em /hoje num salto só, com e sem barra', () => {
  for (const de of ['/mercado', '/mercado-completo']) {
    assert.equal(REGRAS.get(de), '/hoje', de)
    assert.equal(destinoSemBarra(`${de}/`), '/hoje', de)
  }
  // o destino é página, não outro salto
  assert.equal(REGRAS.has('/hoje'), false)
  assert.equal(destinoSemBarra('/hoje'), null)
  assert.equal(destinoSemBarra('/hoje/'), '/hoje')
})

test('a query de /mercado chega inteira em /hoje: é por ela que se sabe de onde a pessoa veio', () => {
  const query = '?utm_source=a&utm_medium=email&utm_campaign=b%20c&x=1&x=2'
  for (const de of ['/mercado', '/mercado-completo']) {
    // a conta do Nitro para a regra do nuxt.config (nitropack, runtime/internal/route-rules.mjs)
    const daRegra = withQuery(REGRAS.get(de)!, getQuery(de + query))
    // com barra no fim quem responde é o sem-barra, já com o destino final
    for (const para of [daRegra, destinoSemBarra(`${de}/${query}`)!]) {
      assert.equal(para.split('?')[0], '/hoje', de)
      assert.deepEqual({ ...getQuery(para) }, { utm_source: 'a', utm_medium: 'email', utm_campaign: 'b c', x: ['1', '2'] }, para)
    }
  }
})
