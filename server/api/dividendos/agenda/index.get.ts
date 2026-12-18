/**
 * GET /api/dividendos/agenda — meses com lista inteira de pagamentos.
 * Dado público. A página /dividendos/agenda consome isto no SSR.
 */
import { hubDeAgenda } from '../../../../app/utils/agendaDividendos.ts'
import { carregarFontesAgenda } from '../../../utils/agenda-dividendos.ts'

export default defineEventHandler(async (event) => {
  try {
    const fontes = await carregarFontesAgenda()
    const hub = hubDeAgenda(fontes)
    // leitura parcial ou indisponível não vai para a borda (revisão da leva 2b, A3)
    setHeader(event, 'cache-control', hub.parcial || hub.indisponivel
      ? 'no-store'
      : 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600')
    return hub
  } catch {
    setHeader(event, 'cache-control', 'no-store')
    return hubDeAgenda(null)
  }
})
