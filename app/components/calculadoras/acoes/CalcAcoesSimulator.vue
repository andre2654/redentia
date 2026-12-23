<script lang="ts">
import { cleanChart, cleanDividends, metaDaSerie, type SerieMeta } from './stock-math'

/** O histórico de um ativo: os preços e os proventos, como a matemática pede. */
interface Historico {
  precos: ReturnType<typeof cleanChart>
  proventos: ReturnType<typeof cleanDividends>
  /** o `meta` do /prices: a base ('cru' quando o backend atendeu) e o primeiro pregão guardado */
  meta: SerieMeta
  semProventos: boolean
}

// o histórico de cada ativo sai da B3 uma vez por visita: o valor, o aporte, o
// período e o reinvestimento não mudam o que se lê, só a conta. Só no client;
// o que falhou não fica guardado, para tentar de novo.
// base=cru (09/12/2026): o fechamento de fato, na base de ações de hoje, e o
// provento na mesma base. Sem o base, a série é de retorno total até maio de
// 2026 e a conta contaria o provento duas vezes.
const historicos = new Map<string, Promise<Historico | null>>()
const AO_BACKEND = { timeout: 15_000, headers: { Accept: 'application/json' } }

function lerHistorico(ticker: string): Promise<Historico | null> {
  let pedido = historicos.get(ticker)
  if (!pedido) {
    pedido = Promise.all([
      $fetch<unknown>(`/api/backend/tickers/${ticker}/prices?mode=full&base=cru`, AO_BACKEND),
      // sem proventos → a conta segue só com o preço
      $fetch<unknown>(`/api/backend/dividends/${ticker}?base=cru`, AO_BACKEND).catch(() => null),
    ])
      .then(([precos, proventos]) => {
        const serie = cleanChart(precos)
        if (!serie.length) return null
        const lista = proventos as Record<string, unknown> | null
        const semProventos = ![lista, lista?.data, lista?.dividends, lista?.results].some(Array.isArray)
        return { precos: serie, proventos: cleanDividends(proventos), meta: metaDaSerie(precos), semProventos }
      })
      .catch(() => null)
      .then((h) => {
        if (!h || h.semProventos) historicos.delete(ticker)
        return h
      })
    historicos.set(ticker, pedido)
  }
  return pedido
}
</script>

<script setup lang="ts">
import { B3_TICKER_RE } from '~/utils/tickerClass'
// Seção interativa do simulador de ações (/calculadora/acoes). Desde
// 21/10/2026 (dono: "tem algumas que têm MUITA configuração, isso afasta
// usuário") é uma frase: "Se eu tivesse investido [R$ 10.000] em [ITUB4] há
// [2 anos], guardando [R$ 500] por mês e [reinvestindo] os proventos." Sai o
// botão "Calcular Histórico": o histórico real de cada ativo é lido uma vez e a
// conta muda na hora, no cartão CalcConta, com o "Salvar esta conta" à vista
// (antes este simulador não salvava); sem conta, o convite na página (nada
// sobe sozinho desde 07/12/2026). Começa em ITUB4, o primeiro cenário da
// página, para a conta já aparecer pronta.
// Comportamento portado do Calculator/Stock.vue antigo: busca multi-ativo
// (STOCK/FUND/REIT/ETF via GET /tickers-full), aporte inicial/mensal/período,
// reinvestimento de proventos, deep-links ?initial=&monthly=&years=&reinvest=
// &tickers= (e o fragmento #tickers= de /asset e /dividendos).
// Matemática EXATA em ./stock-math (porte do server antigo).
import { brl } from '~/components/calc/compound-math'
import { anosDepoisDoEvento, avisoDeHistoricoCurto, avisoDeRevisao, mergeChartData, proventosPorMes, simulateStock, type StockSimulation } from './stock-math'

// AVISO (08/12/2026, decisão do dono): a série sem base=cru vem ajustada por
// proventos até maio de 2026 e crua depois, e a conta reinveste os proventos por
// cima (PETR4, 5 anos: R$ 451 mil onde o certo é cerca de R$ 100 mil). Desde
// 09/12/2026 o simulador pede base=cru; o aviso só volta se a resposta vier sem
// meta.base = 'cru' (backend antigo ou revertido).
const AVISO_CONTA_EM_REVISAO = ' Conta em revisão: em períodos que começam antes de maio de 2026, o resultado pode sair maior que o real.'

interface AssetItem {
  id: string
  label: string
  suffix?: string
}

const route = useRoute()

/* ——— a conta (defaults da página antiga; o ativo é o primeiro cenário) ——— */
const initialInvestment = ref(10000)
const monthlyInvestment = ref(500)
const periodYears = ref(2)
const reinvestDividends = ref(true)
const ATIVO_INICIAL = 'ITUB4'
const portfolioAssets = ref<AssetItem[]>([{ id: ATIVO_INICIAL, label: ATIVO_INICIAL }])

/* ——— lista de ativos da busca (client-only; mesma fonte /tickers-full do app antigo) ——— */
const { data: assetsData, status: estadoBusca, refresh: atualizarLista } = useAsyncData(
  'calc-acoes-tickers-full',
  () => $fetch<unknown>('/api/backend/tickers-full', { headers: { Accept: 'application/json' } }),
  { server: false },
)

const assetsLoading = computed(() => estadoBusca.value === 'pending' || estadoBusca.value === 'idle')

function unwrapArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload
  const p = payload as { data?: unknown } | null
  if (p && Array.isArray(p.data)) return p.data as Record<string, unknown>[]
  return []
}

const normalizedAssets = computed<AssetItem[]>(() => {
  return unwrapArray(assetsData.value)
    .filter((a) => {
      // página antiga filtrava STOCK|FUND; no runtime atual do /tickers-full
      // FIIs vêm como REIT (sem ele, HGLG11/KNCR11 não resolvem) e ETFs como
      // ETF (cenários BOVA11/SMAL11 já existiam na página antiga). A lista vive
      // em utils/simulador.ts porque /asset e /dividendos só linkam pra cá os
      // tipos que ela cobre.
      return SIMULADOR_TYPES.has(String(a.type ?? '').toUpperCase())
    })
    .map((a): AssetItem | null => {
      const ticker = (a.ticker || a.stock) as string | undefined
      if (!ticker) return null
      return { id: ticker, label: ticker, suffix: a.name as string | undefined }
    })
    .filter((a): a is AssetItem => Boolean(a))
    .sort((a, b) => a.label.localeCompare(b.label))
})
// os ativos escolhidos ganham o nome quando a lista chega (o do link vem só com o ticker)
watch(normalizedAssets, (lista) => {
  const porId = new Map(lista.map((a) => [a.id, a]))
  if (portfolioAssets.value.some((a) => !a.suffix && porId.get(a.id)?.suffix)) {
    portfolioAssets.value = portfolioAssets.value.map((a) => (a.suffix ? a : { ...a, suffix: porId.get(a.id)?.suffix }))
  }
})
const SUGERIDOS = ['ITUB4', 'PETR4', 'VALE3', 'WEGE3', 'BBAS3', 'TAEE11', 'HGLG11', 'BOVA11']

/* ——— deep-links (?initial=&monthly=&years=&reinvest=&tickers=) ——— */
function parseNumberParam(value: unknown): number | null {
  if (value === undefined || value === null) return null
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || raw.trim() === '') return null
  const num = Number(raw.replace(',', '.'))
  return Number.isFinite(num) ? num : null
}

function parseBoolParam(value: unknown): boolean | null {
  if (value === undefined || value === null) return null
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null
  const normalized = raw.trim().toLowerCase()
  if (normalized === '1' || normalized === 'true' || normalized === 'sim') return true
  if (normalized === '0' || normalized === 'false' || normalized === 'nao') return false
  return null
}

function parseTickersParam(value: unknown): string[] {
  if (value === undefined || value === null) return []
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return []
  return [...new Set(raw
    .split(',')
    .map((t) => t.trim().toUpperCase())
    .filter((t) => /^[A-Z0-9]{4,7}$/.test(t)))].slice(0, 10)
}

// Query manda (cenários populares e links antigos). Sem query, lê o fragmento,
// que é como /asset e /dividendos linkam: #tickers=PETR4&reinvest=1 (o porquê
// do fragmento está em utils/simulador.ts). O fragmento só existe no navegador.
function deepLinkParams(): Record<string, unknown> {
  if (Object.keys(route.query).length) return route.query
  if (import.meta.server) return {}
  const hash = route.hash.replace(/^#/, '')
  return hash.includes('=') ? Object.fromEntries(new URLSearchParams(hash)) : {}
}

function applyQueryParams() {
  const q = deepLinkParams()
  const initial = parseNumberParam(q.initial)
  const monthly = parseNumberParam(q.monthly)
  const years = parseNumberParam(q.years)
  const reinvest = parseBoolParam(q.reinvest)
  const tickers = parseTickersParam(q.tickers)

  if (initial !== null && initial >= 0) initialInvestment.value = initial
  if (monthly !== null && monthly >= 0) monthlyInvestment.value = monthly
  if (years !== null && years > 0) periodYears.value = Math.max(1, Math.min(30, Math.round(years)))
  if (reinvest !== null) reinvestDividends.value = reinvest
  if (tickers.length) {
    const porId = new Map(normalizedAssets.value.map((a) => [a.id, a]))
    portfolioAssets.value = tickers.map((t) => porId.get(t) ?? { id: t, label: t })
  }
}
if (Object.keys(route.query).length) applyQueryParams()

function scrollToCalc() {
  if (typeof window === 'undefined') return
  nextTick(() => {
    document.getElementById('simulador')?.scrollIntoView({ block: 'start' })
  })
}

onMounted(() => {
  // o fragmento (#tickers=…) só chega aqui
  if (!Object.keys(route.query).length && route.hash.includes('=')) applyQueryParams()
  carregar()
  // O fragmento de parâmetros não é id de elemento: o scrollBehavior do router
  // procura #tickers=… na página, não acha e NÃO rola, então quem chega do
  // meio de um /asset abria o simulador no meio da página. Volta pro topo, onde
  // o topo compacto deixa a calculadora na primeira dobra.
  if (route.hash.includes('=')) window.scrollTo({ top: 0 })
})

watch(
  [() => route.query, () => route.hash],
  () => {
    applyQueryParams()
    scrollToCalc()
  },
  { deep: true },
)

/* ——— o histórico de cada ativo, lido uma vez ——— */
const lidos = shallowRef<Record<string, Historico | null>>({})
const lendo = new Set<string>()
function carregar() {
  if (import.meta.server) return
  for (const { id } of portfolioAssets.value) {
    if (lidos.value[id] || lendo.has(id)) continue
    lendo.add(id)
    void lerHistorico(id).then((h) => {
      lendo.delete(id)
      lidos.value = { ...lidos.value, [id]: h }
    })
  }
}
watch(() => portfolioAssets.value.map((a) => a.id).join(','), carregar)

/* ——— a conta (matemática exata portada; o aporte se divide igual entre os ativos) ——— */
function simular(ativos: AssetItem[], total: number, mensal: number, anos: number, reinvest: boolean) {
  const tickerCount = ativos.length
  const perInitial = tickerCount > 0 ? total / tickerCount : 0
  const perMonthly = tickerCount > 0 ? mensal / tickerCount : 0
  const validos: (StockSimulation & { name?: string })[] = []
  const falhos: string[] = []
  let serieMista = false
  for (const a of ativos) {
    const h = lidos.value[a.id]
    // os proventos entram sempre: reinvestindo, compram ações; sacando, ficam em dinheiro
    const sim = h ? simulateStock(a.id, h.precos, h.proventos, perInitial, perMonthly, anos, reinvest, { historicoDesde: h.meta.inicio, eventos: h.meta.eventos }) : null
    if (sim) {
      validos.push({ ...sim, name: a.suffix })
      if (h?.meta.base !== 'cru') serieMista = true
    } else falhos.push(a.label)
  }
  // agregado consolidado (porte do aggregatedSummary antigo)
  const totals = validos.reduce(
    (acc, r) => {
      acc.totalInvested += r.totalInvested
      acc.finalValue += r.finalValue
      acc.totalDividends += r.totalDividends
      return acc
    },
    { totalInvested: 0, finalValue: 0, totalDividends: 0 },
  )
  const totalReturn = totals.totalInvested > 0 ? ((totals.finalValue - totals.totalInvested) / totals.totalInvested) * 100 : 0
  // papel com desdobramento, grupamento ou bonificação grande antes de DADO_CRU_DESDE: o número
  // dele está errado (stock-math), e um papel errado estraga a soma da carteira inteira
  const revisao = avisoDeRevisao(validos)
  return { validos, falhos, serieMista, revisao, resumo: { ...totals, return: totalReturn, assetCount: validos.length } }
}

const calculo = computed(() => {
  const ativos = portfolioAssets.value
  if (!ativos.length) return { estado: 'vazio' as const }
  if (!initialInvestment.value && !monthlyInvestment.value) return { estado: 'sem-aporte' as const }
  if (ativos.some((a) => !(a.id in lidos.value))) return { estado: 'lendo' as const }
  const conta = simular(ativos, Number(initialInvestment.value) || 0, Number(monthlyInvestment.value) || 0, Number(periodYears.value) || 1, reinvestDividends.value)
  if (!conta.validos.length) return { estado: 'sem-dados' as const, falhos: conta.falhos }
  if (conta.revisao.length) {
    // o maior período (anos inteiros) que começa depois do último evento de todos os papéis travados
    const travados = conta.validos.filter((v) => v.emRevisao && v.revisaoDesde)
    const anos = Math.min(...travados.map((v) => anosDepoisDoEvento(v.fim, v.revisaoDesde!)))
    return { estado: 'revisao' as const, avisos: conta.revisao, anosSeguros: anos > 0 && anos < (Number(periodYears.value) || 1) ? anos : 0 }
  }
  const semProventos = conta.validos.filter(a => lidos.value[a.ticker]?.semProventos).map(a => a.ticker)
  // Em séries amostradas em pregões diferentes, somar por data daria quedas fictícias.
  const primeira = conta.validos[0]!.chartData
  const mesmaBase = conta.validos.every(a => a.chartData.length === primeira.length
    && a.chartData.every((p, i) => p.timestamp === primeira[i]?.timestamp))
  return { estado: 'pronto' as const, ...conta, semProventos, curva: mesmaBase ? mergeChartData(conta.validos) : [] }
})
const pronto = computed(() => (calculo.value.estado === 'pronto' ? calculo.value : null))

const falhas = computed(() => pronto.value ? [...pronto.value.falhos, ...pronto.value.semProventos] : [])
function repetir() {
  const falharam = calculo.value.estado === 'sem-dados' ? calculo.value.falhos : falhas.value
  const restantes = { ...lidos.value }
  for (const ticker of falharam) {
    delete restantes[ticker]
    historicos.delete(ticker)
  }
  lidos.value = restantes
  carregar()
}

const porAtivo = computed(() => {
  const ativos = pronto.value?.validos ?? []
  const maior = Math.max(...ativos.map(a => a.finalValue), 1)
  return ativos.map(a => ({
    rotulo: a.ticker + ' · ' + dataBr(a.fim),
    valor: reais.format(a.finalValue),
    largura: (100 * a.finalValue / maior) + '%',
  }))
})

/* ——— a frase (21/10/2026) ——— */
const CAMINHO = '/calculadora/acoes'
const anosTxt = (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'}`
const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')}%`
const inicialAtalho = [1000, 5000, 10000, 50000].map((v) => ({ label: brl(v), value: v }))
const mensalAtalho = [0, 200, 500, 1000].map((v) => ({ label: brl(v), value: v }))
const anosAtalho = [1, 2, 5, 10].map((v) => ({ label: anosTxt(v), value: v }))
const reinvestirOpcoes = [
  { value: 'reinvestindo', label: 'reinvestindo' },
  { value: 'sacando', label: 'sacando' },
]
const reinvestir = computed({
  get: () => (reinvestDividends.value ? 'reinvestindo' : 'sacando'),
  set: (v: string) => { reinvestDividends.value = v === 'reinvestindo' },
})
const papeisDoChat = computed(() => portfolioAssets.value.map(a => a.label.toUpperCase())
  .filter(t => B3_TICKER_RE.test(t)).join(', '))
const ativosTxt = computed(() => {
  const t = portfolioAssets.value.map((a) => a.label)
  if (t.length <= 1) return t[0] ?? ''
  return `${t.slice(0, -1).join(', ')} e ${t[t.length - 1]}`
})
// o que a conta faz, em texto: vai no lugar do resultado enquanto o histórico não chega
// (e no HTML do servidor). Só os valores da frase, nenhum número saído da conta.
const comoContaTxt = computed(() => {
  const proventos = reinvestDividends.value ? ', e os proventos pagos no período compram mais' : ', e os proventos ficam fora da conta'
  const divide = portfolioAssets.value.length > 1 ? ' O dinheiro se divide igualmente entre os ativos.' : ''
  const partes = [
    Number(initialInvestment.value) > 0 ? `${brl(initialInvestment.value)} no começo` : '',
    Number(monthlyInvestment.value) > 0 ? `${brl(monthlyInvestment.value)} a cada mês` : '',
  ].filter(Boolean)
  const quanto = partes.length ? ` com ${partes.join(' e ')}` : ''
  return `A conta compra ${ativosTxt.value}${quanto}, pelos preços do histórico da B3${proventos}.${divide}`
})

const numero = computed(() => {
  const c = pronto.value
  if (!c) return null
  const r = c.resumo
  const divididos = portfolioAssets.value.length > 1 ? ' Aportes divididos igualmente entre os ativos escolhidos.' : ''
  const ignorados = c.falhos.length ? ' ' + c.falhos.join(', ') + ' e sua parte dos aportes ficaram de fora.' : ''
  const proventos = c.semProventos.length
    ? 'Faltam os proventos de ' + c.semProventos.join(', ') + '.'
    : r.totalDividends === 0 ? 'Sem proventos registrados no período.'
    : reinvestDividends.value ? reais.format(r.totalDividends) + ' em proventos reinvestidos.'
    : reais.format(r.totalDividends) + ' em proventos sacados, fora do saldo e do retorno.'
  const fechamentos = new Set(c.validos.map(a => a.fim))
  const data = fechamentos.size === 1 ? ' em ' + dataBr(c.validos[0]!.fim) : ' nos últimos fechamentos'
  return {
    legenda: (falhas.value.length ? 'Saldo parcial' : 'Saldo simulado') + data,
    valor: reais.format(r.finalValue),
    comparar: [{ nome: 'Investido', valor: reais.format(r.totalInvested) }, { nome: 'Retorno', valor: pct(r.return) }],
    selo: `${pct(r.return)} sobre ${brl(r.totalInvested)} investidos`,
    tom: r.return >= 0 ? ('ok' as const) : ('falta' as const),
    explica: `${proventos}${divididos}${ignorados}${avisoDeHistoricoCurto(c.validos)}${c.serieMista ? AVISO_CONTA_EM_REVISAO : ''}`,
  }
})

// "Quanto essas ações pagaram por mês" (10/12/2026, busca "calculadora de dividendos
// mensais"): a média mensal de proventos que a própria conta registrou, no período e
// nos últimos 12 meses. Fato do histórico, sem projeção. Sai do `pronto`, que é null
// em revisão (papel com evento: nenhum número). No HTML do servidor (estado "lendo")
// o bloco leva o título e uma frase sem número, dizendo o que vai aparecer.
const porMes = computed(() => (pronto.value && !pronto.value.semProventos.length ? proventosPorMes(pronto.value.validos) : null))
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dataBr = (iso: string) => iso.split('-').reverse().join('/')
const PORMES_ESPERA = 'Com o histórico lido, aqui aparece a média de proventos que a carteira recebeu por mês no período escolhido e nos últimos 12 meses. É o que aconteceu, não uma previsão.'
const porMesTabela = computed(() => {
  const m = porMes.value
  if (!m) return null
  const apoio = m.totalPeriodo <= 0
    ? 'No período, a carteira não recebeu proventos.'
    : `No período, a carteira recebeu em média ${reais.format(m.mediaPeriodo)} por mês em proventos${m.media12m !== null ? `; nos últimos 12 meses, ${reais.format(m.media12m)}` : ''}.`
  const linhas = [[`De ${dataBr(m.inicio)} a ${dataBr(m.fim)}`, reais.format(m.totalPeriodo), reais.format(m.mediaPeriodo)]]
  if (m.total12m !== null && m.media12m !== null) linhas.push(['Últimos 12 meses', reais.format(m.total12m), reais.format(m.media12m)])
  return { apoio, linhas }
})

// "E se…": três contas a mais por mudança, então elas esperam a pessoa parar de arrastar
const ese = shallowRef<{ texto: string; valor: string }[]>([])
let eseRelogio: ReturnType<typeof setTimeout> | null = null
watch([pronto, initialInvestment, monthlyInvestment, periodYears, reinvestDividends], () => {
  if (import.meta.server) return
  if (eseRelogio) clearTimeout(eseRelogio)
  ese.value = []
  if (!pronto.value || falhas.value.length) {
    return
  }
  eseRelogio = setTimeout(() => {
    const ativos = portfolioAssets.value
    const total = Number(initialInvestment.value) || 0
    const mensal = Number(monthlyInvestment.value) || 0
    const anos = Number(periodYears.value) || 1
    // conta que cairia num papel em revisão não vira número
    const final = (t: number, m: number, a: number, rv: boolean) => {
      const c = simular(ativos, t, m, a, rv)
      if (c.revisao.length || c.falhos.length || (a > anos && avisoDeHistoricoCurto(c.validos))) return null
      return brlCurto(c.resumo.finalValue)
    }
    const maisMensal = Math.max(mensal * 2, 500)
    const maisAnos = Math.min(30, anos + 3)
    const itens = [
      { texto: reinvestDividends.value ? 'Sem reinvestir os proventos' : 'Reinvestindo os proventos', valor: final(total, mensal, anos, !reinvestDividends.value) },
      { texto: `Guardando ${brl(maisMensal)}/mês`, valor: final(total, maisMensal, anos, reinvestDividends.value) },
      ...(maisAnos > anos ? [{ texto: `Começando há ${anosTxt(maisAnos)}`, valor: final(total, mensal, maisAnos, reinvestDividends.value) }] : []),
    ]
    ese.value = itens.filter((x): x is { texto: string; valor: string } => x.valor !== null)
  }, 250)
}, { immediate: true })
onBeforeUnmount(() => { if (eseRelogio) clearTimeout(eseRelogio) })

/* ——— salvar, compartilhar e reabrir (o mesmo vocabulário do deep-link) ——— */
const simParams = computed<Record<string, number>>(() => ({
  initial: initialInvestment.value,
  monthly: monthlyInvestment.value,
  years: periodYears.value,
  reinvest: reinvestDividends.value ? 1 : 0,
}))
// os ativos vão em texto ("ITUB4,VALE3"): o backend aceita só essa chave em texto, só aqui
const simTextos = computed<Record<string, string>>(() => ({ tickers: portfolioAssets.value.map((a) => a.id).join(',') }))
const simLabel = computed(() => (falhas.value.length ? 'Parcial · ' : '') + `${ativosTxt.value || 'Sem ativo'} · ${brl(initialInvestment.value)} + ${brl(monthlyInvestment.value)}/mês · ${anosTxt(periodYears.value)}`)
const simResult = computed<Record<string, number> | undefined>(() => (pronto.value
  ? { total: Math.round(pronto.value.resumo.finalValue), investido: Math.round(pronto.value.resumo.totalInvested) }
  : undefined))
const link = computed(() => `${CAMINHO}?initial=${initialInvestment.value}&monthly=${monthlyInvestment.value}&years=${periodYears.value}&reinvest=${reinvestDividends.value ? 1 : 0}&tickers=${encodeURIComponent(simTextos.value.tickers!)}`)
const folhaConta = computed(() => {
  const c = pronto.value
  const n = numero.value
  if (!c || !n) return undefined
  // a curva do herói não precisa de todos os pontos semanais
  const pontos = c.curva.map((p) => p.value)
  const passo = Math.max(1, Math.ceil(pontos.length / 60))
  const serie = pontos.filter((_, i) => i % passo === 0 || i === pontos.length - 1)
  return {
    gesto: 'conta' as const,
    rotulo: `${ativosTxt.value} há ${anosTxt(periodYears.value)}`,
    valor: n.valor,
    selo: n.selo,
    seloFalta: n.tom === 'falta',
    serie: serie.length >= 2 ? serie : undefined,
    rotulos: [c.curva[0]?.date ?? '', c.curva.at(-1)?.date ?? ''] as [string, string],
    pergunta: `“E se eu tivesse posto ${brl(Math.max(monthlyInvestment.value * 2, 500))} por mês?”`,
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.initial)) initialInvestment.value = p.initial!
  if (Number.isFinite(p.monthly)) monthlyInvestment.value = p.monthly!
  if (Number.isFinite(p.years)) periodYears.value = Math.max(1, Math.min(30, Math.round(p.years!)))
  if (Number.isFinite(p.reinvest)) reinvestDividends.value = Boolean(p.reinvest)
}
function aplicarTextos(t: Record<string, string>) {
  const tickers = parseTickersParam(t.tickers)
  if (!tickers.length) return
  const porId = new Map(normalizedAssets.value.map((a) => [a.id, a]))
  portfolioAssets.value = tickers.map((x) => porId.get(x) ?? { id: x, label: x })
}

</script>

<template>
  <CalcConta conversa="acoes" :detalhes="numero ? 'Ver histórico' : undefined" :papeis="papeisDoChat" section-id="simulador">
    <template #title><slot name="title"><span class="nu-sr">Simulador de </span>Ações e dividendos</slot></template>
    <template #topo>
      <CalcCompartilhar :link="link" titulo="A minha simulação de ações, na Aportou" />
      <CalcSimSaves v-if="numero"
        variant="save" calculator="acoes" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
      <!-- #40: enquanto a conta chega, o lugar do botão de salvar (o título não muda de largura) -->
      <span v-else-if="calculo.estado === 'lendo'" class="cas__reserva" aria-hidden="true" />
    </template>
    <template #frase>
      <CalcFrase>
        Se eu tivesse investido <CalcFraseCampo
          v-model="initialInvestment" rotulo="Quanto você teria posto no começo" :min="0" :max="100000" :passo="500"
          :texto="brl(initialInvestment)" prefixo="R$" :atalhos="inicialAtalho"
        /> em <CalcFraseAtivos
          v-model="portfolioAssets" :ativos="normalizedAssets" :carregando="assetsLoading" :sugeridos="SUGERIDOS"
        /> há <CalcFraseCampo
          v-model="periodYears" rotulo="Há quanto tempo" :min="1" :max="30" :passo="1"
          :texto="anosTxt(periodYears)" sufixo="anos" :atalhos="anosAtalho"
        />, guardando <CalcFraseCampo
          v-model="monthlyInvestment" rotulo="Quanto você guardaria por mês" :min="0" :max="10000" :passo="50"
          :texto="brl(monthlyInvestment)" prefixo="R$" :atalhos="mensalAtalho"
        /> por mês e <CalcFraseOpcao v-model="reinvestir" rotulo="Os proventos" :opcoes="reinvestirOpcoes" /> os proventos.
      </CalcFrase>
      <button v-if="!assetsLoading && !normalizedAssets.length" class="cas__de-novo" type="button" @click="atualizarLista()">Recarregar lista de ativos</button>
    </template>

    <template #resultado>
      <!-- a troca entre carregando, vazio, erro e pronto é um fade curto, no mesmo lugar -->
      <Transition name="cas-chega">
      <CalcNumero v-if="numero" v-bind="numero">
        <button v-if="falhas.length" type="button" class="cas__de-novo" @click="repetir">Tentar completar os dados</button>
      </CalcNumero>
      <p v-else-if="calculo.estado === 'sem-aporte'" class="cas__aviso">Informe um valor inicial ou um aporte mensal maior que zero.</p>
      <p v-else-if="calculo.estado === 'vazio'" class="cas__aviso">Escolha pelo menos um ativo na frase para ver a conta.</p>
      <div v-else-if="calculo.estado === 'sem-dados'" class="cas__erro" role="alert">
        <p class="cas__erro-texto">Histórico indisponível para {{ calculo.falhos.join(', ') }}.</p>
        <button type="button" class="cas__de-novo" @click="repetir">Tentar novamente</button>
      </div>
      <!-- papel com evento societário antes de 08/05/2026: o histórico dele está sendo corrigido, sem número -->
      <div v-else-if="calculo.estado === 'revisao'" class="cas__erro" role="status">
        <p v-for="aviso in calculo.avisos" :key="aviso" class="cas__erro-texto">{{ aviso }}</p>
        <button v-if="calculo.anosSeguros" type="button" class="cas__de-novo" @click="periodYears = calculo.anosSeguros">Ver os últimos {{ anosTxt(calculo.anosSeguros) }}</button>
      </div>
      <!-- carregando: o esqueleto no tamanho do resultado (número, selo e a linha que explica), sem pulo quando ele chega.
           É também o que o HTML do servidor entrega (o histórico só é lido no navegador, em carregar()),
           então a linha diz o que a conta faz, e não "Lendo…". Sem número de retorno aqui: o número
           só sai da conta com o histórico lido no navegador. -->
      <div v-else class="cas__lendo" aria-busy="true">
        <p class="cas__lendo-legenda">Consultando o histórico da B3…</p>
        <NuSkeleton class="cas__esq-numero" width="min(320px, 80%)" height="clamp(46px, 5.2vw, 68px)" radius="tile" />
        <NuSkeleton class="cas__esq-selo" width="190px" height="28px" radius="var(--nu-r-tag)" />
        <p class="cas__lendo-texto">{{ comoContaTxt }}</p>
        <NuSkeleton class="cas__esq-linha" width="min(360px, 70%)" height="12px" radius="chip" />
      </div>
      </Transition>
    </template>

    <template #acoes>
      <!-- #40: enquanto a conta chega, a linha do "Ver histórico" (o que vem abaixo não desce depois) -->
      <span v-if="!numero && calculo.estado === 'lendo'" class="cas__reserva cas__reserva--linha" aria-hidden="true" />
      <CalcSimSaves variant="history" calculator="acoes" :format-value="brl" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>

    <template #grafico>
      <CalcCurva
        v-if="pronto && pronto.curva.length >= 2"
        :valores="pronto.curva.map((p) => p.value)"
        :rotulo-fim="brlCurto(pronto.resumo.finalValue)"
        :rotulos="[pronto.curva[0]!.date, pronto.curva.at(-1)!.date]"
        :rotulos-pontos="pronto.curva.map(p => p.date)"
        :posicoes="pronto.curva.map(p => p.timestamp)"
        legenda-principal="Saldo simulado"
      />
      <div v-else-if="pronto">
        <p class="cas__nota">{{ porAtivo.length > 1 ? 'Datas diferentes no histórico. Veja o saldo por ativo.' : 'Apenas um pregão disponível.' }}</p>
        <CalcBarras :itens="porAtivo" />
      </div>
      <div v-else-if="calculo.estado === 'lendo'" class="cas__linhas-caixa" aria-hidden="true"><div class="cas__linhas"><i v-for="i in 3" :key="i" /></div></div>
      <p v-else-if="calculo.estado === 'sem-dados'" class="cas__nota">Você também pode trocar o ativo na frase acima. Os valores e o período serão mantidos.</p>
    </template>

    <template #depois>
      <CalcEse :itens="ese" aviso="Histórico real da B3. Rentabilidade passada não garante rentabilidade futura.">
        <!-- quanto a carteira recebeu por mês: com a conta pronta, os números; no HTML do
             servidor (lendo), o título e a frase sem número; em revisão ou sem dado, nada -->
        <section v-if="porMes || calculo.estado === 'lendo'" class="cas__mes" aria-labelledby="cas-mes-titulo">
          <h2 id="cas-mes-titulo" class="cas__mes-titulo">Quanto essas ações pagaram por mês</h2>
          <p class="cas__mes-apoio">{{ porMesTabela?.apoio ?? PORMES_ESPERA }}</p>
          <CalcTableCard
            v-if="porMesTabela"
            class="cas__mes-tabela" alinhar-numeros cards-mobile :accent-col="2"
            :columns="['Período', 'Proventos recebidos', 'Média por mês']"
            :rows="porMesTabela.linhas"
            note="Soma dos proventos pagos às ações da conta, pela data de pagamento. É a média do passado, não uma previsão."
          />
          <div v-else class="cas__mes-tabela" aria-hidden="true">
            <NuSkeleton width="100%" height="44px" radius="tile" />
            <NuSkeleton class="cas__esq-linha" width="100%" height="44px" radius="tile" />
          </div>
        </section>
        <!-- ativo por ativo: composição e proventos (com mais de um, o resultado de cada um) -->
        <div v-if="pronto" class="cas__detalhes">
          <CalcAcoesAssetResult
            v-for="result in pronto.validos"
            :key="result.ticker"
            :result="result"
            :reinvest="reinvestDividends"
            :sem-proventos="pronto.semProventos.includes(result.ticker)"
            :resumido="pronto.validos.length === 1"
            branco
          />
        </div>
      </CalcEse>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="acoes" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.cas__aviso, .cas__erro-texto, .cas__lendo-legenda { margin: 0; color: #f3f6ff; font-size: 18px; line-height: 1.4; }
.cas__nota, .cas__lendo-texto { color: #c8d6f8; font-size: 15px; line-height: 1.5; margin: 0 0 12px; }
.cas__lendo-texto { margin: 12px 0 0; }
.cas__esq-numero, .cas__esq-selo, .cas__esq-linha { margin-top: 10px; }
.cas__lendo > :not(p), .cas__linhas i { background: #c4d6ff22; }
.cas__linhas { display: grid; gap: 26px; }
/* #40: com o resultado ao lado do gráfico, o esqueleto tem a altura da curva (CalcCurva: eixo com
   32 + 11 px de margem e clamp(110px,27cqi,175px), mais a legenda), na largura do mesmo lugar */
.cas__linhas-caixa { container-type: inline-size; }
@media (min-width: 841px) {
  .cas__linhas { height: calc(80px + clamp(110px, 27cqi, 175px)); align-content: center; }
}
.cas__reserva { display: block; width: 44px; height: 44px; }
.cas__reserva--linha { width: 1px; }
.cas__linhas i { height: 10px; border-radius: 6px; }
.cas__linhas i:nth-child(2) { width: 75%; }
.cas__linhas i:nth-child(3) { width: 85%; }
.cas__erro-texto + .cas__erro-texto { margin-top: 10px; }
.cas__de-novo {
  margin-top: 12px; min-height: 44px; padding: 0 15px; border-radius: 9px; border: 1px solid #dde6ff26;
  background: #e6ecff19; color: #fff; font: 550 15px var(--nu-font); cursor: pointer;
}
.cas__de-novo:hover { background: #e6ecff2b; }
.cas__de-novo:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
/* #40: quem sai (o esqueleto) não ocupa lugar no quadro em que o resultado entra: sem isso os dois
   ficam juntos um quadro e o que vem abaixo desce e sobe (dois pulos de layout) */
.cas-chega-leave-active { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .cas-chega-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
  .cas-chega-enter-from { opacity: .65; }
}

.cas__mes { margin-top: 24px; }
.cas__mes-titulo { margin: 0; color: var(--nu-ink); font: 300 clamp(26px, 2.5vw, 36px)/1.08 var(--nu-hn-serifa); letter-spacing: -.025em; }
.cas__mes-apoio { margin: 6px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cas__mes-tabela.ctc { margin-top: 14px; padding: 0; background: transparent; border-radius: 0; }
.cas__mes-tabela :deep(.ctc__card) { border-top: 1px solid var(--nu-line-2); border-radius: 0; background: transparent; padding: 12px 0 0; }
.cas__mes-tabela :deep(.ctc__card-kicker) { display: none; }
.cas__mes-tabela :deep(.ctc__card-item dt) { text-transform: none; letter-spacing: normal; font-size: 14px; }
.cas__mes-tabela :deep(.ctc__card-item dd) { overflow-wrap: anywhere; font-size: 16px; }
.cas__detalhes :deep(.car:only-child) { border-radius: 0; border-top: 1px solid var(--nu-line-2); padding: 20px 0 0; box-shadow: none; background: transparent; }
.cas__detalhes :deep(.car:only-child .car__sub) { margin-top: 18px; }
.cas__detalhes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 16px; max-width: 1180px; margin: clamp(28px, 3.4vw, 40px) auto 0; }
</style>
