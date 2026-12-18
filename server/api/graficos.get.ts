/**
 * GET /api/graficos — as séries da página. Dado público, cache de um dia.
 * A rota não grava cookie e não embute script de terceiro.
 */
import { carregarGraficos } from '../utils/graficos-dados'
import { CACHE_GRAFICOS_SEM_FONTE_EXTERNA } from '../../app/utils/graficos'

export default defineEventHandler(async (event) => {
  const r = await carregarGraficos()
  // falta só de fonte externa: borda curta (revisão final, M2); falta da própria API: no-store
  setHeader(event, 'cache-control', !r.parcial
    ? 'public, max-age=0, s-maxage=86400'
    : r.soFonteExterna ? CACHE_GRAFICOS_SEM_FONTE_EXTERNA : 'no-store')
  return r
})
