import { agendarComConsentimento, lerConsentimento } from '~/utils/consent'
import { marcarRota } from '~/utils/marcaDaRota'

// Os nomes são fechados. Nunca incluir a URL, query, referência do usuário,
// elemento tocado ou os dados de atribuição do web-vitals nos eventos.
export default defineNuxtPlugin((nuxt) => {
  const router = useRouter()
  function familia() {
    const prefixo = router.currentRoute.value.path.split('/')[1] || 'inicio'
    return ['inicio', 'busca', 'carteira', 'asset', 'noticias', 'simulacao', 'guias', 'glossario',
      'calculadora', 'dividendos', 'agenda', 'ranking', 'rankings', 'tese', 'tesouro'].includes(prefixo)
      ? prefixo : 'outras'
  }
  // Marcas locais. O tempo da rota começa antes do download da página. A
  // primeira rota não é marcada: a medida dela começa no início da navegação.
  router.beforeEach(() => marcarRota(nuxt.isHydrating === true))
  watch(useChatPainel().aberto, aberto => {
    performance.clearMarks('aportou:painel')
    if (aberto) performance.mark('aportou:painel')
  }, { flush: 'sync', immediate: true })
  const entrada = familia()
  let iniciou = false
  let inicio: number | undefined
  nuxt.hook('page:start', () => { inicio = performance.now() })
  nuxt.hook('page:finish', () => {
    if (inicio == null) return
    performance.clearMeasures('aportou:navegacao')
    performance.measure('aportou:navegacao', { start: inicio, detail: { familia: familia() } })
    inicio = undefined
  })
  agendarComConsentimento(() => {
    if (iniciou) return
    iniciou = true
    void import('web-vitals').then(({ onCLS, onINP, onLCP }) => {
      function medir({ name, value }: { name: string; value: number }) {
        if (lerConsentimento() !== 'granted' || !Number.isFinite(value)) return
        const dado = { familia: entrada, valor: Math.round(value * (name === 'CLS' ? 1000 : 1)) }
        performance.mark('aportou:' + name, { detail: dado })
        // Evita que analytics acrescente o endereço de um link privado ao evento.
        if (entrada === 'outras' || familia() !== entrada || location.search || location.hash) return
        const gtag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag
        gtag?.('event', 'desempenho_web', {
          ...dado, metrica: name, page_location: location.origin + '/' + entrada, page_referrer: '', page_title: entrada,
        })
      }
      onCLS(medir)
      onINP(medir)
      onLCP(medir)
    }).catch(() => { iniciou = false })
  })
})
