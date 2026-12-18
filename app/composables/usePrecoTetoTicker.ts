/**
 * SSR de /calculadora/preco-teto/{TICKER}.
 *
 * Mesma política do /asset e do /dividendos: 404 é veredito (não existe, ou
 * existe e não tem LPA nem dividendo), 410 é papel que saiu da B3, 301 é
 * código trocado, qualquer outra falha é 503. Um 404 por backend fora
 * tiraria papel vivo do índice.
 */
import type { ProventoRow } from '~/utils/proventos'
import { overviewDyOf, parseProventos } from '~/utils/proventos'
import {
  TIPOS_PRECO_TETO,
  dividendoParaBazin,
  lpaDeOverview,
  montarPrecoTeto,
  paginaPrecoTetoExiste,
  sectorPlEfetivo,
  vpaDeOverview,
  type PrecoTetoView,
} from '~/utils/preco-teto-pagina'
import {
  delistedAtOf,
  delistedAtOfError,
  delistedError,
  isDelistedEnvelope,
  renamedError,
  renamedTargetOf,
} from '~/utils/delisted'
import { acaoFetchDividends, acaoFetchOverview, acaoFetchProfile } from '~/services/acao'
import { criarMemoriaComTeto } from '~/utils/memoriaComTeto'
import { spISODate } from '~/utils/format'

interface SectorRow { slug?: string; name?: string }

const HORA = 60 * 60 * 1000
let sectorsCache: { at: number; rows: SectorRow[] } | null = null
const peCache = new Map<string, { at: number; pe: number | null }>()

function statusOf(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

const json = { headers: { Accept: 'application/json' }, timeout: 3000, retry: 0 }

/**
 * Média de P/L do setor, a mesma cadeia da calculadora. Cache de 1 h por nome.
 * null = o setor não tem média (veredito, memorizado). Falha de rede, timeout ou
 * 5xx REJEITA: setor indisponível não é setor sem média.
 */
async function mediaDoSetor(base: string, sectorName: string | null): Promise<number | null> {
  if (!sectorName) return null
  const hit = peCache.get(sectorName)
  if (hit && Date.now() - hit.at < HORA) return hit.pe
  let pe: number | null = null
  try {
    if (!sectorsCache || Date.now() - sectorsCache.at > HORA) {
      const resp = await $fetch<{ data?: SectorRow[] }>(`${base}/sectors`, json)
      sectorsCache = { at: Date.now(), rows: Array.isArray(resp?.data) ? resp.data : [] }
    }
    const target = sectorName.toLowerCase().trim()
    const slug = target.replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const found = sectorsCache.rows.find((s) => s.name?.toLowerCase() === target || s.slug === target || s.slug === slug)
    if (found?.slug) {
      const resp = await $fetch<{ aggregates?: { avg_trailing_pe?: number | null; pe_calculadora?: number | null }; data?: { trailing_pe?: number | null }[] }>(
        `${base}/sectors/${found.slug}/tickers?limit=200&resumo=1`,
        json,
      )
      const avg = Number(resp?.aggregates?.pe_calculadora ?? resp?.aggregates?.avg_trailing_pe)
      if (Number.isFinite(avg) && avg > 0) pe = avg
      else {
        const pes = (resp?.data ?? [])
          .map((t) => Number(t?.trailing_pe))
          .filter((n) => Number.isFinite(n) && n > 0 && n < 100)
        if (pes.length) pe = pes.reduce((a, b) => a + b, 0) / pes.length
      }
    }
  } catch (e) {
    // 404 é veredito (setor sem média). Rede, timeout e 5xx rejeitam e não são
    // memorizados: setor indisponível não é setor sem média.
    if (statusOf(e) !== 404) throw e
  }
  peCache.set(sectorName, { at: Date.now(), pe })
  return pe
}

/**
 * Insumos das páginas por ativo (exportado para teste).
 * `adiantar`: overview e proventos começam junto com o perfil. Só vale para
 * ticker do universo conhecido (semente do sitemap, como o /asset na leva 1):
 * código inventado com forma da B3 segue com 1 pedido (o perfil dá 404).
 */
export async function insumosPrecoTeto(base: string, ticker: string, calculadora = false, adiantar = true) {
  // As regras abaixo (404, 410, 301, tipo, cotação) continuam decididas pelo
  // perfil antes de qualquer uso dessas respostas.
  const liquidar = <X>(p: Promise<X>): Promise<PromiseSettledResult<X>> => p.then(
    (value) => ({ status: 'fulfilled', value }) as PromiseFulfilledResult<X>,
    (reason) => ({ status: 'rejected', reason }) as PromiseRejectedResult,
  )
  let overviewP = adiantar ? liquidar(acaoFetchOverview(base, ticker)) : null
  let dividendsP = adiantar ? liquidar(acaoFetchDividends(base, ticker)) : null
  let res: Awaited<ReturnType<typeof acaoFetchProfile>>
  try {
    res = await acaoFetchProfile(base, ticker)
  } catch (e) {
    const status = statusOf(e)
    if (status === 404) throw createError({ statusCode: 404, statusMessage: `Ativo ${ticker} não encontrado` })
    if (status === 410) throw delistedError(ticker, delistedAtOfError(e))
    throw createError({ statusCode: 503, statusMessage: 'Dados temporariamente indisponíveis' })
  }
  if (isDelistedEnvelope(res)) throw delistedError(ticker, delistedAtOf(res))
  const renamedTo = renamedTargetOf(res, ticker)
  if (renamedTo) throw renamedError(ticker, renamedTo)

  const profile = res.data
  if (!calculadora && !TIPOS_PRECO_TETO.has(profile.type)) {
    throw createError({ statusCode: 404, statusMessage: `Preço teto não se aplica a ${ticker}` })
  }
  const preco = Number(profile.market_price)
  if (!Number.isFinite(preco) || !(preco > 0)) {
    throw createError({ statusCode: 404, statusMessage: `${ticker} não tem cotação` })
  }

  overviewP ??= liquidar(acaoFetchOverview(base, ticker))
  dividendsP ??= liquidar(acaoFetchDividends(base, ticker))
  const [overviewR, dividendsR, setorR] = await Promise.all([
    overviewP,
    dividendsP,
    liquidar(mediaDoSetor(base, profile.sector)),
  ])
  if (overviewR.status === 'rejected' && statusOf(overviewR.reason) === 410) {
    throw delistedError(ticker, delistedAtOfError(overviewR.reason))
  }
  if (dividendsR.status === 'rejected' && statusOf(dividendsR.reason) === 410) {
    throw delistedError(ticker, delistedAtOfError(dividendsR.reason))
  }

  const overviewFalhou = overviewR.status === 'rejected' && statusOf(overviewR.reason) !== 404
  const overview = overviewR.status === 'fulfilled' ? overviewR.value?.data ?? null : null
  let rows: ProventoRow[] | null
  if (dividendsR.status === 'fulfilled') rows = parseProventos(dividendsR.value?.data)
  else if (statusOf(dividendsR.reason) === 404) rows = []
  else rows = null

  const lpa = lpaDeOverview(overview)
  const div = dividendoParaBazin({ overviewDy: overviewDyOf(overview), price: preco, rows })

  // Sem LPA e sem saber o dividendo: não dá para distinguir página fina de
  // backend fora. 503, nunca 404.
  if ((overviewFalhou || rows == null) && !paginaPrecoTetoExiste(lpa, div.valor)) {
    throw createError({ statusCode: 503, statusMessage: 'Dados temporariamente indisponíveis' })
  }
  if (!calculadora && !paginaPrecoTetoExiste(lpa, div.valor)) {
    throw createError({ statusCode: 404, statusMessage: `${ticker} não tem LPA nem dividendo para preço teto` })
  }

  const pe = sectorPlEfetivo(lpa, setorR.status === 'fulfilled' ? setorR.value : null)
  const dyOficial = overviewDyOf(overview)
  return {
    // A média do setor faltou por falha (não por veredito) e o método dependia dela.
    setorIndisponivel: setorR.status === 'rejected' && lpa > 0,
    ticker,
    nomeBruto: profile.name,
    fiiTradingName: overview?.scrape_extras?.fii?.trading_name ?? null,
    tipo: profile.type,
    preco,
    priceDate: profile.price_date,
    setorBruto: profile.sector,
    segmentoBruto: profile.industry_category,
    lpa,
    vpa: vpaDeOverview(overview),
    dividendo: div.valor,
    dividendoFonte: div.fonte,
    dyPct: div.dyPct,
    sectorPL: pe.valor,
    sectorPLFonte: pe.fonte,
    temPaginaDividendos: (rows != null && rows.length > 0) || dyOficial != null,
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100
const UM_ANO_MS = 365 * 24 * 60 * 60 * 1000

/* eslint-disable @typescript-eslint/no-explicit-any -- cópia literal da conta publicada */
/**
 * A conta da calculadora geral, igual à publicada (45a05af2, seedFromBackend +
 * fetchSectorPE da página): proventos PAGOS nos últimos 365 dias (data de
 * pagamento, não data-com), DY × cotação só sem provento, P/L do setor pela
 * média do setor achado por nome ou slug, entradas arredondadas a 2 casas.
 * As páginas por ativo seguem a própria conta (insumos/montarPrecoTeto).
 * `brutos` guarda os valores antes do arredondamento: a página publicada
 * expandia o teto dos controles com eles.
 */
export function montarBaseCalculadora(entrada: { overview: any; quote: any; dividends: any; sectorPE: number | null; agora: number }) {
  const { overview, quote, dividends, sectorPE, agora } = entrada
  const stats = overview?.data?.key_statistics ?? {}
  const valuation = overview?.data?.scrape_extras?.valuation ?? {}
  const px = Number(quote?.data?.market_price) || Number(valuation.price) || 0
  const eps = Number(stats.trailing_eps) || Number(valuation.earnings_per_share) || 0
  const bvps = Number(stats.book_value) || Number(valuation.book_value_per_share) || 0
  const dyPct = Number(stats.dividend_yield) || Number(valuation.dividend_yield) || 0
  let annualDividend = 0
  const divList = Array.isArray(dividends?.data) ? dividends.data : []
  for (const d of divList) {
    const pd = d?.payment_date ? new Date(d.payment_date).getTime() : NaN
    if (Number.isFinite(pd) && pd <= agora && agora - pd <= UM_ANO_MS) annualDividend += parseFloat(d?.rate) || 0
  }
  const porYield = !annualDividend && dyPct > 0 && px > 0
  if (porYield) annualDividend = (dyPct / 100) * px
  if (!(px > 0 && Number.isFinite(px))) return null
  const dia = String(quote?.data?.price_date ?? '').slice(0, 10)
  const pe = sectorPE != null && sectorPE > 0 ? sectorPE : 0
  return {
    nome: typeof quote?.data?.name === 'string' ? quote.data.name as string : '',
    price: round2(px),
    lpa: eps > 0 ? round2(eps) : 0,
    vpa: bvps > 0 ? round2(bvps) : 0,
    dividend: annualDividend > 0 ? round2(annualDividend) : 0,
    pl: pe > 0 ? round2(pe) : 0,
    estimado: porYield,
    data: Number(quote?.data?.market_price) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : null,
    brutos: { price: px, lpa: eps, vpa: bvps, dividend: annualDividend, pl: pe },
  }
}

let setoresDaCalculadora: { at: number; rows: SectorRow[] } | null = null
/** Lista de setores (1 h por processo). Não depende do ticker: o SSR pode pedi-la junto da cotação. */
async function setoresDaCalculadoraLidos(base: string, opcoes: Record<string, unknown>): Promise<SectorRow[]> {
  if (!setoresDaCalculadora || Date.now() - setoresDaCalculadora.at > HORA) {
    const resp = await $fetch<any>(`${base}/sectors`, opcoes)
    setoresDaCalculadora = { at: Date.now(), rows: Array.isArray(resp?.data) ? resp.data : Array.isArray(resp) ? resp : [] }
  }
  return setoresDaCalculadora.rows
}
/**
 * P/L do setor como a página publicada lia: nome ou slug exato, `avg_trailing_pe`,
 * senão média dos 0 < P/L < 100. Falha vira "sem média" na conta (como em A);
 * `falhou` só diz ao SSR que a base não está completa. `setores`: a lista já
 * pedida (SSR, junto da cotação); sem ela, pede agora (como a página publicada).
 */
async function mediaDoSetorDaCalculadora(base: string, sectorName: string, opcoes: Record<string, unknown>, setores?: Promise<SectorRow[]>): Promise<{ pe: number | null; falhou: boolean }> {
  try {
    const rows = await (setores ?? setoresDaCalculadoraLidos(base, opcoes))
    const target = sectorName.toLowerCase().trim()
    const found = rows.find((s) => s.name?.toLowerCase() === target || s.slug === target)
    if (!found) return { pe: null, falhou: false }
    const resp = await $fetch<any>(`${base}/sectors/${found.slug}/tickers?limit=200`, opcoes)
    const avg = Number(resp?.aggregates?.avg_trailing_pe)
    if (Number.isFinite(avg) && avg > 0) return { pe: avg, falhou: false }
    const list = Array.isArray(resp?.data) ? resp.data : []
    const pes = list.map((t: any) => Number(t?.trailing_pe)).filter((n: number) => Number.isFinite(n) && n > 0 && n < 100)
    return { pe: pes.length ? pes.reduce((a: number, b: number) => a + b, 0) / pes.length : null, falhou: false }
  } catch (e) { return { pe: null, falhou: statusOf(e) !== 404 } }
}

export type BaseDaCalculadora = NonNullable<ReturnType<typeof montarBaseCalculadora>>

/** Duas bases da calculadora geral mostram a mesma coisa (entradas, brutos, data, nome, estimado). */
export function mesmaBaseDaCalculadora(a: BaseDaCalculadora, b: BaseDaCalculadora): boolean {
  const chave = (x: BaseDaCalculadora) => JSON.stringify([x.price, x.lpa, x.vpa, x.dividend, x.pl, x.estimado, x.data, x.nome,
    x.brutos.price, x.brutos.lpa, x.brutos.vpa, x.brutos.dividend, x.brutos.pl])
  return chave(a) === chave(b)
}

/** Leitura da base com a marca de completude (toda leitura respondeu ou deu 404). */
async function lerBaseDaCalculadora(base: string, ticker: string, opcoes: Record<string, unknown>, setoresJunto = false) {
  let falhas = 0
  // SSR: a lista de setores não depende do ticker e vai na mesma onda da cotação
  // (2 ondas em vez de 3 com a lista fria). Erro aqui só conta se o setor for usado.
  const setores = setoresJunto ? setoresDaCalculadoraLidos(base, opcoes) : undefined
  setores?.catch(() => {})
  const ler = (url: string) => $fetch<any>(url, opcoes).catch((e: unknown) => {
    if (statusOf(e) !== 404) falhas++
    return null
  })
  const [overview, quote, dividends] = await Promise.all([
    ler(`${base}/fundamentals/${ticker}/overview`),
    ler(`${base}/tickers/${ticker}`),
    ler(`${base}/dividends/${ticker}`),
  ])
  const setor = quote?.data?.sector ? await mediaDoSetorDaCalculadora(base, String(quote.data.sector), opcoes, setores) : null
  if (setor?.falhou) falhas++
  return { base: montarBaseCalculadora({ overview, quote, dividends, sectorPE: setor?.pe ?? null, agora: Date.now() }), completa: falhas === 0 }
}

/**
 * A mesma leitura com a marca de completude: `completa` só quando cotação,
 * fundamentos, proventos e setor responderam (ou deram 404). A releitura da
 * abertura só troca o número do HTML por uma base completa (revisão da leva
 * 2b, A1).
 */
export async function baseDaCalculadoraComCompletude(base: string, ticker: string, opcoes: Record<string, unknown> = {}) {
  const { base: pronta, completa } = await lerBaseDaCalculadora(base, ticker, opcoes)
  return { base: pronta, completa: completa && pronta != null }
}

/** Base de mercado da calculadora geral (/calculadora/preco-teto), com a conta publicada. */
export async function baseDaCalculadora(base: string, ticker: string, opcoes: Record<string, unknown> = {}): Promise<BaseDaCalculadora> {
  const { base: pronta } = await lerBaseDaCalculadora(base, ticker, opcoes)
  if (!pronta) throw new Error('Sem cotação')
  return pronta
}

/**
 * SSR da abertura: a mesma base, memorizada por processo (chave ticker + dia de
 * São Paulo, 120 s, só base completa, sem SWR), com teto total de espera. Falha
 * fica 5 s para não martelar a API caída. Teto estourado ou falha = null: a
 * página sai no estado indisponível que já existe, sem cache compartilhado, e
 * o cliente completa (onMounted). `completa: false` também sai sem cache.
 */
const memoriaDaAbertura = criarMemoriaComTeto<Awaited<ReturnType<typeof lerBaseDaCalculadora>>>({
  maxAgeMs: 120_000,
  falhaMs: 5_000,
  valido: (l) => l.completa && l.base != null,
})
export async function baseDaAberturaNoServidor(base: string, ticker: string, tetoMs: number) {
  const l = await memoriaDaAbertura.esperar(
    ticker + ':' + spISODate(),
    () => lerBaseDaCalculadora(base, ticker, { timeout: Math.max(tetoMs, 3000), retry: 0 }, true),
    tetoMs,
  )
  return l?.base ? { mercado: l.base, completa: l.completa } : { mercado: null, completa: false }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

async function loadPrecoTeto(base: string, ticker: string, degradada?: () => void, adiantar = false): Promise<PrecoTetoView> {
  const { setorIndisponivel, ...i } = await insumosPrecoTeto(base, ticker, false, adiantar)
  const view = montarPrecoTeto(i)
  if (!view) {
    throw createError({ statusCode: 404, statusMessage: `${ticker} não tem LPA nem dividendo para preço teto` })
  }
  if (setorIndisponivel) degradada?.()
  return view
}

/**
 * Média do setor indisponível (timeout/erro): a página sai com um método a
 * menos, o mesmo conteúdo de hoje, mas sem cache compartilhado, para esse
 * número não ficar 15 min na borda. Mesmo cabeçalho da resposta degradada da
 * calculadora geral.
 */
/**
 * Universo conhecido, só no SSR (server/plugins/universo-de-ativos.ts), lido antes
 * de qualquer await. No navegador ninguém sabe: perfil primeiro, como em A.
 */
function tickerConhecidoNoSsr(ticker: string): boolean {
  return import.meta.server
    && (useRequestEvent()?.context.tickerNoUniverso as ((t: string) => boolean) | undefined)?.(ticker) === true
}

function semCacheSeDegradada() {
  // O cabeçalho é pego antes de qualquer await (contexto do Nuxt ainda presente).
  const cabecalho = import.meta.server ? useResponseHeader('cache-control') : null
  return { marcar: () => { if (cabecalho) cabecalho.value = 'private, no-store' } }
}

/**
 * A mesma carga da página por ticker, sem derrubar quem hospeda o bloco.
 * Guia e página educativa degradam: dado ausente vira null, não 503.
 */
export async function usePrecoTetoTickerOpcional(ticker: string) {
  const config = useRuntimeConfig()
  const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  const clientBase = '/api/backend'
  const sinal = semCacheSeDegradada()
  const conhecido = tickerConhecidoNoSsr(ticker)
  const { data } = await useAsyncData<PrecoTetoView | null>(
    `preco-teto-guia:${ticker}`,
    async () => {
      try {
        return await loadPrecoTeto(import.meta.server ? serverBase : clientBase, ticker, sinal.marcar, conhecido)
      } catch {
        return null
      }
    },
  )
  return data
}

export async function usePrecoTetoTicker(ticker: string) {
  const config = useRuntimeConfig()
  const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  const clientBase = '/api/backend'
  const sinal = semCacheSeDegradada()
  const conhecido = tickerConhecidoNoSsr(ticker)
  const { data, error } = await useAsyncData<PrecoTetoView>(
    `preco-teto:${ticker}`,
    () => loadPrecoTeto(import.meta.server ? serverBase : clientBase, ticker, sinal.marcar, conhecido),
  )
  return { data, error }
}
