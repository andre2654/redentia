/**
 * Auditoria #17: o chunk da peça preguiçosa começa a baixar na INTENÇÃO
 * (ponteiro em cima, toque começando, foco), não no clique. Um ouvinte
 * delegado por gesto, passivo, na captura; cada chunk é pedido no máximo uma
 * vez. O import é o mesmo módulo dos componentes `Lazy*` (o Vite divide o
 * chunk), então a abertura de verdade só reaproveita o que já chegou.
 * Regra de qual peça cada gesto anuncia: utils/intencao.ts. A folha de
 * cadastro, para quem não entrou, também desce em ocioso depois do `load`.
 */
import { conexaoPedeEconomia, pecasDaIntencao, type NavegadorDaConexao, type PecaPreguicosa } from '~/utils/intencao'

const CARREGAR: Record<PecaPreguicosa, () => Promise<unknown>> = {
  espiar: () => import('~/components/espiar/EspiarAtivo.vue'),
  quiz: () => import('~/components/assinatura/AssinaturaQuiz.vue'),
  chat: () => import('~/components/chat/ChatPainel.vue'),
  cadastro: () => import('~/components/cadastro/CadastroFolha.vue'),
}

export default defineNuxtPlugin(() => {
  const { isAuthenticated } = useAuthState()
  const pedidas = new Set<PecaPreguicosa>()
  const intencao = (e: Event) => {
    if (pedidas.size === 4) return
    const alvo = e.target instanceof Element ? e.target : null
    for (const p of pecasDaIntencao(alvo, { logado: !!isAuthenticated.value })) {
      if (pedidas.has(p)) continue
      pedidas.add(p)
      // falha (rede) libera para o próximo gesto tentar de novo; o clique continua importando por conta própria
      void CARREGAR[p]().catch(() => { pedidas.delete(p) })
    }
  }
  for (const tipo of ['pointerover', 'touchstart', 'focusin'] as const) {
    document.addEventListener(tipo, intencao, { capture: true, passive: true })
  }
  // No toque o gesto vem ~80 ms antes do clique, pouco para o chunk chegar: a
  // folha de "Criar conta" (só para quem não entrou) desce em ocioso depois
  // do `load`, depois da medida da página (#17, registro da leva 2e). Com Save-Data ou
  // conexão lenta, não (revisão final, B1): desce no gesto ou no clique.
  if (conexaoPedeEconomia(navigator as unknown as NavegadorDaConexao)) return
  const ocioso = (f: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(f, { timeout: 5000 }) : setTimeout(f, 1500))
  const depoisDoLoad = () => ocioso(() => {
    if (isAuthenticated.value || pedidas.has('cadastro')) return
    pedidas.add('cadastro')
    void CARREGAR.cadastro().catch(() => { pedidas.delete('cadastro') })
  })
  if (document.readyState === 'complete') depoisDoLoad()
  else window.addEventListener('load', depoisDoLoad, { once: true })
})
