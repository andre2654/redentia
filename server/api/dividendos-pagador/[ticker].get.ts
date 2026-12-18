/**
 * GET /api/dividendos-pagador/{TICKER} → { pagador: boolean }
 * true quando GET /dividends/tickers lista o ticker (régua do sitemap de
 * /dividendos). Usado pelo /asset para o link interno. Falha → false.
 */
export default defineEventHandler(async (event) => {
  const ticker = String(getRouterParam(event, 'ticker') ?? '').trim().toUpperCase()
  const lista = await fetchDividendPayers().catch(() => null)
  // falha não é "não pagador" guardado 1 h na borda (revisão da leva 2b, A3)
  setHeader(event, 'cache-control', lista ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' : 'no-store')
  return { pagador: !!lista?.includes(ticker) }
})
