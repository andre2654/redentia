import { novaSessaoDoQuiz } from '~/utils/quizAssinatura'
import { varianteDaVisita, type TesteAportou } from '~/utils/testesAportou'

/** Um experimento por vez. Nunca sorteia na resposta SSR compartilhada. */
export function useTesteAportou(tela: 'home' | 'carteira' | 'conta') {
  const teste = useRuntimeConfig().public.testeAportou as TesteAportou
  const { escolha } = useConsent()
  const { token } = useAuthState()
  const variante = ref('controle')
  const participando = ref(false)
  const chave = 'aportou:teste:' + teste
  function registrar() {
    if (!import.meta.client || !['titulo', 'botao', 'carteira'].includes(teste)) return
    try {
      if (escolha.value !== 'granted') {
        if (escolha.value === 'denied') localStorage.removeItem(chave)
        participando.value = false
        variante.value = 'controle'
        return
      }
      if ((tela === 'carteira') !== (teste === 'carteira')) return
      if (tela === 'home' && token.value) return
      if (tela !== 'home' && !token.value) return
      let visita = localStorage.getItem(chave)
      if (!visita && tela === 'conta') return
      if (!visita) {
        visita = novaSessaoDoQuiz()
        localStorage.setItem(chave, visita)
      }
      participando.value = true
      variante.value = varianteDaVisita(teste, visita)
      const origem = new URLSearchParams(location.search).get('utm_source')
      const canal = origem ? 'campanha' : document.referrer ? 'referencia' : 'direto'
      void $fetch('/api/backend/ativacao/exposicao', {
        method: 'POST', retry: 0,
        headers: token.value ? { Authorization: 'Bearer ' + token.value } : {},
        body: { visita, teste, variante: variante.value, canal, tela, dispositivo: window.innerWidth < 768 ? 'celular' : 'desktop' },
      }).catch(() => {})
    } catch { /* sem armazenamento, permanece no controle */ }
  }
  onMounted(() => { if (tela !== 'conta') registrar() })
  watch(escolha, v => { if (v === 'denied') registrar() })
  return { variante, participando, registrar }
}
