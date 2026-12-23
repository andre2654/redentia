/**
 * /imposto-de-renda e /imposto-de-renda/{TICKER} montadas de verdade, com os
 * componentes da casa (tests/montar-sfc.ts). O que o servidor entrega: a lista
 * inteira, os passos, o H1 e a política de cache quando a API falha. E o que
 * acontece no navegador: a busca, a cópia e o que foi digitado antes da hora.
 */
import { afterEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import * as vue from 'vue'
import { ssrInterpolate } from 'vue/server-renderer'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import { CADASTRO_IR } from '../app/content/imposto-de-renda/cadastro.ts'
import { IR_GRUPOS, IR_PASSOS, IR_TITLE } from '../app/content/imposto-de-renda/indice.ts'
import { rotuloComSobre } from '../app/utils/chat-painel.ts'
import * as delisted from '../app/utils/delisted.ts'
import { tickerNaListaImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'

const { h, ref } = vue
const PUBLICA = 'public, s-maxage=3600, stale-while-revalidate=86400' // o que o middleware põe
const g = globalThis as unknown as Record<string, unknown>

// ---- o runtime do Nuxt e o DOM, só no que as duas páginas usam
const nuxt = {
  hidratando: false, ticker: 'ITSA4', cache: ref<string | undefined>(PUBLICA),
  foi: [] as unknown[], digitados: [] as string[], api: (_url: string): unknown => ({ data: [] }),
}
const { useDigitadoAntes } = await import(urlDe('app/composables/useDigitadoAntes.ts')) as typeof import('../app/composables/useDigitadoAntes.ts')
globais(delisted, {
  tickerNaListaImpostoRenda,
  rotuloComSobre,
  onBeforeMount: vue.onBeforeMount,
  resolveComponent: vue.resolveComponent,
  useNuxtApp: () => ({ isHydrating: nuxt.hidratando }),
  useDigitadoAntes: (id: string, texto: vue.Ref<string>) => { nuxt.digitados.push(id); useDigitadoAntes(id, texto) },
  useRoute: () => ({ params: { ticker: nuxt.ticker }, query: {} }),
  useRuntimeConfig: () => ({}),
  useResponseHeader: (nome: string) => (assert.equal(nome, 'cache-control'), nuxt.cache),
  useAsyncData: async (_chave: string, carregar: () => Promise<unknown>) => carregar().then(
    (valor) => ({ data: ref(valor), error: ref(null) }),
    (erro: unknown) => ({ data: ref(null), error: ref(erro) }),
  ),
  useSobreDoContexto: () => ref(''),
  createError: (e: object) => Object.assign(new Error('erro'), e),
  navigateTo: (para: unknown) => { nuxt.foi.push(para) },
  $fetch: async (url: string) => nuxt.api(url),
  ...Object.fromEntries(['definePageMeta', 'usePageSeo', 'useFaqSchema', 'useNuScrollFrame', 'proverSobreDoContexto'].map((n) => [n, () => {}])),
})
const { useImpostoRendaTicker } = await import(urlDe('app/composables/useImpostoRendaTicker.ts')) as typeof import('../app/composables/useImpostoRendaTicker.ts')
globais({ useImpostoRendaTicker })

const componentes: Record<string, vue.Component> = {
  NuxtLink: { props: ['to', 'prefetchOn'], setup: (p: { to: string }, { slots }: vue.SetupContext) => () => h('a', { href: p.to }, slots.default?.()) },
}
for (const c of ['nu/NuPageHero', 'nu/NuEyebrow', 'nu/NuTrilha', 'nu/NuLinkSeta', 'nu/NuPillButton', 'nu/NuFaqAccordion', 'nu/NuAcordeao', 'nu/NuMais',
  'marca/MarcaCorte', 'calc/CalcBand', 'calc/CalcSteps', 'calc/CalcSplit', 'calc/CalcTableCard', 'imposto-de-renda/ImpostoRendaTexto']) {
  componentes[c.split('/')[1]!] = (await import(urlDe(`app/components/${c}.vue`))).default
}
const Indice = (await import(urlDe('app/pages/imposto-de-renda/index.vue'))).default as vue.Component
const Papel = (await import(urlDe('app/pages/imposto-de-renda/[ticker].vue'))).default as vue.Component
const TextoItsa4 = () => h(componentes.ImpostoRendaTexto!, { papel: { ticker: 'ITSA4', ...CADASTRO_IR.ITSA4! } })

/** O v-model precisa do DOM: aqui ele só guarda as props do campo, para o teste digitar por elas. */
const campos: Record<string, Record<string, (v: unknown) => void>> = {}
Object.assign(vue.vModelText, {
  created: (el: { focus?: () => void }, _b: unknown, vnode: vue.VNode) => { el.focus = () => {}; campos[vnode.props!.id as string] = vnode.props as never },
  mounted: () => {},
  beforeUpdate: () => {},
})
async function digitar(id: string, texto: string) { campos[id]!['onUpdate:modelValue']!(texto); await vue.nextTick() }
async function enter(id: string) { campos[id]!.onKeydown!({ key: 'Enter', target: { blur: () => nuxt.foi.push('fechou o teclado') } }); await vue.nextTick() }

/** As diretivas da casa não mudam o HTML do servidor; sem registro, o Vue avisa e a montagem falha. */
const comDiretivas = (pagina: vue.Component) => vue.defineComponent(() => {
  const { app } = vue.getCurrentInstance()!.appContext
  for (const d of ['revelar', 'contexto-chat']) app.directive(d, { getSSRProps: () => ({}) })
  return () => h(pagina)
})
async function noServidor(pagina: vue.Component) {
  ladoDoNuxt('server')
  nuxt.digitados = []
  nuxt.cache.value = PUBLICA
  try { return (await renderizar(comDiretivas(pagina), {}, componentes)).replace(/<!--[\s\S]*?-->/g, '') } finally { ladoDoNuxt(null) }
}
const noNavegador = (pagina: vue.Component) => montarNoCliente(comDiretivas(pagina), componentes)
afterEach(() => { Object.assign(nuxt, { hidratando: false, foi: [] }); delete g.document; delete g.window })

// ---- o índice
test('o índice sai do servidor com os 262 papéis, cada um com nome e CNPJ, e os quatro passos', async () => {
  const html = await noServidor(Indice)
  const papeis = Object.entries(CADASTRO_IR)
  assert.equal(papeis.length, 262)
  for (const [ticker, p] of papeis) {
    const partes = html.split(`href="/imposto-de-renda/${ticker}"`)
    assert.equal(partes.length, 2, `${ticker}: um link, e um só`)
    const linha = partes[1]!.split('</a>')[0]!
    for (const dado of [ticker, p.nome, p.cnpj ?? 'Confira no informe']) assert.ok(linha.includes(ssrInterpolate(dado)), `${ticker}: ${dado} na linha`)
  }
  for (const passo of IR_PASSOS) assert.ok(html.includes(`<h4 class="cst__title">${passo.title}</h4><p class="cst__text">${passo.html}</p>`), passo.title)
  for (const grupo of IR_GRUPOS) assert.match(html, new RegExp(`<section id="${grupo.id}"[^>]*><h2[^>]*>${grupo.titulo}</h2>`))
  assert.match(html, new RegExp(`<h1[^>]*>${IR_TITLE}</h1>`))
  assert.match(html, /262 papéis, pelo cadastro da CVM de \d{2}\/\d{2}\/\d{4}/)
  // o passo a passo e a conta do imposto ficam a um toque
  for (const caminho of ['/guias/como-declarar-investimentos-no-ir', '/calculadora/imposto-renda']) assert.ok(html.includes(`href="${caminho}"`), caminho)
  assert.match(html, /não é recomendação de compra ou venda/)
  // o valor digitado antes de a página acordar é lido pelo id do campo
  assert.deepEqual(nuxt.digitados, ['ir-busca'])
  assert.match(html, /<input id="ir-busca" type="search"/)
})

test('a busca filtra a cada letra, e limpar devolve a lista inteira', async () => {
  const tela = await noNavegador(Indice)
  const linhas = () => tela.texto().match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g)?.length ?? 0
  assert.equal(linhas(), 262)
  await digitar('ir-busca', 'petr')
  assert.equal(linhas(), 3)
  assert.match(tela.texto(), /3 papéis para “petr”(?!,)/)
  assert.doesNotMatch(tela.texto(), /quatro passos/, 'com algo digitado, o resultado vem logo abaixo do campo')
  // BRF e Marfrig viraram uma empresa só: o CNPJ é o dela, e a tela diz por que achou
  await digitar('ir-busca', 'BRFS3')
  assert.match(tela.texto(), /1 papel para “BRFS3”, pelo nome ou código antigo.*MBRF3 MBRF03\.853\.896\/0001-40/s)
  await digitar('ir-busca', 'bova11')
  assert.equal(linhas(), 0)
  assert.match(tela.texto(), /Nenhum papel da lista para “bova11”\. O CNPJ também vem no informe de rendimentos\./)
  tela.disparar('iri__limpar', 'click')
  await vue.nextTick()
  assert.equal(linhas(), 262)
  tela.desmontar()
})

test('Enter abre o papel quando só ele serve; com mais de um, fecha o teclado e mostra a lista', async () => {
  const tela = await noNavegador(Indice)
  for (const [texto, destino] of [
    ['itsa4', '/imposto-de-renda/ITSA4'],
    ['PETR4F', '/imposto-de-renda/PETR4'],
    ['b3sa3', '/imposto-de-renda/B3SA3'],
    ['itaúsa', 'fechou o teclado'],
    ['imposto de renda', 'fechou o teclado'],
  ] as const) {
    nuxt.foi = []
    await digitar('ir-busca', texto)
    await enter('ir-busca')
    assert.deepEqual(nuxt.foi, [destino], texto)
  }
  tela.desmontar()
})

// ---- a página do papel
const falha = (statusCode: number) => Object.assign(new Error(String(statusCode)), { statusCode })
const vivo = (ticker: string) => ({ data: { ticker, name: ticker, type: 'STOCK' } })
const pagou = { data: [{ label: 'JCP', ex_date: '2026-11-28', payment_date: '2026-12-15', rate: 0.12 }] }
async function papel(ticker: string, perfil: unknown, proventos: unknown) {
  nuxt.ticker = ticker
  nuxt.api = (url) => {
    const r = url.includes('/dividends/') ? proventos : perfil
    if (r instanceof Error) throw r
    return r
  }
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-23T15:00:00Z') })
  try { return { html: await noServidor(Papel), cache: nuxt.cache.value } } finally { mock.timers.reset() }
}

test('o H1 da página do papel, o CNPJ no alto, a trilha até o índice e os campos do texto', async () => {
  const { html } = await papel('ITSA4', vivo('ITSA4'), pagou)
  assert.match(html, /<h1[^>]*>Como declarar ITSA4 no IR\.<\/h1>/)
  assert.match(html, /CNPJ <strong>61\.532\.644\/0001-15<\/strong>/)
  assert.match(html, /<nav[^>]*aria-label="Trilha">.*href="\/imposto-de-renda"[^>]*>Imposto de Renda<.*aria-current="page">ITSA4</)
  assert.match(html, /<td[^>]*>15 dez 2026<\/td>/)
  assert.deepEqual(nuxt.digitados, ['ir-quantidade', 'ir-custo'])
  for (const id of nuxt.digitados) assert.match(html, new RegExp(`<input id="${id}"`))
})

test('com a API falhando, a página sai com o CNPJ e o texto, e a borda não a guarda', async () => {
  for (const [caso, perfil, proventos] of [
    ['a API inteira fora do ar', falha(503), falha(503)],
    ['só os proventos', vivo('PETR4'), falha(500)],
    ['só o perfil, que diz se o papel saiu da bolsa', falha(429), pagou],
    ['resposta sem a lista', vivo('PETR4'), {}],
  ] as const) {
    const { html, cache } = await papel('PETR4', perfil, proventos)
    assert.equal(cache, 'private, no-store', caso)
    assert.match(html, /CNPJ <strong>33\.000\.167\/0001-01<\/strong>/, caso)
    assert.match(html, /____ ações preferenciais de Petrobras \(PETR4\), CNPJ 33\.000\.167\/0001-01/, caso)
    assert.doesNotMatch(html, /A base não registra/, caso)
  }
})

test('com a API boa, vale a política do middleware', async () => {
  for (const [caso, ticker, perfil, proventos] of [
    ['com provento', 'PETR4', vivo('PETR4'), pagou],
    ['sem provento na base', 'PINE14', vivo('PINE14'), { data: [] }],
    ['papel vivo há 30 dias sem pregão, que a API responde com 404', 'SEED11', falha(404), { data: [] }],
  ] as const) assert.equal((await papel(ticker, perfil, proventos)).cache, PUBLICA, caso)
})

// ---- o texto pronto para copiar
const navegadorDeAntes = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
/** A área de transferência e a seleção do navegador, com ou sem permissão para copiar. */
function navegador(deixa: boolean) {
  const visto = { copiado: [] as string[], selecionado: [] as unknown[] }
  const clipboard = { writeText: async (t: string) => { if (!deixa) throw new Error('NotAllowedError'); visto.copiado.push(t) } }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard } })
  g.window = { getSelection: () => ({ selectAllChildren: (no: { props: { class: string } }) => visto.selecionado.push(no.props.class) }) }
  return visto
}
const clicarEmCopiar = async (tela: Awaited<ReturnType<typeof noNavegador>>) => { tela.disparar('irx__copiar', 'click'); await new Promise((r) => setImmediate(r)) }

test('copiar com os campos preenchidos: o texto inteiro vai, e só falta colar', async () => {
  const visto = navegador(true)
  const tela = await noNavegador({ render: TextoItsa4 })
  assert.match(tela.texto(), /O que você digita fica só no seu navegador\.$/)
  await digitar('ir-quantidade', '100')
  await digitar('ir-custo', '1.050,00')
  await clicarEmCopiar(tela)
  assert.deepEqual(visto.copiado, ['100 ações preferenciais de Itaúsa (ITSA4), CNPJ 61.532.644/0001-15, custo de R$ 1.050,00'])
  assert.match(tela.texto(), /Texto copiado\. Agora é só colar na declaração\.$/)
  // mudou o número: o que está copiado já não é o que está na tela
  await digitar('ir-quantidade', '200')
  assert.doesNotMatch(tela.texto(), /copiado/)
  tela.desmontar()
})

test('copiar com lacuna: o aviso diz o que falta completar', async () => {
  navegador(true)
  const tela = await noNavegador({ render: TextoItsa4 })
  await clicarEmCopiar(tela)
  assert.match(tela.texto(), /Texto copiado\. Falta completar a quantidade e o custo\.$/)
  await digitar('ir-quantidade', '100')
  await clicarEmCopiar(tela)
  assert.match(tela.texto(), /Texto copiado\. Falta completar o custo\.$/)
  assert.doesNotMatch(tela.texto(), /é só colar/)
  tela.desmontar()
})

test('o navegador não deixa copiar: a frase fica selecionada, e o aviso pede a cópia à mão', async () => {
  const visto = navegador(false)
  const tela = await noNavegador({ render: TextoItsa4 })
  await clicarEmCopiar(tela)
  assert.deepEqual(visto.selecionado, ['irx__texto'])
  assert.match(tela.texto(), /Texto selecionado\. Copie e complete a quantidade e o custo\.$/)
  await digitar('ir-quantidade', '100')
  await digitar('ir-custo', '1050')
  await clicarEmCopiar(tela)
  assert.match(tela.texto(), /Texto selecionado\. Agora é só copiar\.$/)
  assert.doesNotMatch(tela.texto(), /copiado/)
  assert.deepEqual(visto.copiado, [])
  tela.desmontar()
  if (navegadorDeAntes) Object.defineProperty(globalThis, 'navigator', navegadorDeAntes)
})

// ---- o que a pessoa digitou antes de a página acordar
function comCampos(valores: Record<string, string>) {
  const lidos: string[] = []
  g.document = { getElementById: (id: string) => { lidos.push(id); return id in valores ? { value: valores[id] } : null } }
  return lidos
}

test('o que foi digitado antes de a página acordar volta para o campo e vale na conta', async () => {
  nuxt.hidratando = true
  comCampos({ 'ir-quantidade': '100', 'ir-custo': '1.050,00', 'ir-busca': 'itsa4' })
  const texto = await noNavegador({ render: TextoItsa4 })
  assert.match(texto.texto(), /100 ações preferenciais de Itaúsa .* custo de R\$ 1\.050,00/)
  texto.desmontar()
  const indice = await noNavegador(Indice)
  assert.match(indice.texto(), /1 papel para “itsa4”/)
  indice.desmontar()
})

test('a primeira pintura é a do servidor, e só depois o digitado entra', async () => {
  const pintar = async (hidratando: boolean, valores: Record<string, string>) => {
    nuxt.hidratando = hidratando
    const lidos = comCampos(valores)
    const pinturas: string[] = []
    const tela = await montarNoCliente(vue.defineComponent(() => {
      const texto = ref('')
      useDigitadoAntes('ir-busca', texto)
      return () => { pinturas.push(texto.value); return h('p', texto.value) }
    }))
    assert.equal(tela.erro(), null)
    tela.desmontar()
    return { pinturas, lidos }
  }
  // o HTML do servidor não conhece o que foi digitado: com ele na primeira pintura, a hidratação reclama
  assert.deepEqual(await pintar(true, { 'ir-busca': 'itsa' }), { pinturas: ['', 'itsa'], lidos: ['ir-busca'] })
  assert.deepEqual(await pintar(true, { 'ir-busca': '' }), { pinturas: [''], lidos: ['ir-busca'] })
  assert.deepEqual(await pintar(true, {}), { pinturas: [''], lidos: ['ir-busca'] }, 'sem o campo na página, nada quebra')
  // quem chega por um link do site encontra a página acordada: não há o que recuperar
  assert.deepEqual(await pintar(false, { 'ir-busca': 'itsa' }), { pinturas: [''], lidos: [] })
})
