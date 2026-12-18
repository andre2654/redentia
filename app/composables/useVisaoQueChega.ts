/**
 * Cliente da espera da visão (utils/esperaDaVisao.ts): só no navegador, só
 * depois de o saldo estar pintado, com a aba visível, cancelada ao sair.
 */
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { corpoDoErro, statusHttpDoErro } from '~/utils/assinatura'
import { marcaNaResposta, pareceVisao, visaoDesligada } from '~/utils/carteiraVisao'
import { marcaNoTexto } from '~/utils/marcaNoTexto'
import { esperarAVisao, type FimDaEspera, type RespostaDaVisao, type VisaoComMarca } from '~/utils/esperaDaVisao'

function dormir(ms: number, sinal: AbortSignal) {
  return new Promise<void>((r) => {
    const t = setTimeout(r, ms)
    sinal.addEventListener('abort', () => { clearTimeout(t); r() }, { once: true })
  })
}

function visivel(sinal: AbortSignal) {
  if (document.visibilityState === 'visible') return Promise.resolve()
  return new Promise<void>((r) => {
    const ver = () => { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', ver); r() } }
    document.addEventListener('visibilitychange', ver)
    sinal.addEventListener('abort', () => { document.removeEventListener('visibilitychange', ver); r() }, { once: true })
  })
}

/** Dois quadros: o saldo da abertura já foi pintado quando a primeira busca sai. */
function depoisDaPintura() {
  return new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
}

export function useVisaoQueChega(pendente: () => boolean) {
  const { token, clearSession } = useAuthState()
  const route = useRoute()
  const visao = ref<CarteiraVisao | null>(null)
  const marcada = ref(false)
  const fim = ref<FimDaEspera | null>(null)
  let controle: AbortController | null = null

  async function buscar(sinal: AbortSignal): Promise<RespostaDaVisao> {
    const sessao = token.value
    try {
      const r = await $fetch.raw<VisaoComMarca | { pendente: true }>('/api/backend/me/carteira/visao?pendente=1', {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token.value}` }, retry: 0, signal: sinal,
      })
      const corpo = r._data as VisaoComMarca | { pendente?: boolean } | undefined
      if (r.status === 200 && pareceVisao(corpo)) return { status: 200, visao: corpo as VisaoComMarca }
      return { status: r.status }
    } catch (e) {
      const status = statusHttpDoErro(e) ?? 0
      // sessão que acabou no meio da espera: o mesmo que um 401 faz no resto do site (useApi,
      // authFetch): limpa a sessão e leva ao login, de volta para cá (revisão final, B2)
      if (status === 401 && !sinal.aborted && sessao === token.value) {
        clearSession()
        void navigateTo(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
      }
      return { status, desligada: visaoDesligada(status, corpoDoErro(e)) }
    }
  }

  async function comecar() {
    if (!import.meta.client || controle || !pendente() || !token.value) return
    controle = new AbortController()
    const sinal = controle.signal
    await depoisDaPintura()
    if (sinal.aborted) return
    const resultado = await esperarAVisao({
      buscar, sinal, dormir, visivel,
      aoChegar: (v, atual) => {
        if (sinal.aborted) return
        // o texto do motor chega com a marca do app: aqui vira a do site, como no useCarteiraVisao
        visao.value = marcaNaResposta(v, marcaNoTexto)
        marcada.value = !atual
      },
    })
    // um laço abortado (payload novo, saída) não escreve por cima do estado novo
    if (sinal.aborted) return
    fim.value = resultado
  }

  /**
   * Payload novo da abertura (conectar, atualizar): nada da visão anterior
   * sobrevive. Aborta o laço em curso, zera visão, marca e fim e, se o payload
   * novo estiver pendente, começa de novo (auditoria, revisão da leva 2a, C1).
   */
  function reiniciar() {
    controle?.abort()
    controle = null
    visao.value = null
    marcada.value = false
    fim.value = null
    void comecar()
  }

  onMounted(() => { void comecar() })
  onBeforeUnmount(() => { controle?.abort() })

  return { visao, marcada, fim, comecar, reiniciar }
}
