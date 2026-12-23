/**
 * Cache-Control da página do dia (/hoje e /api/hoje): público, até 5 minutos
 * somando o `stale`, e nunca além da meia-noite de São Paulo. Depois dela
 * "hoje" é outro dia, e a borda não pode entregar o de ontem. Os 20 segundos
 * de folga são o tempo de montar a resposta, que a borda só conta depois.
 *
 * Num arquivo só dele porque o middleware de cache roda em todo pedido e não
 * deve carregar a agenda de proventos junto.
 */
import { agoraEmSP } from '../../app/utils/pregao.ts'

const BORDA = 120
const RESERVA = 180
const FOLGA = 20

export function cacheDaPaginaDoDia(agora = new Date()): string {
  const meiaNoite = Date.parse(`${agoraEmSP(agora).iso}T00:00:00-03:00`) + 86_400_000
  const resta = Math.floor((meiaNoite - agora.getTime()) / 1000) - FOLGA
  if (resta <= 0) return 'private, no-store'
  const borda = Math.min(BORDA, resta)
  return `public, max-age=0, s-maxage=${borda}, stale-while-revalidate=${Math.min(RESERVA, resta - borda)}`
}
