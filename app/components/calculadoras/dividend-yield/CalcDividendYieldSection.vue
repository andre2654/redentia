<script setup lang="ts">
// Seção interativa da calculadora de dividend yield (saiu da página em
// 21/10/2026). Dono: "tem algumas que têm MUITA configuração, isso afasta
// usuário". Cada um dos cinco modos virou uma frase com os campos dele
// (CalcFraseCampo), no cartão CalcConta, com a escolha do modo em cima: o
// "Salvar esta conta" fica à vista (antes esta calculadora não salvava) e a
// convite na página para quem não tem conta (nada sobe sozinho desde 07/12/2026).
// Matemática = porte EXATO de Frontend/app/components/calculator/DividendYield.vue
// (3 modos: simples, on cost, projeção) + os modos de renda de 20/08/2026.
// Os comentários das contas vieram da página junto com elas.
import { brl } from '~/components/calc/compound-math'

const props = defineProps<{ sectionId?: string }>()

const route = useRoute()

// ====================================================================
// Estado da calculadora — defaults = exemplos canônicos do conteúdo
// (ação a R$ 25 pagando R$ 1,50/ano; on cost comprou a R$ 20, vale R$ 30;
// projeção LPA 3 / payout 50 / crescimento 10 — placeholders da antiga).
// Os modos 'income' e 'target' (20/08/2026) respondem em reais: o porquê está
// no cabeçalho de pages/calculadora/dividend-yield.vue.
// ====================================================================
type Mode = 'simple' | 'onCost' | 'projection' | 'income' | 'target'
const mode = ref<Mode>('simple')

// Simples
const sPrice = ref(25)
const sDiv = ref(1.5)
// On Cost
const ocPurchase = ref(20)
const ocCurrent = ref(30)
const ocDiv = ref(1.5)
// Projeção
const pPrice = ref(25)
const pLpa = ref(3)
const pPayout = ref(50)
const pGrowth = ref(10)
// Renda mensal (income): patrimônio + DY médio + aporte → R$/mês
const iPatrimonio = ref(100000)
const iDy = ref(8)
const iAporte = ref(1000)
const iAnos = ref(10)
// Quanto preciso (target): renda desejada + DY médio → patrimônio necessário
const tRenda = ref(5000)
const tDy = ref(8)
const tAporte = ref(1000)
const tInicial = ref(50000)

// ====================================================================
// Deep-link via query params — porte do applyQueryParams antigo.
// ?ticker= hidrata dados REAIS do backend (preço canônico /tickers/{t},
// dividendos 12m de /dividends/{t}, LPA do overview — mesma paridade do
// preco-teto); os params numéricos + ?mode= seguem funcionando e a
// inferência de modo é idêntica. Reativo — sem ?auto (calcula sempre).
//   ?price= ?dividend=       Modo Simples (price também na Projeção)
//   ?purchase= ?current= ?div=   Modo On Cost
//   ?lpa= ?payout= ?growth=      Modo Projeção
//   ?mode=simple|onCost|projection
//   ?modo=0…4                    o mesmo, em número (o link das contas salvas)
// ====================================================================
const MODOS: Mode[] = ['simple', 'onCost', 'projection', 'income', 'target']

function parseNumberParam(value: unknown): number | null {
  if (value === undefined || value === null) return null
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || raw.trim() === '') return null
  const num = Number(raw.replace(',', '.'))
  return Number.isFinite(num) ? num : null
}
function parseStringParam(value: unknown): string | null {
  if (value === undefined || value === null) return null
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || raw.trim() === '') return null
  return raw.trim()
}

function applyQueryParams() {
  const q = route.query
  const price = parseNumberParam(q.price)
  const dividend = parseNumberParam(q.dividend)
  const purchase = parseNumberParam(q.purchase)
  const current = parseNumberParam(q.current)
  const div = parseNumberParam(q.div)
  const lpa = parseNumberParam(q.lpa)
  const payout = parseNumberParam(q.payout)
  const growth = parseNumberParam(q.growth)
  const patrimonio = parseNumberParam(q.patrimonio)
  const dy = parseNumberParam(q.dy)
  const aporte = parseNumberParam(q.aporte)
  const anos = parseNumberParam(q.anos)
  const renda = parseNumberParam(q.renda)
  const inicial = parseNumberParam(q.inicial)
  const modo = parseNumberParam(q.modo)
  const m = parseStringParam(q.mode) ?? (modo !== null ? MODOS[modo] ?? null : null)

  // Modo: prioriza ?mode= explícito; senão infere pelos params presentes
  // (mesma regra da página antiga; 'income' e 'target' entram na inferência
  // pelos params exclusivos de cada um — ?renda= só existe no target).
  if (m === 'simple' || m === 'onCost' || m === 'projection' || m === 'income' || m === 'target') {
    mode.value = m
  } else if (renda !== null) {
    mode.value = 'target'
  } else if (patrimonio !== null) {
    mode.value = 'income'
  } else if (purchase !== null || current !== null || div !== null) {
    mode.value = 'onCost'
  } else if (lpa !== null || payout !== null || growth !== null) {
    mode.value = 'projection'
  } else if (price !== null || dividend !== null) mode.value = 'simple'

  if (patrimonio !== null) iPatrimonio.value = patrimonio
  if (renda !== null) tRenda.value = renda
  if (inicial !== null) tInicial.value = inicial
  // ?dy= e ?aporte= servem aos dois modos de renda — aplica nos dois pra o
  // deep-link funcionar independente de qual modo o ?mode= escolher.
  if (dy !== null) { iDy.value = dy; tDy.value = dy }
  if (aporte !== null) { iAporte.value = aporte; tAporte.value = aporte }
  if (anos !== null) iAnos.value = Math.max(1, Math.min(40, Math.round(anos)))

  if (price !== null) {
    sPrice.value = price
    pPrice.value = price
  }
  if (dividend !== null) sDiv.value = dividend
  if (purchase !== null) ocPurchase.value = purchase
  if (current !== null) ocCurrent.value = current
  if (div !== null) ocDiv.value = div
  if (lpa !== null) pLpa.value = lpa
  if (payout !== null) pPayout.value = payout
  if (growth !== null) pGrowth.value = growth

  // ?ticker= → dados reais (client-side; se houver QUALQUER param numérico
  // explícito, ele manda e o backend não sobrescreve)
  const anyNumeric = [price, dividend, purchase, current, div, lpa, payout, growth, patrimonio, dy, aporte, anos, renda, inicial].some((v) => v !== null)
  const ticker = parseStringParam(q.ticker)?.toUpperCase()
  manual()
  if (ticker && !anyNumeric) {
    if (!m) mode.value = 'simple'
    ativo.value = ticker
    if (import.meta.client) void seedFromBackend(ticker)
    else estado.value = 'consultando'
  }
}

// Tetos dos campos são reativos: dado real acima do teto default expande o
// range (senão mexer no campo depois da hidratação "engoliria" o valor).
const priceMax = ref(200)
const divMax = ref(25)
const lpaMax = ref(30)
function expandMax(target: Ref<number>, value: number) {
  if (value > target.value * 0.8) target.value = Math.ceil((value * 1.5) / 10) * 10
}

// o ticker que veio do ?ticker= e hidratou a conta: a frase do modo simples diz o nome dele
const tickerDaConta = ref<string | null>(null)

const ativo = ref('')
const estado = ref<'manual' | 'consultando' | 'erro' | 'pronto'>('manual')
const cotacao = ref('')
const estimado = ref(false)
const semLucro = ref(false)
let ultimo = 0
const consulta = computed(() => ['simple','onCost','projection'].includes(mode.value))
const bloqueado = computed(() => consulta.value && (estado.value === 'consultando' || estado.value === 'erro'))
const invalido = computed(() => {
  if (mode.value === 'simple') return sPrice.value <= 0 || sDiv.value < 0
  if (mode.value === 'onCost') return ocPurchase.value <= 0 || ocCurrent.value <= 0 || ocDiv.value < 0
  if (mode.value === 'projection') return pPrice.value <= 0 || pLpa.value < 0
  return false
})
const { data: lista, status: busca } = useAsyncData('dy-tickers-full', () =>
  $fetch<{ data: { ticker: string; name?: string }[] }>('/api/backend/tickers-full'), { server: false })
const sugestoes = ['ITUB4', 'PETR4', 'VALE3', 'HGLG11', 'BBAS3', 'TAEE11']
const ativos = computed(() => {
  const dados = Array.isArray(lista.value) ? lista.value : lista.value?.data
  if (!Array.isArray(dados) || !dados.length) return sugestoes.map(id => ({ id, label: id }))
  return dados.filter(a => a.ticker && symbolShape(a.ticker) === 'b3')
    .map(a => ({ id: a.ticker, label: a.ticker, suffix: a.name }))
})
function escolher(itens: { id: string }[]) {
  const ticker = itens[0]?.id
  if (ticker) void seedFromBackend(ticker)
}
function manual() {
  ultimo++
  estado.value = 'manual'
  ativo.value = ''
  tickerDaConta.value = null
}
watch([sPrice, sDiv, ocCurrent, ocDiv, pPrice, pLpa, pPayout], () => {
  if (estado.value === 'pronto') manual()
}, { flush: 'sync' })

// Hidrata os campos com dados REAIS de qualquer ticker (padrão
// seed→real→degrade; paridade com a pré-seleção via API da página antiga).
// Preço da rota canônica /tickers/{t}; dividendo = soma dos proventos pagos
// nos últimos 365d (fallback DY×preço); LPA e payout derivados do overview.
// Só ticker da B3, pela regra única do utils/tickerClass.ts. Até 13/11/2026
// valia aqui uma cópia que pedia quatro letras antes do número, e o
// ?ticker=B3SA3 abria a conta com os números de exemplo, sem o nome dela.
async function seedFromBackend(t: string) {
  const pedido = ++ultimo
  ativo.value = t
  tickerDaConta.value = null
  estado.value = 'consultando'
  if (symbolShape(t) !== 'b3') {
    estado.value = 'erro'
    return
  }
  try {
    const opcoes = { timeout: 15000 }
    const [quote, dividends, overview] = await Promise.all([
      $fetch<any>(`/api/backend/tickers/${t}`, opcoes),
      $fetch<any>(`/api/backend/dividends/${t}`, opcoes).catch(() => null),
      $fetch<any>(`/api/backend/fundamentals/${t}/overview`, opcoes).catch(() => null),
    ])
    if (pedido !== ultimo) return
    const round2 = (n: number) => Math.round(n * 100) / 100
    const stats = overview?.data?.key_statistics ?? {}
    const valuation = overview?.data?.scrape_extras?.valuation ?? {}
    const px = Number(quote?.data?.market_price) || Number(valuation.price) || 0
    const dyPct = Number(stats.dividend_yield) || Number(valuation.dividend_yield) || 0
    const eps = Number(stats.trailing_eps) || Number(valuation.earnings_per_share) || 0

    let annualDividend = 0
    const divList = Array.isArray(dividends?.data) ? dividends.data : []
    const oneYearMs = 365 * 24 * 60 * 60 * 1000
    for (const d of divList) {
      const pd = d?.payment_date ? new Date(d.payment_date).getTime() : NaN
      if (Number.isFinite(pd) && Date.now() - pd <= oneYearMs) annualDividend += parseFloat(d?.rate) || 0
    }
    estimado.value = !annualDividend && dyPct > 0 && px > 0
    if (estimado.value) annualDividend = (dyPct / 100) * px
    if (!(px > 0) || !Number.isFinite(px) || !(annualDividend >= 0) || !Number.isFinite(annualDividend)
      || (!annualDividend && !Array.isArray(dividends?.data))) {
      estado.value = 'erro'
      return
    }
    const dia = String(quote?.data?.price_date ?? '').slice(0, 10)
    cotacao.value = Number(quote?.data?.market_price) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dia)
      ? 'Fechamento de ' + dia.split('-').reverse().join('/') : 'Data da cotação indisponível'
    semLucro.value = !(eps > 0)

    if (px > 0) {
      expandMax(priceMax, px)
      sPrice.value = round2(px)
      pPrice.value = round2(px)
      ocCurrent.value = round2(px)
    }
    expandMax(divMax, annualDividend)
    sDiv.value = round2(annualDividend)
    ocDiv.value = round2(annualDividend)
    if (eps > 0) {
      expandMax(lpaMax, eps)
      pLpa.value = round2(eps)
      // payout observado = dividendo 12m ÷ LPA (clamp no range do campo)
      pPayout.value = annualDividend > 0 ? Math.max(1, Math.min(100, Math.round((annualDividend / eps) * 100))) : 0
    }
    tickerDaConta.value = t
    estado.value = 'pronto'
  } catch {
    if (pedido === ultimo) estado.value = 'erro'
  }
}
applyQueryParams()

// Cenário clicado na própria página → re-aplica e mostra a calculadora.
watch(
  () => route.query,
  () => {
    applyQueryParams()
    if (typeof window !== 'undefined') {
      nextTick(() => document.getElementById(props.sectionId ?? 'dy')?.scrollIntoView({ block: 'start' }))
    }
  },
  { deep: true },
)

// ====================================================================
// Matemática — porte EXATO do calculate() antigo.
// ====================================================================
const simple = computed(() => {
  const dy = (sDiv.value / sPrice.value) * 100
  return { dy }
})
const onCost = computed(() => {
  const dyOnCost = (ocDiv.value / ocPurchase.value) * 100
  const dyCurrent = (ocDiv.value / ocCurrent.value) * 100
  const appreciation = ((ocCurrent.value - ocPurchase.value) / ocPurchase.value) * 100
  const totalReturn = dyOnCost + appreciation
  return { dyOnCost, dyCurrent, appreciation, totalReturn }
})
const projection = computed(() => {
  const currentDividend = pLpa.value * (pPayout.value / 100)
  const currentDY = (currentDividend / pPrice.value) * 100
  const lpa1y = pLpa.value * (1 + pGrowth.value / 100)
  const dividend1y = lpa1y * (pPayout.value / 100)
  const projectedDY1y = (dividend1y / pPrice.value) * 100
  const lpa3y = pLpa.value * Math.pow(1 + pGrowth.value / 100, 3)
  const dividend3y = lpa3y * (pPayout.value / 100)
  const projectedDY3y = (dividend3y / pPrice.value) * 100
  return { currentDY, projectedDY1y, projectedDY3y }
})

// Série da projeção pro gráfico (mesma fórmula generalizada por ano:
// DYₙ = LPA×(1+g)ⁿ×payout ÷ preço — n=1 e n=3 batem com os KPIs).
const PROJ_YEARS = 6
const projSeries = computed(() => {
  const out: number[] = []
  for (let n = 0; n <= PROJ_YEARS; n++) {
    const lpaN = pLpa.value * Math.pow(1 + pGrowth.value / 100, n)
    out.push(((lpaN * (pPayout.value / 100)) / pPrice.value) * 100)
  }
  return out
})

// ====================================================================
// Modos de RENDA (income / target) — a conta em reais.
//
// Premissa declarada na página, e o motivo dela: só o REINVESTIMENTO dos
// dividendos compõe. Preço da cota entra como constante, valorização NÃO é
// projetada. Modelar valorização aqui viraria promessa de rendimento, que é
// exatamente o que o resto do conteúdo desta página se recusa a fazer (ver
// o cabeçalho de app/content/guias/calculadora-de-dividendos.ts). O número
// que sai é conservador de propósito.
//
// Taxa mensal equivalente ao DY anual: (1+dy)^(1/12) - 1, não dy/12. A
// divisão simples superestima ~4% em 8% a.a. ao longo de 20 anos.
// ====================================================================
function monthlyRate(annualPct: number): number {
  return Math.pow(1 + annualPct / 100, 1 / 12) - 1
}

/** FV = P0(1+i)^n + PMT·((1+i)^n − 1)/i, com i=0 tratado (senão divide por zero). */
function futureValue(p0: number, pmt: number, i: number, months: number): number {
  if (months <= 0) return p0
  if (i <= 0) return p0 + pmt * months
  const g = Math.pow(1 + i, months)
  return p0 * g + pmt * ((g - 1) / i)
}

/** A renda do modo income: hoje e daqui a `anos`, com o aporte e o DY dados. */
function rendaDaCarteira(patrimonio: number, dyPct: number, aporte: number, anos: number) {
  const dy = dyPct / 100
  const rendaAnual = patrimonio * dy
  const rendaMensal = rendaAnual / 12
  const i = monthlyRate(dyPct)
  const meses = Math.round(anos * 12)
  const patrimonioFuturo = futureValue(patrimonio, aporte, i, meses)
  const rendaMensalFutura = (patrimonioFuturo * dy) / 12
  const totalAportado = patrimonio + aporte * meses
  return { rendaMensal, rendaAnual, patrimonioFuturo, rendaMensalFutura, totalAportado }
}
const income = computed(() => rendaDaCarteira(iPatrimonio.value, iDy.value, iAporte.value, iAnos.value))

/** Série da renda mensal ano a ano — mesma fórmula, n variando. */
const incomeSeries = computed(() => {
  const i = monthlyRate(iDy.value)
  const dy = iDy.value / 100
  const out: number[] = []
  for (let ano = 0; ano <= iAnos.value; ano++) {
    out.push((futureValue(iPatrimonio.value, iAporte.value, i, ano * 12) * dy) / 12)
  }
  return out
})

/** A conta do modo target: o patrimônio que paga a renda e o tempo até ele. */
function metaDeRenda(renda: number, dyPct: number, inicial: number, aporte: number) {
  const dy = dyPct / 100
  // Patrimônio necessário: renda anual desejada ÷ DY. DY 0 = meta inalcançável
  // por dividendos (Infinity), tratado na formatação.
  const patrimonioNecessario = dy > 0 ? (renda * 12) / dy : Infinity
  const i = monthlyRate(dyPct)
  const faltam = Math.max(0, patrimonioNecessario - inicial)

  // Tempo até a meta: resolve n em FV. n = ln((FV·i + PMT)/(P0·i + PMT))/ln(1+i).
  // Sem aporte e sem juros o denominador zera — devolve null e a UI diz que
  // não chega, em vez de imprimir Infinity.
  let meses: number | null = null
  if (!Number.isFinite(patrimonioNecessario)) meses = null
  else if (faltam <= 0) meses = 0
  else if (i <= 0) meses = aporte > 0 ? faltam / aporte : null
  else {
    const num = patrimonioNecessario * i + aporte
    const den = inicial * i + aporte
    meses = den > 0 && num > 0 ? Math.log(num / den) / Math.log(1 + i) : null
  }
  if (meses !== null && (!Number.isFinite(meses) || meses > 1200)) meses = null // >100 anos = não chega

  return { patrimonioNecessario, faltam, meses }
}
const target = computed(() => metaDeRenda(tRenda.value, tDy.value, tInicial.value, tAporte.value))

// ——— formatação (pt-BR, tabular no CSS) ———
function money(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
}
function pct(v: number): string {
  return v.toFixed(2).replace('.', ',') + '%'
}
/** "8%", "8,25%": o percentual que a pessoa escolheu, sem zeros a mais */
const pctCampo = (v: number) => `${String(v).replace('.', ',')}%`
const anosTxt = (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'}`

// DY do número-herói nos 3 modos de MÉTRICA (mesmo results.dy da página
// antiga). Nos modos de renda o herói é em reais.
const heroDy = computed(() => {
  if (mode.value === 'onCost') return onCost.value.dyOnCost
  if (mode.value === 'projection') return projection.value.currentDY
  return simple.value.dy
})

/** Meses → "8 anos e 3 meses" (arredonda pra mês inteiro). */
function anosMeses(meses: number): string {
  const t = Math.max(0, Math.round(meses))
  const a = Math.floor(t / 12)
  const m = t % 12
  if (a === 0) return `${m} ${m === 1 ? 'mês' : 'meses'}`
  if (m === 0) return `${a} ${a === 1 ? 'ano' : 'anos'}`
  return `${a} ${a === 1 ? 'ano' : 'anos'} e ${m} ${m === 1 ? 'mês' : 'meses'}`
}

// Explicação correspondente ao cenário ativo.
const analysisText = computed(() => {
  if (mode.value === 'income') {
    const r = income.value
    if (!iDy.value) return 'O DY informado é zero. O patrimônio cresce apenas pelos aportes.'
    if (!r.rendaMensal && !iAporte.value) return 'Informe um patrimônio ou um aporte para projetar sua renda.'
    if (iAporte.value === 0) {
      return `A renda projetada considera apenas o reinvestimento dos dividendos. O preço da cota permanece constante.`
    }
    return `A projeção considera aportes mensais de ${money(iAporte.value)}, reinvestimento dos dividendos e preço da cota constante.`
  }
  if (mode.value === 'target') {
    const t = target.value
    if (!Number.isFinite(t.patrimonioNecessario)) return 'Com DY zero não há renda de dividendos. Ajuste o yield médio da carteira pra ver a conta.'
    if (t.meses === 0) return 'Seu patrimônio atual já cobre essa meta de renda no DY informado. Vale checar a sustentabilidade do payout das pagadoras antes de contar com ela.'
    if (t.meses === null) return `Com esses valores, a meta não é atingida em 100 anos. Você pode mudar o aporte ou a renda desejada.`
    return 'A projeção pressupõe que o yield se mantenha. Os pagamentos podem variar.'
  }
  return 'A média mensal não indica a frequência dos pagamentos.'
})

/* ——— a frase (21/10/2026) ——— */
const CAMINHO = '/calculadora/dividend-yield'
const modeOptions = [
  { value: 'simple' as Mode, label: 'DY simples' },
  { value: 'onCost' as Mode, label: 'Na compra' },
  { value: 'projection' as Mode, label: 'Projeção' },
  { value: 'income' as Mode, label: 'Renda mensal' },
  { value: 'target' as Mode, label: 'Quanto preciso' },
]
const dyPresets = [
  { label: 'Ações 6%', value: 6 },
  { label: 'Mista 8%', value: 8 },
  { label: 'FIIs 10%', value: 10 },
]
const payoutPresets = [
  { label: 'Ações 40%', value: 40 },
  { label: 'Ações 60%', value: 60 },
  { label: 'FIIs 95%', value: 95 },
]
const growthPresets = [
  { label: '0%', value: 0 },
  { label: '5%', value: 5 },
  { label: '10%', value: 10 },
  { label: '15%', value: 15 },
]
const patrimonioAtalho = [10000, 50000, 100000, 500000].map((v) => ({ label: brlCurto(v), value: v }))
const aporteAtalho = [0, 500, 1000, 3000].map((v) => ({ label: brl(v), value: v }))
const rendaAtalho = [1000, 3000, 5000, 10000].map((v) => ({ label: brl(v), value: v }))
const anosAtalho = [5, 10, 20, 30].map((v) => ({ label: `${v} anos`, value: v }))

// o número, o selo e a linha que explica, pelo modo
const numero = computed(() => {
  if (mode.value === 'simple') {
    return {
      legenda: 'Rendimento anual em dividendos',
      valor: pct(simple.value.dy),
      selo: `${money(sDiv.value / 12)} por mês, por ação`,
      tom: 'azul' as const,
      explica: analysisText.value,
    }
  }
  if (mode.value === 'onCost') {
    const r = onCost.value
    const subiu = r.appreciation >= 0
    return {
      legenda: 'DY sobre o preço de compra',
      valor: pct(r.dyOnCost),
      selo: `${pct(r.dyCurrent)} no preço de hoje`,
      tom: 'azul' as const,
      explica: `A ação ${subiu ? 'subiu' : 'caiu'} ${Math.abs(r.appreciation).toFixed(1).replace('.', ',')}% desde a compra. Somando a variação a um ano de dividendos, o resultado seria de ${pct(r.totalReturn)}.`,
    }
  }
  if (mode.value === 'projection') {
    const r = projection.value
    return {
      legenda: 'DY inicial da projeção',
      valor: pct(r.currentDY),
      selo: `${pct(r.projectedDY3y)} em 3 anos`,
      tom: 'azul' as const,
      explica: `Com o lucro crescendo ${pctCampo(pGrowth.value)} ao ano e ${pctCampo(pPayout.value)} dele em dividendos, o DY sobre o preço de hoje chegaria a ${pct(r.projectedDY1y)} em 1 ano e ${pct(r.projectedDY3y)} em 3.`,
    }
  }
  if (mode.value === 'income') {
    const r = income.value
    return {
      legenda: 'Renda mensal estimada hoje',
      valor: money(r.rendaMensal),
      selo: `${money(r.rendaMensalFutura)}/mês em ${anosTxt(iAnos.value)}`,
      tom: 'azul' as const,
      explica: analysisText.value,
    }
  }
  const t = target.value
  if (!Number.isFinite(t.patrimonioNecessario)) {
    return { legenda: 'Patrimônio necessário', valor: '—', selo: 'DY de 0%', tom: 'azul' as const, explica: analysisText.value }
  }
  const chega = t.meses === 0
    ? { selo: '✓ O que você tem já paga essa renda', tom: 'ok' as const }
    : t.meses === null
      ? { selo: 'Com esse aporte, não chega', tom: 'falta' as const }
      : { selo: `Meta em ${anosMeses(Math.ceil(t.meses))}`, tom: 'azul' as const }
  return {
    legenda: 'Você precisa de',
    valor: brl(t.patrimonioNecessario),
    ...chega,
    explica: `${t.faltam > 0 && Number.isFinite(t.faltam) ? `Faltam ${brl(t.faltam)}. ` : ''}${analysisText.value}`,
  }
})

const escala = computed(() => Math.max(15, simple.value.dy))
const referencias = computed(() => escala.value <= 15 ? [0, 3, 6, 10] : [0, .25, .5, .75].map(k => +(escala.value * k).toPrecision(2)))
const posicao = (v: number) => Math.max(0, Math.min(100, 100 * v / escala.value)) + '%'
const comparacao = computed(() => {
  const { dyOnCost, dyCurrent } = onCost.value
  const maior = Math.max(dyOnCost, dyCurrent, 0.01)
  return [
    { rotulo: 'Na compra · ' + money(ocPurchase.value), valor: pct(dyOnCost), largura: dyOnCost / maior * 100 + '%' },
    { rotulo: 'Hoje · ' + money(ocCurrent.value), valor: pct(dyCurrent), largura: dyCurrent / maior * 100 + '%' },
  ]
})
const contaAberta = computed(() => !bloqueado.value && !invalido.value
  && !(mode.value === 'projection' && tickerDaConta.value && semLucro.value))
const formula = computed(() => {
  switch (mode.value) {
    case 'simple': return money(sDiv.value) + ' ÷ ' + money(sPrice.value) + ' × 100 = ' + pct(simple.value.dy)
    case 'onCost': return money(ocDiv.value) + ' ÷ ' + money(ocPurchase.value) + ' × 100 = ' + pct(onCost.value.dyOnCost)
    case 'projection': return 'O DY parte do lucro por ação multiplicado pelo percentual distribuído e dividido pelo preço. O preço fica constante.'
    case 'income': return 'A renda média é o patrimônio multiplicado pelo DY anual e dividido por 12. Os dividendos são reinvestidos durante a projeção.'
    case 'target': return 'O patrimônio necessário é a renda mensal desejada multiplicada por 12 e dividida pelo DY anual em decimal.'
  }
})
const periodo = (_: number, i: number) => i ? anosTxt(i) : 'Hoje'

// A curva termina no primeiro mês completo em que o saldo cobre a meta.
const curvaDaMeta = computed(() => {
  const t = target.value
  if (!Number.isFinite(t.patrimonioNecessario) || t.meses === 0) return null
  const meses = t.meses === null ? 360 : Math.ceil(t.meses)
  const posicoes = Array.from({ length: meses + 1 }, (_, k) => k)
  const i = monthlyRate(tDy.value)
  return {
    prazo: anosMeses(meses),
    rotulos: posicoes.map(m => m ? anosMeses(m) : 'Hoje'),
    valores: posicoes.map(m => futureValue(tInicial.value, tAporte.value, i, m)),
  }
})

const ese = computed(() => {
  if (mode.value === 'income') {
    const futura = (dyPct: number, aporte: number, anos: number) => `${brl(rendaDaCarteira(iPatrimonio.value, dyPct, aporte, anos).rendaMensalFutura)}/mês`
    return [
      { texto: `Com DY de ${pctCampo(iDy.value + 2)}`, valor: futura(iDy.value + 2, iAporte.value, iAnos.value) },
      { texto: `Guardar ${brl(Math.max(iAporte.value * 2, 500))}/mês`, valor: futura(iDy.value, Math.max(iAporte.value * 2, 500), iAnos.value) },
      { texto: `Por ${anosTxt(iAnos.value + 10)}`, valor: futura(iDy.value, iAporte.value, iAnos.value + 10) },
    ]
  }
  if (mode.value === 'target') {
    const t = target.value
    if (!Number.isFinite(t.patrimonioNecessario) || t.meses === 0) return []
    const tempo = (aporte: number) => {
      const m = metaDeRenda(tRenda.value, tDy.value, tInicial.value, aporte).meses
      return m === null ? 'não chega' : `chega em ${anosMeses(Math.ceil(m))}`
    }
    return [
      { texto: `Guardar ${brl(Math.max(tAporte.value * 2, 500))}/mês`, valor: tempo(Math.max(tAporte.value * 2, 500)) },
      { texto: `Com DY de ${pctCampo(tDy.value + 2)}`, valor: `precisa de ${brlCurto(metaDeRenda(tRenda.value, tDy.value + 2, tInicial.value, tAporte.value).patrimonioNecessario)}` },
      { texto: `Viver com ${brl(tRenda.value * 0.8)}/mês`, valor: `precisa de ${brlCurto(metaDeRenda(tRenda.value * 0.8, tDy.value, tInicial.value, tAporte.value).patrimonioNecessario)}` },
    ]
  }
  return []
})

/* ——— salvar, compartilhar e reabrir (o mesmo vocabulário do deep-link) ——— */
// os params salvos são só números: o modo vai como modo=0…4, e só os campos dele
const simParams = computed((): Record<string, number> => {
  const modo = MODOS.indexOf(mode.value)
  if (mode.value === 'simple') return { modo, price: sPrice.value, dividend: sDiv.value }
  if (mode.value === 'onCost') return { modo, purchase: ocPurchase.value, current: ocCurrent.value, div: ocDiv.value }
  if (mode.value === 'projection') return { modo, price: pPrice.value, lpa: pLpa.value, payout: pPayout.value, growth: pGrowth.value }
  if (mode.value === 'income') return { modo, patrimonio: iPatrimonio.value, dy: iDy.value, aporte: iAporte.value, anos: iAnos.value }
  return { modo, renda: tRenda.value, dy: tDy.value, inicial: tInicial.value, aporte: tAporte.value }
})
const simLabel = computed(() => {
  if (mode.value === 'simple') return `DY de ${pct(simple.value.dy)}${tickerDaConta.value ? ` · ${tickerDaConta.value}` : ''} · ${money(sPrice.value)} pagando ${money(sDiv.value)}/ano`
  if (mode.value === 'onCost') return `DY on cost de ${pct(onCost.value.dyOnCost)} · comprou a ${money(ocPurchase.value)}`
  if (mode.value === 'projection') return `DY de ${pct(projection.value.currentDY)} hoje, ${pct(projection.value.projectedDY3y)} em 3 anos`
  if (mode.value === 'income') return `${brlCurto(iPatrimonio.value)} a ${pctCampo(iDy.value)} de DY · ${brl(income.value.rendaMensal)}/mês`
  return `${brl(tRenda.value)}/mês de dividendos a ${pctCampo(tDy.value)} de DY`
})
const valorDoModo = computed(() => {
  if (mode.value === 'income') return income.value.rendaMensal
  if (mode.value === 'target') return target.value.patrimonioNecessario
  return heroDy.value
})
const simResult = computed<Record<string, number> | undefined>(() => (Number.isFinite(valorDoModo.value)
  ? { total: Math.round(valorDoModo.value * 100) / 100, modo: MODOS.indexOf(mode.value) }
  : undefined))
// no histórico: percentual nos modos de métrica, reais nos de renda
function formatarResultado(r: Record<string, number>): string | null {
  if (!Number.isFinite(r.total)) return null
  return (r.modo ?? 0) >= 3 ? (r.modo === 3 ? `${brl(r.total!)}/mês` : brl(r.total!)) : pct(r.total!)
}
const link = computed(() => {
  const q = Object.entries(simParams.value).filter(([k]) => k !== 'modo').map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
  return `${CAMINHO}?mode=${mode.value}&${q.join('&')}`
})
const folhaConta = computed(() => {
  const n = numero.value
  const base = { gesto: 'conta' as const, valor: n.valor, selo: n.selo, seloFalta: n.tom === 'falta' }
  if (mode.value === 'income') {
    return {
      ...base,
      rotulo: `${brlCurto(iPatrimonio.value)} a ${pctCampo(iDy.value)} de dividend yield`,
      valor: `${n.valor}/mês`,
      serie: incomeSeries.value,
      rotulos: ['hoje', anosTxt(iAnos.value)] as [string, string],
      pergunta: `“Quanto recebo se eu guardar ${brl(Math.max(iAporte.value * 2, 500))} por mês?”`,
    }
  }
  if (mode.value === 'target') {
    const c = curvaDaMeta.value
    return {
      ...base,
      rotulo: `Para receber ${brl(tRenda.value)} por mês`,
      serie: c?.valores,
      meta: Number.isFinite(target.value.patrimonioNecessario) ? target.value.patrimonioNecessario : null,
      rotuloMeta: Number.isFinite(target.value.patrimonioNecessario) ? `a meta, ${brlCurto(target.value.patrimonioNecessario)}` : undefined,
      rotulos: c ? (['hoje', c.prazo] as [string, string]) : undefined,
      pergunta: `“E se eu guardar ${brl(Math.max(tAporte.value * 2, 500))} por mês?”`,
    }
  }
  if (mode.value === 'projection') {
    return { ...base, rotulo: 'Dividend yield de hoje', serie: projSeries.value, rotulos: ['hoje', `${PROJ_YEARS} anos`] as [string, string], pergunta: '“E se o lucro crescer menos?”' }
  }
  if (mode.value === 'onCost') {
    return { ...base, rotulo: `Comprou a ${money(ocPurchase.value)}`, pergunta: '“Como o DY on cost cresce com o tempo?”' }
  }
  return { ...base, rotulo: tickerDaConta.value ? `Dividend yield de ${tickerDaConta.value}` : 'Dividend yield', pergunta: '“Esse dividendo é sustentável?”' }
})
function aplicar(p: Record<string, number>) {
  manual()
  const m = MODOS[p.modo ?? -1]
  if (m) mode.value = m
  if (m === 'simple') {
    if (Number.isFinite(p.price)) sPrice.value = p.price!
    if (Number.isFinite(p.dividend)) sDiv.value = p.dividend!
  }
  else if (m === 'onCost') {
    if (Number.isFinite(p.purchase)) ocPurchase.value = p.purchase!
    if (Number.isFinite(p.current)) ocCurrent.value = p.current!
    if (Number.isFinite(p.div)) ocDiv.value = p.div!
  }
  else if (m === 'projection') {
    if (Number.isFinite(p.price)) pPrice.value = p.price!
    if (Number.isFinite(p.lpa)) pLpa.value = p.lpa!
    if (Number.isFinite(p.payout)) pPayout.value = p.payout!
    if (Number.isFinite(p.growth)) pGrowth.value = p.growth!
  }
  else if (m === 'income') {
    if (Number.isFinite(p.patrimonio)) iPatrimonio.value = p.patrimonio!
    if (Number.isFinite(p.dy)) iDy.value = p.dy!
    if (Number.isFinite(p.aporte)) iAporte.value = p.aporte!
    if (Number.isFinite(p.anos)) iAnos.value = p.anos!
  }
  else if (m === 'target') {
    if (Number.isFinite(p.renda)) tRenda.value = p.renda!
    if (Number.isFinite(p.dy)) tDy.value = p.dy!
    if (Number.isFinite(p.inicial)) tInicial.value = p.inicial!
    if (Number.isFinite(p.aporte)) tAporte.value = p.aporte!
  }
  for (const [v, teto] of [[sPrice.value, priceMax], [pPrice.value, priceMax], [ocPurchase.value, priceMax], [ocCurrent.value, priceMax], [sDiv.value, divMax], [ocDiv.value, divMax], [pLpa.value, lpaMax]] as const) {
    expandMax(teto, v)
  }
}

</script>

<template>
  <CalcConta :conversa="mode === 'target' || mode === 'income' ? 'aposentadoria' : 'dy'" :detalhes="contaAberta ? 'Ver cálculo' : undefined" :section-id="sectionId ?? 'dy'">
    <template #title><slot name="title"><span class="nu-sr">Calculadora de </span>Dividend yield</slot></template>
    <template #topo>
      <CalcCompartilhar v-if="contaAberta" :link="link" titulo="A minha conta de dividendos, na Aportou" />
      <CalcSimSaves v-if="contaAberta"
        variant="save" calculator="dividend-yield" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #frase>
      <CalcFraseOpcao v-model="mode" rotulo="O que você quer calcular" :opcoes="modeOptions" class="dys__seletor" />
      <CalcEscolha v-model="mode" rotulo="O que você quer calcular" :opcoes="modeOptions" class="dys__modos" />

      <CalcFrase v-if="mode === 'simple'">
        <span v-if="!ativo">Simular </span><CalcFraseAtivos unico :model-value="ativo ? [{ id: ativo, label: ativo }] : []" :ativos="ativos"
          :carregando="busca === 'pending'" :sugeridos="sugestoes" rotulo="Escolha uma ação ou FII"
          placeholder="Buscar ação ou FII" @update:model-value="escolher" />
        <template v-if="!bloqueado">
          a <CalcFraseCampo v-model="sPrice" rotulo="Preço por unidade" :min="0.01" :max="priceMax" :passo="0.5" :casas="2"
            :texto="money(sPrice)" prefixo="R$" /> com
          <CalcFraseCampo v-model="sDiv" rotulo="Proventos por unidade em 12 meses" :min="0" :max="divMax" :passo="0.05" :casas="2"
            :texto="money(sDiv)" prefixo="R$" /> em proventos por ano.
        </template>
      </CalcFrase>
      <p v-else-if="bloqueado || (mode === 'projection' && semLucro && tickerDaConta)" class="dys__nota">{{ ativo }}</p>

      <CalcFrase v-else-if="mode === 'onCost'">
        Comprei por <CalcFraseCampo
          v-model="ocPurchase" rotulo="Preço de compra" :min="1" :max="priceMax" :passo="0.5" :casas="2"
          :texto="money(ocPurchase)" prefixo="R$"
        />. Hoje o preço é <CalcFraseCampo
          v-model="ocCurrent" rotulo="Preço de hoje" :min="1" :max="priceMax" :passo="0.5" :casas="2"
          :texto="money(ocCurrent)" prefixo="R$"
        /> e recebo <CalcFraseCampo
          v-model="ocDiv" rotulo="Dividendos por ano" :casas="2" :min="0" :max="divMax" :passo="0.05"
          :texto="money(ocDiv)" prefixo="R$"
        /> por ano.
      </CalcFrase>

      <CalcFrase v-else-if="mode === 'projection'">
        A ação está a <CalcFraseCampo
          v-model="pPrice" rotulo="Preço da ação" :min="1" :max="priceMax" :passo="0.5" :casas="2"
          :texto="money(pPrice)" prefixo="R$"
        /> e lucra <CalcFraseCampo
          v-model="pLpa" rotulo="Lucro por ação (LPA)" :min="0" :max="lpaMax" :passo="0.1" :casas="2"
          :texto="money(pLpa)" prefixo="R$"
        /> por ação. Paga <CalcFraseCampo
          v-model="pPayout" rotulo="Payout ratio" :min="0" :max="100" :passo="1"
          :texto="pctCampo(pPayout)" sufixo="%" :atalhos="payoutPresets"
        /> do lucro, e o lucro cresce <CalcFraseCampo
          v-model="pGrowth" rotulo="Crescimento do lucro por ano" :min="-50" :max="100" :passo="1"
          :texto="pctCampo(pGrowth)" sufixo="% a.a." :atalhos="growthPresets"
        /> ao ano.
      </CalcFrase>

      <CalcFrase v-else-if="mode === 'income'">
        Tenho <CalcFraseCampo
          v-model="iPatrimonio" rotulo="Patrimônio investido" :min="0" :max="1000000" :passo="5000"
          :texto="brl(iPatrimonio)" prefixo="R$" :atalhos="patrimonioAtalho"
        /> investidos, com <CalcFraseCampo
          v-model="iDy" rotulo="Dividend yield médio da carteira" :min="0" :max="15" :passo="0.25"
          :texto="pctCampo(iDy)" sufixo="%" :atalhos="dyPresets"
        /> de dividend yield. Guardo <CalcFraseCampo
          v-model="iAporte" rotulo="Quanto você guarda por mês" :min="0" :max="10000" :passo="100"
          :texto="brl(iAporte)" prefixo="R$" :atalhos="aporteAtalho"
        /> por mês por <CalcFraseCampo
          v-model="iAnos" rotulo="Por quanto tempo" :min="1" :max="40" :passo="1"
          :texto="anosTxt(iAnos)" sufixo="anos" :atalhos="anosAtalho"
        />.
      </CalcFrase>

      <CalcFrase v-else>
        Quero receber <CalcFraseCampo
          v-model="tRenda" rotulo="Renda por mês" :min="500" :max="30000" :passo="500"
          :texto="brl(tRenda)" prefixo="R$" :atalhos="rendaAtalho"
        /> por mês de dividendos, com <CalcFraseCampo
          v-model="tDy" rotulo="Dividend yield médio da carteira" :min="0" :max="15" :passo="0.25"
          :texto="pctCampo(tDy)" sufixo="%" :atalhos="dyPresets"
        /> de dividend yield. Já tenho <CalcFraseCampo
          v-model="tInicial" rotulo="Patrimônio que você já tem" :min="0" :max="1000000" :passo="5000"
          :texto="brl(tInicial)" prefixo="R$" :atalhos="patrimonioAtalho"
        /> e guardo <CalcFraseCampo
          v-model="tAporte" rotulo="Quanto você guarda por mês" :min="0" :max="10000" :passo="100"
          :texto="brl(tAporte)" prefixo="R$" :atalhos="aporteAtalho"
        /> por mês.
      </CalcFrase>
    </template>

    <template #resultado>
      <CalcNumero v-if="contaAberta" v-bind="numero">
        <p v-if="consulta" class="dys__nota">
          <template v-if="tickerDaConta">{{ tickerDaConta }} · {{ cotacao }}{{ estimado ? ' · Proventos estimados pelo DY' : '' }}
            <template v-if="mode === 'onCost'"> · Confira seu preço de compra</template>
            <template v-if="mode === 'projection'"> · Crescimento simulado</template>
          </template>
          <template v-else>Simulação com valores editáveis</template>
        </p>
      </CalcNumero>
      <p v-else-if="estado === 'consultando'" class="dys__nota" role="status">Consultando {{ ativo }}…</p>
      <div v-else-if="bloqueado || (semLucro && tickerDaConta && mode === 'projection')">
        <p class="dys__nota">{{ bloqueado ? 'Faltam dados para calcular o DY.' : 'A projeção precisa de lucro por ação positivo.' }}</p>
        <button class="dys__acao" type="button" @click="seedFromBackend(ativo)">Tentar novamente</button>
        <button class="dys__acao" type="button" @click="manual">Simular manualmente</button>
      </div>
      <p v-else class="dys__nota">Confira os valores. Os preços precisam ser positivos.</p>
    </template>

    <template #acoes>
      <CalcSimSaves variant="history" calculator="dividend-yield" :format-result="formatarResultado" @apply="aplicar" />
    </template>

    <template #grafico>
      <div v-if="!contaAberta" class="dys__nota">A conta usa o preço por unidade e os proventos em 12 meses.</div>
      <div v-else-if="mode === 'simple'" class="dys__regua">
        <p>A cada R$ 100 investidos</p>
        <strong>{{ money(simple.dy) }} <small>por ano</small></strong>
        <div class="dys__trilho" aria-hidden="true">
          <span :style="{ width: posicao(simple.dy) }" />
          <i v-for="v in referencias" :key="v" :style="{ left: posicao(v) }">{{ v.toLocaleString("pt-BR") }}%</i>
          <i style="right:0">{{ escala.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }}%</i>
        </div>
      </div>
      <CalcBarras v-else-if="mode === 'onCost'" :itens="comparacao" />
      <CalcCurva
        v-else-if="mode === 'projection'"
        :valores="projSeries" :rotulos-pontos="projSeries.map(periodo)" :formatar-valor="pct" legenda-principal="DY projetado"
        :rotulo-fim="`${pct(projSeries[projSeries.length - 1] ?? 0)} em ${PROJ_YEARS} anos`"
        :rotulos="['hoje', `daqui a ${PROJ_YEARS} anos`]"
      />
      <CalcCurva
        v-else-if="mode === 'income'"
        :valores="incomeSeries" :rotulos-pontos="incomeSeries.map(periodo)" :formatar-valor="money" legenda-principal="Renda mensal"
        :rotulo-fim="`${brl(income.rendaMensalFutura)}/mês`"
        :rotulos="['hoje', `daqui a ${anosTxt(iAnos)}`]"
      />
      <CalcCurva
        v-else-if="curvaDaMeta"
        :valores="curvaDaMeta.valores" :rotulos-pontos="curvaDaMeta.rotulos" legenda-principal="Patrimônio"
        :meta="target.patrimonioNecessario"
        :rotulo-meta="`Meta de ${brlCurto(target.patrimonioNecessario)}`"
        :rotulos="['hoje', `daqui a ${curvaDaMeta.prazo}`]"
      />
    </template>

    <template #depois>
      <p v-if="contaAberta" class="dys__formula">{{ formula }}</p>
      <CalcEse
        :itens="ese"
        aviso="Um DY alto pode refletir uma queda no preço ou um pagamento extraordinário. Confira se os proventos são sustentáveis."
      />
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="dividend-yield" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.dys__modos { max-width: 100%; margin-bottom: 18px; }
.dys__seletor.cfo { display: none; }
@media (max-width: 960px) {
  .dys__modos { display: none; }
  .dys__seletor.cfo { display: inline-flex; margin-bottom: 10px; min-height: 44px; }
  .dys__seletor.cfo :deep(.cfo__valor) { padding-inline: 12px; font-size: 16px; }
}
.dys__formula { color: var(--nu-ink); font: 400 clamp(20px,2vw,29px)/1.35 var(--nu-hn-serifa); margin: 0 0 14px; text-align: center; }
.dys__nota { margin: 10px 0 0; color: #c8d6f8; font-size: 14px; line-height: 1.5; }
.dys__acao { min-height: 44px; margin: 10px 8px 0 0; padding: 0 14px; border-radius: 9px; background: #e6ecff19; border: 1px solid #dde6ff26; color: white; font: 550 15px var(--nu-font); cursor: pointer; }
.dys__acao:hover { background: #e6ecff2b; }
.dys__regua { color: #dce6ff; font-variant-numeric: tabular-nums; }
.dys__regua p { margin: 0 0 8px; }
.dys__regua strong { font: 350 clamp(29px,3vw,44px)/1.15 var(--nu-hn-serifa); color: #fff; letter-spacing: -.03em; overflow-wrap: anywhere; }
.dys__regua small { font: 450 16px var(--nu-font); color: #dce6ff; }
.dys__trilho { position: relative; margin: 25px 5px 34px; height: 3px; background: #d5e1ff38; border-radius: 2px; }
.dys__trilho span { display: block; height: 100%; background: #bdcfff; position: relative; }
.dys__trilho span::after { content: ''; position: absolute; right: -5px; top: -3.5px; width: 10px; height: 10px; background: #fff; border-radius: 50%; box-shadow: 0 0 0 5px #bdcfff33, 0 0 20px #adcbff; }
.dys__trilho i { position: absolute; top: 14px; font: 450 14px var(--nu-font); }
.dys__trilho i:not(:first-of-type):not(:last-of-type) { transform: translateX(-50%); }
</style>
