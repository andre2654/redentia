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

interface SectorRow { slug?: string; name?: string }

const HORA = 60 * 60 * 1000
let sectorsCache: { at: number; rows: SectorRow[] } | null = null
const peCache = new Map<string, { at: number; pe: number | null }>()

function statusOf(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

const json = { headers: { Accept: 'application/json' }, timeout: 3000, retry: 0 }

/** Média de P/L do setor, a mesma cadeia da calculadora. Cache de 1 h por nome. */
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
  } catch {
    return null // Não memorizar falha transitória como setor sem média.
  }
  peCache.set(sectorName, { at: Date.now(), pe })
  return pe
}

async function insumos(base: string, ticker: string, calculadora = false) {
  // Overview e proventos não dependem do perfil: começam junto com ele. As
  // regras abaixo (404, 410, 301, tipo, cotação) continuam decididas pelo
  // perfil antes de qualquer uso dessas respostas.
  const liquidar = <X>(p: Promise<X>): Promise<PromiseSettledResult<X>> => p.then(
    (value) => ({ status: 'fulfilled', value }) as PromiseFulfilledResult<X>,
    (reason) => ({ status: 'rejected', reason }) as PromiseRejectedResult,
  )
  const overviewP = liquidar(acaoFetchOverview(base, ticker))
  const dividendsP = liquidar(acaoFetchDividends(base, ticker))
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

// Mesma data-com, tratamento de amortizações/desdobramentos e precisão nas duas telas.
// A ferramenta editável admite também uma base parcial (ex. só patrimônio).
export async function baseDaCalculadora(base: string, ticker: string) {
  const i = await insumos(base, ticker, true)
  const dia = String(i.priceDate ?? '').slice(0, 10)
  return {
    nome: i.nomeBruto, price: i.preco, lpa: Math.max(0, i.lpa), vpa: i.vpa, dividend: i.dividendo, pl: i.sectorPL,
    estimado: i.dividendoFonte === 'dy', data: /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : null,
  }
}

async function loadPrecoTeto(base: string, ticker: string): Promise<PrecoTetoView> {
  const view = montarPrecoTeto(await insumos(base, ticker))
  if (!view) {
    throw createError({ statusCode: 404, statusMessage: `${ticker} não tem LPA nem dividendo para preço teto` })
  }
  return view
}

/**
 * A mesma carga da página por ticker, sem derrubar quem hospeda o bloco.
 * Guia e página educativa degradam: dado ausente vira null, não 503.
 */
export async function usePrecoTetoTickerOpcional(ticker: string) {
  const config = useRuntimeConfig()
  const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  const clientBase = '/api/backend'
  const { data } = await useAsyncData<PrecoTetoView | null>(
    `preco-teto-guia:${ticker}`,
    async () => {
      try {
        return await loadPrecoTeto(import.meta.server ? serverBase : clientBase, ticker)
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
  const { data, error } = await useAsyncData<PrecoTetoView>(
    `preco-teto:${ticker}`,
    () => loadPrecoTeto(import.meta.server ? serverBase : clientBase, ticker),
  )
  return { data, error }
}
