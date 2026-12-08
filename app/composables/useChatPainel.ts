/**
 * O chat da Aportou como painel, aberto de qualquer página (02/11/2026).
 *
 * Contrato entre quem pergunta (a caixa encaixada do Início e da Carteira, o
 * lançador do canto nas outras páginas, a janelinha do ativo, a /busca) e o
 * painel à direita. Quem quer abrir o chat chama `abrir()`; o
 * painel é o único que lê `pendente` e manda a pergunta ao useNuChat.
 *
 * `contextos` são os pedaços da página que a pessoa anexou clicando neles com
 * o painel aberto (o cursor mágico): um ativo, um gráfico, uma linha da
 * carteira. Vão junto com a próxima pergunta e saem depois do envio.
 */
import { marcarVoltaDoLogin, voltaComPergunta } from '~/utils/chat-painel'

export interface ContextoDoChat {
  /** estável por pedaço da página, para não anexar o mesmo duas vezes */
  id: string
  /** o tipo do pedaço: 'ativo', 'grafico', 'carteira', 'tese', 'noticia'... */
  tipo: string
  /** o rótulo do chip no campo, curto: "PETR4", "Proventos de 12 meses" */
  rotulo: string
  /** o que o modelo lê: o texto/dado do pedaço, já resumido */
  texto: string
  /** a página onde foi anexado */
  rota?: string
}

/** Um retângulo na tela (o getBoundingClientRect de quem vira o painel) e o raio dos cantos. */
export interface OrigemDoPainel { x: number; y: number; w: number; h: number; raio: number }

export interface PerguntaPendente {
  texto: string
  contextos: ContextoDoChat[]
}

/** A pergunta longa demais para o `?pergunta=` da volta do /login espera aqui. */
export const CHAVE_POS_LOGIN = 'nu:chat:pergunta-pos-login'

export function useChatPainel() {
  const aberto = useState<boolean>('nu:chat-painel:aberto', () => false)
  const pendente = useState<PerguntaPendente | null>('nu:chat-painel:pendente', () => null)
  const contextos = useState<ContextoDoChat[]>('nu:chat-painel:contextos', () => [])
  /** o painel abre já na lista de conversas (o botão de conversa da barra) */
  const conversasPedidas = useState<boolean>('nu:chat-painel:conversas', () => false)
  /** o texto que o painel põe no campo SEM enviar (preencher); `soSeVazio` não passa por cima do que a pessoa escreveu */
  const rascunho = useState<{ texto: string; soSeVazio: boolean } | null>('nu:chat-painel:rascunho', () => null)
  /**
   * De onde o painel cresce quando abre (08/12/2026): o retângulo da janelinha
   * do ativo ("Perguntar sobre X"). Sem ele, o painel cresce do lançador do
   * canto (ChatCanto, que lê e limpa). Só o cliente escreve aqui.
   */
  const origem = useState<OrigemDoPainel | null>('nu:chat-painel:origem', () => null)

  /** Abre o painel; com `pergunta`, ela é enviada assim que o painel montar. */
  function abrir(pergunta?: string, extras: ContextoDoChat[] = []) {
    for (const c of extras) anexar(c)
    const texto = pergunta?.trim()
    if (texto) {
      pendente.value = { texto, contextos: [...contextos.value] }
      contextos.value = []
    }
    aberto.value = true
  }

  /**
   * Abre o painel com o texto já no campo, sem enviar: o envio fica com a
   * pessoa. `soSeVazio`: a pergunta pré-escrita da página (useChatDaPagina) só
   * entra se o campo estiver vazio.
   */
  function preencher(texto: string, soSeVazio = false) {
    const t = texto.trim()
    rascunho.value = t ? { texto: t, soSeVazio } : null
    aberto.value = true
  }

  function fechar() {
    aberto.value = false
  }

  /** Abre o painel já nas conversas anteriores (quem entrou). */
  function abrirConversas() {
    conversasPedidas.value = true
    aberto.value = true
  }

  function anexar(c: ContextoDoChat) {
    if (!contextos.value.some((x) => x.id === c.id)) contextos.value = [...contextos.value, c]
  }

  function remover(id: string) {
    contextos.value = contextos.value.filter((c) => c.id !== id)
  }

  /** O painel pega a pergunta pendente uma vez (e ela some). */
  function consumirPendente(): PerguntaPendente | null {
    const p = pendente.value
    pendente.value = null
    return p
  }

  /**
   * Perguntar de qualquer lugar (barra, /busca, atalhos). Quem não entrou vê a
   * folha de cadastro com a pergunta guardada no herói; com a conta aberta, o
   * painel abre e manda. Quem entrou e não assina vê o quiz ao enviar
   * (ChatPainel). Dono, 02/11/2026: "se o cara não tiver logado aparece esse
   * modal pedindo para ele logar".
   */
  function perguntar(pergunta: string, extras: ContextoDoChat[] = []) {
    const texto = pergunta.trim()
    if (!texto) { abrir(); return }
    if (useAuthState().isAuthenticated.value) { abrir(texto, extras); return }
    pedirConta(texto, [...contextos.value, ...extras.filter((c) => !contextos.value.some((x) => x.id === c.id))])
  }

  function pedirConta(texto: string, junto: ContextoDoChat[]) {
    if (import.meta.server) return
    const route = useRoute()
    const { volta, naUrl } = voltaComPergunta(route.path, route.query as Record<string, unknown>, texto)
    // quem prefere o /login (celular, Google por lá) volta com a pergunta. O
    // marcador desta aba é o que deixa o painel ENVIÁ-LA na volta: um
    // ?pergunta= que chega de fora só preenche o campo (acaoDoPedido).
    try {
      if (naUrl) marcarVoltaDoLogin(sessionStorage, texto, Date.now())
      else sessionStorage.setItem(CHAVE_POS_LOGIN, texto)
    } catch { /* sem storage: volta sem a pergunta, ou com ela só no campo */ }
    aberto.value = false
    contextos.value = []
    useCadastroFolha().abrir({ gesto: 'pergunta', pergunta: texto }, () => true, volta, () => abrir(texto, junto))
  }

  return { aberto, pendente, contextos, conversasPedidas, rascunho, origem, abrir, preencher, abrirConversas, perguntar, pedirConta, fechar, anexar, remover, consumirPendente }
}
