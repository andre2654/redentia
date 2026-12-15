/**
 * GET /api/ipca/serie — a variação mensal do IPCA desde julho de 1994 (SGS 433).
 * Sempre responde: sem o Banco Central, devolve a série guardada no código e
 * diz isso em `fonte`.
 */
import { carregarSerieIpca } from '../../utils/ipca-serie'

export default defineEventHandler(async (event) => {
  const serie = await carregarSerieIpca()
  setHeader(event, 'cache-control', serie.fonte === 'bcb'
    ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
    : 'public, max-age=0, s-maxage=600')
  return serie
})
