/**
 * A conta nasce onde a pessoa está (22/12/2026): o "Acompanhar" da tese abre a
 * folha na própria página, em vez de mandar ao /login, e faz o que foi pedido
 * assim que a sessão abre. Nas calculadoras, o convite por e-mail mora logo
 * abaixo do cartão. No /login, Google e Apple vêm antes do campo no computador.
 * O alerta do preço teto está em alerta-na-folha.test.ts.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { computed, defineComponent, h, ref, type SetupContext } from 'vue'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/* ——— o Nuxt de mentira: sessão, folha e rede anotada ——— */
const token = ref<string | null>(null)
const isAuthenticated = computed(() => !!token.value)
type Aberta = { contexto: Record<string, unknown>; acao: () => Promise<unknown>; voltar: string }
let aberta: Aberta | null = null
let idas: string[] = []
let rede: Array<{ url: string; method: string; body: unknown }> = []
let responder: (url: string, method: string) => unknown = () => ({})
const estados = new Map<string, ReturnType<typeof ref>>()

function zerar() {
  token.value = null
  aberta = null
  idas = []
  rede = []
  estados.clear()
  responder = () => ({})
}
const authFetch = async (url: string, o: { method?: string; body?: unknown } = {}) => {
  rede.push({ url, method: o.method ?? 'GET', body: o.body ?? null })
  return responder(url, o.method ?? 'GET')
}
globais({
  toValue: (v: unknown) => (typeof v === 'function' ? v() : (v as { value?: unknown })?.value ?? v),
  useAuthState: () => ({ token, isAuthenticated, clearSession: () => { token.value = null } }),
  useApi: () => ({ authFetch, publicFetch: authFetch }),
  useState: (k: string, inicial: () => unknown) => { if (!estados.has(k)) estados.set(k, ref(inicial())); return estados.get(k) },
  useRoute: () => ({ path: '/tese/energia', query: {}, hash: '', params: {} }),
  useRouter: () => ({ replace: async () => {} }),
  navigateTo: async (p: string) => { idas.push(p) },
  useCadastroFolha: () => ({ abrir: (contexto: Aberta['contexto'], acao: Aberta['acao'], voltar: string) => { aberta = { contexto, acao, voltar } } }),
})
const { useThesisFollow } = await import(urlDe('app/composables/useThesisFollow.ts'))

async function usar<T>(montar: () => T): Promise<{ r: T; fim: () => void }> {
  ladoDoNuxt('client')
  let r!: T
  const m = await montarNoCliente(defineComponent({ setup() { r = montar(); return () => h('p') } }))
  return { r, fim: () => { m.desmontar(); ladoDoNuxt(null) } }
}

test('Acompanhar a tese sem conta: a folha sobe na tese e, com a conta, ela fica seguida', async () => {
  zerar()
  const { r, fim } = await usar(() => useThesisFollow('energia', () => 7))
  await r.toggle()
  assert.deepEqual(aberta?.contexto, { gesto: 'tese', ativos: 7 })
  assert.equal(aberta?.voltar, '/tese/energia')
  assert.deepEqual([idas, rede], [[], []])
  token.value = 't'
  responder = (_u, m) => (m === 'GET' ? { favorites: [] } : {})
  assert.equal(await aberta!.acao(), true)
  assert.deepEqual(rede.map((x) => x.method), ['GET', 'POST'])
  assert.deepEqual(rede[1]!.body, { slug: 'energia' })
  assert.equal(r.following.value, true)
  fim()
})

test('quem já seguia a tese e só entrou na conta continua seguindo', async () => {
  zerar()
  const { r, fim } = await usar(() => useThesisFollow('energia'))
  await r.toggle()
  token.value = 't'
  responder = () => ({ favorites: ['energia'] })
  assert.equal(await aberta!.acao(), true)
  assert.deepEqual(rede.map((x) => x.method), ['GET'], 'nem POST nem DELETE')
  assert.equal(r.following.value, true)
  fim()
})

/* ——— o convite das calculadoras ——— */
const CALCULADORAS = [
  'calc/CalcCompoundSection', 'calculadoras/acoes/CalcAcoesSimulator', 'calculadoras/aposentadoria/CalcRetirementSection',
  'calculadoras/cdb/CalcCdbSection', 'calculadoras/cdi/CalcCdiSection', 'calculadoras/dividend-yield/CalcDividendYieldSection',
  'calculadoras/imposto-renda/CalcImpostoRendaSection', 'calculadoras/ipca/CalcIpcaSection', 'calculadoras/planejamento/PlanejamentoCalcSection',
  'calculadoras/poupanca/CalcPoupancaSection', 'calculadoras/quanto-investir/QuantoInvestirCalc', 'calculadoras/renda-fixa/CalcRendaFixaSection',
  'calculadoras/selic/CalcSelicSection',
]
/** os atributos de uma peça, sem ordem e sem a condição de quando ela aparece */
const atributos = (s: string) => [...s.matchAll(/([:@\w-]+)="([^"]*)"/g)].map((m) => `${m[1]}=${m[2]}`).filter((a) => !/^(variant|v-if)=/.test(a)).sort()

test('as 13 calculadoras que guardam têm o convite, com a mesma simulação da estrela', () => {
  for (const c of CALCULADORAS) {
    const src = ler(`app/components/${c}.vue`)
    const estrela = /<CalcSimSaves(?: v-if="[^"]+")?\s+variant="save"([^>]*?)\s*\/>/.exec(src)
    const convite = /<template #convite>\s*<CalcSimSaves\s+variant="convite"([^>]*?)\s*\/>\s*<\/template>\s*<\/CalcConta>/.exec(src)
    assert.ok(estrela && convite, c)
    assert.deepEqual(atributos(convite[1]!), atributos(estrela[1]!), c)
  }
  // a preço teto usa a mesma moldura e fica sem ele
  for (const p of ['app/components/calc/CalcPrecoTetoMetodo.vue', 'app/pages/calculadora/preco-teto/fii.vue', 'app/pages/calculadora/preco-teto/index.vue']) {
    assert.doesNotMatch(ler(p), /#convite|variant="convite"/, p)
  }
  // no papel, entre o cartão e o WhatsApp; sem conteúdo (quem tem conta), nem margem sobra
  const moldura = ler('app/components/calc/CalcConta.vue')
  assert.match(moldura, /<div v-if="\$slots\.convite" ref="convite" class="cco__convite"><slot name="convite" \/><\/div>\s*<NuWhatsApp v-if="conversa" faixa/)
  assert.match(moldura, /\.cco__convite:empty \{ display: none; \}/)
})

test('o convite estaciona a simulação da tela, some para quem tem conta e fica até o "Pronto"', async () => {
  zerar()
  const sims = { items: ref([]), busy: ref(false), error: ref(''), falhaLista: ref(false), lastSavedId: ref(null), hydrate: async () => {}, savePending: async () => true, stashPending: (s: unknown) => { guardadas.push(s) }, save: async () => true, remove: async () => {} }
  const guardadas: unknown[] = []
  let recebido: Record<string, unknown> = {}
  const emUso = ref(false)
  globais({
    useSimulations: () => sims, useModalA11y: () => {}, useGestoDaPagina: () => ({ registrar: () => () => {} }),
  })
  const Convite = defineComponent({
    inheritAttrs: false,
    setup(_p, { attrs, expose }: SetupContext) { expose({ emUso }); recebido = attrs; return () => h('p', String(attrs.chamada)) },
  })
  const Saves = (await import(urlDe('app/components/calc/CalcSimSaves.vue'))).default
  const props = { variant: 'convite', calculator: 'cdb', caminho: '/calculadora/cdb', params: { valor: 1000, taxa: 110 }, textos: { titulo: 'lci' }, label: 'R$ 1.000 em LCI', result: { total: 1100 }, folha: { gesto: 'conta', valor: 'R$ 1.100' } }
  const montar = () => montarNoCliente(defineComponent({ setup: () => () => h(Saves, props) }), { CadastroNaPagina: Convite })
  ladoDoNuxt('client')
  const visitante = await montar()
  assert.equal(visitante.texto(), 'Guarde esta simulação e volte a ela quando quiser')
  assert.equal(recebido.voltar, '/calculadora/cdb?valor=1000&taxa=110&titulo=lci')
  assert.deepEqual(recebido.contexto, props.folha)
  ;(recebido.antes as () => void)()
  assert.deepEqual(guardadas, [{ label: 'R$ 1.000 em LCI', params: { valor: 1000, taxa: 110, titulo: 'lci' }, result: { total: 1100 } }])
  assert.equal(await (recebido.acao as () => Promise<boolean>)(), true)
  // conta sem resultado (preço zero, série ainda chegando) não vai para o histórico
  const semResultado = await montarNoCliente(defineComponent({ setup: () => () => h(Saves, { ...props, result: undefined }) }), { CadastroNaPagina: Convite })
  ;(recebido.antes as () => void)()
  assert.equal(guardadas.length, 1)
  semResultado.desmontar()

  // a sessão abre no meio do código: a peça fica para dizer que guardou
  emUso.value = true
  token.value = 't'
  await new Promise((r) => setTimeout(r))
  assert.match(visitante.texto(), /Guarde esta simulação/)
  // entrou pela folha (Google, Apple): ela já disse "Pronto", e o convite sai
  emUso.value = false
  await new Promise((r) => setTimeout(r))
  assert.equal(visitante.texto(), '')
  visitante.desmontar()

  const comConta = await montar()
  assert.equal(comConta.texto(), '')
  comConta.desmontar()
  ladoDoNuxt(null)
  // no servidor, o visitante já recebe o convite no HTML
  token.value = null
  assert.match(await renderizar(Saves, props, { CadastroNaPagina: Convite, MarcaCorte: () => null }), /Guarde esta simulação/)
})

test('entrar: Google e Apple primeiro no computador; o campo primeiro no celular e para quem veio do WhatsApp', () => {
  const src = ler('app/components/login/LoginMinimo.vue')
  const tpl = src.slice(src.indexOf('<template>'), src.lastIndexOf('</template>'))
  const [marcas, ou, canais, form] = ['class="lmi__marcas"', 'class="lmi__ou"', '<LoginCanais', '<form '].map((s) => tpl.indexOf(s))
  assert.ok(marcas! > 0 && marcas! < ou! && ou! < canais! && canais! < form!)
  assert.match(src, /const campoAntes = p\.confirmarWhatsApp \|\| p\.checkoutWhatsApp/)
  assert.match(tpl, /:class="\{ 'lmi__coluna--campo-antes': campoAntes \}"/)
  const celular = src.slice(src.indexOf('@media (max-width: 899px)'), src.indexOf('@media (max-width: 375px), (max-height: 740px)'))
  assert.match(celular, /\.lmi__ou \{ order: 1; \}\s*\.lmi__marcas \{ order: 2; \}\s*\.lmi__modo, \.lmi__plano \{ order: 3; \}/)
})
