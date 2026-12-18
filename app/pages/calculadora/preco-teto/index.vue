<script setup lang="ts">

// As páginas de ativo e a calculadora usam a mesma apresentação e computeAll.
import type { NuFaqItem } from '~/types/market'
import type { BaseDaCalculadora } from '~/composables/usePrecoTetoTicker'
import { PRECO_TETO_METODOS } from '~/content/calculadoras/preco-teto-metodos'

const route = useRoute()

// Última alteração editorial, independente da atualização de cotações.
const CONTENT_VERSION = '2026-12-17'
const lastUpdated = new Date(CONTENT_VERSION + 'T12:00:00Z')
const lastUpdatedISO = lastUpdated.toISOString().slice(0, 10)

/* ————— calculadora (matemática EXATA da página antiga) ————— */

// Os exemplos só entram por escolha explícita ou por um link de exemplo.
const EXAMPLES: Record<string, { price: number; lpa: number; vpa: number; dividend: number; pl: number }> = {
  ITUB4: { price: 28, lpa: 3.5, vpa: 18, dividend: 1.8, pl: 10 },
  PETR4: { price: 38, lpa: 8, vpa: 35, dividend: 5, pl: 6 },
}

const price = ref(0)
const lpa = ref(0)
const vpa = ref(0)
const dividend = ref(0)
const sectorPL = ref(0)
// true = o múltiplo entra no consenso (exemplo ilustrativo, média do setor
// ou número que a pessoa informou). false = sem média publicada: o método
// fica indisponível. P/L próprio não entra, porque LPA × P/L próprio = cotação.
const sectorPlConta = ref(false)
let aplicandoSeed = false
watch(sectorPL, () => {
  if (aplicandoSeed) return
  sectorPlConta.value = sectorPL.value > 0
}, { flush: 'sync' })

const queryTicker = computed(() => {
  const raw = route.query.ticker
  const t = (Array.isArray(raw) ? raw[0] : raw) ?? ''
  return String(t).trim().toUpperCase()
})
const codigoInvalido = computed(() => !!queryTicker.value && symbolShape(queryTicker.value) !== 'b3')
const activeTicker = computed(() => codigoInvalido.value ? 'ITUB4' : queryTicker.value || 'ITUB4')
const mostrarCalculo = ref(false)
const origemDados = ref<'exemplo' | 'mercado' | 'manual' | 'carregando' | 'indisponivel'>('carregando')
const dataCotacao = ref<string | null>(null)
const empresa = ref<{ ticker: string; nome: string } | null>(null)
const estimado = ref(false)
let requisicao = 0

function preencher(ex?: (typeof EXAMPLES)[string]) {
  aplicandoSeed = true
  price.value = ex?.price ?? 0
  lpa.value = ex?.lpa ?? 0
  vpa.value = ex?.vpa ?? 0
  dividend.value = ex?.dividend ?? 0
  sectorPL.value = ex?.pl ?? 0
  sectorPlConta.value = sectorPL.value > 0
  aplicandoSeed = false
}

function usarExemplo() {
  requisicao++
  preencher(EXAMPLES[activeTicker.value])
  estimado.value = false
  origemDados.value = 'exemplo'
}

// Tetos dos sliders são reativos: dado real acima do teto default expande o
// range (senão arrastar o slider depois da hidratação "engoliria" o valor;
// a página antiga usava inputs livres, sem teto).
const priceMax = ref(150)
const lpaMax = ref(20)
const vpaMax = ref(60)
const dividendMax = ref(10)
const plMax = ref(30)
function expandMax(target: Ref<number>, value: number) {
  if (value > target.value * 0.8) target.value = Math.ceil((value * 1.5) / 10) * 10
}

function aplicarBase(base: BaseDaCalculadora) {
  preencher(base)
  empresa.value = base.nome ? { ticker: activeTicker.value, nome: base.nome } : null
  dataCotacao.value = base.data
  estimado.value = base.estimado
  origemDados.value = 'mercado'
  expandMax(priceMax, base.brutos.price)
  expandMax(lpaMax, base.brutos.lpa)
  expandMax(vpaMax, base.brutos.vpa)
  expandMax(dividendMax, base.brutos.dividend)
  expandMax(plMax, base.brutos.pl)
}

// Somente a última consulta pode preencher os campos. Uma edição em andamento
// também invalida a consulta, inclusive se o P/L do setor chegar depois.
const falhaRestaurar = ref(false)
async function seedFromBackend(t: string, restaurar = false) {
  const anterior = restaurar && origemDados.value === 'manual' ? { ...dados.value } : null
  falhaRestaurar.value = false
  const id = ++requisicao
  origemDados.value = 'carregando'
  estimado.value = false
  dataCotacao.value = null
  preencher()
  try {
    const base = await baseDaCalculadora('/api/backend', t)
    if (id !== requisicao) return
    if (anterior && !(base.dividend > 0 || base.vpa > 0 || (base.lpa > 0 && base.pl))) {
      throw new Error('Sem dados suficientes para restaurar')
    }
    aplicarBase(base)
  } catch {
    if (id !== requisicao) return
    if (anterior) {
      preencher({ ...anterior, pl: anterior.sectorPL })
      origemDados.value = 'manual'
      falhaRestaurar.value = true
    } else origemDados.value = 'indisponivel'
  }
}

function selectTicker(t: string) {
  if (!codigoInvalido.value && t === activeTicker.value && route.query.price == null) return seedFromBackend(t, true)
  const query: typeof route.query = { ...route.query, ticker: t }
  for (const key of ['price', 'lpa', 'vpa', 'dividend', 'sectorPL', 'exemplo', 'alerta', 'ajustar']) delete query[key]
  return navigateTo({ path: '/calculadora/preco-teto', query })
}

const link = computed(() => linkSimulacao('/calculadora/preco-teto', {
  ticker: activeTicker.value, price: price.value, lpa: lpa.value, vpa: vpa.value,
  dividend: dividend.value, sectorPL: sectorPlConta.value ? sectorPL.value : 0,
  exemplo: origemDados.value === 'exemplo' ? 1 : 0,
}))

// Os valores de um link são uma simulação. Uma cotação nova não deve substituí-los.
function aplicarSimulacao() {
  const q = route.query
  if (symbolShape(activeTicker.value) !== 'b3') return false
  const campos = [
    [q.price, price, priceMax], [q.lpa, lpa, lpaMax], [q.vpa, vpa, vpaMax],
    [q.dividend, dividend, dividendMax], [q.sectorPL, sectorPL, plMax],
  ] as const
  const valores = campos.map(([raw]) => numeroSimulacao(raw))
  if (valores.some(n => n == null)) return false
  const exemplo = q.exemplo === '1' && origemDados.value === 'exemplo'
    && campos.every(([, ref], i) => ref.value === valores[i])
  campos.forEach(([, campo, max], i) => {
    campo.value = valores[i]!
    expandMax(max, campo.value)
  })
  sectorPlConta.value = sectorPL.value > 0
  origemDados.value = exemplo ? 'exemplo' : 'manual'
  return true
}

// Abrir ou fechar o chat não apaga uma simulação em andamento.
const parametros = computed(() => JSON.stringify(['ticker', 'price', 'lpa', 'vpa', 'dividend', 'sectorPL', 'exemplo', 'ajustar'].map(k => route.query[k])))
// Só a abertura pública sem simulação usa a base de mercado embutida no HTML.
// O envelope não nulo evita uma segunda consulta na hidratação após falha.
// Na navegação interna a página troca na hora e o número entra depois (como
// em A): a base embutida só serve ao SSR e à hidratação dele.
const config = useRuntimeConfig()
const nuxtApp = useNuxtApp()
const cacheDaResposta = import.meta.server ? useResponseHeader('cache-control') : null
const inicial = !queryTicker.value && route.query.price == null && (import.meta.server || nuxtApp.isHydrating)
  ? (await useAsyncData('teto:abertura:ITUB4', async () => {
      if (!import.meta.server) return { mercado: await baseDaCalculadora('/api/backend', 'ITUB4').catch(() => null) }
      const base = String(config.backendDirectBase || 'https://redentia-api.saraivada.com/api')
      // Teto total de espera (NUXT_PRECO_TETO_ESPERA_MS): só corta a cauda.
      const { mercado, completa } = await baseDaAberturaNoServidor(base, 'ITUB4', Number(config.precoTetoEsperaMs) || 1500)
      if (!completa && cacheDaResposta) cacheDaResposta.value = 'private, no-store'
      return { mercado }
    })).data.value
  : null
if (cacheDaResposta && inicial && !inicial.mercado) cacheDaResposta.value = 'private, no-store'
let primeira = true
watch(parametros, () => {
  const abertura = primeira ? inicial : null
  primeira = false
  requisicao++
  falhaRestaurar.value = false
  mostrarCalculo.value = route.query.ajustar === '1'
  const t = activeTicker.value
  estimado.value = false
  dataCotacao.value = null
  origemDados.value = EXAMPLES[t] ? 'exemplo' : 'carregando'
  preencher(EXAMPLES[t])
  if (!codigoInvalido.value && aplicarSimulacao()) return
  preencher()
  origemDados.value = 'carregando'
  if (abertura && t === 'ITUB4') {
    if (abertura.mercado) aplicarBase(abertura.mercado)
    else origemDados.value = 'indisponivel'
  } else if (import.meta.client) void seedFromBackend(t)
}, { immediate: true })
onBeforeUnmount(() => { requisicao++ })
// SSR sem mercado (falha transitória da API): o cliente tenta uma vez, em vez
// de congelar o estado indisponível que veio no HTML.
onMounted(() => {
  if (inicial && !inicial.mercado && origemDados.value === 'indisponivel' && activeTicker.value === 'ITUB4') {
    void seedFromBackend('ITUB4')
  } else if (inicial?.mercado && origemDados.value === 'mercado' && activeTicker.value === 'ITUB4') {
    void relerAbertura(inicial.mercado)
  }
})
// O HTML com o número pode ter a idade da borda (até 15 min + revalidação). A
// página publicada lia a cotação a cada visita: depois de hidratar, sem segurar
// nada, o cliente relê a base uma vez (a mesma conta) e só troca os números se
// ela mudou. Uma edição, outra consulta ou a saída descartam a releitura
// (revisão da leva 2a, P1). O HTML só vai para a borda com a base completa:
// a releitura só o troca por outra base completa e não mais velha, e nunca
// depois de a pessoa entrar num campo dos valores (revisão da leva 2b, A1/A8).
let mexeuNosValores = false
function entrouNosValores() { mexeuNosValores = true }
async function relerAbertura(daPagina: BaseDaCalculadora) {
  const id = requisicao
  const lida = await baseDaCalculadoraComCompletude('/api/backend', 'ITUB4').catch(() => null)
  const base = lida?.completa ? lida.base : null
  if (!base || id !== requisicao || mexeuNosValores || origemDados.value !== 'mercado' || activeTicker.value !== 'ITUB4') return
  if (daPagina.data && (!base.data || base.data < daPagina.data)) return
  if (mesmaBaseDaCalculadora(base, daPagina)) return
  aplicarBase(base)
}

// A matemática (porte exato de calculateFairPrice do FairPrice.vue antigo) saiu
// daqui pra app/utils/preco-teto.ts em 03/08/2026, sem mudar um número: as
// páginas /calculadora/preco-teto/{metodo} usam a MESMA conta, e fórmula de
// valuation duplicada em dois arquivos é divergência silenciosa esperando
// acontecer entre duas páginas que prometem o mesmo resultado.
// Links pras páginas por método. Derivados do registry pra não duplicar lista.
const metodoLinks = Object.values(PRECO_TETO_METODOS).map((mm) => ({
  slug: mm.slug,
  rotulo: mm.h1,
  formula: mm.formula,
}))

const dados = computed(() => ({
  price: price.value, lpa: lpa.value, vpa: vpa.value, dividend: dividend.value,
  sectorPL: sectorPlConta.value ? sectorPL.value : 0,
}))
const results = computed(() => {
  const calculo = computeAll(dados.value)
  return calculo && calculo.consensus.averageFairPrice > 0 ? calculo : null
})

function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) value = 0
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

/* ————— textos dos sliders + presets ————— */
const priceTxt = computed(() => price.value > 0 ? formatCurrency(price.value) : 'Informar')
const lpaTxt = computed(() => lpa.value > 0 ? formatCurrency(lpa.value) : 'Informar')
const vpaTxt = computed(() => vpa.value > 0 ? formatCurrency(vpa.value) : 'Informar')
const dividendTxt = computed(() => dividend.value > 0 ? formatCurrency(dividend.value) : 'Informar')
const sectorPLTxt = computed(() => sectorPL.value > 0 ? sectorPL.value.toLocaleString('pt-BR') : 'Informar')

// Abrir os detalhes não altera a origem dos dados. Só uma edição invalida a busca em curso.
function editar() {
  falhaRestaurar.value = false
  requisicao++
  estimado.value = false
  origemDados.value = 'manual'
}

// P/Ls típicos citados no próprio conteúdo (bancos 8-12, varejo 12-18,
// tecnologia 20-30, petróleo do exemplo PETR4)
const plPresets = [
  { label: 'Petróleo 6', value: 6 },
  { label: 'Bancos 10', value: 10 },
  { label: 'Varejo 15', value: 15 },
  { label: 'Tecnologia 25', value: 25 },
]

/* ————— dados de conteúdo (texto verbatim da página antiga) ————— */

// Bloco server-rendered. A lista de "ações populares" e esta levam à página
// /calculadora/preco-teto/{TICKER}. Estática de propósito: não depende do
// fetch client-only de /tickers-full. A página do ticker aponta para /asset.
const ACOES_BUSCADAS = [
  { ticker: 'PETR4', name: 'Petrobras' },
  { ticker: 'PETR3', name: 'Petrobras ON' },
  { ticker: 'VALE3', name: 'Vale' },
  { ticker: 'ITUB4', name: 'Itaú' },
  { ticker: 'ITUB3', name: 'Itaú ON' },
  { ticker: 'BBDC4', name: 'Bradesco' },
  { ticker: 'BBDC3', name: 'Bradesco ON' },
  { ticker: 'BBAS3', name: 'Banco do Brasil' },
  { ticker: 'SANB11', name: 'Santander' },
  { ticker: 'SANB4', name: 'Santander PN' },
  { ticker: 'ABEV3', name: 'Ambev' },
  { ticker: 'WEGE3', name: 'WEG' },
  { ticker: 'B3SA3', name: 'B3' },
  { ticker: 'ITSA4', name: 'Itaúsa' },
  { ticker: 'BPAC11', name: 'BTG Pactual' },
  { ticker: 'BPAC5', name: 'BTG PN' },
  { ticker: 'BBSE3', name: 'BB Seguridade' },
  { ticker: 'EQTL3', name: 'Equatorial' },
  { ticker: 'RENT3', name: 'Localiza' },
  { ticker: 'SUZB3', name: 'Suzano' },
  { ticker: 'RADL3', name: 'RaiaDrogasil' },
  { ticker: 'PRIO3', name: 'PRIO' },
  { ticker: 'EMBJ3', name: 'Embraer' },
  { ticker: 'VIVT3', name: 'Telefônica' },
  { ticker: 'TIMS3', name: 'TIM' },
  { ticker: 'UGPA3', name: 'Ultrapar' },
  { ticker: 'VBBR3', name: 'Vibra' },
  { ticker: 'GGBR4', name: 'Gerdau' },
  { ticker: 'CMIG4', name: 'Cemig' },
  { ticker: 'CPLE3', name: 'Copel' },
  { ticker: 'EGIE3', name: 'Engie' },
  { ticker: 'SBSP3', name: 'Sabesp' },
  { ticker: 'TOTS3', name: 'Totvs' },
  { ticker: 'LREN3', name: 'Renner' },
  { ticker: 'MGLU3', name: 'Magazine Luiza' },
  { ticker: 'RDOR3', name: 'Rede D\'Or' },
  { ticker: 'TAEE11', name: 'Taesa' },
  { ticker: 'TAEE3', name: 'Taesa ON' },
  { ticker: 'BRBI11', name: 'BR Partners' },
  { ticker: 'KLBN11', name: 'Klabin' },
  { ticker: 'DIRR3', name: 'Direcional' },
  { ticker: 'JHSF3', name: 'JHSF' },
  { ticker: 'EVEN3', name: 'Even' },
  { ticker: 'ALUP11', name: 'Alupar' },
  { ticker: 'CXSE3', name: 'Caixa Seguridade' },
  { ticker: 'RAIL3', name: 'Rumo' },
  { ticker: 'MULT3', name: 'Multiplan' },
]

const popularTickers = [
  { ticker: 'PETR4', name: 'Petrobras' },
  { ticker: 'ITUB4', name: 'Itaú Unibanco' },
  { ticker: 'VALE3', name: 'Vale' },
  { ticker: 'BBAS3', name: 'Banco do Brasil' },
  { ticker: 'BBDC4', name: 'Bradesco' },
  { ticker: 'BBSE3', name: 'BB Seguridade' },
  { ticker: 'WEGE3', name: 'WEG' },
  { ticker: 'ITSA4', name: 'Itaúsa' },
  { ticker: 'B3SA3', name: 'B3' },
  { ticker: 'MGLU3', name: 'Magazine Luiza' },
  { ticker: 'ABEV3', name: 'Ambev' },
  { ticker: 'SUZB3', name: 'Suzano' },
  { ticker: 'RENT3', name: 'Localiza' },
]

const acoes = [...new Map([...popularTickers, ...ACOES_BUSCADAS].map(a => [a.ticker, a])).values()]
const mostrarTodas = ref(false)
const aporte = computed(() => aporteCarteira(activeTicker.value))

const indicatorItems = [
  { strong: 'P/L (Preço/Lucro):', text: ' quantos anos de lucro o preço atual representa. Bancos 8-12, varejo 12-18, tecnologia 20-30.' },
  { strong: 'P/VP (Preço/Valor Patrimonial):', text: ' quantas vezes o patrimônio líquido o preço representa. Abaixo de 1,5 é o limite Graham; abaixo de 1,0 indica desconto sobre o valor contábil.' },
  { strong: 'ROE (Retorno sobre Patrimônio):', text: ' quanto a empresa gera de lucro para cada R$ 1 de patrimônio. Bom: acima de 15% ao ano; excelente: acima de 20%.' },
  { strong: 'ROIC (Retorno sobre Capital Investido):', text: ' mede eficiência operacional descontando dívida. ROIC acima do custo de capital (~12% no Brasil) significa que a empresa cria valor.' },
  { strong: 'Dívida Líquida/EBITDA:', text: ' quantos anos de geração de caixa para quitar a dívida. Saudável: abaixo de 3x; alerta: acima de 4x.' },
  { strong: 'Margem Líquida:', text: ' percentual do faturamento que vira lucro. Varia por setor: bancos 25-35%, varejo 2-6%, software 15-30%.' },
  { strong: 'Payout:', text: ' percentual do lucro distribuído em dividendos. Sustentável: 40-60% para empresas tradicionais; FIIs distribuem 95%+ por lei.' },
  { strong: 'Dividend Yield (DY):', text: ' dividendos anuais sobre o preço atual. Bazin exige no mínimo 6% para considerar a ação atrativa.' },
]

const porcentagem = (n: number) => Math.abs(n).toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 1 })
const comparacao = computed(() => {
  const teto = results.value?.consensus.averageFairPrice
  if (!teto) return null
  const diferenca = diferencaSobreTeto(price.value, teto)
  if (diferenca == null || Math.abs(diferenca) < .0005) return null
  return {
    teto: porcentagem(results.value!.consensus.averageMargin) + (teto > price.value ? ' acima' : ' abaixo'),
    preco: porcentagem(diferenca) + (teto > price.value ? ' abaixo' : ' acima'),
  }
})

const exemplos = Object.entries(EXAMPLES).map(([ticker, ex]) => {
  const { price, lpa, vpa, dividend, pl } = ex
  const calc = computeAll({ price, lpa, vpa, dividend, sectorPL: pl })!
  const n = (valor: number) => valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
  return {
    ticker, nome: ticker === 'ITUB4' ? 'Itaú Unibanco' : 'Petrobras',
    valor: formatCurrency(calc.consensus.averageFairPrice), preco: formatCurrency(price),
    margem: porcentagem(calc.consensus.averageMargin),
    contas: [
      ['Graham', '√(22,5 × ' + n(lpa) + ' × ' + n(vpa) + ')', formatCurrency(calc.graham.fairPrice)],
      ['Bazin', n(dividend) + ' ÷ 0,06', formatCurrency(calc.bazin.fairPrice)],
      ['P/L setorial', n(lpa) + ' × ' + pl, formatCurrency(calc.plSector.fairPrice)],
      ['Valor patrimonial', n(vpa) + ' × 1,5', formatCurrency(calc.bookValue.fairPrice)],
    ],
    href: linkSimulacao('/calculadora/preco-teto', { ticker, price, lpa, vpa, dividend, sectorPL: pl, exemplo: 1 }) + '#teto',
  }
})

const howToSteps = [
  { title: 'Escolha o ativo', html: 'Toque no código ao lado do nome da empresa e busque uma ação ou fundo imobiliário.' },
  { title: 'Confira os valores', html: 'Em “Ajustar valores”, confira o preço, o lucro e o patrimônio por ação, os proventos dos últimos 12 meses e o P/L médio do setor.' },
  { title: 'Compare os métodos', html: 'A linha pontilhada marca o preço usado. À esquerda ficam os tetos menores que o preço, à direita os maiores. Toque em um método para abrir a conta.' },
  { title: 'Leia a média', html: 'Somamos os tetos disponíveis e dividimos pelo número de métodos usados. Se faltar algum dado, o método fica fora da média.' },
  { title: 'Analise outros fundamentos', html: 'Preço teto é um filtro, não a decisão final. Avalie também: endividamento, ROE, crescimento de receita, perspectivas do setor e qualidade da gestão.' },
]

const limitCards = [
  { title: 'Empresas de crescimento (growth)', body: 'Empresas como Magazine Luiza, Mercado Livre, que crescem rápido mas têm lucro baixo ou prejuízo, não funcionam bem com essas fórmulas. Prefira análise de múltiplos de receita ou fluxo de caixa descontado.' },
  { title: 'Empresas com prejuízo', body: 'Se o LPA é negativo, as fórmulas não funcionam. A empresa pode estar em reestruturação ou em setor cíclico no momento ruim.' },
  { title: 'Setores muito cíclicos', body: 'Commodities (mineração, siderurgia) têm lucros que variam muito. Use LPA médio de vários anos ou análise de ciclos.' },
  { title: 'Empresas com dívida altíssima', body: 'Se a empresa está super endividada, o valor patrimonial pode estar inflado. Verifique Dívida Líquida / EBITDA antes.' },
]

const tipCards = [
  { title: '1. Use como filtro inicial', body: 'Calcule o preço teto de 10-20 ações que você gosta. Descarte as que estão muito acima do teto. Foque análise profunda nas que estão abaixo.' },
  { title: '2. Combine com outros indicadores', body: 'Não use apenas preço teto. Veja também: ROE > 15%, Dívida/EBITDA < 3, Crescimento de receita > 5% a.a., Payout sustentável.' },
  { title: '3. Exija margem de segurança', body: 'Graham tratava a margem como filtro da régua, não como ordem. Uma distância de pelo menos 20% abaixo do teto é a folga que o método pede. Em crise, a distância pode chegar a 40-50%. Continua sendo distância, não recomendação.' },
  { title: '4. Reavalie periodicamente', body: 'Fundamentos mudam. Uma ação que estava barata pode ficar cara se o lucro cair. Recalcule após cada balanço trimestral.' },
  { title: '5. Entenda o porquê', body: 'Se uma ação está 50% abaixo do preço teto, investigue o porquê. A distância pode ser margem na régua ou um problema que o mercado já colocou no preço.' },
  { title: '6. Seja paciente', body: 'Value investing exige paciência. Pode levar meses ou anos para o mercado reconhecer o valor. Não espere ganhos rápidos.' },
]

// Rankings relacionados — listas atualizadas que ampliam a analise do
// preco teto (Graham, Bazin, upside potencial).
const relatedRankings = [
  { to: '/ranking/mais-baratas-graham', title: 'Ações mais baratas pelo Graham', sub: 'Maior desconto em relação ao preço justo de Graham' },
  { to: '/ranking/mais-baratas-bazin', title: 'Ações mais baratas pelo Bazin', sub: 'Top desconto pelo método de Décio Bazin' },
  { to: '/ranking/maior-potencial-upside', title: 'Maior potencial de upside', sub: 'Consenso de analistas vs preço atual' },
]

// FAQs verbatim da página antiga (11). O FAQPage JSON-LD é emitido pelo
// NuFaqAccordion — fonte única, mesmo padrão do app antigo.
const faqItems: NuFaqItem[] = [
  { q: 'O que é preço teto e por que calcular?', a: 'Preço teto é o valor máximo que a régua de um método aceita para uma ação, a partir dos fundamentos e de uma margem de segurança. Cotação abaixo do teto significa margem em relação a essa régua; cotação acima significa que o preço passou do teto. Não é recomendação de compra ou venda.' },
  { q: 'Qual a diferença entre preço teto e preço justo?', a: 'São praticamente sinônimos. "Preço teto" enfatiza o limite máximo aceitável de compra (com margem de segurança); "preço justo" enfatiza o valor intrínseco da empresa pelos fundamentos. As 4 metodologias (Graham, Bazin, P/L Setorial, VPA) calculam o preço justo, e por convenção esse valor é tratado como o preço teto, ou seja, o limite acima do qual a ação fica cara.' },
  { q: 'Qual a melhor metodologia: Graham ou Bazin?', a: 'Depende do perfil. Bazin é ideal para quem busca renda passiva com dividendos e exige DY mínimo de 6% ao ano. Graham é mais conservador e equilibra lucro e patrimônio líquido, sendo ideal para empresas maduras e rentáveis. Na prática, use as duas e compare com P/L setorial e VPA para ter uma visão completa.' },
  { q: 'Se a ação está abaixo do preço teto, é garantia de boa compra?', a: 'Não. O preço teto é um filtro inicial, não uma garantia e não uma recomendação. A cotação pode estar abaixo do teto porque o mercado antecipa problemas: queda de lucro, concorrência, setor em declínio ou mudança regulatória. Investigar o porquê evita ler um desconto como margem quando o problema está no balanço.' },
  { q: 'Como calcular a margem de segurança?', a: 'Margem de Segurança = (Preço Teto − Preço Atual) ÷ Preço Teto × 100. Se o teto é R$ 40 e a ação está R$ 30, a margem é de 25%. Benjamin Graham sugeria no mínimo 20% a 30% de margem como folga da régua. Quanto maior a margem, maior a distância até o teto. Não é recomendação de compra ou venda.' },
  { q: 'A calculadora serve para FIIs (Fundos Imobiliários)?', a: 'Parcialmente. Para FIIs use principalmente o Método Bazin (Dividendo ÷ Yield mínimo) e a análise de P/VP. Um bom FII costuma ter P/VP abaixo de 1,0, DY acima de 8% e vacância baixa. A fórmula de Graham não se aplica bem porque FIIs não têm "lucro" tradicional.' },
  { q: 'E para empresas de crescimento como Magazine Luiza?', a: 'As fórmulas tradicionais de preço teto não capturam bem growth stocks. Empresas que reinvestem todo o lucro têm LPA baixo ou negativo, mas podem ter um futuro excelente. Para essas, prefira múltiplos de receita (P/S ou EV/Sales), fluxo de caixa descontado (DCF) ou comparação com pares de mercado.' },
  { q: 'Com que frequência devo recalcular o preço teto?', a: 'Recalcule trimestralmente, após cada balanço da empresa. LPA, VPA e dividendos mudam a cada trimestre. Se você acompanha a empresa de perto, revise a cada 3 meses. Para investidores de longo prazo, uma vez por ano pode bastar, desde que não haja eventos materiais no meio do caminho.' },
  { q: 'De onde vêm os dados da calculadora?', a: 'A Aportou utiliza dados públicos da B3 (Bolsa brasileira), Comissão de Valores Mobiliários (CVM) e demonstrações financeiras oficiais das empresas, atualizados automaticamente após cada pregão e divulgação de balanço.' },
  { q: 'Vale usar preço teto para small caps?', a: 'Sim, com cautela. Small caps tendem a ter P/L mais alto porque o mercado paga pelo crescimento futuro. Use P/L setorial ajustado para small caps (15-20), exija margem de segurança maior (30-40%) e diversifique, já que esses papéis têm volatilidade e risco de liquidez maiores.' },
  { q: 'O que fazer se as 4 metodologias derem resultados muito diferentes?', a: 'É normal. Cada método olha a empresa por um ângulo. Se Graham, Bazin, P/L e VPA divergem bastante, dê mais peso ao método que faz mais sentido para aquela empresa: bancos tendem a responder bem a VPA e P/L, pagadoras de dividendos ao Bazin, industriais a Graham. Use a média ponderada como consenso.' },
  // Busca real (autocomplete Google, 24 nov 2026, 10:03 UTC). Entra no mesmo
  // array do acordeão, que emite o único FAQPage da página.
  { q: 'O que é preço teto de uma ação?', a: 'Preço teto de uma ação é o valor máximo que a régua de um método aceita, calculado com fundamentos como lucro por ação, valor patrimonial e dividendos dos últimos 12 meses. Esta calculadora mostra quatro réguas: Graham, raiz de 22,5 × LPA × VPA; Bazin, dividendo de 12 meses ÷ 0,06; P/L setorial, LPA × P/L médio do setor; e valor patrimonial, VPA × 1,5. Cotação abaixo do teto é distância até essa régua. Cotação acima significa que o preço passou do teto. Não é recomendação de compra ou venda.' },
  { q: 'O que é preço teto de Bazin?', a: 'O preço teto de Bazin é o dividendo por ação dos últimos 12 meses dividido pelo dividend yield mínimo da régua. Na régua clássica de Décio Bazin, esse rendimento é 6% ao ano, escrito como 0,06. A conta olha o dividendo já pago. Não diz o que a empresa vai distribuir depois e não é recomendação de compra ou venda. A página do método escreve a fórmula e um exemplo hipotético fechado.' },
  { q: 'O que é preço teto projetivo?', a: 'O preço teto projetivo aplica a régua de Bazin ao dividendo estimado do próximo ciclo, não ao dividendo já pago: dividendo projetado dividido pelo yield desejado. Com crescimento zero, o projetivo repete o Bazin, porque sem estimativa não há projeção. A premissa entra dividida por um número pequeno, então um erro de dividendo futuro muda bastante o teto. É um cenário, não um fato e não uma recomendação de compra ou venda.' },
  { q: 'Qual a fórmula do preço teto de Bazin?', a: 'Preço teto de Bazin = dividendos por ação dos últimos 12 meses ÷ 0,06. O 0,06 é o yield de 6% ao ano da régua clássica. Em um exemplo hipotético, R$ 1,20 de dividendos por ação levam a R$ 20,00, porque 1,20 ÷ 0,06 = 20. Trocar o percentual produz outra régua e deixa de ser o preço teto de Bazin. O número é estimativa educacional, não recomendação de compra ou venda.' },
  { q: 'Qual a diferença entre o preço teto de Bazin e o de Graham?', a: 'Bazin divide o dividendo dos últimos 12 meses por 0,06. Graham tira a raiz de 22,5 × LPA × VPA e não usa o dividendo. As duas contas olham números diferentes da mesma empresa, então os tetos podem se afastar. Esta calculadora mostra as duas e a média dos métodos que têm número. Nenhuma das duas é recomendação de compra ou venda.' },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Preço Teto', path: '/calculadora/preco-teto' },
]
const veja = linksVejaTambem({ pagina: 'preco-teto' })

usePageSeo({
  title: 'Calculadora de Preço Teto 2026 - Grátis',
  // Description (06/12/2026, GSC): na busca "preço teto" a página fica em ~4,6
  // e o snippet não dizia o que a pessoa ganha. Agora promete o que a página
  // entrega: resultado em segundos, grátis e sem cadastro (a conta roda no
  // navegador com o /tickers-full e os fundamentos públicos; só o alerta pede
  // conta). 137 caracteres, dentro do teto de 155 (utils/serp.ts).
  description:
    'Calcule o preço teto de uma ação da B3 por Graham, Bazin, P/L e VPA. Resultado em segundos, grátis e sem cadastro: é só digitar o ticker.',
  path: '/calculadora/preco-teto',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Calculadora de Preço Teto ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Calculadora gratuita de preço teto para ações da B3. Calcula Graham, Bazin, P/L setorial e valor patrimonial automaticamente a partir do ticker.',
      featureList: [
        'Cálculo automático a partir do ticker',
        'Fórmula de Benjamin Graham',
        'Método Décio Bazin',
        'P/L Setorial',
        'Valor Patrimonial (VPA x 1.5)',
        'Margem de segurança por metodologia',
        'Consenso dos métodos com número',
        'Comparação visual entre métodos',
      ],
      about: [
        { '@type': 'Organization', name: 'B3', url: 'https://www.b3.com.br' },
        { '@type': 'Organization', name: 'CVM', url: 'https://www.gov.br/cvm' },
        { '@type': 'Person', name: 'Benjamin Graham' },
      ],
    },
    // FAQPage schema é emitido pelo <NuFaqAccordion> via useHead — fonte unica.
  ],
})
</script>

<template>
  <div>
    <p v-if="codigoInvalido" class="pt__invalido" role="status">Código inválido. Mostrando ITUB4. Selecione outro ativo para mudar a consulta.</p>
    <CalcTetoPainel :ticker="activeTicker" :nome="empresa?.ticker === activeTicker ? empresa.nome : undefined" :dados="dados" :data="dataCotacao" :origem="origemDados" :estimado="estimado"
      :link="link" :editando="mostrarCalculo" :pode-exemplo="origemDados === 'indisponivel' && !!EXAMPLES[activeTicker]"
      @trocar="selectTicker" @ajustar="mostrarCalculo = !mostrarCalculo" @exemplo="usarExemplo" @repetir="seedFromBackend(activeTicker)">
      <template #editor>
        <div class="pt__dados" @focusin="entrouNosValores">
          <div class="pt__editar">
            <strong>Valores de {{ activeTicker }}</strong>
            <button type="button" :disabled="origemDados === 'carregando'" @click="seedFromBackend(activeTicker, true)">Restaurar dados</button>
          </div>
          <span class="pt__dado">Preço <CalcFraseCampo @update:model-value="editar" v-model="price" livre :casas="2" rotulo="Preço Atual (R$)" :min="1" :max="priceMax" :passo="0.5" :texto="priceTxt" prefixo="R$" /></span>
          <span class="pt__dado">Lucro por ação <CalcFraseCampo @update:model-value="editar" v-model="lpa" livre :casas="2" rotulo="Lucro por Ação - LPA (R$)" :min="0" :max="lpaMax" :passo="0.1" :texto="lpaTxt" prefixo="R$" /></span>
          <span class="pt__dado">Valor patrimonial <CalcFraseCampo @update:model-value="editar" v-model="vpa" livre :casas="2" rotulo="Valor Patrimonial - VPA (R$)" :min="0" :max="vpaMax" :passo="0.5" :texto="vpaTxt" prefixo="R$" /></span>
          <span class="pt__dado">Dividendo anual <CalcFraseCampo @update:model-value="editar" v-model="dividend" livre :casas="2" rotulo="Dividendo Anual (R$)" :min="0" :max="dividendMax" :passo="0.1" :texto="dividendTxt" prefixo="R$" /></span>
          <span class="pt__dado">P/L do setor <CalcFraseCampo @update:model-value="editar" v-model="sectorPL" livre :casas="2" rotulo="P/L Médio do Setor" :min="1" :max="plMax" :passo="0.5" :texto="sectorPLTxt" :atalhos="plPresets" /></span>
          <p v-if="falhaRestaurar" role="status" class="pt__dica">Não foi possível atualizar. Mantivemos seus valores.</p>
          <p v-else-if="!sectorPlConta || !lpa || !vpa || !dividend" class="pt__dica">Só os métodos com dados suficientes entram na média.</p>
        </div>
      </template>
    </CalcTetoPainel>

    <section class="pt__populares" aria-labelledby="titulo-acoes">
      <div class="pt__cab">
        <h2 id="titulo-acoes">Ações mais buscadas</h2>
        <button type="button" class="pt__mais" aria-controls="acoes-teto" :aria-expanded="mostrarTodas" @click="mostrarTodas = !mostrarTodas">
          {{ mostrarTodas ? 'Ver menos' : 'Ver todas' }}
        </button>
      </div>
      <div id="acoes-teto" class="pt__tickers" :class="{ 'pt__tickers--todas': mostrarTodas }">
        <NuxtLink v-for="t in acoes" :key="t.ticker" :to="`/calculadora/preco-teto/${t.ticker}`" class="pt__ticker">
          <CalcAtivoIcone :ticker="t.ticker" />
          <span>{{ t.ticker }}<small>{{ t.name }}</small></span>
        </NuxtLink>
      </div>
    </section>

    <div class="pt__abaixo"><NuWhatsApp faixa :aporte="aporte" /></div>

    <CalcGuia titulo="Guia de preço teto" :temas="['Como interpretar', 'Passo a passo', 'Métodos', 'Exemplos', 'Limitações', 'Glossário', 'Ferramentas']" prefixo="guia-teto">
      <template #tema0>
        <div class="pt__interpretar">

          <h2>Como ler o resultado de {{ activeTicker }}</h2>
          <p v-if="results">
            O preço teto de <strong>{{ formatCurrency(results.consensus.averageFairPrice) }}</strong>
            é a média das estimativas disponíveis. O preço usado foi <strong>{{ formatCurrency(price) }}</strong>.
          </p>
          <p v-if="comparacao">
            Com o preço como base, o teto fica <strong>{{ comparacao.teto }}</strong> dele.
            Se a base for o teto, o preço fica <strong>{{ comparacao.preco }}</strong> dele.
            A distância em reais é a mesma.
          </p>
          <p>A linha pontilhada indica o preço usado. Cada ponto mostra o teto de um método. Selecione a linha do método para conferir a fórmula e a margem.</p>
          <NuLinkSeta to="/guias/como-calcular-preco-teto">Ler o guia completo</NuLinkSeta>
        </div>
      </template>
      <template #tema1>
        <CalcSplit tone="white">
          <template #title>Simulador de preço teto grátis e online</template>
          <div class="pt__prose">
            <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
            <p>O preço teto é o valor máximo que a régua de um método aceita para uma ação, a partir dos fundamentos. Calcula-se por <strong>Graham</strong> (√(22.5×LPA×VPA)), <strong>Bazin</strong> (Dividendo÷0,06), <strong>P/L</strong> setorial ou <strong>VPA</strong>×1,5. Exemplo: ITUB4 com LPA R$ 3,50 e VPA R$ 18,00 tem preço teto Graham de R$ 37,65. Cotação abaixo desse número está abaixo da régua. Não é recomendação de compra.</p>
            <p>Use a calculadora acima para simular o preço teto de qualquer ação da B3 em segundos. O resultado é a distância até a régua, não uma orientação de compra ou venda.</p>
          </div>
        </CalcSplit>
        <CalcSplit tone="cream">
          <template #title>Como calcular o preço teto de uma ação</template>
          <template #dek>
            <p>A conta mais usada no Brasil é a de Décio Bazin: <strong>divida o dividendo anual da ação por 0,06</strong>. Uma ação que pagou R$ 3,00 por ação em 12 meses tem preço teto de R$ 50,00 (3 ÷ 0,06). Acima disso, o dividend yield cai abaixo dos 6% que o método exige. Os outros três métodos partem de lucro, patrimônio ou do múltiplo do setor, e a calculadora acima roda os quatro de uma vez em qualquer ação da B3.</p>
          </template>
          <div class="pt__band-body">
            <CalcSteps
              :steps="[
                { title: 'Escolha o método pelo tipo de empresa', html: 'Pagadora consistente de dividendos (bancos, energia, saneamento) pede <strong>Bazin</strong>. Empresa com lucro estável e patrimônio relevante pede <strong>Graham</strong>. Setor com múltiplo bem definido pede <strong>P/L setorial</strong>. Empresa cíclica ou com lucro negativo pede <strong>valor patrimonial</strong>.' },
                { title: 'Levante os números dos últimos 12 meses', html: 'Bazin precisa do <strong>dividendo por ação</strong> pago em 12 meses. Graham precisa de <strong>LPA</strong> (lucro por ação) e <strong>VPA</strong> (valor patrimonial por ação). Todos vêm do balanço, e a calculadora acima busca sozinha ao digitar o ticker.' },
                { title: 'Aplique a fórmula', html: 'Bazin: <strong>dividendo ÷ 0,06</strong>. Graham: <strong>√(22,5 × LPA × VPA)</strong>. P/L setorial: <strong>LPA × múltiplo do setor</strong>. Valor patrimonial: <strong>VPA × 1,5</strong>.' },
                { title: 'Compare com o preço de hoje', html: 'Preço de mercado abaixo do teto significa margem de segurança positiva. Acima do teto, o preço passou <strong>da régua daquele método</strong>. Isso descreve a conta, não o papel em termos absolutos.' },
                { title: 'Cruze os métodos antes de decidir', html: 'Um número sozinho engana. Quando Bazin e Graham apontam para a mesma faixa, a leitura é mais firme. Quando divergem muito, geralmente há um detalhe do balanço (dividendo extraordinário, prejuízo pontual, ativo reavaliado) que merece ser olhado antes de qualquer decisão.' },
              ]"
            />
            <div class="pt__prose pt__prose--gap">
              <p><strong>Exemplo completo, com números redondos:</strong> uma ação cotada a R$ 42,00 que pagou R$ 3,00 de dividendos em 12 meses, com LPA de R$ 4,00 e VPA de R$ 28,00.</p>
              <p>Por Bazin, o preço teto é 3,00 ÷ 0,06 = <strong>R$ 50,00</strong>. Por Graham, é √(22,5 × 4 × 28) = √2.520 = <strong>R$ 50,20</strong>. Os dois métodos convergem perto de R$ 50, e o papel negocia a R$ 42 — cerca de 16% de margem de segurança. Números ilustrativos, escolhidos para mostrar a mecânica.</p>
              <p>Vale a ressalva de sempre: preço teto é régua de disciplina, não previsão. Ele diz quanto <em>você</em> aceita pagar dado o que a empresa entrega hoje. Não diz que a ação vai subir, nem protege de uma tese que se deteriora.</p>
              <p><strong>Bazin.</strong> Dividendo por ação dos últimos 12 meses dividido por 0,06. É a conta do dividend yield mínimo de 6% ao ano. O passo a passo e a fórmula estão na <NuxtLink to="/calculadora/preco-teto/bazin">página do método de Bazin</NuxtLink>.</p>
              <p><strong>Barsi.</strong> Luiz Barsi trabalha com a mesma régua de 6%: dividendo dividido por 0,06. A aritmética é a do Bazin. O que ele acrescenta não é outra fórmula, e sim o filtro anterior à conta: anos seguidos de dividendo, dívida sob controle e um negócio que ele entende. Por isso não há uma equação separada.</p>
              <p><strong>Graham.</strong> Preço justo igual à raiz de 22,5 × LPA × VPA. O 22,5 é o produto do P/L máximo de 15 pelo P/VP máximo de 1,5, e a conta exige lucro e patrimônio positivos. A fórmula está na <NuxtLink to="/calculadora/preco-teto/graham">página da fórmula de Graham</NuxtLink>.</p>
              <p><strong>Projetivo.</strong> A mesma divisão do Bazin, aplicada ao dividendo estimado do próximo ciclo: (dividendo × (1 + crescimento)) ÷ 0,06. Com crescimento zero, o resultado é idêntico ao Bazin. O crescimento é premissa de quem calcula, não um dado publicado pela empresa. A conta está na <NuxtLink to="/calculadora/preco-teto/projetivo">página do preço teto projetivo</NuxtLink>.</p>
              <p>Nenhuma dessas contas é recomendação de compra ou venda. O preço teto diz até onde a régua do método chega com os números de hoje. Não diz o que fazer com o papel.</p>
              <p>O passo a passo das cinco fórmulas, os erros comuns e a diferença entre preço teto e preço justo estão no <NuxtLink to="/guias/como-calcular-preco-teto">guia de como calcular preço teto</NuxtLink>.</p>
            </div>
          </div>
        </CalcSplit>

        <CalcSplit tone="white">
          <template #title>O que é preço teto?</template>
          <div class="pt__prose">
            <p>O preço teto é o valor máximo que você deveria pagar por uma ação, considerando seus fundamentos e uma margem de segurança. É um conceito fundamental da análise fundamentalista, popularizado por Benjamin Graham (o "pai do value investing") e adaptado por investidores brasileiros como Décio Bazin.</p>
            <p>Diferente de apenas olhar o preço atual da ação, o preço teto considera indicadores como lucro, patrimônio, dividendos e múltiplos do setor para estimar um teto de preço. Se a cotação estiver abaixo desse teto, há margem em relação à régua do método. Se estiver acima, a cotação passou dessa régua. A distância descreve o cálculo. Não é recomendação de compra ou venda.</p>
          </div>
        </CalcSplit>
        <CalcBand tone="cream" title="Como usar a calculadora">
          <div class="pt__band-body"><CalcSteps :steps="howToSteps" /></div>
        </CalcBand>
      </template>
      <template #tema2>
        <CalcSplit tone="white">
          <template #title>Metodologias de cálculo</template>
          <template #left>
            <h3 class="pt__sub">1. Fórmula de Benjamin Graham</h3>
          </template>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              :terms="[
                { sym: 'LPA', desc: 'Lucro por Ação (últimos 12 meses)' },
                { sym: 'VPA', desc: 'Valor Patrimonial por Ação' },
                { sym: '22.5', desc: 'Constante de Graham (P/L 15 × P/VP 1.5)' },
              ]"
            >Preço Teto = √(22.5 × LPA × VPA)</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Graham defendia que empresas deveriam ser compradas com P/L máximo de 15 e P/VP máximo de 1.5. A fórmula combina esses dois critérios em um único número. É ideal para empresas maduras e lucrativas.</p>
          </div>
        </CalcSplit>

        <CalcSplit tone="cream" title-tag="h3" size="sm">
          <template #title>2. Método Bazin (dividendos)</template>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              tone="white"
              :terms="[
                { sym: 'Dividendo Anual', desc: 'Soma dos dividendos por ação nos últimos 12 meses' },
                { sym: '0.06 (6%)', desc: 'Dividend Yield mínimo aceitável segundo Bazin' },
              ]"
            >Preço Teto = Dividendo Anual ÷ 0.06</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Décio Bazin focava em dividendos consistentes. Segundo ele, uma ação só vale a pena se pagar pelo menos 6% de dividend yield. O método é excelente para quem busca renda passiva e empresas consolidadas que distribuem lucros regularmente.</p>
          </div>
        </CalcSplit>

        <CalcSplit tone="white" title-tag="h3" size="sm">
          <template #title>3. P/L setorial</template>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              :terms="[
                { sym: 'P/L Médio', desc: 'Média do Price/Earnings ratio das empresas do mesmo setor' },
              ]"
            >Preço Teto = LPA × P/L Médio do Setor</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Cada setor tem um P/L considerado "normal". Bancos costumam ter P/L de 8-12, enquanto tecnologia pode ter 20-30. Comparar com o setor evita julgar uma empresa por padrões inadequados.</p>
          </div>
        </CalcSplit>

        <CalcSplit tone="cream" title-tag="h3" size="sm">
          <template #title>4. Valor patrimonial (Graham modificado)</template>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              tone="white"
              :terms="[
                { sym: 'VPA', desc: 'Patrimônio Líquido ÷ Número de Ações' },
                { sym: '1.5', desc: 'Margem máxima sobre valor contábil (Graham)' },
              ]"
            >Preço Teto = VPA × 1.5</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Graham sugeria não pagar mais que 1.5x o valor patrimonial. Útil para empresas com muitos ativos tangíveis (bancos, seguradoras, indústrias). Menos efetivo para empresas de serviço ou tecnologia.</p>
          </div>
        </CalcSplit>

        <!-- ============ Indicadores (split: título gigante + card de lista) ============ -->
        <CalcSplit tone="white">
          <template #title>Indicadores de análise fundamentalista</template>
          <template #dek>
            <p>O preço teto é apenas uma parte da análise fundamentalista. Cruze o resultado com os indicadores de qualidade da empresa. Eles ajudam a ver se a distância até o teto vem do balanço ou de um múltiplo alto. Não é recomendação de compra ou venda.</p>
          </template>
          <div class="pt__card">
            <ul class="pt__ind-list">
              <li v-for="it in indicatorItems" :key="it.strong"><strong>{{ it.strong }}</strong>{{ it.text }}</li>
            </ul>
          </div>
        </CalcSplit>
      </template>
      <template #tema3>
        <CalcBand tone="cream" title="Exemplos com valores ilustrativos">
          <div class="pt__ex-grid">
            <article v-for="ex in exemplos" :key="ex.ticker">
              <h3 class="pt__ex-title"><CalcAtivoIcone :ticker="ex.ticker" /> {{ ex.nome }} ({{ ex.ticker }})</h3>
              <p class="pt__result-main">{{ ex.valor }}</p>
              <p class="pt__result-sub">Teto médio {{ ex.margem }} acima do preço de {{ ex.preco }}.</p>
              <dl class="pt__ex-contas">
                <div v-for="[nome, conta, valor] in ex.contas" :key="nome">
                  <dt>{{ nome }}<small>{{ conta }}</small></dt>
                  <dd>{{ valor }}</dd>
                </div>
              </dl>
              <NuLinkSeta :to="ex.href">Abrir exemplo de {{ ex.ticker }}</NuLinkSeta>
            </article>
          </div>
        </CalcBand>
      </template>
      <template #tema4>
        <CalcSplit tone="white">
          <template #title>Value investing vs. growth investing</template>
          <template #dek>
            <p>A calculadora de preço teto é uma ferramenta clássica do value investing, escola que busca empresas negociadas abaixo do valor intrínseco. Antes de aplicar as fórmulas, vale entender se o ativo analisado faz sentido pra essa filosofia ou se ele pertence ao outro lado, growth investing.</p>
          </template>
          <div class="pt__tiles pt__tiles--two">
            <div class="pt__tile">
              <h4 class="pt__h4">Value investing</h4>
              <p class="pt__card-p">
                Foco em preço teto, fórmulas Graham e Bazin, dividendos consistentes, ROE alto, P/L baixo e margem de segurança. O investidor procura empresas maduras pagando bom dividendo, com lucro previsível e múltiplos esticados pra baixo. Resultado costuma vir devagar, com renda recorrente.
              </p>
              <p class="pt__card-small">Exemplos clássicos na B3: ITUB4, BBAS3, TAEE11.</p>
            </div>
            <div class="pt__tile">
              <h4 class="pt__h4">Growth investing</h4>
              <p class="pt__card-p">
                Foco em receita crescente, reinvestimento de lucros e expansão de margem futura. P/L alto é tolerado quando justificado por crescimento de dois dígitos por vários anos. As fórmulas tradicionais subestimam essas empresas porque o lucro presente é pequeno comparado ao potencial. Para essas, prefira múltiplos de receita (P/S, EV/Sales) ou fluxo de caixa descontado (DCF).
              </p>
              <p class="pt__card-small">Exemplos: WEGE3, MGLU3 (em fase forte), Stone, Magalu nos anos bons.</p>
            </div>
          </div>
        </CalcSplit>

        <!-- ============ Limitações (banda com grid de tiles) ============ -->
        <CalcBand tone="cream" title="Limitações e quando não usar">
          <div class="pt__tiles">
            <div v-for="c in limitCards" :key="c.title" class="pt__tile pt__tile--negative">
              <h4 class="pt__h4">{{ c.title }}</h4>
              <p class="pt__card-p">{{ c.body }}</p>
            </div>
          </div>
        </CalcBand>

        <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
        <CalcBand tone="white" title="Dicas para investir com preço teto">
          <div class="pt__tiles">
            <div v-for="c in tipCards" :key="c.title" class="pt__tile">
              <h4 class="pt__h4">{{ c.title }}</h4>
              <p class="pt__card-p">{{ c.body }}</p>
            </div>
          </div>
        </CalcBand>
      </template>
      <template #tema5>
        <CalcBand tone="white" title="Cada método, em detalhe">
          <template #dek>
            <p>A fórmula, de onde vem cada constante, onde o método falha e um exemplo numérico fechado. O conjunto das cinco contas está no <NuxtLink to="/guias/como-calcular-preco-teto">guia de como calcular preço teto</NuxtLink>.</p>
          </template>
          <div class="pt__grid-cards pt__grid-cards--three">
            <NuxtLink v-for="mm in metodoLinks" :key="mm.slug" :to="`/calculadora/preco-teto/${mm.slug}`" class="pt__card-link">
              <h3 class="pt__card-link-title">{{ mm.rotulo }}</h3>
              <p class="pt__card-p">{{ mm.formula }}</p>
            </NuxtLink>
          </div>
        </CalcBand>

        <!-- ============ Termos do glossário (link interno — ver o cabeçalho de
             CalcGlossaryLinks.vue pro número que motivou) ============ -->
        <CalcBand tone="cream" title="Termos usados neste cálculo">
          <template #dek>
            <p>Os indicadores que entram em cada fórmula de preço teto, explicados um a um.</p>
          </template>
          <div class="pt__band-body">
            <CalcGlossaryLinks :slugs="['analise-fundamentalista', 'lpa', 'vpa', 'p-l', 'p-vp', 'dividend-yield', 'payout', 'blue-chips', 'preco-teto-bazin', 'graham']" />
          </div>
        </CalcBand>
      </template>
      <template #tema6>
        <CalcBand tone="white" title="Rankings relacionados">
          <template #dek>
            <p>Explore listas atualizadas diariamente com os melhores ativos da B3 para complementar sua análise.</p>
          </template>
          <div class="pt__grid-cards pt__grid-cards--three">
            <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="pt__card-link">
              <h3 class="pt__card-link-title">{{ r.title }}</h3>
              <p class="pt__card-p">{{ r.sub }}</p>
            </NuxtLink>
          </div>
        </CalcBand>

        <!-- ============ Outras ferramentas + CTA ============ -->
        <CalcBand tone="cream" title="Outras ferramentas">
          <div class="pt__grid-cards">
            <NuxtLink to="/calculadora/dividend-yield" class="pt__card-link">
              <h3 class="pt__card-link-title">Calculadora de Dividend Yield</h3>
              <p class="pt__card-p">Calcule DY atual e projetado</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/acoes" class="pt__card-link">
              <h3 class="pt__card-link-title">Simulador de Ações</h3>
              <p class="pt__card-p">Histórico real de investimentos</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/juros-compostos" class="pt__card-link">
              <h3 class="pt__card-link-title">Juros compostos</h3>
              <p class="pt__card-p">Aporte, taxa e prazo na mesma conta</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/preco-teto/fii" class="pt__card-link">
              <h3 class="pt__card-link-title">Preço-teto de FII</h3>
              <p class="pt__card-p">Rendimentos de 12 meses por cota divididos pelo yield que você escolhe. Não é recomendação.</p>
            </NuxtLink>
            <NuxtLink to="/planilha/preco-teto" class="pt__card-link">
              <h3 class="pt__card-link-title">Planilha de preço-teto</h3>
              <p class="pt__card-p">Bazin, Graham e projetivo, para baixar. Sem cadastro.</p>
            </NuxtLink>
          </div>
        </CalcBand>
      </template>
    </CalcGuia>

    <CalcDuvidas :total="faqItems.length" class="pt__faq">
      <NuFaqAccordion id="faq-teto" :items="faqItems" :default-open="-1" />
    </CalcDuvidas>

    <NuVejaTambem :links="veja" />
    <AssinaturaCenarios de="preco-teto-cenarios" fecho />
  </div>
</template>

<style scoped>
.pt__invalido { margin: 14px var(--nu-coluna); font-size: 15px; }
.pt__abaixo { margin-inline: var(--nu-coluna); }
.pt__dados { min-width: 0; font-size: 16px; }
.pt__editar, .pt__dado { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 48px; }
.pt__editar { font-size: 17px; }
.pt__editar button { min-height: 44px; font: 500 14px var(--nu-font); cursor: pointer; border: none; color: #e1eaff; background: none; padding: 0; text-decoration: underline; text-underline-offset: 4px; }
.pt__dado { color: #d7dff7; }
.pt__dado :deep(.cfc__valor) { color: white; background: #afc7ff22; border-radius: 8px; min-height: 44px; min-width: 90px; padding: 0 12px; font-variant-numeric: tabular-nums; }
.pt__dado :deep(.cfc__valor:hover), .pt__dado :deep(.cfc__valor--on) { background: #afc7ff42; }
.pt__dado :deep(.cfc__valor:focus-visible), .pt__editar button:focus-visible { outline: 2px solid white; outline-offset: 2px; }
.pt__dica { color: #cdd7f5; margin: 10px 0 0; font-size: 14px; }
@media (max-width: 500px) {
  .pt__dados, .pt__editar { font-size: 14px; }
  .pt__abaixo { margin-inline: 12px; }
}

/* ——— tipografia compartilhada ——— */
/* Um padrão de card só na página (out/2026): título 18/800 em tinta, sem
   cor de destaque no título. O sinal de "limitação" é o filete vermelho do
   card, não o título vermelho nem o fundo rosa. */
.pt__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.pt__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: 500;
  line-height: 1.7;
}
.pt__prose p:last-child { margin-bottom: 0; }
.pt__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.pt__prose--gap { margin-top: 20px; }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.pt__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.pt__band-body { margin-top: clamp(30px, 4vw, 48px); }

/* Cada escolha tem seu lugar. Atalhos de ativos, índice de leitura e perguntas. */
.pt__populares { margin: clamp(23px, 2.3vw, 40px) var(--nu-coluna); }
.pt__cab { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 14px; }
.pt__cab h2 { margin: 0; font: 300 clamp(26px, 3.2vw, 42px)/1.06 var(--nu-hn-serifa); letter-spacing: -.035em; }
.pt__mais { min-height: 44px; background: none; color: var(--nu-blue-text); border: 0; cursor: pointer; font: 550 15px var(--nu-font); padding: 0; white-space: nowrap; }
.pt__mais:hover { text-decoration: underline; }
.pt__tickers { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.pt__ticker {
  display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 8px;
  border-radius: 10px; color: var(--nu-ink);
  font-weight: 600; text-decoration: none;
}
.pt__ticker:hover { background: var(--nu-white); color: var(--nu-blue-text); }
.pt__ticker > span { min-width: 0; }
.pt__ticker small { display: block; margin-top: 2px; color: var(--nu-gray); font-size: 13px; font-weight: 400; overflow-wrap: anywhere; }
.pt__tickers:not(.pt__tickers--todas) .pt__ticker:nth-child(n+7) { display: none; }
.pt__populares { scroll-margin-top: 84px; }
.pt__interpretar { max-width: 64ch; }
.pt__interpretar p { font-size: clamp(16px, 1.35vw, 18px); margin: 0 0 16px; line-height: 1.55; color: var(--nu-hn-cinza-2); }
.pt__interpretar strong { color: var(--nu-hn-tinta); }
.pt__interpretar h2 { font: 300 clamp(26px, 2.6vw, 38px)/1.1 var(--nu-hn-serifa); margin: 0 0 16px; letter-spacing: -.035em; }
@media (max-width: 1100px) { .pt__tickers { grid-template-columns: repeat(3,minmax(0,1fr)); } }
@media (max-width: 600px) {
  .pt__tickers { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
  .pt__ticker { font-size: 14px; padding-inline: 10px; gap: 8px; }
  .pt__tickers:not(.pt__tickers--todas) .pt__ticker:nth-child(n+5) { display: none; }
  .pt__cab h2 { font-size: 24px; }
}

/* ——— fórmulas ——— */
/* termos longos (Dividendo Anual, P/L Médio) — a coluna fixa de 26px do kit
   quebraria; largura automática preserva o texto verbatim sem tocar no kit */
.pt__formula-wrap :deep(.cfc__sym) { width: auto; min-width: 26px; white-space: nowrap; }

/* ——— tiles (grid de cards pequenos, mesma família do hub) ——— */
.pt__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.pt__tiles--two {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  max-width: none; margin-top: 0;
}
.pt__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
.cbd--cream .pt__tile { background: var(--nu-white); }
/* Limitações moram numa banda creme: card branco explícito (a regra acima era
   um :global que não vencia o escopo do card) e o sinal é um traço vermelho curto sobre o
   título, não fundo rosa nem filete que dobra no raio do canto. */
.pt__tile--negative { background: var(--nu-white); }
.pt__tile--negative::before {
  content: ''; display: block; width: 24px; height: 3px; margin-bottom: 12px;
  border-radius: var(--nu-r-pill); background: var(--nu-red);
}
.pt__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.6; }
.pt__card-small { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 500; }

/* ——— card de lista dos indicadores (coluna direita do split) ——— */
.pt__card { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 26px; }
.pt__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.7; }
.pt__ind-list { margin: 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.75; }
.pt__ind-list li + li { margin-top: 8px; }
.pt__ind-list strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }

.pt__ex-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(330px, 100%), 1fr));
  gap: clamp(32px, 7vw, 104px); margin: 32px auto 0; max-width: 1020px;
}
.pt__ex-title { display: flex; align-items: center; gap: 10px; margin: 0 0 22px; font: 550 18px var(--nu-font); }
.pt__result-main { font: 300 clamp(42px,4vw,60px)/1 var(--nu-hn-serifa); margin: 0; letter-spacing: -.04em; }
.pt__result-sub { color: var(--nu-hn-cinza-2); margin: 6px 0 0; }
.pt__ex-contas { margin: 15px 0; font-variant-numeric: tabular-nums; }
.pt__ex-contas div { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 0; }
.pt__ex-contas small { display: block; color: var(--nu-hn-cinza-2); margin-top: 2px; }
.pt__ex-contas dd { margin: 0; font-weight: 550; }

/* ——— cards-link (rankings / outras ferramentas) ——— */
.pt__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 980px; margin-left: auto; margin-right: auto;
}
.pt__grid-cards--three { grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); }
.pt__card-link {
  background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px;
  display: flex; flex-direction: column; gap: 8px;
  transition: transform .18s, box-shadow .2s;
}
/* Aportou (11/11/2026), só contraste: o :global engolia o resto do seletor e o
   cartão ficava creme sobre a faixa creme (sumia). Agora é branco na faixa. */
.cbd--cream .pt__card-link { background: var(--nu-white); }
.pt__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.pt__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }


</style>
