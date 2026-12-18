/**
 * GET /api/teses-painel — a convicção dia a dia de cada tese
 * (server/utils/teses-painel.ts). Enriquece os cartões da /teses depois do
 * mount; falhou, os desenhos somem e a grade fica com a lista de /theses.
 */
export default defineEventHandler(async (event) => {
  try {
    const painel = await fetchTesesPainel()
    // painel com tese que falhou não vai para a borda (revisão da leva 2b, A5)
    setHeader(event, 'cache-control', painel.parcial ? 'no-store' : 'public, max-age=0, s-maxage=300, stale-while-revalidate=900')
    return painel
  }
  catch {
    setHeader(event, 'cache-control', 'no-store')
    return { teses: {} }
  }
})
