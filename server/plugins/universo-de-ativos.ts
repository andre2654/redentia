/**
 * Expõe ao SSR da página do ativo a consulta ao universo conhecido
 * (server/utils/universo-de-ativos.ts), sem importar a semente do sitemap no
 * bundle do app. O useAcao lê `event.context.tickerNoUniverso` pelo useRequestEvent().
 */
import { tickerNoUniverso } from '../utils/universo-de-ativos'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    event.context.tickerNoUniverso = tickerNoUniverso
  })
})
