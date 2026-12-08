<script setup lang="ts">
// /calculadora/preco-teto — PR10 fase 2.
// Contrato de UX: docs/redentia-nu/designs/Redentia Calculadoras Nu.dc.html
// (kit app/components/calc/*: sliders + preset chips + número-herói + FAQ).
// Aportou, 11/11/2026 (dono: "tem que tentar padronizar" e "tire isso e deixe
// só selecionar os ativos"): a calculadora entrou no padrão das outras
// (CalcTopo + CalcConta + a frase). A entrada é só o ativo, num selo da frase;
// os cinco números da conta aparecem para ler em "Os dados desta conta", com
// os rótulos de sempre, e "Usar meus números" os transforma em selos
// editáveis. A conta, os valores padrão e os textos abaixo são os mesmos.
// Contrato de SEO (regra nº1): TODO o texto da página antiga
// (Frontend/app/pages/calculadora/preco-teto.vue) verbatim, na MESMA ordem
// de tags (h1 → h2/h3/h4 → p → li → FAQ). Muda o visual, não o conteúdo.
// Matemática: porte EXATO de Frontend/app/components/calculator/FairPrice.vue
// (calculateFairPrice: Graham √(22.5×LPA×VPA), Bazin div/0.06, LPA×P/L,
// VPA×1.5, consenso pela média dos válidos, thresholds 0.8/1.0 e ±20%).
// Path antigo mantido (/calculadora/preco-teto) — preserva URL equity,
// inclusive os deep-links ?ticker= das ações populares.
import type { NuFaqItem } from '~/types/market'
import { PRECO_TETO_METODOS } from '~/content/calculadoras/preco-teto-metodos'

const route = useRoute()

// Freshness signal — bump CONTENT_VERSION quando reformular o conteudo
// (novas FAQs, mudanca em metodologia, ano novo). Google usa
// dateModified como sinal de relevancia, manter mensal evita pagina
// "envelhecer" no indice.
const CONTENT_VERSION = '2026-11-24'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})
const lastUpdatedISO = lastUpdated.toISOString().slice(0, 10)

/* ————— calculadora (matemática EXATA da página antiga) ————— */

// Fundamentos ilustrativos dos 2 exemplos do próprio texto SEO — seeds
// INSTANTÂNEOS dos deep-links ?ticker= e fallback offline. Qualquer ticker
// (esses 2 inclusive) é hidratado com dados REAIS do backend logo em seguida
// (seedFromBackend) — paridade com a página antiga, que preenchia via
// getTickerFundamentus + dividendos 12m + P/L médio do setor.
const EXAMPLES: Record<string, { price: number; lpa: number; vpa: number; dividend: number; pl: number }> = {
  ITUB4: { price: 28, lpa: 3.5, vpa: 18, dividend: 1.8, pl: 10 },
  PETR4: { price: 38, lpa: 8, vpa: 35, dividend: 5, pl: 6 },
}

// defaults = exemplo ITUB4 (o mesmo do lead do hero)
const price = ref(28)
const lpa = ref(3.5)
const vpa = ref(18)
const dividend = ref(1.8)
const sectorPL = ref(10)
// true = o múltiplo entra no consenso (exemplo ilustrativo, média do setor
// ou número que a pessoa informou). false = sem média publicada: o método
// fica indisponível. P/L próprio não entra, porque LPA × P/L próprio = cotação.
const sectorPlConta = ref(true)
let aplicandoSeed = false
watch(sectorPL, () => {
  if (aplicandoSeed) return
  sectorPlConta.value = true
}, { flush: 'sync' })

// ticker escolhido no seletor (tem prioridade sobre o deep-link ?ticker=)
const selectedTicker = ref('')
const queryTicker = computed(() => {
  const raw = route.query.ticker
  const t = (Array.isArray(raw) ? raw[0] : raw) ?? ''
  return String(t).trim().toUpperCase()
})
const activeTicker = computed(() => selectedTicker.value || queryTicker.value || 'ITUB4')

function seedExample(t: string) {
  const ex = EXAMPLES[t]
  if (!ex) return
  aplicandoSeed = true
  price.value = ex.price
  lpa.value = ex.lpa
  vpa.value = ex.vpa
  dividend.value = ex.dividend
  sectorPL.value = ex.pl
  sectorPlConta.value = true
  aplicandoSeed = false
}

const round2 = (n: number) => Math.round(n * 100) / 100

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

// P/L setorial: só a média do setor (aggregates.avg_trailing_pe, senão média
// dos trailing_pe 0<pe<100). Sem média, o método fica indisponível. O P/L
// próprio e o 12 genérico saíram: o primeiro devolve a cotação. Lista de
// setores cacheada no módulo.
let sectorsCache: { slug: string; name: string }[] | null = null
async function fetchSectorPE(sectorName: string): Promise<number | null> {
  try {
    if (!sectorsCache) {
      const resp = await $fetch<any>('/api/backend/sectors')
      sectorsCache = Array.isArray(resp?.data) ? resp.data : Array.isArray(resp) ? resp : []
    }
    const target = sectorName.toLowerCase().trim()
    const found = (sectorsCache ?? []).find((s) => s.name?.toLowerCase() === target || s.slug === target)
    if (!found) return null
    const resp = await $fetch<any>(`/api/backend/sectors/${found.slug}/tickers?limit=200`)
    const avg = Number(resp?.aggregates?.avg_trailing_pe)
    if (Number.isFinite(avg) && avg > 0) return avg
    const list = Array.isArray(resp?.data) ? resp.data : []
    const pes = list.map((t: any) => Number(t?.trailing_pe)).filter((n: number) => Number.isFinite(n) && n > 0 && n < 100)
    return pes.length ? pes.reduce((a: number, b: number) => a + b, 0) / pes.length : null
  } catch { return null }
}

// Hidrata os sliders com dados REAIS de QUALQUER ticker (client-side; o SSR
// serve o seed estático e a página nunca depende do backend pra renderizar).
// Semântica idêntica à antiga: LPA/VPA dos fundamentos, dividendo = soma dos
// proventos pagos nos últimos 365d (fallback DY×preço), preço da rota
// canônica /tickers/{t}. Falhou qualquer coisa → seeds/sliders ficam como estão.
// Só ticker da B3, pela regra única do utils/tickerClass.ts. Até 13/11/2026
// valia aqui uma cópia que pedia quatro letras antes do número: escolher a
// B3SA3 trocava o nome do ativo e deixava os números do anterior (os três
// endpoints respondem por ela).
async function seedFromBackend(t: string) {
  if (symbolShape(t) !== 'b3') return
  try {
    const [overview, quote, dividends] = await Promise.all([
      $fetch<any>(`/api/backend/fundamentals/${t}/overview`),
      $fetch<any>(`/api/backend/tickers/${t}`).catch(() => null),
      $fetch<any>(`/api/backend/dividends/${t}`).catch(() => null),
    ])
    const stats = overview?.data?.key_statistics ?? {}
    const valuation = overview?.data?.scrape_extras?.valuation ?? {}

    const px = Number(quote?.data?.market_price) || Number(valuation.price) || 0
    const eps = Number(stats.trailing_eps) || Number(valuation.earnings_per_share) || 0
    const bvps = Number(stats.book_value) || Number(valuation.book_value_per_share) || 0
    const dyPct = Number(stats.dividend_yield) || Number(valuation.dividend_yield) || 0

    let annualDividend = 0
    const divList = Array.isArray(dividends?.data) ? dividends.data : []
    const oneYearMs = 365 * 24 * 60 * 60 * 1000
    for (const d of divList) {
      const pd = d?.payment_date ? new Date(d.payment_date).getTime() : NaN
      if (Number.isFinite(pd) && Date.now() - pd <= oneYearMs) annualDividend += parseFloat(d?.rate) || 0
    }
    if (!annualDividend && dyPct && px) annualDividend = (dyPct / 100) * px

    const sectorPE = quote?.data?.sector ? await fetchSectorPE(String(quote.data.sector)) : null

    if (px > 0) { expandMax(priceMax, px); price.value = round2(px) }
    if (eps > 0) { expandMax(lpaMax, eps); lpa.value = round2(eps) }
    if (bvps > 0) { expandMax(vpaMax, bvps); vpa.value = round2(bvps) }
    if (annualDividend > 0) { expandMax(dividendMax, annualDividend); dividend.value = round2(annualDividend) }
    aplicandoSeed = true
    if (sectorPE != null && sectorPE > 0) {
      expandMax(plMax, sectorPE)
      sectorPL.value = round2(sectorPE)
      sectorPlConta.value = true
    } else {
      sectorPlConta.value = false
    }
    aplicandoSeed = false
  } catch { /* degrade elegante: mantém seed estático */ }
}

/* ————— seletor de ativo (busca única, mesma fonte /tickers-full da calc de ações) ————— */
interface AssetItem { id: string; label: string; suffix?: string }
const { data: assetsData, pending: assetsLoading } = useAsyncData(
  'calc-teto-tickers-full',
  () => $fetch<unknown>('/api/backend/tickers-full', { headers: { Accept: 'application/json' } }),
  { server: false },
)

function unwrapArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload
  const p = payload as { data?: unknown } | null
  if (p && Array.isArray(p.data)) return p.data as Record<string, unknown>[]
  return []
}

const normalizedAssets = computed<AssetItem[]>(() =>
  unwrapArray(assetsData.value)
    .filter((a) => {
      // preço teto usa LPA/VPA/dividendos → ações (STOCK/FUND) e FIIs (REIT, via Bazin)
      const type = String(a.type ?? '').toUpperCase()
      return type === 'STOCK' || type === 'FUND' || type === 'REIT'
    })
    .map((a) => {
      const ticker = (a.ticker || a.stock) as string | undefined
      return ticker ? { id: ticker, label: ticker, suffix: a.name as string | undefined } : null
    })
    .filter((a): a is AssetItem => Boolean(a))
    .sort((a, b) => a.label.localeCompare(b.label)),
)

// O painel do selo do ativo: a lista da B3 quando ela chega; antes disso (e se
// ela falhar), os dois exemplos, para a busca nunca abrir vazia.
const ativosDaBusca = computed<AssetItem[]>(() =>
  normalizedAssets.value.length ? normalizedAssets.value : Object.keys(EXAMPLES).map((t) => ({ id: t, label: t })),
)
// o selo fala a língua do CalcFraseAtivos (uma lista); aqui ela tem um ativo só
const ativoDaFrase = computed<AssetItem[]>({
  get: () => [{ id: activeTicker.value, label: activeTicker.value }],
  set: (lista) => {
    const a = lista[lista.length - 1]
    if (a) selectTicker(a.id)
  },
})

// escolher 1 ticker → seed instantâneo (se exemplo) + hidratação real da B3
function selectTicker(ticker: string) {
  const t = ticker.trim().toUpperCase()
  if (!t) return
  selectedTicker.value = t
  seedExample(t)
  if (import.meta.client) seedFromBackend(t)
}

watch(queryTicker, (t, old) => {
  if (t) seedExample(t)
  if (import.meta.client && t) seedFromBackend(t)
  // deep-link clicado na própria página (ações populares) → scrolla até a calc
  if (import.meta.client && old !== undefined && t !== old) {
    nextTick(() => document.getElementById('teto')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
}, { immediate: true })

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

const results = computed(() =>
  computeAll({
    price: price.value,
    lpa: lpa.value,
    vpa: vpa.value,
    dividend: dividend.value,
    sectorPL: sectorPlConta.value ? sectorPL.value : 0,
  }),
)

function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) value = 0
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

// porte da cotação perante a régua do método. Sem "barato" / "justo" / "caro":
// ao lado do ticker, isso lia como recomendação (CVM).
function getStatusText(ratio: number): string {
  if (!ratio) return 'Sem dado'
  if (ratio <= 0.8) return 'Abaixo da régua'
  if (ratio <= 1.0) return 'Na régua'
  return 'Acima da régua'
}

function getMethodStatus(ratio: number): string {
  if (!ratio) return ''
  if (ratio <= 0.8) return 'pt__method--positive'
  if (ratio <= 1.0) return 'pt__method--neutral'
  return 'pt__method--negative'
}

const methods = computed(() => {
  const r = results.value
  if (!r) return []
  return [
    { key: 'graham', title: 'Fórmula de Graham', formula: '√(22.5 × LPA × VPA)', res: r.graham, ausente: false },
    { key: 'bazin', title: 'Método Bazin', formula: 'Dividendo ÷ 0.06 (DY mín 6%)', res: r.bazin, ausente: false },
    { key: 'plSector', title: 'P/L setorial', formula: 'LPA × P/L Médio do Setor', res: r.plSector, ausente: !sectorPlConta.value },
    { key: 'bookValue', title: 'Valor patrimonial', formula: 'VPA × 1.5 (margem Graham)', res: r.bookValue, ausente: false },
  ]
})

// o desenho (CalcBarras): o preço atual e cada método na MESMA escala, a do
// maior valor entre eles. Antes a largura era o método sobre o preço, com teto
// em 100%: todo método acima do preço saía com a barra cheia, igual à do
// preço, e o desenho não mostrava a distância (11/11/2026).
const barras = computed(() => {
  const r = results.value
  if (!r) return []
  const pl = sectorPlConta.value
  const valores = [price.value, r.graham.fairPrice, r.bazin.fairPrice, r.bookValue.fairPrice, ...(pl ? [r.plSector.fairPrice] : [])]
  const maior = Math.max(...valores.filter((v) => Number.isFinite(v) && v > 0), 0.01)
  const largura = (v: number) => `${Math.max(2, Math.min(100, (v / maior) * 100)).toFixed(1)}%`
  const metodo = (rotulo: string, fairPrice: number, ausente = false) => ({
    rotulo, valor: ausente ? 'Indisponível' : formatCurrency(fairPrice), largura: ausente ? null : largura(fairPrice),
  })
  return [
    { rotulo: 'Preço atual', valor: formatCurrency(price.value), largura: largura(price.value), tom: 'preco' as const },
    metodo('Graham', r.graham.fairPrice),
    metodo('Bazin', r.bazin.fairPrice),
    metodo('P/L setorial', r.plSector.fairPrice, !pl),
    metodo('Valor patrimonial', r.bookValue.fairPrice),
  ]
})

/** percentual no formato brasileiro: 15,8% */
const pct = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')}%`

// o tom do selo do CalcNumero: abaixo do teto, verde; acima, vermelho; na faixa, azul
const recoTom = computed<'ok' | 'falta' | 'azul'>(() => {
  const rec = results.value?.consensus.recommendation
  if (rec === 'Abaixo do teto') return 'ok'
  if (rec === 'Acima do teto') return 'falta'
  return 'azul'
})

/* ————— textos dos sliders + presets ————— */
const priceTxt = computed(() => formatCurrency(price.value))
const lpaTxt = computed(() => formatCurrency(lpa.value))
const vpaTxt = computed(() => formatCurrency(vpa.value))
const dividendTxt = computed(() => formatCurrency(dividend.value))
const sectorPLTxt = computed(() => sectorPL.value.toLocaleString('pt-BR'))

// "Os dados desta conta": fechado, a lista é só para ler; "Usar meus números"
// transforma cada valor num selo da frase (CalcFraseCampo)
const meusNumeros = ref(false)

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
  { ticker: 'CSAN3', name: 'Cosan' },
  { ticker: 'GGBR4', name: 'Gerdau' },
  { ticker: 'CMIG4', name: 'Cemig' },
  { ticker: 'CPLE6', name: 'Copel' },
  { ticker: 'EGIE3', name: 'Engie' },
  { ticker: 'SBSP3', name: 'Sabesp' },
  { ticker: 'TOTS3', name: 'Totvs' },
  { ticker: 'LREN3', name: 'Renner' },
  { ticker: 'MGLU3', name: 'Magazine Luiza' },
  { ticker: 'RDOR3', name: 'Rede D\'Or' },
  { ticker: 'HAPV3', name: 'Hapvida' },
  { ticker: 'TAEE11', name: 'Taesa' },
  { ticker: 'KLBN11', name: 'Klabin' },
  { ticker: 'JBSS3', name: 'JBS' },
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

const exampleItub = {
  data: ['Preço atual: R$ 28,00', 'LPA: R$ 3,50', 'VPA: R$ 18,00', 'Dividendo anual: R$ 1,80', 'P/L médio setor bancário: 10'],
  boxes: [
    { label: 'Graham', value: '√(22.5 × 3.50 × 18) = R$ 35,55' },
    { label: 'Bazin', value: '1.80 ÷ 0.06 = R$ 30,00' },
    { label: 'P/L setorial', value: '3.50 × 10 = R$ 35,00' },
    { label: 'Valor patrimonial', value: '18 × 1.5 = R$ 27,00' },
  ],
  resultMain: 'Preço Teto Médio: R$ 31,89',
  resultSub: 'Preço atual (R$ 28,00) está 12% abaixo do teto médio. Boa margem de segurança!',
}

const examplePetr = {
  data: ['Preço atual: R$ 38,00', 'LPA: R$ 8,00', 'VPA: R$ 35,00', 'Dividendo anual: R$ 5,00', 'P/L médio setor petróleo: 6'],
  boxes: [
    { label: 'Graham', value: '√(22.5 × 8 × 35) = R$ 79,37' },
    { label: 'Bazin', value: '5 ÷ 0.06 = R$ 83,33' },
    { label: 'P/L setorial', value: '8 × 6 = R$ 48,00' },
    { label: 'Valor patrimonial', value: '35 × 1.5 = R$ 52,50' },
  ],
  resultMain: 'Preço Teto Médio: R$ 65,80',
  resultSub: 'Preço atual (R$ 38,00) está 42% abaixo do teto médio. A distância é margem em relação à régua, não uma recomendação.',
}

const howToSteps = [
  { title: 'Reúna os dados da ação', html: 'Use a própria página do ativo aqui na Aportou ou o site de RI da empresa. Você precisa de: LPA, VPA, dividendos dos últimos 12 meses e P/L médio do setor.' },
  { title: 'Preencha os campos', html: 'Insira ticker, preço atual e os indicadores. Use valores dos últimos 12 meses (TTM - Trailing Twelve Months) para maior precisão.' },
  { title: 'Analise as 4 metodologias', html: 'Cada método tem seus pontos fortes. Graham é conservador, Bazin foca dividendos, P/L setorial contextualiza, e VPA é bom para empresas com ativos.' },
  { title: 'Veja o consenso', html: 'A média das metodologias com número é o consenso. Se a maioria ficar abaixo do preço de tela, há margem em relação a essas réguas. Isso não diz se a pessoa deve comprar.' },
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

/* ————— o desenho novo (site novo, 07/12/2026, ZPrecoTeto) —————
   O dono liberou o "desenho novo inteiro" com uma condição: o que o Google lê
   não muda. URL, title, description, H1, H2/H3 na mesma ordem, os textos, as
   16 perguntas, os JSON-LD, os links e AS CONTAS ficam iguais. O que muda é o
   visual: o resultado vira o número gigante no azul (com a régua "Hoje · Teto"),
   a conversa vem logo abaixo da conta com a pergunta já escrita, o convite de
   criar conta saiu de perto do resultado (fica o alerta numa linha) e os textos
   longos que o esboço não mostra ficam em sanfonas fechadas (<details>), cada
   uma com o mesmo H2 de antes. Nada do que segue faz conta nova: só escolhe
   qual dos números que a página já calcula vai grande. */
definePageMeta({ azul: true, conversaPropria: true })

const { perfil } = useMoldura()

// qual número vai grande no azul: a média dos métodos (o resultado de sempre,
// o padrão e o do HTML do servidor) ou um dos quatro métodos, todos já
// calculados acima (computeAll). O esboço pede a troca por método no topo.
type Aba = 'media' | 'graham' | 'bazin' | 'plSector' | 'bookValue'
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'media', rotulo: 'Média' },
  { id: 'graham', rotulo: 'Graham' },
  { id: 'bazin', rotulo: 'Bazin' },
  { id: 'plSector', rotulo: 'P/L setorial' },
  { id: 'bookValue', rotulo: 'Valor patrimonial' },
]
const aba = ref<Aba>('media')

const destaque = computed(() => {
  const r = results.value
  // sem preço (a conta devolve null), não há número para ir grande
  if (!r) return { valor: 0, margem: 0, disponivel: false, legenda: 'Pelas metodologias com número, com os fundamentos ao lado, o preço teto médio é' }
  if (aba.value === 'media') {
    return {
      valor: r.consensus.averageFairPrice,
      margem: r.consensus.averageMargin,
      disponivel: r.consensus.averageFairPrice > 0,
      legenda: 'Pelas metodologias com número, com os fundamentos ao lado, o preço teto médio é',
    }
  }
  const m = methods.value.find((x) => x.key === aba.value)!
  return {
    valor: m.res.fairPrice,
    margem: m.res.margin,
    disponivel: !m.ausente && m.res.fairPrice > 0,
    legenda: `${m.title}: o preço teto de ${activeTicker.value} é`,
  }
})
/** o Bazin da conta de cima, para a fórmula do "Como funciona" (a mesma conta) */
const bazinDaConta = computed(() => results.value?.bazin ?? { fairPrice: 0, margin: 0, ratio: 0 })
/** o valor do número gigante sem o "R$" (o NuAzulNumero põe a moeda pequena) */
const numeroGrande = computed(() => (destaque.value.disponivel ? formatCurrency(destaque.value.valor).replace(/^R\$\s*/, '') : 'Indisponível'))


// o nome do papel no exemplo da fórmula: o das listas desta página; senão o da B3, limpo (nomeDaEmpresa)
const NOMES: Record<string, string> = Object.fromEntries([...ACOES_BUSCADAS, ...popularTickers].map((t) => [t.ticker, t.name]))
const nomeDoAtivo = computed(() => {
  if (NOMES[activeTicker.value]) return NOMES[activeTicker.value]!
  const bruto = normalizedAssets.value.find((a) => a.id === activeTicker.value)?.suffix
  return bruto ? nomeDaEmpresa(bruto) : ''
})

// a tabela por ativo: as 48 no HTML do servidor; seis à vista, o resto no "Ver as 48"
const VISIVEIS = 6
const listaAberta = ref(false)
const listaRef = ref<HTMLDetailsElement | null>(null)
function abrirLista() {
  listaAberta.value = true
  nextTick(() => listaRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}

// as perguntas: as 16 no HTML (e no FAQPage), sete à vista como no esboço, o resto no "Ver as 16"
const PERGUNTAS_VISIVEIS = 7
const todasAsPerguntas = ref(false)

/* ————— a conversa, logo abaixo da conta ————— */
const pergunta = computed(() => perguntaDoTeto(activeTicker.value, price.value, destaque.value.valor, formatCurrency(destaque.value.valor)))
const contextoDaConversa = computed(() => {
  const r = results.value
  const t = activeTicker.value
  const linhas = methods.value.map((m) => `${m.title}: ${m.ausente ? 'indisponível' : formatCurrency(m.res.fairPrice)}`)
  return {
    rotulo: 'Esta conta',
    icone: 'calculadoras' as const,
    chat: {
      id: `preco-teto-${t}`,
      tipo: 'calculadora',
      rotulo: `Preço teto de ${t}`,
      rota: '/calculadora/preco-teto',
      texto: [
        `Calculadora de preço teto da Aportou, ativo ${t}.`,
        `Preço atual ${formatCurrency(price.value)}; LPA ${formatCurrency(lpa.value)}; VPA ${formatCurrency(vpa.value)}; dividendo de 12 meses ${formatCurrency(dividend.value)}; P/L médio do setor ${sectorPlConta.value ? sectorPLTxt.value : 'sem média publicada'}.`,
        `${linhas.join('; ')}.`,
        r ? `Média dos métodos com número: ${formatCurrency(r.consensus.averageFairPrice)}; margem de segurança ${pct(r.consensus.averageMargin)} (${r.consensus.recommendation}).` : '',
        'É a conta dos métodos, não recomendação de compra ou venda.',
      ].join(' '),
    },
  }
})
const sugestoesDaConversa = computed(() => [
  { texto: `De onde vêm os proventos de ${activeTicker.value}?`, ticker: activeTicker.value },
  { texto: `E se ${activeTicker.value} pagar menos no ano que vem?`, ticker: activeTicker.value },
])

// "a pergunta já escrita a partir do resultado": o campo da NuConversa
// (v-model:valor) recebe a pergunta depois de montar (o HTML do servidor leva a
// mesma pergunta nos exemplos do campo vazio), e ela muda com a conta enquanto
// a pessoa não escreveu outra coisa.
const textoDaConversa = ref('')
let perguntaEscrita = ''
function escreverPergunta(q: string) {
  if (textoDaConversa.value && textoDaConversa.value !== perguntaEscrita) return
  textoDaConversa.value = q
  perguntaEscrita = q
}
onMounted(() => {
  watch(pergunta, escreverPergunta, { immediate: true })
})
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
  <div class="ptz">
    <!-- ============ O resultado no azul: o número gigante e a régua (ZPrecoTeto) ============
         O H1 de sempre abre o azul, como a chamada do quadro; o número é um <p>. -->
    <NuAzul rotulo="O resultado da conta" :encaixe="false" class="ptz__azul">
      <template #linha-topo>
        <NuTrilha :crumbs="trilha" class="ptz__trilha" />
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>

      <template #numero>
        <h1 class="ptz__h1 nu-t4-in">
          Calculadora de Preço Teto e Preço Justo:
          <em>Graham, Bazin, P/L e VPA.</em>
        </h1>
        <p class="ptz__legenda nu-t4-in">{{ destaque.legenda }}</p>
        <NuAzulNumero
          :moeda="destaque.disponivel ? 'R$' : undefined" :valor="numeroGrande" class="ptz__numero"
          :class="{ 'ptz__numero--texto': !destaque.disponivel }"
          :rotulo="destaque.disponivel ? `Preço teto: ${formatCurrency(destaque.valor)}` : 'Preço teto indisponível'"
        />
      </template>

      <template #lado>
        <div class="ptz__lado" aria-live="polite">
          <p class="ptz__hoje">
            Preço atual {{ formatCurrency(price) }}<br>
            <template v-if="destaque.disponivel">
              Margem de segurança <span :class="destaque.margem >= 0 ? 'ptz__alta' : 'ptz__queda'">{{ pct(destaque.margem) }}</span>
            </template>
            <template v-else>Sem número por este método.</template>
          </p>
          <template v-if="aba === 'media' && results">
            <p class="ptz__selo" :class="`ptz__selo--${recoTom}`">{{ `Posição em relação ao teto: ${results.consensus.recommendation}` }}</p>
            <p class="ptz__explica">{{ results.consensus.explanation }}</p>
          </template>
          <!-- O alerta numa linha (o convite de criar conta saiu daqui). Ver CalcCapturaTeto.vue. -->
          <CalcCapturaTeto :ticker="activeTicker" :alvo="destaque.disponivel ? destaque.valor : null" :newsletter="false" linha />
        </div>
      </template>

      <!-- a régua: hoje e o teto na mesma escala (CalcReguaTeto, a mesma das páginas por papel) -->
      <CalcReguaTeto v-if="destaque.disponivel" :preco="price" :teto="destaque.valor" />
    </NuAzul>

    <div class="ptz__coluna">
      <!-- ============ A calculadora, encaixada na borda do azul: os mesmos campos de hoje ============ -->
      <section id="teto" class="ptz__cartao nu-t4-in" aria-label="Calculadora de preço teto">
        <h2 class="nu-sr-only">Preço teto.</h2>

        <div class="ptz__cab">
          <div class="ptz__abas" role="group" aria-label="Qual número vai grande">
            <button
              v-for="a in ABAS" :key="a.id" type="button" class="ptz__aba" :class="{ 'ptz__aba--sim': aba === a.id }"
              :aria-pressed="aba === a.id" @click="aba = a.id"
            >{{ a.rotulo }}</button>
          </div>
          <p class="ptz__desc">Descubra até quanto vale pagar por uma ação, em segundos.</p>
          <a href="#como-calcular" class="ptz__como">Como a conta funciona<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></a>
        </div>

        <div class="ptz__grade">
          <!-- o ativo: a frase de sempre, com o selo que abre a busca -->
          <div class="ptz__ativo">
            <div class="ptz__ativo-linha">
              <ChatLogoDoAtivo :ticker="activeTicker" :tamanho="36" :raio="10" />
              <CalcFrase>
                Até quanto vale pagar por <CalcFraseAtivos
                  v-model="ativoDaFrase" unico rotulo="Escolha a ação" placeholder="Buscar ação ou FII (ex.: PETR4)…"
                  rotulo-sugeridos="Exemplos" :ativos="ativosDaBusca" :carregando="assetsLoading" :sugeridos="Object.keys(EXAMPLES)"
                />?
              </CalcFrase>
            </div>
            <p class="pt__dica">Valores ilustrativos, ajuste com os fundamentos reais da ação (LPA, VPA e dividendos dos últimos 12 meses).</p>
            <p v-if="!sectorPlConta" class="pt__dica">Não há P/L médio publicado para o setor. O método fica indisponível e fora do consenso até você informar um múltiplo neste campo.</p>
            <!-- UPPERCASE (20/08/2026): /asset/{ticker} minúsculo 301a pro
                 maiúsculo. Este link saía em minúscula na página que mais recebe
                 clique do site inteiro, então TODA renderização mandava o Google
                 num redirect em vez de na URL canônica. -->
            <p class="pt__asset-link">
              <NuLinkSeta :to="`/asset/${activeTicker.toUpperCase()}`">Ver análise completa de {{ activeTicker }}</NuLinkSeta>
            </p>
          </div>

          <!-- o desenho: cada método contra o preço atual -->
          <div class="ptz__barras">
            <CalcBarras :itens="barras" />
          </div>

          <!-- os números que a conta usa; "Usar meus números" acende cada valor no lugar -->
          <div class="ptz__dados">
            <CalcPremissas v-model:aberto="meusNumeros" class="pt__dados" nome="Os dados desta conta" abrir="Usar meus números" fechar="Pronto">
              <template #resumo>
                <span class="pt__dado">Preço Atual (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="price" livre rotulo="Preço Atual (R$)" :min="1" :max="priceMax" :passo="0.5" :texto="priceTxt" prefixo="R$" /></span>
                <span class="pt__dado">Lucro por Ação - LPA (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="lpa" livre rotulo="Lucro por Ação - LPA (R$)" :min="0" :max="lpaMax" :passo="0.1" :texto="lpaTxt" prefixo="R$" /></span>
                <span class="pt__dado">Valor Patrimonial - VPA (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="vpa" livre rotulo="Valor Patrimonial - VPA (R$)" :min="0" :max="vpaMax" :passo="0.5" :texto="vpaTxt" prefixo="R$" /></span>
                <span class="pt__dado">Dividendo Anual (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="dividend" livre rotulo="Dividendo Anual (R$)" :min="0" :max="dividendMax" :passo="0.1" :texto="dividendTxt" prefixo="R$" /></span>
                <span class="pt__dado">P/L Médio do Setor <CalcFraseCampo :leitura="!meusNumeros" v-model="sectorPL" livre rotulo="P/L Médio do Setor" :min="1" :max="plMax" :passo="0.5" :texto="sectorPLTxt" :atalhos="plPresets" /></span>
              </template>
            </CalcPremissas>
          </div>
        </div>

        <!-- o que cada método deu (o selo é a posição perante a régua, não um veredito) -->
        <div class="pt__methods">
          <div v-for="m in methods" :key="m.key" class="pt__method" :class="m.ausente ? '' : getMethodStatus(m.res.ratio)">
            <div class="pt__method-head">
              <span class="pt__method-title">{{ m.title }}</span>
              <span class="pt__method-badge">{{ m.ausente ? 'Indisponível' : getStatusText(m.res.ratio) }}</span>
            </div>
            <p class="pt__method-value">{{ m.ausente ? 'Indisponível' : formatCurrency(m.res.fairPrice) }}</p>
            <p class="pt__method-margin">{{ m.ausente ? 'Sem P/L médio do setor. Fora do consenso.' : `Margem: ${pct(m.res.margin)}` }}</p>
            <p class="pt__method-formula">{{ m.formula }}</p>
          </div>
        </div>
      </section>

      <!-- ============ A conversa, com a pergunta já escrita a partir do resultado ============ -->
      <div class="ptz__conversa">
        <p class="ptz__conversa-titulo">Ficou com dúvida sobre o teto? Pergunte.</p>
        <NuConversa
          v-model:valor="textoDaConversa" :largura="820" :contexto="contextoDaConversa"
          :exemplos="[pergunta]" :sugestoes="sugestoesDaConversa"
        />
      </div>

      <!-- ============ Os papéis: a tabela das 48 (no HTML do servidor) e as populares ============
           Na ordem do HTML, as populares vêm antes (os H2 não mudam de ordem);
           na tela, a tabela vem primeiro (order do CSS), como no esboço. -->
      <div class="ptz__papeis">
        <section class="ptz__populares">
          <div class="ptz__populares-cab">
            <h2 class="ptz__rotulo">Ações populares para calcular preço teto</h2>
            <p class="ptz__rotulo-dek">Acesse o cálculo pronto das ações mais buscadas da Bolsa brasileira.</p>
          </div>
          <div class="ptz__chips">
            <NuxtLink
              v-for="t in popularTickers"
              :key="t.ticker"
              :to="`/calculadora/preco-teto/${t.ticker}`"
              class="ptz__chip"
            >
              <span class="ptz__chip-code">{{ t.ticker }}</span>
              <span class="ptz__chip-name">{{ t.name }}</span>
            </NuxtLink>
          </div>
        </section>

        <section class="ptz__buscadas">
          <div class="ptz__secao-cab">
            <div>
              <h2 class="ptz__h2">Preço teto das ações mais buscadas</h2>
              <p class="ptz__dek">Bazin, Graham e o consenso de cada papel, com a conta passo a passo.</p>
            </div>
            <button v-if="!listaAberta" type="button" class="ptz__ver" @click="abrirLista">Ver as {{ ACOES_BUSCADAS.length }} ações<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
          </div>
          <div class="ptz__tabela">
            <div class="ptz__tabela-cab" aria-hidden="true"><span>Ação</span></div>
            <NuxtLink v-for="t in ACOES_BUSCADAS.slice(0, VISIVEIS)" :key="t.ticker" :to="`/calculadora/preco-teto/${t.ticker}`" class="ptz__fila">
              <ChatLogoDoAtivo :ticker="t.ticker" :tamanho="32" :raio="9" />
              <span class="ptz__fila-nome"><span class="ptz__fila-code">{{ t.ticker }}</span> <span class="ptz__fila-empresa">{{ t.name }}</span></span>
              <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </NuxtLink>
            <details ref="listaRef" class="ptz__mais" :open="listaAberta" @toggle="listaAberta = ($event.target as HTMLDetailsElement).open">
              <summary class="ptz__mais-cab">{{ listaAberta ? 'Ver menos' : `Ver as ${ACOES_BUSCADAS.length} ações` }}</summary>
              <NuxtLink v-for="t in ACOES_BUSCADAS.slice(VISIVEIS)" :key="t.ticker" :to="`/calculadora/preco-teto/${t.ticker}`" class="ptz__fila">
                <ChatLogoDoAtivo :ticker="t.ticker" :tamanho="32" :raio="9" />
                <span class="ptz__fila-nome"><span class="ptz__fila-code">{{ t.ticker }}</span> <span class="ptz__fila-empresa">{{ t.name }}</span></span>
                <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </NuxtLink>
            </details>
          </div>
        </section>
      </div>

      <!-- ============ Textos longos que o esboço não mostra: fechados, no lugar de sempre ============ -->
      <div class="ptz__sanfonas">
        <CalcSanfona>
          <template #titulo>Simulador de preço teto grátis e online</template>
          <div class="pt__prose">
            <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
            <p>O preço teto é o valor máximo que a régua de um método aceita para uma ação, a partir dos fundamentos. Calcula-se por <strong>Graham</strong> (√(22.5×LPA×VPA)), <strong>Bazin</strong> (Dividendo÷0,06), <strong>P/L</strong> setorial ou <strong>VPA</strong>×1,5. Exemplo: ITUB4 com LPA R$ 3,50 e VPA R$ 18,00 tem preço teto Graham de R$ 35,55. Cotação abaixo desse número está abaixo da régua. Não é recomendação de compra.</p>
            <p>Use a calculadora acima para simular o preço teto de qualquer ação da B3 em segundos. O resultado é a distância até a régua, não uma orientação de compra ou venda.</p>
          </div>
        </CalcSanfona>
      </div>

      <!-- ============================================================
           "Como calcular o preço teto de uma ação": o "Como funciona" do esboço.
           Medido no Search Console (28 dias até 20/08/2026): esta página serve
           as consultas de MÉTODO em posição 1-3, mas as de COMO CALCULAR ficam
           em 3,4-3,8 e convertem 4-8%. A causa era de rótulo: nenhum heading
           dizia "como calcular". Esta seção entra ANTES de "O que é Preço Teto?"
           porque resposta-primeiro é o formato que ganha consulta com intenção
           de instrução. À esquerda o texto de sempre; à direita a fórmula de
           Bazin com os números da conta de cima (mesma conta, só mostrada).
           ============================================================ -->
      <section id="como-calcular" class="ptz__como-funciona">
        <div class="ptz__como-texto">
          <h2 class="ptz__h2">Como calcular o preço teto de uma ação</h2>
          <div class="ptz__dek ptz__dek--largo">
            <p>A conta mais usada no Brasil é a de Décio Bazin: <strong>divida o dividendo anual da ação por 0,06</strong>. Uma ação que pagou R$ 3,00 por ação em 12 meses tem preço teto de R$ 50,00 (3 ÷ 0,06). Acima disso, o dividend yield cai abaixo dos 6% que o método exige. Os outros três métodos partem de lucro, patrimônio ou do múltiplo do setor, e a calculadora acima roda os quatro de uma vez em qualquer ação da B3.</p>
          </div>
          <div class="pt__prose ptz__metodos-texto">
            <p><strong>Bazin.</strong> Dividendo por ação dos últimos 12 meses dividido por 0,06. É a conta do dividend yield mínimo de 6% ao ano. O passo a passo e a fórmula estão na <NuxtLink to="/calculadora/preco-teto/bazin">página do método de Bazin</NuxtLink>.</p>
            <p><strong>Barsi.</strong> Luiz Barsi trabalha com a mesma régua de 6%: dividendo dividido por 0,06. A aritmética é a do Bazin. O que ele acrescenta não é outra fórmula, e sim o filtro anterior à conta: anos seguidos de dividendo, dívida sob controle e um negócio que ele entende. Por isso não há uma equação separada.</p>
            <p><strong>Graham.</strong> Preço justo igual à raiz de 22,5 × LPA × VPA. O 22,5 é o produto do P/L máximo de 15 pelo P/VP máximo de 1,5, e a conta exige lucro e patrimônio positivos. A fórmula está na <NuxtLink to="/calculadora/preco-teto/graham">página da fórmula de Graham</NuxtLink>.</p>
            <p><strong>Projetivo.</strong> A mesma divisão do Bazin, aplicada ao dividendo estimado do próximo ciclo: (dividendo × (1 + crescimento)) ÷ 0,06. Com crescimento zero, o resultado é idêntico ao Bazin. O crescimento é premissa de quem calcula, não um dado publicado pela empresa. A conta está na <NuxtLink to="/calculadora/preco-teto/projetivo">página do preço teto projetivo</NuxtLink>.</p>
            <p class="ptz__nota">Nenhuma dessas contas é recomendação de compra ou venda. O preço teto diz até onde a régua do método chega com os números de hoje. Não diz o que fazer com o papel.</p>
            <p class="ptz__nota">O passo a passo das cinco fórmulas, os erros comuns e a diferença entre preço teto e preço justo estão no <NuxtLink to="/guias/como-calcular-preco-teto">guia de como calcular preço teto</NuxtLink>.</p>
          </div>
          <details class="ptz__passos">
            <summary class="ptz__passos-cab">O passo a passo, com um exemplo completo<span class="csf-mais" aria-hidden="true" /></summary>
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
              </div>
            </div>
          </details>
        </div>

        <!-- a fórmula de Bazin com os números da conta de cima (results.bazin: a mesma conta) -->
        <figure class="ptz__formula">
          <figcaption class="ptz__formula-cab">
            <span class="ptz__formula-rotulo">A fórmula de Bazin</span>
            <span class="ptz__formula-conta">Dividendo de 12 meses ÷ 0,06</span>
          </figcaption>
          <div class="ptz__formula-fio" />
          <div class="ptz__formula-ativo">
            <ChatLogoDoAtivo :ticker="activeTicker" :tamanho="28" :raio="8" />
            <span>Exemplo com {{ activeTicker }}<span v-if="nomeDoAtivo" class="ptz__formula-nome"> · {{ nomeDoAtivo }}</span></span>
          </div>
          <div class="ptz__formula-linhas">
            <div class="ptz__formula-linha"><span>Dividendo por ação em 12 meses</span><b>{{ formatCurrency(dividend) }}</b></div>
            <div class="ptz__formula-linha"><span>Dividido pela régua de 6%</span><b>÷ 0,06</b></div>
            <div class="ptz__formula-linha ptz__formula-linha--total"><span>Preço teto</span><b class="ptz__formula-teto">{{ bazinDaConta.fairPrice > 0 ? formatCurrency(bazinDaConta.fairPrice) : 'Indisponível' }}</b></div>
          </div>
          <div class="ptz__formula-pe">
            <div class="ptz__formula-linha"><span>Preço de hoje</span><b>{{ formatCurrency(price) }}</b></div>
            <div v-if="bazinDaConta.fairPrice > 0" class="ptz__formula-linha"><span>Margem de segurança</span><b>{{ pct(bazinDaConta.margin) }}</b></div>
          </div>
        </figure>
      </section>

      <div class="ptz__sanfonas">
        <CalcSanfona>
          <template #titulo>O que é preço teto?</template>
          <div class="pt__prose">
            <p>O preço teto é o valor máximo que você deveria pagar por uma ação, considerando seus fundamentos e uma margem de segurança. É um conceito fundamental da análise fundamentalista, popularizado por Benjamin Graham (o "pai do value investing") e adaptado por investidores brasileiros como Décio Bazin.</p>
            <p>Diferente de apenas olhar o preço atual da ação, o preço teto considera indicadores como lucro, patrimônio, dividendos e múltiplos do setor para estimar um teto de preço. Se a cotação estiver abaixo desse teto, há margem em relação à régua do método. Se estiver acima, a cotação passou dessa régua. A distância descreve o cálculo. Não é recomendação de compra ou venda.</p>
          </div>
        </CalcSanfona>

        <!-- Metodologias: o H2 e os quatro H3, na ordem de sempre -->
        <CalcSanfona>
          <template #titulo>Metodologias de cálculo</template>
          <h3 class="pt__sub">1. Fórmula de Benjamin Graham</h3>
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

          <h3 class="pt__sub">2. Método Bazin (dividendos)</h3>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              :terms="[
                { sym: 'Dividendo Anual', desc: 'Soma dos dividendos por ação nos últimos 12 meses' },
                { sym: '0.06 (6%)', desc: 'Dividend Yield mínimo aceitável segundo Bazin' },
              ]"
            >Preço Teto = Dividendo Anual ÷ 0.06</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Décio Bazin focava em dividendos consistentes. Segundo ele, uma ação só vale a pena se pagar pelo menos 6% de dividend yield. O método é excelente para quem busca renda passiva e empresas consolidadas que distribuem lucros regularmente.</p>
          </div>

          <h3 class="pt__sub">3. P/L setorial</h3>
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

          <h3 class="pt__sub">4. Valor patrimonial (Graham modificado)</h3>
          <div class="pt__formula-wrap">
            <CalcFormulaCard
              :terms="[
                { sym: 'VPA', desc: 'Patrimônio Líquido ÷ Número de Ações' },
                { sym: '1.5', desc: 'Margem máxima sobre valor contábil (Graham)' },
              ]"
            >Preço Teto = VPA × 1.5</CalcFormulaCard>
          </div>
          <div class="pt__prose pt__prose--gap">
            <p>Graham sugeria não pagar mais que 1.5x o valor patrimonial. Útil para empresas com muitos ativos tangíveis (bancos, seguradoras, indústrias). Menos efetivo para empresas de serviço ou tecnologia.</p>
          </div>
        </CalcSanfona>

        <CalcSanfona>
          <template #titulo>Indicadores de análise fundamentalista</template>
          <div class="pt__prose">
            <p>O preço teto é apenas uma parte da análise fundamentalista. Cruze o resultado com os indicadores de qualidade da empresa. Eles ajudam a ver se a distância até o teto vem do balanço ou de um múltiplo alto. Não é recomendação de compra ou venda.</p>
          </div>
          <div class="pt__card">
            <ul class="pt__ind-list">
              <li v-for="it in indicatorItems" :key="it.strong"><strong>{{ it.strong }}</strong>{{ it.text }}</li>
            </ul>
          </div>
        </CalcSanfona>

        <CalcSanfona>
          <template #titulo>Exemplos práticos</template>
          <div class="pt__ex-grid">
            <div>
              <h3 class="pt__ex-title">Exemplo 1: Itaú Unibanco (ITUB4)</h3>
              <div class="pt__ex-card">
                <h4 class="pt__h4">Dados (valores ilustrativos):</h4>
                <ul class="pt__list">
                  <li v-for="d in exampleItub.data" :key="d">{{ d }}</li>
                </ul>
                <div class="pt__ex-boxes">
                  <div v-for="b in exampleItub.boxes" :key="b.label" class="pt__ex-box">
                    <p class="pt__ex-label">{{ b.label }}</p>
                    <p class="pt__ex-value">{{ b.value }}</p>
                  </div>
                </div>
                <div class="pt__result-box">
                  <p class="pt__result-main">{{ exampleItub.resultMain }}</p>
                  <p class="pt__result-sub">{{ exampleItub.resultSub }}</p>
                </div>
              </div>
            </div>
            <div>
              <h3 class="pt__ex-title">Exemplo 2: Petrobras (PETR4)</h3>
              <div class="pt__ex-card">
                <h4 class="pt__h4">Dados (valores ilustrativos):</h4>
                <ul class="pt__list">
                  <li v-for="d in examplePetr.data" :key="d">{{ d }}</li>
                </ul>
                <div class="pt__ex-boxes">
                  <div v-for="b in examplePetr.boxes" :key="b.label" class="pt__ex-box">
                    <p class="pt__ex-label">{{ b.label }}</p>
                    <p class="pt__ex-value">{{ b.value }}</p>
                  </div>
                </div>
                <div class="pt__result-box pt__result-box--positive">
                  <p class="pt__result-main pt__result-main--positive">{{ examplePetr.resultMain }}</p>
                  <p class="pt__result-sub">{{ examplePetr.resultSub }}</p>
                </div>
              </div>
            </div>
          </div>
        </CalcSanfona>

        <CalcSanfona>
          <template #titulo>Como usar a calculadora</template>
          <div class="pt__band-body"><CalcSteps :steps="howToSteps" /></div>
        </CalcSanfona>

        <CalcSanfona>
          <template #titulo>Value investing vs. growth investing</template>
          <div class="pt__prose">
            <p>A calculadora de preço teto é uma ferramenta clássica do value investing, escola que busca empresas negociadas abaixo do valor intrínseco. Antes de aplicar as fórmulas, vale entender se o ativo analisado faz sentido pra essa filosofia ou se ele pertence ao outro lado, growth investing.</p>
          </div>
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
        </CalcSanfona>

        <CalcSanfona>
          <template #titulo>Limitações e quando não usar</template>
          <div class="pt__tiles">
            <div v-for="c in limitCards" :key="c.title" class="pt__tile pt__tile--negative">
              <h4 class="pt__h4">{{ c.title }}</h4>
              <p class="pt__card-p">{{ c.body }}</p>
            </div>
          </div>
        </CalcSanfona>
      </div>

      <!-- ============ Perguntas frequentes: as 16 no HTML (e no FAQPage), sete à vista ============ -->
      <section class="ptz__faq">
        <div class="ptz__faq-lado">
          <h2 class="ptz__h2">Perguntas frequentes</h2>
          <p class="ptz__dek">Sobre preço teto, Bazin, Graham e margem de segurança.</p>
          <button type="button" class="ptz__ver ptz__ver--faq" :aria-expanded="todasAsPerguntas" @click="todasAsPerguntas = !todasAsPerguntas">
            {{ todasAsPerguntas ? 'Ver menos perguntas' : `Ver as ${faqItems.length} perguntas` }}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <NuxtLink to="/busca" class="pt__pill">Perguntar à IA</NuxtLink>
        </div>
        <div class="ptz__faq-cartao" :class="{ 'ptz__faq-cartao--curto': !todasAsPerguntas }" :style="{ '--ptz-faq-n': PERGUNTAS_VISIVEIS }">
          <NuFaqAccordion :items="faqItems" surface="white" solto />
        </div>
      </section>

      <div class="ptz__sanfonas">
        <CalcSanfona>
          <template #titulo>Dicas para investir com preço teto</template>
          <div class="pt__tiles">
            <div v-for="c in tipCards" :key="c.title" class="pt__tile">
              <h4 class="pt__h4">{{ c.title }}</h4>
              <p class="pt__card-p">{{ c.body }}</p>
            </div>
          </div>
        </CalcSanfona>
      </div>

      <!-- ============ Métodos, um por página ("Os outros métodos" do esboço) ============
           Esta banda é PRÉ-REQUISITO das 5 URLs de /calculadora/preco-teto/{metodo}
           estarem no sitemap. Regra aprendida com as 13 páginas de cenário: elas
           entraram no sitemap em 12/07 com ~940 palavras únicas cada e ficaram com
           ZERO impressão em 92 dias, porque nenhuma recebia link interno. Publicar
           URL sem link de entrada é publicar no vazio. -->
      <section class="ptz__metodos">
        <h2 class="ptz__h2">Cada método, em detalhe</h2>
        <div class="ptz__dek ptz__dek--largo">
          <p>A fórmula, de onde vem cada constante, onde o método falha e um exemplo numérico fechado. O conjunto das cinco contas está no <NuxtLink to="/guias/como-calcular-preco-teto">guia de como calcular preço teto</NuxtLink>.</p>
        </div>
        <div class="ptz__metodos-lista">
          <NuxtLink v-for="mm in metodoLinks" :key="mm.slug" :to="`/calculadora/preco-teto/${mm.slug}`" class="ptz__metodo">
            <h3 class="ptz__metodo-titulo">{{ mm.rotulo }}</h3>
            <p class="ptz__metodo-formula">{{ mm.formula }}</p>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
        </div>
      </section>

      <div class="ptz__sanfonas">
        <!-- Termos do glossário (link interno: ver o cabeçalho de CalcGlossaryLinks.vue) -->
        <CalcSanfona>
          <template #titulo>Termos usados neste cálculo</template>
          <div class="pt__prose">
            <p>Os indicadores que entram em cada fórmula de preço teto, explicados um a um.</p>
          </div>
          <div class="pt__band-body">
            <CalcGlossaryLinks :slugs="['analise-fundamentalista', 'lpa', 'vpa', 'p-l', 'p-vp', 'dividend-yield', 'payout', 'blue-chips', 'preco-teto-bazin', 'graham']" />
          </div>
        </CalcSanfona>
      </div>

      <!-- ============ Rankings relacionados (o "Veja também" do esboço) ============ -->
      <section class="ptz__rankings">
        <h2 class="ptz__h2">Rankings relacionados</h2>
        <p class="ptz__dek">Explore listas atualizadas diariamente com os melhores ativos da B3 para complementar sua análise.</p>
        <div class="ptz__cards">
          <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="ptz__card">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">{{ r.title }}</h3>
              <p class="ptz__card-sub">{{ r.sub }}</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
        </div>
      </section>

      <!-- ============ Outras ferramentas ("Outras calculadoras" do esboço) ============
           Juros compostos vem primeiro na tela (order do CSS): no HTML a ordem
           dos H3 é a de sempre. -->
      <section class="ptz__ferramentas">
        <h2 class="ptz__h2">Outras ferramentas</h2>
        <div class="ptz__cards">
          <NuxtLink to="/calculadora/dividend-yield" class="ptz__card">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">Calculadora de Dividend Yield</h3>
              <p class="ptz__card-sub">Calcule DY atual e projetado</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
          <NuxtLink to="/calculadora/acoes" class="ptz__card">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">Simulador de Ações</h3>
              <p class="ptz__card-sub">Histórico real de investimentos</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
          <NuxtLink to="/calculadora/juros-compostos" class="ptz__card ptz__card--primeiro">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">Juros compostos</h3>
              <p class="ptz__card-sub">Aporte, taxa e prazo na mesma conta</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
          <NuxtLink to="/calculadora/preco-teto/fii" class="ptz__card">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">Preço-teto de FII</h3>
              <p class="ptz__card-sub">Rendimentos de 12 meses por cota divididos pelo yield que você escolhe. Não é recomendação.</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
          <NuxtLink to="/planilha/preco-teto" class="ptz__card">
            <div class="ptz__card-texto">
              <h3 class="ptz__card-titulo">Planilha de preço-teto</h3>
              <p class="ptz__card-sub">Bazin, Graham e projetivo, para baixar. Sem cadastro.</p>
            </div>
            <svg class="ptz__fila-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </NuxtLink>
        </div>

        <!-- Repasse da identidade (07/12/2026): a newsletter e o convite saíram
             do creme solto e do painel azul; os dois são cartões brancos lado a
             lado, na régua da coluna. O convite leva o único botão azul do pé
             da página; "Ver ações" é a secundária de contorno. -->
        <div class="ptz__fecho">
          <!-- a newsletter da semana, que morava ao lado do alerta (CalcCapturaTeto) -->
          <CalcCapturaTeto :ticker="activeTicker" :alvo="null" :alerta="false" class="ptz__newsletter" />

          <div class="pt__cta">
            <h2 class="pt__cta-title">Analise Ações na Aportou</h2>
            <p class="pt__cta-sub">Acesse dados fundamentalistas em tempo real, compare indicadores e receba análises com IA.</p>
            <div class="pt__cta-actions">
              <NuxtLink to="/assinar?quiz=1&de=preco-teto" class="pt__pill pt__pill--light">Criar conta grátis</NuxtLink>
              <NuxtLink to="/" class="pt__pill pt__pill--outline">Ver ações</NuxtLink>
            </div>
          </div>
        </div>
      </section>
    </div>

    <NuVejaTambem :links="veja" class="ptz__veja" />

    <!-- a fonte com a data (o pé do esboço): a fonte dos dados e a faixa-meta de sempre -->
    <footer class="ptz__coluna ptz__fonte">
      <div class="pt__insight">
        <strong>Fonte dos dados:</strong> preço e fundamentos calculados com dados públicos da B3, fechamento do último pregão. O preço teto é uma referência, não uma garantia. Analise sempre os fundamentos da empresa, perspectivas futuras e seu perfil de risco antes de investir.
      </div>
      <CalcMetaStrip
        class="ptz__meta"
        label="Calculadora · Preço Teto e Preço Justo"
        :chips="['100% gratuito', 'Cálculo instantâneo', 'Dados oficiais da B3', 'Graham · Bazin · P/L · VPA']"
        :updated="lastUpdatedText"
      />
    </footer>
    <NuAcompanheAndre lugar="calculadora" />
  </div>
</template>

<style scoped>
/* ——— o desenho novo (ZPrecoTeto, 07/12/2026) ———
   Medidas do quadro (1440): azul de 498px, coluna de 1080, cartão da conta
   encaixado 96px sobre o azul, raio 24, a conversa de 820 logo abaixo, as
   seções a 96–112px uma da outra, títulos de 30/500 e corpo de 17px. */
.ptz { padding-bottom: 8px; }
.ptz__coluna { padding: 0 var(--nu-coluna); }

/* o azul: sem o encaixe da conversa; o pé fica alto para o cartão subir 96px */
section.ptz__azul.naz { padding-bottom: 136px; }
.ptz__trilha :deep(.ntr__link), .ptz__trilha :deep(.ntr__aqui) { min-height: 40px; color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-texto); }
.ptz__trilha :deep(.ntr__aqui) { color: var(--nu-white); }
.ptz__trilha :deep(.ntr__link:hover) { color: var(--nu-white); }
.ptz__trilha :deep(.ntr__link:focus-visible) { outline-color: var(--nu-white); }
.ptz__trilha :deep(.ntr__sep) { color: var(--nu-azul-apoio); opacity: .7; }

/* o H1 de sempre, no lugar da chamada do quadro */
.ptz__h1 {
  margin: 22px 0 0; max-width: 640px; color: var(--nu-white); font-size: 18px; font-weight: var(--nu-w-medio);
  letter-spacing: -0.005em; line-height: 1.35;
}
.ptz__h1 em { font-style: normal; color: var(--nu-azul-apoio); font-weight: var(--nu-w-texto); }
.ptz__legenda { margin: 6px 0 20px; max-width: 640px; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.4; animation-delay: .1s; }
.ptz__numero--texto { font-size: clamp(44px, 6vw, 88px); }

.ptz__lado { width: 430px; max-width: 100%; display: flex; flex-direction: column; gap: 10px; }
.ptz__hoje { margin: 0; color: var(--nu-white); font-size: 28px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; line-height: 1.15; font-variant-numeric: tabular-nums; }
.ptz__alta { color: var(--nu-azul-alta); }
.ptz__queda { color: var(--nu-azul-queda); }
.ptz__selo {
  align-self: flex-start; margin: 4px 0 0; padding: 4px 10px; border-radius: var(--nu-r-pill);
  background: var(--nu-azul-botao); box-shadow: inset 0 0 0 1px var(--nu-azul-botao-fio);
  color: var(--nu-white); font-size: 13px; font-weight: var(--nu-w-medio);
}
.ptz__explica { margin: 0; color: var(--nu-azul-apoio); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.ptz__lado :deep(.cct) { margin-top: 6px; }

/* o cartão da conta, encaixado na borda do azul */
.ptz__cartao {
  position: relative; z-index: 2; margin-top: -96px; padding: 18px 22px 20px;
  display: flex; flex-direction: column; gap: 18px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m);
  box-shadow: 0 0 0 1px rgba(17, 24, 39, .06), 0 18px 40px -20px rgba(12, 28, 80, .35), 0 40px 80px -50px rgba(16, 57, 189, .45);
  animation-delay: .25s;
}
.ptz__cab { display: flex; align-items: center; gap: 14px; }
.ptz__abas { display: flex; gap: 2px; flex: none; padding: 3px; border-radius: var(--nu-r-pill); background: var(--nu-lateral); box-shadow: inset 0 0 0 1px #EDE2D3; }
.ptz__aba {
  height: 32px; padding: 0 14px; border: 0; border-radius: var(--nu-r-pill); background: transparent; color: var(--nu-gray);
  font: inherit; font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.ptz__aba:hover { color: var(--nu-ink); background: rgba(255, 255, 255, .6); }
.ptz__aba--sim, .ptz__aba--sim:hover { background: var(--nu-white); color: var(--nu-ink); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 2px 6px -2px rgba(12, 21, 36, .12); }
.ptz__aba:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 1px; }
.ptz__desc { flex: 1; min-width: 0; margin: 0; color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); }
.ptz__como {
  flex: none; display: inline-flex; align-items: center; gap: 4px; height: 36px; padding: 0 12px 0 14px;
  border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill); color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ptz__como svg { color: var(--nu-gray); }
.ptz__como:hover { background: var(--nu-page); border-color: var(--nu-borda-campo); }
.ptz__como:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.ptz__grade { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr) minmax(0, 340px); gap: 24px; align-items: start; }
.ptz__ativo-linha { display: flex; align-items: center; gap: 12px; }
.ptz__ativo :deep(.cfr) { font-size: 22px; line-height: 1.4; }
.ptz__barras { padding-top: 2px; }
.ptz__dados { padding: 12px 16px 14px; border-radius: 16px; background: var(--nu-page); }
.ptz__dados :deep(.cpr__linha) { flex-direction: column-reverse; align-items: stretch; gap: 0; }
.ptz__dados :deep(.cpr__botao) { align-self: flex-end; min-height: 28px; margin-top: -2px; font-size: 13px; }
.ptz__dados :deep(.cpr__resumo) { font-size: 14px; }
.ptz__dados :deep(.cpr__nome) { display: block; margin: -28px 0 6px; font-size: 13px; line-height: 28px; }
.pt__dado { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; white-space: nowrap; line-height: 1.9; color: var(--nu-gray); }
.pt__dado .cfc { color: var(--nu-ink); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.pt__dica { margin: 10px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: 500; line-height: 1.5; }
.pt__asset-link { margin: 12px 0 0; font-size: var(--nu-fs-sm); }

/* embaixo da grade: o que cada método deu (o selo é a posição perante a régua) */
.pt__methods { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.pt__method { background: var(--nu-page); border-radius: 16px; padding: 14px 16px; }
.pt__method-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.pt__method-title { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); line-height: 1.3; }
.pt__method-badge {
  flex: none; background: var(--nu-cream-2); border-radius: var(--nu-r-tag);
  padding: 2px 8px; color: var(--nu-gray-3); font-size: 12.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.pt__method--positive .pt__method-badge { background: var(--nu-green-bg); color: var(--nu-green-text); }
.pt__method--neutral .pt__method-badge { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.pt__method--negative .pt__method-badge { background: var(--nu-red-bg); color: var(--nu-red-text); }
.pt__method-value {
  margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-display);
  letter-spacing: -0.02em; line-height: 1.1; font-variant-numeric: tabular-nums;
}
.pt__method-margin { margin: 4px 0 0; color: var(--nu-gray-3); font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; }
.pt__method-formula { margin: 6px 0 0; color: var(--nu-gray); font-size: 12.5px; font-weight: 500; }

/* a conversa logo abaixo da conta */
.ptz__conversa { margin-top: 30px; }
.ptz__conversa-titulo { margin: 0 0 18px; text-align: center; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; }

/* títulos e deks das seções (30/500 e 17px do quadro) */
.ptz__h2 { margin: 0; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; }
.ptz__dek { margin: 8px 0 0; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6; }
.ptz__dek p { margin: 0; }
.ptz__dek--largo { max-width: 640px; }
.ptz__dek :deep(a), .ptz__metodos-texto :deep(a) { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px; transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor); }
.ptz__dek :deep(a:hover), .ptz__metodos-texto :deep(a:hover) { text-decoration-color: currentColor; }
.ptz__ver {
  display: inline-flex; align-items: center; gap: 2px; flex: none; padding: 6px 0; border: 0; background: none; cursor: pointer;
  color: var(--nu-blue-text); font: inherit; font-size: 15px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.ptz__ver svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.ptz__ver:hover svg { transform: translateX(3px); }
.ptz__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 6px; }

/* os papéis: a tabela vem antes na tela, as populares depois (a ordem do HTML não muda) */
.ptz__papeis { display: flex; flex-direction: column; gap: 20px; margin-top: 96px; }
.ptz__buscadas { order: 1; display: flex; flex-direction: column; gap: 20px; }
.ptz__populares { order: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
.ptz__secao-cab { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
.ptz__tabela { overflow: hidden; border-radius: var(--nu-r-cartao-m); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.ptz__tabela-cab { display: flex; align-items: center; height: 44px; padding: 0 24px; background: var(--nu-tabela-cabeca); border-bottom: 1px solid var(--nu-cream-line); color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.ptz__fila {
  display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 0 24px; border-bottom: 1px solid var(--nu-band);
  color: var(--nu-ink); font-size: 15px; transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ptz__fila:hover { background: var(--nu-tabela-cabeca); }
.ptz__fila:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.ptz__fila-nome { flex: 1; min-width: 0; }
.ptz__fila-code { font-weight: var(--nu-w-medio); }
.ptz__fila-empresa { color: var(--nu-gray); }
.ptz__fila-empresa::before { content: '· '; }
.ptz__fila-seta { flex: none; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.ptz__fila:hover .ptz__fila-seta, .ptz__metodo:hover .ptz__fila-seta, .ptz__card:hover .ptz__fila-seta { transform: translateX(3px); color: var(--nu-ink); }
.ptz__mais { display: flex; flex-direction: column; }
.ptz__mais-cab {
  order: 2; display: flex; align-items: center; justify-content: center; min-height: 52px; cursor: pointer; list-style: none;
  color: var(--nu-blue-text); font-size: 14.5px; font-weight: var(--nu-w-medio);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ptz__mais-cab::-webkit-details-marker { display: none; }
.ptz__mais-cab:hover { background: var(--nu-tabela-cabeca); }
.ptz__mais-cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.ptz__mais .ptz__fila:last-of-type { border-bottom: 1px solid var(--nu-band); }
.ptz__populares-cab { display: contents; }
.ptz__rotulo { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }
.ptz__rotulo-dek { order: 3; flex-basis: 100%; margin: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.ptz__chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ptz__chip {
  display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-cream-line); background: var(--nu-white); color: var(--nu-ink); font-size: 13.5px;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ptz__chip:hover { border-color: var(--nu-line); transform: translateY(-1px); }
.ptz__chip:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ptz__chip-code { font-weight: var(--nu-w-medio); }
.ptz__chip-name { color: var(--nu-gray); font-size: 12.5px; }

/* as sanfonas dos textos longos */
.ptz__sanfonas { margin-top: 56px; border-top: 1px solid var(--nu-cream-line); }
.ptz__sanfonas + .ptz__sanfonas, .ptz__papeis + .ptz__sanfonas { margin-top: 72px; }

/* "Como funciona": o texto à esquerda, a fórmula com os números da conta à direita */
.ptz__como-funciona { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 14px 72px; align-items: start; margin-top: 96px; scroll-margin-top: 24px; }
.ptz__como-funciona::before {
  content: 'Como funciona'; grid-column: 1 / -1;
  color: var(--nu-blue-text); font-size: 14px; font-weight: var(--nu-w-medio);
}
.ptz__metodos-texto { margin-top: 20px; }
.ptz__metodos-texto p { font-size: 16px; line-height: 1.6; color: var(--nu-gray); }
.ptz__metodos-texto p strong { color: var(--nu-ink); }
.ptz__nota { font-size: 15px !important; }
.ptz__passos { margin-top: 20px; border-top: 1px solid var(--nu-cream-line); border-bottom: 1px solid var(--nu-cream-line); }
.ptz__passos-cab {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; list-style: none;
  color: var(--nu-ink); font-size: 16px; font-weight: var(--nu-w-medio);
}
.ptz__passos-cab::-webkit-details-marker { display: none; }
.ptz__passos-cab:hover { color: var(--nu-blue-text); }
.ptz__passos-cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 4px; border-radius: 6px; }
.csf-mais { position: relative; flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--nu-band); color: var(--nu-gray); }
.csf-mais::before, .csf-mais::after { content: ''; position: absolute; left: 50%; top: 50%; width: 11px; height: 1.75px; margin: -0.875px 0 0 -5.5px; border-radius: 2px; background: currentColor; transition: transform var(--nu-dur-lenta) var(--nu-ease-troca); }
.csf-mais::after { transform: rotate(90deg); }
.ptz__passos[open] .csf-mais::after { transform: rotate(0); }
.ptz__passos .pt__band-body { margin-top: 8px; padding-bottom: 24px; }
.ptz__formula {
  margin: 0; padding: 28px 28px 24px; display: flex; flex-direction: column; gap: 22px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra);
}
.ptz__formula-cab { display: flex; flex-direction: column; gap: 10px; }
.ptz__formula-rotulo { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.ptz__formula-conta { color: var(--nu-ink); font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; }
.ptz__formula-fio { height: 1px; background: var(--nu-cream-line); }
.ptz__formula-ativo { display: flex; align-items: center; gap: 12px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.ptz__formula-nome { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.ptz__formula-linhas { display: flex; flex-direction: column; gap: 12px; font-size: 16px; }
.ptz__formula-linha { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; color: var(--nu-gray); font-variant-numeric: tabular-nums; }
.ptz__formula-linha b { color: var(--nu-ink); font-weight: var(--nu-w-medio); white-space: nowrap; }
.ptz__formula-linha--total { padding-top: 14px; border-top: 1px solid var(--nu-cream-line); color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.ptz__formula-linha .ptz__formula-teto { color: var(--nu-blue); font-size: 28px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
.ptz__formula-pe { display: flex; flex-direction: column; gap: 8px; padding: 16px 18px; border-radius: 16px; background: var(--nu-page); font-size: 15px; }

/* perguntas: o título à esquerda, o cartão branco à direita; sete à vista */
.ptz__faq { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 72px; align-items: start; margin-top: 112px; }
.ptz__faq-lado { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.ptz__faq-lado .ptz__dek { margin: 0; }
.ptz__faq-lado .pt__pill { margin-top: 6px; }
.ptz__faq-cartao { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra); }
.ptz__faq-cartao :deep(.nfa) { border-top: 0; }
.ptz__faq-cartao :deep(.nfa__q-text) { font-size: 18px; }
.ptz__faq-cartao :deep(.nfa__a) { font-size: 16px; }
.ptz__faq-cartao :deep(.nfa__item:last-child) { border-bottom: 0; }
.ptz__faq-cartao--curto :deep(.nfa__item:nth-child(n + 8)) { display: none; }
.ptz__faq-cartao--curto :deep(.nfa__item:nth-child(7)) { border-bottom: 0; }

/* os métodos, um por página ("Os outros métodos da calculadora") */
.ptz__metodos { margin-top: 96px; }
.ptz__metodos-lista { margin-top: 20px; border-bottom: 1px solid var(--nu-cream-line); }
.ptz__metodo {
  display: grid; grid-template-columns: minmax(0, 1fr) auto 16px; align-items: center; gap: 16px; min-height: 56px; padding: 10px 0;
  border-top: 1px solid var(--nu-cream-line); color: var(--nu-ink); transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ptz__metodo:hover .ptz__metodo-titulo { color: var(--nu-blue-text); }
.ptz__metodo:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 6px; }
.ptz__metodo-titulo { margin: 0; font-size: 16px; font-weight: var(--nu-w-medio); line-height: 1.35; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.ptz__metodo-formula { margin: 0; color: var(--nu-gray); font-size: 15px; text-align: right; }

/* rankings e outras ferramentas: os cartões brancos pequenos do quadro */
.ptz__rankings { margin-top: 96px; }
.ptz__ferramentas { margin-top: 72px; }
.ptz__cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 20px; }
.ptz__card {
  display: flex; align-items: center; gap: 12px; padding: 18px 20px; border-radius: 16px;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ptz__card:hover { transform: translateY(-1px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 16px 36px -18px rgba(12, 21, 36, .26); }
.ptz__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ptz__card--primeiro { order: -1; }
.ptz__card-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ptz__card-titulo { margin: 0; font-size: 16px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.ptz__card-sub { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.45; }
.ptz__newsletter { max-width: 560px; margin-top: 40px; }

/* o Veja também de sempre, com o respiro das outras seções */
.ptz__veja { margin-top: 56px; }

/* o pé: a fonte com a data */
.ptz__fonte { margin-top: 48px; }
.ptz__fonte .pt__insight { padding-top: 24px; border-top: 1px solid var(--nu-cream-line); color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.ptz__fonte .pt__insight strong { color: var(--nu-gray-3); font-weight: var(--nu-w-medio); }
.ptz__meta.cms { padding: 12px 0 18px; background: transparent; }

/* ——— computador estreito e celular ——— */
@media (max-width: 1180px) {
  .ptz__grade { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .ptz__dados { grid-column: 1 / -1; }
  .pt__methods { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ptz__como-funciona { grid-template-columns: minmax(0, 1fr) 360px; gap: 48px; }
}
@media (max-width: 1023px) {
  section.ptz__azul.naz { padding-bottom: 72px; }
  .ptz__h1 { margin-top: 10px; font-size: 14px; line-height: 1.35; }
  .ptz__legenda { margin: 4px 0 12px; font-size: 13.5px; }
  .ptz__hoje { font-size: 20px; }
  .ptz__lado { width: 100%; }
  .ptz__cartao { margin-top: -56px; padding: 14px 14px 16px; border-radius: 22px; }
  .ptz__cab { flex-wrap: wrap; }
  .ptz__abas { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
  .ptz__abas::-webkit-scrollbar { display: none; }
  .ptz__desc { flex-basis: 100%; order: 3; }
  .ptz__grade { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .ptz__ativo :deep(.cfr) { font-size: 19px; }
  .ptz__conversa-titulo { text-align: left; font-size: 20px; }
  .ptz__papeis { margin-top: 64px; }
  .ptz__secao-cab { flex-direction: column; align-items: flex-start; gap: 8px; }
  .ptz__secao-cab .ptz__ver { display: none; }
  .ptz__h2 { font-size: 24px; }
  .ptz__dek { font-size: 15px; }
  .ptz__fila { min-height: 56px; padding: 0 16px; }
  .ptz__tabela-cab { padding: 0 16px; }
  .ptz__como-funciona { grid-template-columns: minmax(0, 1fr); gap: 12px; margin-top: 72px; }
  .ptz__formula { margin-top: 16px; }
  .ptz__formula { padding: 20px 18px; }
  .ptz__faq { grid-template-columns: minmax(0, 1fr); gap: 20px; margin-top: 72px; }
  .ptz__faq-cartao { padding: 0 18px; }
  .ptz__faq-lado { display: contents; }
  .ptz__faq-lado .ptz__h2 { order: 0; }
  .ptz__faq-lado .ptz__dek { order: 1; margin-top: -8px; }
  .ptz__faq-cartao { order: 2; }
  .ptz__faq-lado .ptz__ver--faq { order: 3; justify-self: center; }
  .ptz__faq-lado .pt__pill { order: 4; justify-self: start; margin-top: 0; }
  .ptz__metodos, .ptz__rankings { margin-top: 72px; }
  .ptz__metodo { grid-template-columns: minmax(0, 1fr) 16px; gap: 4px 12px; }
  .ptz__metodo-formula { grid-column: 1; grid-row: 2; text-align: left; font-size: 13.5px; }
  .ptz__metodo .ptz__fila-seta { grid-column: 2; grid-row: 1 / span 2; }
  .ptz__cards { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 640px) {
  .pt__methods { gap: 8px; }
  .pt__method { padding: 12px; }
  .pt__method-head { flex-direction: column-reverse; gap: 6px; }
  .ptz__fila-empresa { font-size: 14px; }
}

/* ——— o conteúdo de sempre, dentro das sanfonas ——— */
.pt__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.pt__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: 500;
  line-height: 1.7;
}
.pt__prose p:last-child { margin-bottom: 0; }
.pt__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.pt__prose--gap { margin-top: 20px; }
.pt__sub { margin: 28px 0 14px; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }
.pt__sub:first-child { margin-top: 8px; }
.pt__band-body { margin-top: 20px; }
.pt__formula-wrap :deep(.cfc__sym) { width: auto; min-width: 26px; white-space: nowrap; }
.pt__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 16px; margin-top: 20px;
}
.pt__tiles--two { grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); }
.pt__tile { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 24px; box-shadow: var(--nu-cartao-anel); }
/* Limitações: o sinal é um traço vermelho curto sobre o título */
.pt__tile--negative { background: var(--nu-white); }
.pt__tile--negative::before {
  content: ''; display: block; width: 24px; height: 3px; margin-bottom: 12px;
  border-radius: var(--nu-r-pill); background: var(--nu-red);
}
.pt__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.6; }
.pt__card-small { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 500; }
.pt__card { margin-top: 20px; background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 26px; box-shadow: var(--nu-cartao-anel); }
.pt__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.7; }
.pt__ind-list { margin: 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.75; }
.pt__ind-list li + li { margin-top: 8px; }
.pt__ind-list strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.pt__ex-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 18px; margin-top: 12px; }
.pt__ex-title { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.pt__ex-card { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 24px; box-shadow: var(--nu-cartao-anel); }
.pt__ex-boxes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; margin-top: 16px; }
.pt__ex-box { background: var(--nu-page); border-radius: var(--nu-r-input); padding: 14px 16px; }
.pt__ex-label { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); letter-spacing: .4px; text-transform: uppercase; }
.pt__ex-value { margin: 6px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.pt__result-box { background: var(--nu-blue-tint); border-radius: var(--nu-r-input); padding: 14px 16px; margin-top: 16px; }
.pt__result-box--positive { background: var(--nu-green-tint); }
.pt__result-main { margin: 0; color: var(--nu-blue-text); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.pt__result-main--positive { color: var(--nu-green-text); }
.pt__result-sub { margin: 4px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-dense); font-weight: 500; }

/* ——— pills / CTA ——— */
.pt__pill {
  display: inline-flex; align-items: center; background: var(--nu-ink); color: var(--nu-white);
  border-radius: var(--nu-r-pill); padding: 12px 22px; font-size: 15px; font-weight: var(--nu-w-medio);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.pt__pill:hover { background: var(--nu-ink-hover); color: var(--nu-white); }
.pt__pill:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
/* o fecho: a newsletter e o convite, dois cartões brancos lado a lado */
.ptz__fecho { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; align-items: stretch; margin-top: 56px; }
.ptz__fecho .ptz__newsletter { max-width: none; margin-top: 0; }
.ptz__fecho .ptz__newsletter :deep(.cct__bloco) { height: 100%; box-sizing: border-box; padding: 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
.pt__cta { display: flex; flex-direction: column; padding: 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
/* os dois botões do convite com as medidas do .nu-botao--m: o principal no
   degradê azul com a seta simples, a secundária de contorno */
.pt__cta .pt__pill { min-height: 48px; padding: 0 22px; gap: 10px; font-size: 15.5px; font-weight: var(--nu-w-medio); transition: background-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida); }
.pt__cta .pt__pill:active { transform: scale(.98); }
.pt__pill--light { background: var(--nu-botao-azul); color: var(--nu-white); box-shadow: var(--nu-botao-sombra-m); }
.pt__pill--light::after {
  content: ''; width: 17px; height: 17px; background: currentColor; transition: transform var(--nu-dur-media) var(--nu-ease-saida);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h14M13 6l6 6-6 6'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h14M13 6l6 6-6 6'/%3E%3C/svg%3E") center / contain no-repeat;
}
.pt__pill--light:hover { background: var(--nu-botao-azul-hover); color: var(--nu-white); }
.pt__pill--light:hover::after { transform: translateX(3px); }
.pt__pill--outline { background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno); }
.pt__pill--outline:hover { background: var(--nu-row-hover); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno-hover); }
@media (prefers-reduced-motion: reduce) { .pt__pill--light:hover::after, .pt__cta .pt__pill:active { transform: none; } }
.pt__cta-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.pt__cta-sub { margin: 6px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; max-width: 460px; }
.pt__cta-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: auto; padding-top: 20px; }
@media (max-width: 1023px) {
  .ptz__fecho { grid-template-columns: minmax(0, 1fr); margin-top: 40px; }
  .ptz__fecho .ptz__newsletter :deep(.cct__bloco), .pt__cta { padding: 24px 20px; }
}
</style>
