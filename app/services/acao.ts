/**
 * Serviço do domínio ação (PR2 /asset/[ticker]) — fetchers tipados, finos.
 * Diferença pro market.ts (PR1): esta página é SSR-first (SEO), então os
 * fetchers recebem `base` — no server o composable passa a URL direta do
 * Laravel (runtimeConfig.backendDirectBase, sem loopback no próprio Nitro);
 * no client passa o proxy same-origin '/api/backend'. O serviço NÃO engole
 * erro — degradação por seção é responsabilidade do useAcao.
 */
import type {
  AcaoRange,
  ConsensusApi,
  CryptoDetailApi,
  CryptoPricePointApi,
  PriceMode,
  DividendApi,
  EditorialApi,
  EtfXrayApi,
  FundamentalsOverviewApi,
  PricePointApi,
  ScoreRowApi,
  SupplyChainApi,
  ThesisDetailApi,
  TickerProfileApi,
} from '~/types/acao'
import type { NewsApi, ThesisCardApi } from '~/types/market'
import type { TickerMetaEnvelope } from '~/utils/delisted'

const json = { headers: { Accept: 'application/json' }, timeout: 8000, retry: 0 }

/**
 * GET /tickers/{t} — perfil + cotação (404 quando o ticker não existe).
 *
 * Único endpoint por ticker que NÃO responde 410 pra papel deslistado (o MCP
 * depende dele): ele segue 200 e anexa o envelope de metadados irmão de `data`
 * com `delisted: true`. Ver app/utils/delisted.ts pro contrato e pro gotcha da
 * chave (`meta` ao vivo, `_meta` no contrato escrito).
 */
export function acaoFetchProfile(base: string, ticker: string) {
  return $fetch<{ data: TickerProfileApi } & TickerMetaEnvelope>(`${base}/tickers/${ticker}`, json)
}

/** GET /tickers/{t}/prices?mode= — série histórica (`mode` é OBRIGATÓRIO). */
export function acaoFetchPrices(base: string, ticker: string, mode: AcaoRange) {
  return $fetch<{ data: PricePointApi[] }>(`${base}/tickers/${ticker}/prices?mode=${mode}`, json)
}

/**
 * GET /indices/IBOV/prices?mode= — comparativo do chart.
 * GOTCHA runtime: o símbolo documentado `^BVSP` devolve `{data:[]}` desde a
 * migração do indices-scraper (2026-07-04); o que funciona é `IBOV`.
 */
export function acaoFetchIbovPrices(base: string, mode: PriceMode) {
  return $fetch<{ data: PricePointApi[] }>(`${base}/indices/IBOV/prices?mode=${mode}`, json)
}

/** GET /fundamentals/{t}/overview — consolidado (key-stats + scrape_extras). */
export function acaoFetchOverview(base: string, ticker: string) {
  return $fetch<{ data: FundamentalsOverviewApi }>(`${base}/fundamentals/${ticker}/overview`, json)
}

/**
 * GET /etfs/{t}/xray — raio-X de ETF (carteira CVM + taxas + correlação).
 * Flat, sem wrapper `data`. 404 = não-ETF ou carteira não ingerida — o
 * useAcao trata como null e a seção some (padrão do editorial).
 */
export function acaoFetchEtfXray(base: string, ticker: string) {
  return $fetch<EtfXrayApi>(`${base}/etfs/${ticker}/xray`, json)
}

/** GET /rankings/redentia-score — posição na edição ou lista com até 100 linhas na API anterior. */
export function acaoFetchScoreRanking(base: string, ticker?: string) {
  return $fetch<{ data: ScoreRowApi[]; meta?: { position: number | null; total: number } }>(
    `${base}/rankings/redentia-score`, { ...json, query: { limit: 100, posicao: ticker } },
  )
}

/** GET /consensus/{t} — 200 com coverage:'none' quando não coberto (e 204 doc). */
export function acaoFetchConsensus(base: string, ticker: string) {
  return $fetch<ConsensusApi | null>(`${base}/consensus/${ticker}`, json)
}

/** GET /dividends/{t} — histórico completo de proventos. */
export function acaoFetchDividends(base: string, ticker: string) {
  return $fetch<{ data: DividendApi[] }>(`${base}/dividends/${ticker}`, json)
}

/**
 * GET /assets/{t}/editorial — leitura editorial (404 = não gerado).
 * GOTCHA runtime: responde FLAT (sem wrapper `data`), ticker em lowercase.
 */
export function acaoFetchEditorial(base: string, ticker: string) {
  return $fetch<EditorialApi>(`${base}/assets/${ticker}/editorial`, json)
}

/**
 * GET /theses — cards (tickers visíveis; composição completa só no detail).
 *
 * IGNORA `base` de propósito e vai no /api/theses (espelho CACHEADO no Nitro).
 * O upstream leva 3,0-3,2s e esta chamada mora no Promise.allSettled de TODA
 * página de ativo, então sozinha definia o piso de ~3,3s das 460 URLs de
 * /asset/*. No SSR o Nitro resolve a rota internamente, sem roundtrip.
 * Ver server/utils/theses-feed.ts pra medição e pro motivo.
 */
export function acaoFetchTheses(_base: string) {
  return $fetch<{ data: ThesisCardApi[] }>('/api/theses', json)
}

/**
 * GET /api/setor/{ptSlug}/pares?ticker= — as maiores ações do setor, sem a
 * própria empresa, já com o nome limpo. Rota do Nitro com o setor cacheado
 * (server/api/setor/[slug]/pares.get.ts); como o acaoFetchTheses, não usa `base`.
 */
export function acaoFetchPares(ptSlug: string, ticker: string) {
  return $fetch<{
    data: { ticker: string; nome: string }[]
    media?: {
      variacao: number
      papeis: number | null
      /** variação deste papel na mesma resposta da média; null = fora da lista */
      variacaoAtivo: number | null
      /** price_date dessa leitura, 'YYYY-MM-DD' */
      data: string | null
    } | null
  }>(`/api/setor/${ptSlug}/pares`, { ...json, query: { ticker } })
}

/**
 * GET /assets/{t}/supply-chain — de quem a empresa compra e para quem vende,
 * entre listadas, com valor e provas. Flat (sem wrapper `data`); listas vazias
 * quando nada foi verificado; 404 quando o papel não é de empresa.
 */
export function acaoFetchSupplyChain(base: string, ticker: string) {
  return $fetch<SupplyChainApi>(`${base}/assets/${ticker}/supply-chain`, json)
}

/** GET /theses/{slug} — detail com companies[] (papel do ativo por empresa). */
export function acaoFetchThesisDetail(base: string, slug: string) {
  return $fetch<{ data: ThesisDetailApi }>(`${base}/theses/${slug}`, json)
}

/**
 * GET /news/ticker/{symbol} — notícias do ticker. Aceita a forma de ticker da
 * B3, inclusive com dígito no meio (B3SA3, M1TA34), desde o redentia-api#28
 * (no ar em 14/11/2026). O que não tem essa forma vai pelo filtro `/news?ticker=`.
 */
export function acaoFetchNewsByTicker(base: string, ticker: string) {
  return $fetch<{ data: NewsApi[] }>(`${base}/news/ticker/${ticker}`, json)
}

/** GET /news?ticker= — fallback pra símbolos fora da forma de ticker da B3 (o endpoint acima). */
export function acaoFetchNewsFiltered(base: string, ticker: string, limit = 8) {
  return $fetch<{ data: NewsApi[] }>(`${base}/news?ticker=${ticker}&limit=${limit}`, json)
}

/** GET /crypto/{idOrSymbol} — detail da moeda (404 quando não existe). */
export function acaoFetchCrypto(base: string, symbol: string) {
  return $fetch<{ data: CryptoDetailApi }>(`${base}/crypto/${symbol}`, json)
}

/**
 * GET /crypto/{idOrSymbol}/prices?range= — série DIÁRIA em BRL.
 * Ranges reais (verificados 2026-07-13): `30d`, `6m`, `5y`, `full`; qualquer
 * outro valor (inclusive vazio) cai no default de 12 meses.
 */
export function acaoFetchCryptoPrices(base: string, symbol: string, range: string) {
  return $fetch<{ data: CryptoPricePointApi[] }>(`${base}/crypto/${symbol}/prices?range=${range}`, json)
}
