import { useLoteDaCarteira } from './useLoteDaCarteira'
import type { PosicaoVisao } from '~/types/carteiraVisao'
import { acaoFetchOverview } from '~/services/acao'

// O P/L histórico vem da mesma fonte da página do ativo. Não completar com
// o múltiplo projetado (forward_pe), que mede outro período.
export function usePlAtivos(raiz: Ref<HTMLElement | undefined>, posicoes: () => PosicaoVisao[]) {
  const lote = useLoteDaCarteira()
  const valores = shallowRef<Record<string, number | null>>({})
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
    const grupos: string[][] = []
    for (let i = 0; i < fila.length; i += 30) grupos.push(fila.slice(i, i + 30))
    // Antes: um lote por vez e uma atribuição por ativo, e a lista inteira
    // renderizava de novo a cada lote. Agora até quatro lotes juntos e uma
    // atribuição por rodada.
    async function umLote(grupo: string[]): Promise<Record<string, number | null>> {
      const novos: Record<string, number | null> = {}
      try {
        const resposta = await lote<Record<string, number | null>>('pl', grupo)
        for (const t of grupo) {
          if (cancelado) return novos
          const n = resposta ? resposta[t] : (await acaoFetchOverview('/api/backend', encodeURIComponent(t)).catch(() => null))?.data?.scrape_extras?.valuation?.price_to_earnings
          novos[t] = n != null && Number.isFinite(n) ? n : null
        }
      } catch {
        // 503, 429, rede: o lote fica marcado como indisponível (null, o "—" da
        // coluna), nunca zero e nunca sumido calado à espera de outra rolagem.
        for (const t of grupo) if (!(t in novos)) novos[t] = null
      }
      return novos
    }
    async function carregar() {
      for (let i = 0; i < grupos.length && !cancelado; i += 4) {
        const partes = await Promise.all(grupos.slice(i, i + 4).map(umLote))
        if (!cancelado) valores.value = Object.assign({}, valores.value, ...partes)
      }
    }
    void carregar()
  })
  return valores
}
