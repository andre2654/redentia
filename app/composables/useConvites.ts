/**
 * useConvites — a ordem dos convites no app (C1Ordem, 07/12/2026). A regra
 * vive em utils/convites.ts (testada sem Nuxt); aqui ela ganha o perfil de
 * quem está vendo (login + assinatura), a visita no sessionStorage e a
 * medição no GA4.
 *
 * O perfil vem do snapshot do useAssinatura: enquanto ele não carregou, quem
 * está logado conta como 'assinante' (na dúvida, não vende). Este composable
 * não dispara a leitura do /me/entitlements; quem precisa do perfil certo
 * chama `useAssinatura().carregar()` (a /carteira e o /assinar já carregam).
 */
import type { ComputedRef } from 'vue'
import { medirNaVercel } from '~/utils/funilVercel'
import { lerVisita, marcarJanela, origemDoConvite, perfilDe, type Peca, type Perfil } from '~/utils/convites'

function armazem(): Storage | null {
  if (!import.meta.client) return null
  try { return window.sessionStorage }
  catch { return null }
}

export function useConvites(): {
  perfil: ComputedRef<Perfil>
  pedirJanela: (peca: Peca) => boolean
  origem: (lugar: string) => string
  medir: (nome: string, params?: Record<string, unknown>) => void
} {
  const { isAuthenticated } = useAuthState()
  const { carregado, assinante } = useAssinatura()

  const perfil = computed<Perfil>(() => perfilDe(isAuthenticated.value, carregado.value ? assinante.value : null))

  /** Uma janela por visita: a primeira que pede leva; as outras esperam a próxima visita. */
  function pedirJanela(peca: Peca): boolean {
    if (!import.meta.client) return false
    const s = armazem()
    if (lerVisita(s).janela !== null) return false
    marcarJanela(s, peca)
    return true
  }

  function origem(lugar: string): string {
    return origemDoConvite(lugar, perfil.value)
  }

  /** O GA4, do jeito do NuConverse: sem gtag (bloqueado, sem consentimento), não mede. */
  function medir(nome: string, params: Record<string, unknown> = {}): void {
    if (!import.meta.client) return
    medirNaVercel(nome, params)
    try {
      ;(window as Window & { gtag?: (...a: unknown[]) => void }).gtag?.('event', nome, params)
    }
    catch { /* a medição nunca quebra a tela */ }
  }

  return { perfil, pedirJanela, origem, medir }
}
