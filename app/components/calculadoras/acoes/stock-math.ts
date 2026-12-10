/**
 * Matemática do simulador de ações (/calculadora/acoes), também usada pelo
 * planejamento patrimonial (planning-math.ts).
 *
 * Desde 09/12/2026 a conta lê a série numa base só (PR3 do plano em
 * Claude outputs/seo-revisao-2026-12-08/9-plano-serie-base-unica.md):
 *  - GET /tickers/{t}/prices?mode=full&base=cru: o fechamento de fato de cada
 *    pregão, já levado à base de ações de hoje (desdobramento, grupamento e
 *    bonificação ajustados pelo backend; aqui NÃO se ajusta de novo). O `meta`
 *    traz `base`, `inicio` (primeiro pregão guardado) e os eventos.
 *  - GET /dividends/{t}?base=cru: o provento por ação na mesma base de ações.
 *
 * Antes a série era de retorno total até maio de 2026 (StatusInvest) e crua
 * depois, e a conta reinvestia os proventos por cima: o provento entrava duas
 * vezes (PETR4, R$ 10 mil + R$ 500/mês, 5 anos: R$ 451 mil no lugar de ~R$ 100
 * mil). Com o preço de fato, o provento entra uma vez só:
 *  - tem direito quem tinha a ação no fim da data-com (`ex_date` da API);
 *  - o dinheiro chega na data de pagamento; reinvestindo, compra ações pelo
 *    fechamento desse dia (sem pregão no dia, o do último pregão anterior);
 *  - sacando, o provento fica em dinheiro, fora do valor das ações.
 */

export interface StockChartPoint {
  date: string
  value: number
  timestamp: number
}

export interface StockDividendEvent {
  ticker: string
  payment_date: string
  rate: number
  label: string
  totalReceived: number
  sharesAtTime: number
}

export interface StockSimulation {
  ticker: string
  totalInvested: number
  /** Valor das ações no último pregão. Sacando, os proventos ficam fora (em `totalDividends`). */
  finalValue: number
  returnPercentage: number
  /** Proventos recebidos no período: reinvestidos ou em dinheiro, conforme `reinvested`. */
  totalDividends: number
  reinvested: boolean
  totalShares: number
  averagePrice: number
  chartData: StockChartPoint[]
  periodYears: number
  dividendsHistory: StockDividendEvent[]
  /** Primeiro pregão que a conta usou (AAAA-MM-DD). */
  inicio: string
  /** Último pregão que a conta usou (AAAA-MM-DD). */
  fim: string
  /** Começo pedido: o último pregão menos `periodYears` anos (AAAA-MM-DD). Quando
   *  o histórico do ativo começa depois disso, `inicio` vem depois de `inicioPedido`. */
  inicioPedido: string
  /** Desde quando há histórico do ativo: o `meta.inicio` da API, ou o primeiro ponto da série. */
  historicoDesde: string
  /** O papel teve desdobramento, grupamento ou bonificação grande entre o começo da conta e
   *  DADO_CRU_DESDE: o preço dessa parte da série está errado e o número não deve aparecer. */
  emRevisao: boolean
  /** Data-com do último evento que trava a conta (AAAA-MM-DD), ou null. */
  revisaoDesde: string | null
}

/** O que a conta usa do `meta` do /prices. Sem `meta` (resposta antiga), tudo null. */
export interface SerieMeta {
  /** 'cru' quando o backend atendeu o `base=cru`; null na resposta antiga (série mista). */
  base: string | null
  /** Primeiro pregão guardado do papel (AAAA-MM-DD). */
  inicio: string | null
  /** Desdobramentos, grupamentos e bonificações (`meta.eventos`). */
  eventos: EventoDaSerie[]
}

export interface ProventoLimpo {
  /** data de pagamento (AAAA-MM-DD) */
  date: string
  /** data-com (AAAA-MM-DD); null quando a API não manda */
  dataCom: string | null
  value: number | string
  type: string | undefined
  /** pagamento ainda não confirmado: fica fora da conta */
  pendente: boolean
}

/**
 * Até onde a série base=cru foi conferida contra o fechamento oficial da B3
 * (diagnóstico de 08/12/2026 e plano 9: datas de 23/04/2021 a 04/12/2026).
 * Antes disso há erro conhecido no backend (ITUB4: salto de 20,68 para 30,62 na
 * bonificação de 11/2018, e proventos antigos fora da base de hoje), então a
 * conta ignora preços e proventos anteriores. O início efetivo é o maior entre
 * o `meta.inicio` do papel e esta data. Sai quando o backend for conferido para trás.
 */
export const INICIO_CONFERIDO = '2021-04-23'

/**
 * Desde quando o `market_prices` é de fato o fechamento cru (investigação do
 * backend, 09/12/2026). Antes de 08/05/2026 as linhas vieram de lotes JÁ
 * ajustados por desdobramento e bonificação (Yahoo até 17/10/2025; outro lote de
 * 03/11/2025 a 07/05/2026), e a rota base=cru divide de novo pelos eventos de
 * `meta.eventos`: papel com evento entre o começo da conta e esta data sai com o
 * preço antigo dividido duas vezes (BBAS3 ×2 em 15/04/2024: R$ 14,12 vira
 * R$ 27,91 no dia seguinte). Sai quando o `market_prices` for regravado pelo
 * COTAHIST da B3.
 */
export const DADO_CRU_DESDE = '2026-05-08'

/**
 * Quanto o produto dos fatores dos eventos não conferidos pode se afastar de 1
 * sem travar a conta. 4% deixa passar bonificação pequena, como a de 3% da
 * ITUB4 em 23/12/2025: o erro conhecido é o preço antes dela 3% baixo (compra
 * ~3% mais ações que o real; no cenário de 2 anos, o resultado sai uns 2% a
 * 3% alto). MGLU3 ×1,05 e todo desdobramento ou grupamento travam.
 */
export const TOLERANCIA_EVENTO = 0.04

export interface EventoDaSerie {
  /** data-com do evento (AAAA-MM-DD) */
  data_com: string
  /** multiplicador de ações (2 = desdobramento 1:2; 0,1 = grupamento 10:1; 1,03 = bonificação de 3%) */
  fator: number
}

/**
 * Os eventos com data-com em [início da conta, DADO_CRU_DESDE): é neles que a
 * série base=cru está dividida duas vezes. Devolve os eventos, o produto dos
 * fatores, se a conta trava (produto, ou um evento sozinho, longe de 1 mais
 * que TOLERANCIA_EVENTO) e a data do último evento da janela.
 */
export function eventosNaoConferidos(eventos: EventoDaSerie[] | null | undefined, inicio: string) {
  const naJanela = (eventos ?? []).filter((e) => e.data_com >= inicio && e.data_com < DADO_CRU_DESDE && Number.isFinite(e.fator) && e.fator > 0)
    .sort((a, b) => (a.data_com < b.data_com ? -1 : a.data_com > b.data_com ? 1 : 0))
  const produto = naJanela.reduce((acc, e) => acc * e.fator, 1)
  const longe = (f: number) => Math.abs(f - 1) > TOLERANCIA_EVENTO
  const trava = longe(produto) || naJanela.some((e) => longe(e.fator))
  return { eventos: naJanela, produto, trava, ultimo: naJanela.length ? naJanela[naJanela.length - 1]!.data_com : null }
}

/* eslint-disable @typescript-eslint/no-explicit-any */

const ISO = /^\d{4}-\d{2}-\d{2}/
const dia = (v: unknown): string | null => {
  if (typeof v !== 'string') return null
  const m = v.match(ISO)
  return m ? m[0] : null
}

function acharLista(data: any, chaves: string[]): any[] | null {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    for (const k of chaves) if (Array.isArray(data[k])) return data[k]
  }
  return null
}

/** Acha o array de preços e normaliza date/close. */
export function cleanChart(data: any): { date: any; close: any }[] {
  const arr = acharLista(data, ['data', 'prices', 'results', 'history'])
  if (!arr) return []
  return arr
    .map((p: any) => ({
      date: p.date || p.created_at || p.time || p.price_at,
      close: p.close ?? p.price ?? p.value ?? p.amount ?? p.market_price,
    }))
    .filter((p) => p.close !== undefined && p.close !== null)
}

/** O `meta` do /prices?base=cru. Resposta sem `meta` (ou sem base) → nulls. */
export function metaDaSerie(data: any): SerieMeta {
  const m = data && typeof data === 'object' && !Array.isArray(data) ? data.meta : null
  if (!m || typeof m !== 'object') return { base: null, inicio: null, eventos: [] }
  const eventos = (Array.isArray(m.eventos) ? m.eventos : [])
    .map((e: any) => ({ data_com: dia(e?.data_com) ?? '', fator: Number(e?.fator) }))
    .filter((e: EventoDaSerie) => e.data_com && Number.isFinite(e.fator) && e.fator > 0)
  return { base: typeof m.base === 'string' ? m.base : null, inicio: dia(m.inicio), eventos }
}

/** Normaliza os proventos do /dividends/{t} (data de pagamento, data-com, valor, tipo). */
export function cleanDividends(data: any): ProventoLimpo[] {
  const arr = acharLista(data, ['data', 'dividends', 'results'])
  if (!arr) return []
  return arr
    .map((d: any) => ({
      date: d.payment_date || d.date || d.approved_date || d.last_date_prior,
      dataCom: dia(d.ex_date ?? d.last_date_prior ?? d.data_com),
      value: d.value || d.amount || d.rate || d.value_cash,
      // a API devolve a chave com um espaço no fim, "label " (medido em 08/12/2026)
      type: d.type_description || d.type || d.label || d['label '],
      pendente: d.payment_pending === true || d.payment_pending === 1 || d.payment_pending === '1',
    }))
    .filter((d) => d.value !== undefined && d.value !== null)
    .reverse()
}

/** 'AAAA-MM-DD' menos N anos, no calendário (29/02 vira 28/02 se preciso). */
function menosAnos(iso: string, anos: number): string {
  const [a, m, d] = iso.split('-').map(Number) as [number, number, number]
  const ano = a - anos
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  return `${ano}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`
}
/** número do mês corrido (ano×12 + mês), sem fuso: '2021-12-01' é dezembro em qualquer lugar */
const mesCorrido = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1
/** 'AAAA-MM-DD' → 'DD/MM/AA', sem passar por Date (fuso) */
const curta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`
const quando = (iso: string) => Date.parse(`${iso}T12:00:00Z`)

/**
 * A conta: compra com o valor inicial no primeiro pregão do período e com o
 * aporte no primeiro pregão de cada mês (mês sem pregão na série, por buraco,
 * tem o aporte feito no primeiro pregão seguinte). Os proventos entram uma vez
 * só (regras no topo do arquivo). Recebe o que cleanChart e cleanDividends
 * devolvem; null quando faltam dados.
 *
 * `opcoes.historicoDesde`: o `meta.inicio` do /prices (sem ele, vale o
 * primeiro ponto da série). `opcoes.eventos`: o `meta.eventos`, para a trava
 * de DADO_CRU_DESDE (ver eventosNaoConferidos).
 */
export function simulateStock(
  ticker: string,
  priceHistory: { date: any; close: any }[],
  dividendsRaw: { date: any; value: any; type: any; dataCom?: string | null; pendente?: boolean }[],
  initialInvestmentInput: number,
  monthlyInvestmentInput: number,
  periodYears: number,
  reinvestDividends: boolean,
  opcoes: { historicoDesde?: string | null; eventos?: EventoDaSerie[] | null } = {},
): StockSimulation | null {
  try {
    if (!priceHistory || priceHistory.length === 0) return null

    let initialInvestment = Number(initialInvestmentInput)
    let monthlyInvestment = Number(monthlyInvestmentInput)
    if (!Number.isFinite(initialInvestment) || initialInvestment < 0) initialInvestment = 0
    if (!Number.isFinite(monthlyInvestment) || monthlyInvestment < 0) monthlyInvestment = 0
    // sem nenhum valor, a conta usa R$ 1.000 no começo (comportamento antigo)
    if (initialInvestment === 0 && monthlyInvestment === 0) initialInvestment = 1000

    // preços: um por dia, positivos, em ordem
    const porDia = new Map<string, number>()
    for (const p of priceHistory) {
      const d = dia(p?.date)
      const v = Number(p?.close)
      if (d && d >= INICIO_CONFERIDO && Number.isFinite(v) && v > 0) porDia.set(d, v)
    }
    const precos = [...porDia].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    if (!precos.length) return null

    const fim = precos[precos.length - 1]![0]
    const inicioPedido = menosAnos(fim, Math.max(0, Number(periodYears) || 0))
    const usados = precos.filter(([d]) => d >= inicioPedido)
    if (!usados.length) return null
    const inicio = usados[0]![0]
    // o maior entre o meta.inicio, INICIO_CONFERIDO e o primeiro ponto (a série já vem cortada nele)
    const metaInicio = dia(opcoes.historicoDesde)
    const historicoDesde = metaInicio && metaInicio > precos[0]![0] ? metaInicio : precos[0]![0]
    const revisao = eventosNaoConferidos(opcoes.eventos, inicio)
    // proventos com data-com antes de INICIO_CONFERIDO ficam fora (abaixo, data-com >= inicio >= INICIO_CONFERIDO)

    // proventos com direito no período (data-com no período) e pagos até o último pregão
    const proventos = dividendsRaw
      .map((d) => {
        const pagamento = dia(d.date)
        const dataCom = dia(d.dataCom)
        return {
          pagamento,
          // sem data-com (ou com uma depois do pagamento, dado torto), vale a data de pagamento
          dataCom: dataCom && pagamento && dataCom <= pagamento ? dataCom : pagamento,
          rate: parseFloat(String(d.value)) || 0,
          label: String(d.type ?? '').trim() || 'Dividendo',
          pendente: d.pendente === true,
        }
      })
      .filter((d): d is typeof d & { pagamento: string; dataCom: string } =>
        !!d.pagamento && !!d.dataCom && !d.pendente && Number.isFinite(d.rate) && d.rate > 0 &&
        d.dataCom >= inicio && d.pagamento <= fim)
      .sort((a, b) => (a.pagamento < b.pagamento ? -1 : a.pagamento > b.pagamento ? 1 : 0))
    // quantas ações cada provento remunera: as do fim da data-com (ou do último pregão antes dela)
    const acoesNaDataCom = new Map<number, number>()

    let totalShares = 0
    let totalInvested = 0
    let totalDividends = 0
    const chartData: StockChartPoint[] = []
    const dividendsHistory: StockDividendEvent[] = []

    let mesDoUltimoAporte = mesCorrido(inicio)
    for (let i = 0; i < usados.length; i++) {
      const [hoje, preco] = usados[i]!
      const amanha = usados[i + 1]?.[0] ?? '9999-12-31'

      // 1. compras do dia: o valor inicial no primeiro pregão; o aporte no primeiro pregão do mês
      if (i === 0) {
        totalShares += initialInvestment / preco
        totalInvested += initialInvestment
      } else if (monthlyInvestment > 0 && mesCorrido(hoje) > mesDoUltimoAporte) {
        const meses = mesCorrido(hoje) - mesDoUltimoAporte
        totalShares += (monthlyInvestment * meses) / preco
        totalInvested += monthlyInvestment * meses
      }
      mesDoUltimoAporte = Math.max(mesDoUltimoAporte, mesCorrido(hoje))

      // 2. data-com entre hoje e o próximo pregão: vale a posição do fim de hoje
      proventos.forEach((p, k) => {
        if (p.dataCom >= hoje && p.dataCom < amanha) acoesNaDataCom.set(k, totalShares)
      })

      // 3. pagamentos entre hoje e o próximo pregão: entram pelo preço de hoje
      proventos.forEach((p, k) => {
        if (!(p.pagamento >= hoje && p.pagamento < amanha)) return
        const acoes = acoesNaDataCom.get(k) ?? 0
        if (acoes <= 0) return
        const recebido = acoes * p.rate
        totalDividends += recebido
        dividendsHistory.push({ ticker, payment_date: p.pagamento, rate: p.rate, label: p.label, totalReceived: recebido, sharesAtTime: acoes })
        if (reinvestDividends) totalShares += recebido / preco
      })

      // a curva: o primeiro pregão, um a cada 7 e o último
      if (i % 7 === 0 || i === usados.length - 1) {
        chartData.push({ date: curta(hoje), value: totalShares * preco, timestamp: quando(hoje) })
      }
    }

    const finalValue = totalShares * usados[usados.length - 1]![1]
    const returnPercentage = totalInvested > 0 ? ((finalValue - totalInvested) / totalInvested) * 100 : 0
    const averagePrice = totalShares > 0 ? totalInvested / totalShares : 0

    return {
      ticker,
      totalInvested,
      finalValue,
      returnPercentage,
      totalDividends,
      reinvested: reinvestDividends,
      totalShares,
      averagePrice,
      chartData,
      periodYears,
      dividendsHistory,
      inicio,
      fim,
      inicioPedido,
      historicoDesde,
      emRevisao: revisao.trava,
      revisaoDesde: revisao.trava ? revisao.ultimo : null,
    }
  } catch {
    return null
  }
}

// Quem pede mais anos do que o histórico do papel tem recebe a conta desde o
// primeiro pregão guardado: a frase diz isso, em vez de deixar "há 30 anos"
// valer pelo que existe. A data é a do histórico daquele papel: o maior entre o
// `meta.inicio` do /prices e INICIO_CONFERIDO (hoje, 23/04/2021 para os papéis
// antigos, porque o trecho anterior da série não foi conferido).
// Devolve a frase (com espaço na frente) ou '' quando a conta cobre o pedido.
export function avisoDeHistoricoCurto(validos: (Pick<StockSimulation, 'ticker' | 'inicio' | 'inicioPedido'> & { historicoDesde?: string })[]): string {
  const FOLGA_MS = 10 * 24 * 3600 * 1000 // feriado e fim de semana no começo pedido
  const comeco = (v: (typeof validos)[number]) => (v.historicoDesde && v.historicoDesde > v.inicio ? v.historicoDesde : v.inicio)
  const curtos = validos.filter((v) => Date.parse(comeco(v)) - Date.parse(v.inicioPedido) > FOLGA_MS)
  if (!curtos.length) return ''
  const porData = new Map<string, string[]>()
  for (const v of curtos) porData.set(comeco(v), [...(porData.get(comeco(v)) ?? []), v.ticker])
  const grupos = [...porData].map(([iso, tickers]) => ({
    nomes: tickers.length > 1 ? `${tickers.slice(0, -1).join(', ')} e ${tickers[tickers.length - 1]}` : tickers[0]!,
    data: iso.split('-').reverse().join('/'),
  }))
  if (grupos.length === 1) return ` O histórico de ${grupos[0]!.nomes} começa em ${grupos[0]!.data}, e a conta começa nesse dia.`
  return ` O histórico começa depois do período pedido: ${grupos.map((g) => `${g.nomes} em ${g.data}`).join('; ')}. A conta de cada um começa nesse dia.`
}

/** "A conta de X está em revisão: …" para cada papel travado (sem espaço na frente). */
export function avisoDeRevisao(sims: Pick<StockSimulation, 'ticker' | 'emRevisao' | 'revisaoDesde'>[]): string[] {
  return sims.filter((s) => s.emRevisao && s.revisaoDesde).map((s) =>
    `A conta de ${s.ticker} está em revisão: o papel teve desdobramento, grupamento ou bonificação em ${s.revisaoDesde!.split('-').reverse().join('/')} e o histórico antes dessa data está sendo corrigido. Um período que comece depois dessa data sai certo.`)
}

/**
 * O maior período em anos inteiros (o campo da frase) que começa depois da
 * data-com do evento, contando do último pregão. 0 quando nem 1 ano cabe.
 */
export function anosDepoisDoEvento(fim: string, evento: string): number {
  let n = 0
  while (n < 30 && menosAnos(fim, n + 1) > evento) n++
  return n
}

/** O que a carteira recebeu de proventos por mês, em média (fato do período, sem projeção). */
export interface ProventosPorMes {
  /** Proventos recebidos no período inteiro da conta (R$). */
  totalPeriodo: number
  /** Meses do período (fracionário: dias ÷ 30,44), no mínimo 1. */
  meses: number
  /** totalPeriodo ÷ meses. */
  mediaPeriodo: number
  /** Proventos com pagamento nos 12 meses até o último pregão; null quando o período não passa de um ano
   *  (aí as duas médias seriam a mesma conta, ou a de 12 meses contaria meses sem a carteira). */
  total12m: number | null
  /** total12m ÷ 12, ou null. */
  media12m: number | null
  /** Primeiro e último pregão da conta (AAAA-MM-DD), somando todos os papéis. */
  inicio: string
  fim: string
}

const DIAS_POR_MES = 365.2425 / 12

/**
 * A média mensal de proventos da simulação: no período e nos últimos 12 meses.
 * Lê só o `dividendsHistory` (o que cada papel recebeu, reinvestido ou não), o
 * `inicio` e o `fim` da própria conta. Com vários papéis, soma tudo e usa do
 * primeiro começo ao último fim. null sem nenhum papel.
 */
export function proventosPorMes(sims: Pick<StockSimulation, 'dividendsHistory' | 'inicio' | 'fim'>[]): ProventosPorMes | null {
  if (!sims.length) return null
  const inicio = sims.reduce((m, s) => (s.inicio < m ? s.inicio : m), sims[0]!.inicio)
  const fim = sims.reduce((m, s) => (s.fim > m ? s.fim : m), sims[0]!.fim)
  const dias = (quando(fim) - quando(inicio)) / 86_400_000
  const meses = Math.max(1, dias / DIAS_POR_MES)
  const pagamentos = sims.flatMap((s) => s.dividendsHistory)
  const totalPeriodo = pagamentos.reduce((acc, p) => acc + p.totalReceived, 0)
  // a janela de 12 meses só existe quando o período passa de um ano (folga de meio mês)
  const ha12 = menosAnos(fim, 1)
  const total12m = meses > 12.5 ? pagamentos.filter((p) => p.payment_date > ha12).reduce((acc, p) => acc + p.totalReceived, 0) : null
  return {
    totalPeriodo,
    meses,
    mediaPeriodo: totalPeriodo / meses,
    total12m,
    media12m: total12m === null ? null : total12m / 12,
    inicio,
    fim,
  }
}

/** Soma as curvas de vários ativos, ponto a ponto pela data. */
export function mergeChartData(results: StockSimulation[]): StockChartPoint[] {
  const dateMap = new Map<number, StockChartPoint>()
  results.forEach((res) => {
    res.chartData.forEach((point) => {
      const existing = dateMap.get(point.timestamp)
      if (existing) {
        existing.value += point.value
      } else {
        dateMap.set(point.timestamp, { ...point })
      }
    })
  })
  return Array.from(dateMap.values()).sort((a, b) => a.timestamp - b.timestamp)
}
