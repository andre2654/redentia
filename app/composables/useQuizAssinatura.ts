import { marcarJanela } from '~/utils/convites'
import { medirNaVercel } from '~/utils/funilVercel'
import { corpoDoEventoDoQuiz, novaSessaoDoQuiz, type Respostas } from '~/utils/quizAssinatura'

/**
 * Quem abre e fecha o quiz do "Conectar carteira" (31/10/2026). Um só no site
 * (o AssinaturaQuiz vive no layout desde 02/11/2026: abre de qualquer página,
 * do /assinar, do paywall e do chat), e
 * os eventos do funil vão para o GA4 só com o passo, nunca com as respostas.
 *
 * Desde 30/11/2026 cada evento também vai para o backend (POST /quiz/eventos),
 * com a conta quando ela existe e com as respostas dadas até ali: o GA4 não
 * dizia quem abriu, quem terminou, nem o que respondeu quem assinou. A
 * `sessao` junta os passos de uma mesma abertura.
 *
 * Quiz novo (07/12/2026, três perguntas; a conta antes do resultado desde 10/12): os
 * nomes dos eventos não mudaram (quiz_aberto, quiz_passo, quiz_resultado,
 * quiz_oferta), porque o funil lê esses nomes. Os passos sem conta sobem
 * sem token, como já subiam (a rota é pública); quando a conta nasce, o
 * backend liga os passos anônimos da mesma `sessao` a ela. As respostas que
 * o backend ainda não aceita ficam fora do corpo (corpoDoEventoDoQuiz).
 */
export function useQuizAssinatura() {
  const aberto = useState('quiz:aberto', () => false)
  const origem = useState<string>('quiz:origem', () => '')
  /** abre direto no passo do CPF (o checkout respondeu cpf_necessario) */
  const direto = useState<'dados' | null>('quiz:direto', () => null)
  /** o quiz está montado nesta página (o /assinar e o paywall); fora dele, o botão manda ao /assinar */
  const montado = useState('quiz:montado', () => false)

  const sessao = useState<string>('quiz:sessao', () => '')
  const { token } = useAuthState()

  function evento(nome: string, params: Record<string, unknown> = {}, respostas?: Respostas) {
    if (import.meta.server) return
    // O nome do resultado contém as escolhas do quiz e fica só na API própria.
    const externos = nome === 'quiz_resultado' || nome === 'quiz_oferta' || nome === 'quiz_dados_enviados' ? {} : params
    ;(window as any).gtag?.('event', nome, { origem: origem.value, ...externos })
    // a Vercel conta toda visita, sem cookie: o funil fica visível sem o aceite (utils/funilVercel)
    medirNaVercel(nome, { origem: origem.value, ...externos })
    if (!sessao.value) sessao.value = novaSessaoDoQuiz()
    // o registro nunca atrapalha o quiz: rede fora ou backend antigo, segue sem ele
    $fetch('/api/backend/quiz/eventos', {
      method: 'POST',
      headers: { Accept: 'application/json', ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}) },
      body: corpoDoEventoDoQuiz(sessao.value, nome, origem.value, params, respostas),
    }).catch(() => {})
  }

  function abrir(de: string) {
    sessao.value = novaSessaoDoQuiz()
    origem.value = de
    direto.value = null
    aberto.value = true
    // o quiz aberto por toque é a janela desta visita: recado e Converse não sobem por cima
    if (import.meta.client) marcarJanela(window.sessionStorage, 'quiz')
    evento('quiz_aberto')
  }
  /** Falta o CPF para o pagamento: o quiz abre no passo dos dados (ou o /assinar abre, se o quiz não está aqui). */
  function abrirNosDados(de: string) {
    if (!montado.value) return navigateTo('/assinar?dados=1')
    sessao.value = novaSessaoDoQuiz()
    origem.value = de
    direto.value = 'dados'
    aberto.value = true
    evento('quiz_dados_aberto')
  }
  function fechar() {
    aberto.value = false
  }

  return { aberto, origem, direto, montado, abrir, abrirNosDados, fechar, evento }
}
