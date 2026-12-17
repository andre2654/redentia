import { useLoteDaCarteira } from './useLoteDaCarteira'
import type { PosicaoVisao } from '~/types/carteiraVisao'
import { acaoFetchOverview } from '~/services/acao'

// O P/L histórico vem da mesma fonte da página do ativo. Não completar com
// o múltiplo projetado (forward_pe), que mede outro período.
export function usePlAtivos(raiz: Ref<HTMLElement | undefined>, posicoes: () => PosicaoVisao[]) {
  const lote = useLoteDaCarteira()
  const valores = ref<Record<string, number | null>>({})
  const visivel = ref(false)
  let io: IntersectionObserver | undefined
  onMounted(() => {
    if (!raiz.value || !window.IntersectionObserver) { visivel.value = true; return }
    io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return
      visivel.value = true
      io?.disconnect()
    }, { rootMargin: '400px' })
    io.observe(raiz.value)
  })
  onBeforeUnmount(() => io?.disconnect())
  const tickers = computed(() => visivel.value
    ? [...new Set(posicoes().filter(p => ['STOCK','BDR'].includes(p.classe)).map(p => p.ticker))] : [])
  watch(tickers, (lista, _, limpar) => {
    let cancelado = false
    limpar(() => { cancelado = true })
    const fila = lista.filter(t => valores.value[t] === undefined)
    async function carregar() {
      while (fila.length && !cancelado) {
        const grupo = fila.splice(0, 30)
        try {
          const resposta = await lote<Record<string, number | null>>('pl', grupo)
          for (const t of grupo) {
            if (cancelado) return
            const n = resposta ? resposta[t] : (await acaoFetchOverview('/api/backend', encodeURIComponent(t)).catch(() => null))?.data?.scrape_extras?.valuation?.price_to_earnings
            if (!cancelado) valores.value[t] = n != null && Number.isFinite(n) ? n : null
          }
        } catch { /* ausência de uma fonte não é P/L zero */ }
      }
    }
    void carregar()
  })
  return valores
}
