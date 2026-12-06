/**
 * Serviço do domínio mercado (padrão Atlas: fetchers tipados, finos).
 * Tudo PÚBLICO via proxy same-origin /api/backend (Laravel) e /api/chat
 * (chat-service). O serviço NÃO engole erro — seed/fallback é responsabilidade
 * dos composables (useMercado.ts), seguindo o padrão do useMarketTicker.
 */
import type {
  BriefingApi,
  MarketSnapshotApi,
  MarketTodayApi,
  ThesisCardApi,
  TickerApi,
} from '~/types/market'

const base = '/api/backend'
const json = { headers: { Accept: 'application/json' } }

/**
 * GET /theses — cartões de tese ordenados pelo retorno real do backtest.
 *
 * Aponta pra /api/theses (espelho CACHEADO no Nitro), não pro proxy cru
 * /api/backend/theses: o upstream leva 3,0-3,2s e estava no caminho quente de
 * toda página de ativo. Ver server/utils/theses-feed.ts.
 */
export function marketFetchTheses() {
  return $fetch<{ data: ThesisCardApi[] }>('/api/theses', json)
}

/** GET /top-{stocks|reits|bdrs}?side=top|worst — movers do dia por classe. */
export function marketFetchMovers(kind: 'stocks' | 'reits' | 'bdrs', side: 'top' | 'worst') {
  return $fetch<{ data: TickerApi[] }>(`${base}/top-${kind}?side=${side}`, json)
}

/** GET /briefing/today — briefing editorial do loop atlas-daily-briefing. */
export function marketFetchBriefingToday() {
  return $fetch<{ data: BriefingApi | null }>(`${base}/briefing/today`, json)
}

/** GET /market/snapshot — IBOV/IFIX + macro (mesma fonte do NuMarketTicker). */
export function marketFetchSnapshot() {
  return $fetch<MarketSnapshotApi>(`${base}/market/snapshot?scope=ibov`, json)
}

/** GET /market/today — universo IBOV do dia (amplitude altas × quedas). */
export function marketFetchToday() {
  return $fetch<MarketTodayApi>(`${base}/market/today`, json)
}

/** GET /tickers/{ticker} — cotação Laravel, MESMA fonte das páginas de ativo.
 *  (o snapshot do chat-service ficava stale vs o scraper — decisão 2026-07-11) */
export function marketFetchQuote(ticker: string) {
  return $fetch<{ data: TickerApi }>(`${base}/tickers/${encodeURIComponent(ticker.toUpperCase())}`, json)
}
