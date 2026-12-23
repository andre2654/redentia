/**
 * /hoje de ponta a ponta no `node --test`: a rota de verdade
 * (server/api/hoje.get.ts) com cada fonte fora do ar, e a página de verdade
 * montada no servidor (o que se lê sem JavaScript) e no navegador (a aba que
 * fica aberta). Dublês: o backend por caminho e o runtime do Nitro e do Nuxt.
 *
 * As frases e as contas, caso a caso, estão em tests/pagina-do-dia.test.ts.
 */
import { after, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defineComponent, h, ref, resolveComponent } from 'vue'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import { defineCachedFunction, limpar } from './cache-nitro-dubles.ts'
import type { PaginaDoDia } from '../app/utils/paginaDoDia.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/* ————— o backend de cada caso: null é a fonte fora do ar ————— */

const ibov = (value: number, change_pct: number, dia: string, as_of: string) => ({ as_of, indices_br: { IBOV: { value, change_pct, as_of_date: dia } } })
const FECHOU_23 = ibov(166100.2, 0.09, '2026-12-23', '2026-12-23T18:45:00-03:00')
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
interface Fontes { indice: object | string | null; texto: object | string | null; futuros: object | null; recentes: object | null; rota: boolean }
const NORMAL: Fontes = {
  indice: ibov(165247.31, -0.42, '2026-12-23', '2026-12-23T14:32:10-03:00'),
  texto: textoDe('2026-12-22'),
  futuros: agenda([PETR4_HOJE, APPLE_HOJE, ITUB4_NO_DIA_28]),
  recentes: agenda([]),
  rota: true,
}
let fontes = NORMAL
let pedidos: string[] = []

const backend = async (caminho: string) => {
  pedidos.push(caminho)
  const r = caminho.startsWith('/market/snapshot') ? fontes.indice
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
globais({
  defineEventHandler: (f: unknown) => f,
  defineCachedFunction,
  setHeader: (e: Evento, k: string, v: string) => { e.cabecalhos[k] = v },
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }),
  resolveComponent,
  usePageSeo: () => {},
  useState: (_k: string, inicio: () => unknown) => ref(inicio()),
  $fetch: async (url: string) => {
    if (url !== '/api/hoje') return backend(url.replace('http://api.teste/api', ''))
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

/* ————— a rota, com cada fonte fora do ar ————— */

test('a rota inteira: pública e curta, com a leitura leve do índice', async () => {
  em('2026-12-23T14:40')
  const { corpo, cc } = await api()
  assert.equal(cc, PUBLICO)
  assert.equal(corpo.parcial, undefined)
  assert.equal(corpo.hoje, '2026-12-23')
  assert.deepEqual(corpo.ibov, { pontos: 165247.31, pct: -0.42, data: '2026-12-23', asOf: '2026-12-23T14:32:10-03:00' })
  assert.equal(corpo.texto?.data, '2026-12-22')
  assert.deepEqual(corpo.pagamentos.hoje?.map((x) => x.ticker), ['PETR4', 'AAPL34'])
  assert.deepEqual(corpo.pagamentos.depois?.pagadores.map((x) => x.ticker), ['ITUB4'])
  assert.ok(pedidos.includes('/market/snapshot?scope=ibov&parte=indice'), pedidos.join(' '))
})

test('uma fonte fora do ar leva só a parte dela, e a resposta não fica guardada', async () => {
  for (const [qual, some] of [
    ['indice', (p: PaginaDoDia) => p.ibov],
    ['texto', (p: PaginaDoDia) => p.texto],
    ['futuros', (p: PaginaDoDia) => p.pagamentos.hoje ?? p.pagamentos.depois ?? p.pagamentos.proximaData],
  ] as const) {
    em('2026-12-23T14:40', { [qual]: null })
    const { corpo, cc } = await api()
    assert.equal(cc, 'no-store', qual)
    assert.equal(corpo.parcial, true, qual)
    assert.equal(some(corpo), null, qual)
    const inteiras = [corpo.ibov, corpo.texto, corpo.pagamentos.hoje].filter(Boolean).length
    assert.equal(inteiras, 2, `${qual}: as outras duas continuam`)
    // a falha não fica na memória: a fonte que voltou aparece no pedido seguinte
    fontes = NORMAL
    limparCacheAgenda()
    assert.equal((await api()).corpo.parcial, undefined, `${qual} de volta`)
  }
})

test('a API que responde 200 sem JSON conta como fora do ar', async () => {
  for (const [qual, parte] of [['indice', 'ibov'], ['texto', 'texto']] as const) {
    em('2026-12-23T14:40', { [qual]: '<html>manutenção</html>' })
    const { corpo, cc } = await api()
    assert.equal(corpo[parte], null, qual)
    assert.equal(cc, 'no-store', qual)
  }
})

test('os pagamentos já feitos fora do ar não mudam a página: quem paga hoje vem da outra lista', async () => {
  em('2026-12-23T14:40', { recentes: null })
  const { corpo, cc } = await api()
  assert.equal(corpo.pagamentos.hoje?.length, 2)
  assert.equal(cc, PUBLICO)
})

test('tudo fora do ar: a rota responde, com o dia certo e nada inventado', async () => {
  em('2026-12-23T14:40', { indice: null, texto: null, futuros: null, recentes: null })
  const { corpo, cc } = await api()
  assert.deepEqual(corpo, { hoje: '2026-12-23', ibov: null, texto: null, pagamentos: { hoje: null, proximaData: null, depois: null }, parcial: true })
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
    'O Ibovespa cai 0,42% às 14h32, aos 165.247 pontos.',
    'Bolsa aberta, fecha às 18h. Cotações da B3 com 15 min de atraso.',
    'O que mexeu', 'Pregão de terça, 22/12', 'O juro futuro caiu e a bolsa não acompanhou.',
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

test('pregão fechado: diz que fechou, com o número do fechamento', async () => {
  em('2026-12-23T19:00', { indice: FECHOU_23 })
  naOrdem((await noServidor()).texto, ['O Ibovespa fechou em alta de 0,09% hoje, aos 166.100 pontos.', 'A bolsa fechou às 18h. Dado das 18h45.'])
})

test('24 e 25/12: não tem pregão, o último fechamento com a data dele e a próxima data de pagamento', async () => {
  for (const [dia, feriado] of [['2026-12-24', 'véspera de Natal'], ['2026-12-25', 'Natal']] as const) {
    em(`${dia}T12:00`, { indice: FECHOU_23, texto: textoDe('2026-12-23'), futuros: agenda([ITUB4_NO_DIA_28]) })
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

test('01/01: nunca diz que a bolsa abriu, e o último fechamento sai com a data', async () => {
  em('2027-01-01T11:00', {
    indice: ibov(167000, 0.3, '2026-12-30', '2026-12-30T18:45:00-03:00'), texto: textoDe('2026-12-30'), futuros: agenda([paga('ITUB4', '2027-01-04')]),
  })
  const { texto } = await noServidor()
  naOrdem(texto, ['A bolsa hoje, sexta-feira, 1º de janeiro de 2027', 'na quarta, 30/12, aos 167.000 pontos.', 'O próximo é na segunda, 4 de janeiro.'])
  assert.doesNotMatch(texto, /Bolsa aberta|abre hoje|fechou às/)
  if (ANOS_COM_CALENDARIO.has(2027)) assert.match(texto, /Hoje não tem pregão: /)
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

test('cada fonte fora do ar: some só a parte dela, e a página não fica na borda', async () => {
  const partes = { indice: /O Ibovespa/, texto: /O que mexeu/, futuros: /Quem paga|Nenhum pagamento/ }
  for (const qual of Object.keys(partes) as (keyof typeof partes)[]) {
    em('2026-12-23T14:40', { [qual]: null })
    const { texto, cc } = await noServidor()
    for (const [nome, marca] of Object.entries(partes)) {
      if (nome === qual) assert.doesNotMatch(texto, marca, `${qual} fora`)
      else assert.match(texto, marca, `${qual} fora: ${nome} continua`)
    }
    naOrdem(texto, ['A bolsa hoje, quarta-feira, 23 de dezembro de 2026', 'Bolsa aberta, fecha às 18h.', 'Amanhã', 'Receber o resumo'])
    assert.equal(cc, 'private, no-store', qual)
  }
})

test('tudo fora do ar, e a própria leitura fora do ar: a página fica de pé com o dia e o próximo pregão', async () => {
  for (const caso of [{ indice: null, texto: null, futuros: null, recentes: null }, { rota: false }]) {
    em('2026-12-23T14:40', caso)
    const { texto, cc } = await noServidor()
    assert.equal(texto, 'Mercado A bolsa hoje, quarta-feira, 23 de dezembro de 2026 Bolsa aberta, fecha às 18h. '
      + 'Amanhã Não tem pregão: véspera de Natal. A bolsa volta na segunda, 28 de dezembro, às 10h. O texto novo sai à noite, depois do fechamento. '
      + 'É uma leitura dos dados, não uma recomendação. Receber o resumo')
    assert.equal(cc, 'private, no-store')
  }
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
  limpar()
  limparCacheAgenda()
  pedidos = []
  const tela = await montarNoCliente(Pagina, componentes)
  await assentar()
  return {
    texto: () => tela.texto().replaceAll('\u00a0', ' '),
    leu: () => pedidos.some((p) => p.startsWith('/market/snapshot')),
    passar: async (ms: number) => { for (let t = 0; t < ms; t += MEIO_MINUTO) { mock.timers.tick(MEIO_MINUTO); await assentar() } },
    mostrar: async () => { doc.visibilityState = 'visible'; for (const f of ouvintes) f(); await assentar() },
    fechar: () => { tela.desmontar(); ladoDoNuxt(null); return ouvintes.size },
  }
}
const NOVO = ibov(165900, -0.03, '2026-12-23', '2026-12-23T14:55:00-03:00')

test('a aba aberta relê a cada 2 minutos e troca o número; a leitura pela metade não apaga a inteira', async () => {
  const p = await noNavegador('2026-12-23T14:40')
  assert.match(p.texto(), /O Ibovespa cai 0,42% às 14h32, aos 165\.247 pontos\./)
  assert.equal(p.leu(), false, 'acabou de chegar do servidor: não relê')
  await p.passar(90_000)
  assert.equal(p.leu(), false, 'antes de 2 minutos não relê')

  fontes = { ...NORMAL, indice: NOVO }
  await p.passar(MEIO_MINUTO)
  assert.match(p.texto(), /O Ibovespa cai 0,03% às 14h55, aos 165\.900 pontos\./)

  for (const queda of [{ indice: null }, { texto: null }, { rota: false }]) {
    limpar()
    fontes = { ...NORMAL, ...queda }
    await p.passar(120_000)
    assert.match(p.texto(), /cai 0,03% às 14h55.*O que mexeu.*Quem paga hoje/s, JSON.stringify(queda))
  }
  assert.equal(p.fechar(), 0, 'sai sem deixar ouvinte para trás')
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
  fontes = { ...NORMAL, indice: FECHOU_23, texto: null }
  await p.mostrar()
  assert.match(p.texto(), /quinta-feira, 24 de dezembro de 2026/)
  assert.match(p.texto(), /Hoje não tem pregão: véspera de Natal\./)
  p.fechar()
})

/* ————— os endereços antigos ————— */

test('/mercado e /mercado-completo chegam em /hoje num salto só, com e sem barra e com a query', () => {
  const regras = new Map([...ler('nuxt.config.ts').matchAll(/'([^']+)': \{ redirect: \{ to: '([^']+)', statusCode: 301 \} \}/g)].map((m) => [m[1], m[2]]))
  for (const de of ['/mercado', '/mercado-completo']) {
    assert.equal(regras.get(de), '/hoje', de)
    assert.equal(destinoSemBarra(`${de}/`), '/hoje', de)
    assert.equal(destinoSemBarra(`${de}/?utm_source=x`), '/hoje?utm_source=x', de)
  }
  // o destino é página, não outro salto
  assert.equal(regras.has('/hoje'), false)
  assert.equal(destinoSemBarra('/hoje'), null)
  assert.equal(destinoSemBarra('/hoje/'), '/hoje')
})
