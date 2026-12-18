/**
 * Google Tag Manager (container GTM-M9KBJN7Q), nas duas metades do snippet
 * oficial do Google:
 *
 * 1. <noscript> com o iframe: SAIU (auditoria #31, 17/12/2026). Só servia a
 *    quem navega sem JS e dependia do cookie de quem pediu a página, mas o
 *    HTML público é guardado na borda e servido a todo mundo.
 * 2. gtm.js no client, deferido até requestIdleCallback (fallback setTimeout
 *    500ms pra Safari e in-app sem rIC), igual ao GA4 e ao Clarity. O gtm.js
 *    pesa ~330 KB sem compressão mesmo com o container vazio e não pode
 *    competir com o LCP das páginas de SEO. Por isso NÃO é o <script> colado
 *    no <head>.
 *
 *    EXCEÇÃO, visita de anúncio (06/10/2026): quando a URL de entrada traz um
 *    identificador de clique pago (gclid, fbclid…) ou utm_medium pago, o
 *    gtm.js entra na hora do aceite, sem esperar o ocioso. É o tráfego
 *    que mais rejeita rápido, e um pixel que não dispara antes da saída some
 *    da atribuição de CAC e da otimização da campanha. O orgânico continua
 *    adiado: quem fica alguns segundos (o público de remarketing) é medido
 *    igual. Colar no <head> do SSR pra todo mundo não recupera o que se
 *    perde por bloqueador de anúncio nem pelo ITP do Safari (isso é o papel
 *    da API de Conversões, no servidor) e devolveria o custo no LCP.
 *
 * Divide o window.dataLayer com o gtag do GA4 (google-analytics.client.ts),
 * arranjo suportado pelo Google. Se o container ganhar uma tag GA4 com o mesmo
 * G-F2QGZNWJTM, o page_view passa a contar em dobro: nesse caso desligue o
 * gaId (NUXT_PUBLIC_GA_ID=) em vez de manter os dois.
 *
 * Navegação SPA: o Vue Router troca de rota por history.pushState, então o
 * acionador "Alteração no histórico" do GTM enxerga cada página sem push manual.
 *
 * ID em runtimeConfig.public.gtmId. NUXT_PUBLIC_GTM_ID= vazio desliga num env.
 *
 * Consentimento (utils/consent.ts): sem aceite, nada de gtm.js. Visita paga
 * continua imediata, mas só depois do aceite.
 */
import { agendarComConsentimento, lerConsentimento } from '~/utils/consent'

const GTM_ID_FORMAT = /^GTM-[A-Z0-9]+$/

export default defineNuxtPlugin(() => {
  const gtmId = (useRuntimeConfig().public as Record<string, unknown>).gtmId as string | undefined
  // O ID entra na URL do gtm.js: só passa o formato do Google.
  if (!gtmId || !GTM_ID_FORMAT.test(gtmId)) return

  // Auditoria #31: o iframe <noscript> (a metade sem JS do snippet) saiu do
  // HTML. O HTML público é guardado na borda e servido a todo mundo: com ele,
  // o aceite de quem encheu o cache chegava a quem não escolheu nada.
  if (import.meta.server) return

  const w = window as unknown as { dataLayer?: unknown[], __nuGtmLoaded?: boolean }

  const installGtm = () => {
    if (lerConsentimento() !== 'granted') return
    if (w.__nuGtmLoaded) return
    w.__nuGtmLoaded = true

    w.dataLayer = w.dataLayer || []
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })

    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtm.js?id=${gtmId}`
    document.head.appendChild(s)
  }

  // Visita paga: na hora, depois do aceite. Orgânico: idle, como antes.
  agendarComConsentimento(installGtm, { pagoNaHora: true })
})
