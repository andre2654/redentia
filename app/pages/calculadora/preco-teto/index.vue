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
    { label: 'Graham', value: '√(22.5 × 3.50 × 18) = R$ 37,65' },
    { label: 'Bazin', value: '1.80 ÷ 0.06 = R$ 30,00' },
    { label: 'P/L setorial', value: '3.50 × 10 = R$ 35,00' },
    { label: 'Valor patrimonial', value: '18 × 1.5 = R$ 27,00' },
  ],
  resultMain: 'Preço Teto Médio: R$ 32,41',
  resultSub: 'Preço atual (R$ 28,00) está 14% abaixo do teto médio. Boa margem de segurança!',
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

// o botão do teste embaixo do resultado: o rótulo segue a regra do AssinaturaBotao
// (os dias grátis só na primeira assinatura) e some para quem já assina
// (situação conhecida: 'desconhecido', o anônimo, vê o botão)
const { situacao, primeiraAssinatura } = useAssinatura()
const jaAssina = computed(() => ['teste', 'ativa', 'atrasada'].includes(situacao.value))
const rotuloTeste = computed(() => (primeiraAssinatura.value
  ? `Teste a ${MARCA.nome} ${DIAS_GRATIS} dias grátis`
  : `Assinar a ${MARCA.nome}`))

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
    <!-- ============ Topo e conta na primeira tela, no padrão das outras calculadoras ============ -->
    <CalcTopo desc="Descubra até quanto vale pagar por uma ação, em segundos." :trilha="trilha">
      Calculadora de Preço Teto e Preço Justo:
      <em>Graham, Bazin, P/L e VPA.</em>
    </CalcTopo>

    <!-- ============ Calculadora na frase: a entrada é o ativo ============ -->
    <CalcConta section-id="teto">
      <template #title>Preço teto.</template>
      <template #frase>
        <CalcFrase>
          Até quanto vale pagar por <CalcFraseAtivos
            v-model="ativoDaFrase" unico rotulo="Escolha a ação" placeholder="Buscar ação ou FII (ex.: PETR4)…"
            rotulo-sugeridos="Exemplos" :ativos="ativosDaBusca" :carregando="assetsLoading" :sugeridos="Object.keys(EXAMPLES)"
          />?
        </CalcFrase>
        <!-- os números que a conta usa, com os rótulos de sempre: para ler; "Usar
             meus números" acende cada valor no lugar, como o selo da frase (CalcFraseCampo leitura) -->
        <CalcPremissas v-model:aberto="meusNumeros" class="pt__dados" nome="Os dados desta conta" abrir="Usar meus números" fechar="Pronto">
          <template #resumo>
            <span class="pt__dado">Preço Atual (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="price" livre rotulo="Preço Atual (R$)" :min="1" :max="priceMax" :passo="0.5" :texto="priceTxt" prefixo="R$" /></span>
            <span class="pt__dado">Lucro por Ação - LPA (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="lpa" livre rotulo="Lucro por Ação - LPA (R$)" :min="0" :max="lpaMax" :passo="0.1" :texto="lpaTxt" prefixo="R$" /></span>
            <span class="pt__dado">Valor Patrimonial - VPA (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="vpa" livre rotulo="Valor Patrimonial - VPA (R$)" :min="0" :max="vpaMax" :passo="0.5" :texto="vpaTxt" prefixo="R$" /></span>
            <span class="pt__dado">Dividendo Anual (R$) <CalcFraseCampo :leitura="!meusNumeros" v-model="dividend" livre rotulo="Dividendo Anual (R$)" :min="0" :max="dividendMax" :passo="0.1" :texto="dividendTxt" prefixo="R$" /></span>
            <span class="pt__dado">P/L Médio do Setor <CalcFraseCampo :leitura="!meusNumeros" v-model="sectorPL" livre rotulo="P/L Médio do Setor" :min="1" :max="plMax" :passo="0.5" :texto="sectorPLTxt" :atalhos="plPresets" /></span>
          </template>
        </CalcPremissas>
        <p class="pt__dica">Valores ilustrativos, ajuste com os fundamentos reais da ação (LPA, VPA e dividendos dos últimos 12 meses).</p>
        <p v-if="!sectorPlConta" class="pt__dica">Não há P/L médio publicado para o setor. O método fica indisponível e fora do consenso até você informar um múltiplo neste campo.</p>
      </template>

      <template #resultado>
        <CalcNumero
          v-if="results"
          legenda="Pelas metodologias com número, com os fundamentos ao lado, o preço teto médio é"
          :valor="formatCurrency(results.consensus.averageFairPrice)"
          :selo="`Posição em relação ao teto: ${results.consensus.recommendation}`"
          :tom="recoTom"
          :explica="results.consensus.explanation"
        >
          <p class="pt__legenda">
            <span><i class="pt__ponto pt__ponto--preco" aria-hidden="true" />Preço atual <b>{{ formatCurrency(price) }}</b></span>
            <span><i class="pt__ponto" aria-hidden="true" />Margem de segurança <b class="pt__legenda-azul">{{ pct(results.consensus.averageMargin) }}</b></span>
          </p>
        </CalcNumero>
        <!-- O teste da assinatura logo abaixo do número (06/12/2026, GSC: a
             busca "calculadora de preço teto de ações" tem CTR de 27%, e quem
             chega calcula e sai). Mesmo destino dos outros CTAs da página (o
             quiz do /assinar, que termina no Checkout com os dias grátis); o
             de= separa este botão do banner do fim. Quem já assina não vê; quem
             já usou o teste lê o convite sem a promessa dos dias grátis. -->
        <div v-if="!jaAssina" class="pt__teste">
          <NuBotaoSeta to="/assinar?quiz=1&de=preco-teto-resultado" variante="azul" tamanho="m">{{ rotuloTeste }}</NuBotaoSeta>
        </div>
      </template>

      <!-- o desenho: cada método contra o preço atual -->
      <template #grafico>
        <template v-if="results">
          <CalcBarras :itens="barras" />

          <!-- UPPERCASE (20/08/2026): /asset/{ticker} minúsculo 301a pro
               maiúsculo. Este link saía em minúscula na página que mais recebe
               clique do site inteiro, então TODA renderização mandava o Google
               num redirect em vez de na URL canônica. Alimentava as 1.073
               "Página com redirecionamento" do relatório de cobertura. -->
          <p class="pt__asset-link">
            <NuLinkSeta :to="`/asset/${activeTicker.toUpperCase()}`">Ver análise completa de {{ activeTicker }}</NuLinkSeta>
          </p>
        </template>
      </template>

      <!-- no pé do cartão, depois do fio -->
      <template v-if="results" #premissas>
        <!-- Captura (21/10/2026): o alerta "avise quando cruzar o preço teto"
             e a newsletter de sexta, O mercado da semana. O dono
             liberou mexer na página só para isto: título, H1, URL e rótulos
             ficam. Ver app/components/calc/CalcCapturaTeto.vue. -->
        <CalcCapturaTeto :ticker="activeTicker" :alvo="results.consensus.averageFairPrice" />

        <div class="pt__insight">
          <strong>Fonte dos dados:</strong> preço e fundamentos calculados com dados públicos da B3, fechamento do último pregão. O preço teto é uma referência, não uma garantia. Analise sempre os fundamentos da empresa, perspectivas futuras e seu perfil de risco antes de investir.
        </div>
      </template>

      <!-- embaixo do cartão: o que cada método deu -->
      <template v-if="results" #depois>
        <CalcEse :itens="[]">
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
        </CalcEse>
      </template>
    </CalcConta>

    <!-- ============ Os 2.000 cenários (10/12/2026, #257): logo depois da conta, a pergunta da carteira inteira.
         A conta diz até quanto pagar por UMA ação; o convite leva ao teste da carteira (AssinaturaCenarios). -->
    <div class="pt__cenarios">
      <AssinaturaCenarios
        de="preco-teto-cenarios"
        titulo="Você sabe até quanto pagar por uma ação. E a sua carteira, é boa?"
        texto="A Aportou junta os seus bancos e testa a carteira inteira em 2.000 cenários para os próximos cinco anos. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje, e sabe se ela aguenta."
      />
    </div>

    <!-- eyebrow antigo + chips + atualizado (saíram do hero, texto preservado) -->
    <CalcMetaStrip
      label="Calculadora · Preço Teto e Preço Justo"
      :chips="['100% gratuito', 'Cálculo instantâneo', 'Dados oficiais da B3', 'Graham · Bazin · P/L · VPA']"
      :updated="lastUpdatedText"
    />

    <!-- ============ Ações populares (deep-links verbatim, banda do design) ============ -->
    <CalcBand tone="cream" title="Ações populares para calcular preço teto">
      <template #dek>
        <p>Acesse o cálculo pronto das ações mais buscadas da Bolsa brasileira.</p>
      </template>
      <div class="pt__tickers">
        <NuxtLink
          v-for="t in popularTickers"
          :key="t.ticker"
          :to="`/calculadora/preco-teto/${t.ticker}`"
          class="pt__ticker"
        >
          <span class="pt__ticker-code">{{ t.ticker }}</span>
          <span class="pt__ticker-name">{{ t.name }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="Preço teto das ações mais buscadas">
      <template #dek>
        <p>Bazin, Graham e o consenso de cada papel, com a conta passo a passo.</p>
      </template>
      <div class="pt__tickers">
        <NuxtLink
          v-for="t in ACOES_BUSCADAS"
          :key="t.ticker"
          :to="`/calculadora/preco-teto/${t.ticker}`"
          class="pt__ticker"
        >
          <span class="pt__ticker-code">{{ t.ticker }}</span>
          <span class="pt__ticker-name">{{ t.name }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- ============ Conteúdo educacional (texto verbatim, bandas do design) ============ -->
    <CalcSplit tone="white">
      <template #title>Simulador de preço teto grátis e online</template>
      <div class="pt__prose">
        <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
        <p>O preço teto é o valor máximo que a régua de um método aceita para uma ação, a partir dos fundamentos. Calcula-se por <strong>Graham</strong> (√(22.5×LPA×VPA)), <strong>Bazin</strong> (Dividendo÷0,06), <strong>P/L</strong> setorial ou <strong>VPA</strong>×1,5. Exemplo: ITUB4 com LPA R$ 3,50 e VPA R$ 18,00 tem preço teto Graham de R$ 37,65. Cotação abaixo desse número está abaixo da régua. Não é recomendação de compra.</p>
        <p>Use a calculadora acima para simular o preço teto de qualquer ação da B3 em segundos. O resultado é a distância até a régua, não uma orientação de compra ou venda.</p>
      </div>
    </CalcSplit>

    <!-- ============================================================
         "Como calcular o preço teto de uma ação" — passo a passo.
         Medido no Search Console (28 dias até 20/08/2026): esta página serve
         as consultas de MÉTODO em posição 1-3, mas as de COMO CALCULAR ficam
         em 3,4-3,8 e convertem 4-8%:
           como calcular o preço teto de uma ação   266 impr · pos 3,8 · 11 cliq
           como calcular preço teto de uma ação     192 impr · pos 3,4 · 16 cliq
           como calcular preco teto de acao          52 impr · pos 3,3 ·  5 cliq
           como saber o preço teto de uma ação       40 impr · pos 2,7 ·  1 cliq
         Pela curva de CTR do próprio site (1º = 40,8%, 3º = 5,1%), levar essas
         quatro ao topo vale ~+180 cliques/28d — 10% do tráfego orgânico do site
         inteiro, numa página só.
         A causa era de rótulo, não de conteúdo: a página EXPLICA como calcular
         (Metodologias, Exemplos Práticos), mas nenhum heading dizia "como
         calcular". O h2 mais próximo era "Como Usar a Calculadora", que é sobre
         operar a ferramenta, não sobre a conta. Esta seção entra ANTES de "O que
         é Preço Teto?" porque resposta-primeiro é o formato que ganha consulta
         com intenção de instrução.
         ============================================================ -->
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

    <!-- ============ Metodologias (splits de fórmula do design) ============ -->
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

    <!-- ============ Exemplos práticos (banda creme + cards brancos, anatomia do exemplar) ============ -->
    <CalcBand tone="cream" title="Exemplos práticos">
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
    </CalcBand>

    <!-- ============ Como usar (anatomia EXATA do design: banda creme + card branco de steps) ============ -->
    <CalcBand tone="cream" title="Como usar a calculadora">
      <div class="pt__band-body"><CalcSteps :steps="howToSteps" /></div>
    </CalcBand>

    <!-- ============ Value vs Growth (split: título à esquerda, tiles à direita) ============ -->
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
    <CalcSplit tone="cream" wide>
      <template #title>Perguntas frequentes</template>
      <template #left>
        <NuxtLink to="/busca" class="pt__pill">Perguntar à IA</NuxtLink>
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <!-- ============ Dicas (texto verbatim) ============ -->
    <CalcBand tone="white" title="Dicas para investir com preço teto">
      <div class="pt__tiles">
        <div v-for="c in tipCards" :key="c.title" class="pt__tile">
          <h4 class="pt__h4">{{ c.title }}</h4>
          <p class="pt__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Métodos, um por página ============
         Esta banda é PRÉ-REQUISITO das 5 URLs de /calculadora/preco-teto/{metodo}
         estarem no sitemap. Regra aprendida com as 13 páginas de cenário: elas
         entraram no sitemap em 12/07 com ~940 palavras únicas cada e ficaram com
         ZERO impressão em 92 dias, porque nenhuma recebia link interno. Publicar
         URL sem link de entrada é publicar no vazio. -->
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

    <!-- ============ Rankings relacionados ============ -->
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

      <div class="pt__cta">
        <h2 class="pt__cta-title">Teste a sua carteira em 2.000 cenários</h2>
        <p class="pt__cta-sub">Junte os seus bancos e veja os próximos cinco anos da carteira: o caminho pessimista, o do meio e o otimista, em reais de hoje.</p>
        <div class="pt__cta-actions">
          <NuxtLink to="/assinar?quiz=1&de=preco-teto" class="pt__pill pt__pill--light">Testar a minha carteira</NuxtLink>
          <NuxtLink to="/institucional/how-works" class="pt__pill pt__pill--outline">Como funciona</NuxtLink>
        </div>
      </div>
    </CalcBand>
    <NuVejaTambem :links="veja" />
    <NuAcompanheAndre lugar="calculadora" />
  </div>
</template>

<style scoped>
/* ——— a calculadora, no padrão das outras (Aportou, 11/11/2026) ———
   O topo, o cartão, a frase, o selo do ativo, o número e a linha dos dados são
   as peças das outras calculadoras (CalcTopo, CalcConta, CalcFrase,
   CalcFraseAtivos, CalcNumero, CalcPremissas). Aqui fica só o que é desta
   conta: a lista dos dados e os cartões de cada método (as barras são o CalcBarras). */
.pt__dados { margin-top: 16px; }
/* cada dado é um bloco que não se parte: a linha quebra entre um dado e outro */
/* a entrelinha já cabe o selo: ao virar editável, o valor acende no lugar e a linha não se mexe */
.pt__dado { display: inline-block; white-space: nowrap; line-height: 1.9; }
.pt__dado:not(:last-child)::after { content: '·'; margin: 0 9px; color: var(--nu-gray); }
.pt__dado .cfc { font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.pt__dica { margin: 8px 0 0; color: var(--nu-gray); font-size: 13.5px; font-weight: 500; line-height: 1.5; }

/* embaixo do número: o preço e a margem */
.pt__legenda { display: flex; gap: 8px 24px; flex-wrap: wrap; margin: 16px 0 0; color: var(--nu-gray); font-size: 14.5px; font-weight: 500; }
.pt__legenda span { display: inline-flex; align-items: center; gap: 8px; }
.pt__legenda b { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.pt__legenda .pt__legenda-azul { color: var(--nu-blue-text); }
.pt__ponto { width: 11px; height: 11px; border-radius: 50%; background: var(--nu-blue); flex: none; }
.pt__ponto--preco { background: var(--nu-ink); }

.pt__asset-link { margin: 20px 0 0; font-size: var(--nu-fs-sm); }

/* no pé do cartão: o alerta e a newsletter lado a lado, a fonte como aviso curto */
:deep(.cco__premissas .cct) { grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); margin-top: 0; }
.pt__insight { margin-top: 14px; max-width: 900px; color: var(--nu-gray); font-size: 13.5px; font-weight: 500; line-height: 1.5; }
.pt__insight strong { color: var(--nu-gray-3); font-weight: var(--nu-w-medio); }

/* embaixo do cartão: o que cada método deu (cartão branco sobre o creme, o veredito no selo) */
.pt__methods {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  gap: 10px; max-width: 1080px; margin: 0 auto;
}
.pt__method { background: var(--nu-white); border-radius: var(--nu-r-tile); padding: 18px 20px; box-shadow: var(--nu-shadow-quente); }
.pt__method-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.pt__method-title { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); line-height: 1.3; }
.pt__method-badge {
  flex: none; background: var(--nu-cream-2); border-radius: var(--nu-r-tag);
  padding: 3px 8px; color: var(--nu-gray-3); font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.pt__method--positive .pt__method-badge { background: var(--nu-green-bg); color: var(--nu-green-text); }
.pt__method--neutral .pt__method-badge { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.pt__method--negative .pt__method-badge { background: var(--nu-red-bg); color: var(--nu-red-text); }
.pt__method-value {
  margin: 10px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-forte);
  letter-spacing: -.03em; line-height: 1.1; font-variant-numeric: tabular-nums;
}
.pt__method-margin { margin: 4px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: 500; font-variant-numeric: tabular-nums; }
.pt__method-formula { margin: 8px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 600; }

@media (max-width: 640px) {
  /* no celular, um dado por linha, sem o ponto */
  .pt__dado { display: block; }
  .pt__dado:not(:last-child)::after { content: none; }
  .pt__methods { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pt__method { padding: 14px; }
  .pt__method-head { flex-direction: column-reverse; gap: 8px; }
  .pt__method-value { font-size: var(--nu-fs-xl); }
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

/* ——— ações populares ——— */
.pt__tickers {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.pt__ticker {
  background: var(--nu-white); border-radius: var(--nu-r-tile); padding: 14px 16px;
  display: flex; flex-direction: column; gap: 2px;
  transition: transform .18s, box-shadow .2s;
}
.pt__ticker:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.pt__ticker-code { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.pt__ticker-name { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 500; }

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

/* ——— exemplos práticos (cards brancos na banda creme) ——— */
.pt__ex-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: 18px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.pt__ex-title { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.pt__ex-card { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 24px; }
.pt__ex-boxes {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: 12px; margin-top: 16px;
}
.pt__ex-box { background: var(--nu-cream); border-radius: var(--nu-r-input); padding: 14px 16px; }
.pt__ex-label { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); letter-spacing: .4px; text-transform: uppercase; }
.pt__ex-value { margin: 6px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.pt__result-box { background: var(--nu-blue-tint); border-radius: var(--nu-r-input); padding: 14px 16px; margin-top: 16px; }
.pt__result-box--positive { background: var(--nu-green-tint); }
.pt__result-main { margin: 0; color: var(--nu-blue-text); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.pt__result-main--positive { color: var(--nu-green-text); }
.pt__result-sub { margin: 4px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-dense); font-weight: 500; }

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

/* ——— pills / CTA ——— */
.pt__pill {
  display: inline-flex; align-items: center; background: var(--nu-blue); color: var(--nu-white);
  border-radius: var(--nu-r-pill); padding: 15px 26px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio);
  margin-top: 30px; transition: background .2s;
}
.pt__pill:hover { background: var(--nu-blue-hover); color: var(--nu-white); }
/* o teste da assinatura, logo abaixo do número do resultado */
.pt__teste { margin-top: 18px; }
@media (max-width: 759px) {
  .pt__teste :deep(.nbs) { display: flex; width: 100%; }
}
.pt__cta {
  background: var(--nu-blue); border-radius: var(--nu-r-card-lg);
  padding: clamp(34px, 5vw, 60px); text-align: center; margin-top: clamp(44px, 6vw, 72px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.pt__cta-title { margin: 0; color: var(--nu-white); font-size: var(--nu-fs-h2-sm); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.1; }
.pt__cta-sub { margin: 14px auto 0; color: var(--nu-white-75); font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.6; max-width: 560px; }
.pt__cta-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 26px; }
.pt__cta .pt__pill { margin-top: 0; }
.pt__pill--light { background: var(--nu-cream); color: var(--nu-blue-text); }
.pt__pill--light:hover { background: var(--nu-white); color: var(--nu-blue-hover); }
.pt__pill--outline { background: transparent; border: 2px solid var(--nu-white-35); color: var(--nu-white); }
.pt__pill--outline:hover { background: var(--nu-white-14); color: var(--nu-white); }

/* os 2.000 cenários entre a conta e as ações populares, na coluna de 1.240 das faixas */
.pt__cenarios { padding: clamp(36px, 5vw, 60px) max(clamp(22px, 5.5vw, 80px), calc((100% - 1240px) / 2)); }
</style>
