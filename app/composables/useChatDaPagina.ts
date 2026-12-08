/**
 * O que a página oferece à conversa (08/12/2026, pedido do dono: "nessas telas
 * que não são a carteira nem o início o chat fique sempre no canto inferior
 * direito"). A caixa em linha saiu das páginas; o que cada uma passava para
 * ela (o contexto "Os rankings", o ativo, a conta da calculadora, as perguntas
 * prontas, a pergunta já escrita a partir do resultado) a página agora
 * REGISTRA aqui, e o painel usa quando abre pelo lançador do canto
 * (ChatCanto): as sugestões aparecem no vazio do painel, o contexto vai
 * anexado e o rascunho entra no campo sem ser enviado.
 *
 *   useChatDaPagina(() => ({
 *     contexto: { rotulo: 'Os rankings', icone: 'rankings', chat: { id, tipo, rotulo, texto } },
 *     sugestoes: ['O que é o Aportou Score?'],
 *     rascunho: pergunta.value,   // opcional: a pergunta escrita a partir do resultado
 *   }))
 *
 * Nada disso vai ao HTML do servidor (as páginas são cacheadas na borda e o
 * lançador só existe no cliente): o registro só acontece no navegador. Uma
 * página por vez: a que monta por último vale, e ao sair ela só apaga o
 * próprio registro (a página nova monta antes de a velha sair).
 */
import type { ContextoDoChat } from '~/composables/useChatPainel'
import type { IconeDaMoldura } from '~/utils/moldura'

export interface ChatDaPagina {
  /** o chip do campo e o pedaço que vai junto da pergunta (o mesmo objeto que ia para a NuConversa) */
  contexto?: { rotulo: string; icone?: IconeDaMoldura; ticker?: string; chat?: ContextoDoChat } | null
  /** as perguntas prontas do vazio do painel (até três; texto puro ou { texto }) */
  sugestoes?: (string | { texto: string })[] | false
  /** o texto que entra no campo, sem enviar, quando o painel abre vazio */
  rascunho?: string | null
}

interface Registro { id: number; ler: () => ChatDaPagina }

/* só o cliente escreve aqui (o servidor nunca registra): um ref de módulo basta */
const registro = shallowRef<Registro | null>(null)
let seq = 0

/** A página registra o que oferece à conversa (um getter: acompanha o dado da página). */
export function useChatDaPagina(ler: () => ChatDaPagina) {
  if (import.meta.server) return
  const id = ++seq
  registro.value = { id, ler }
  onBeforeUnmount(() => { if (registro.value?.id === id) registro.value = null })
}

/** O que a página da vez oferece (vazio se ela não registrou nada). */
export function chatDaPaginaAtual(): ChatDaPagina {
  return registro.value?.ler() ?? {}
}

/** As sugestões da página, em texto, até `max`. */
export function sugestoesDaPagina(p: ChatDaPagina, max = 3): string[] {
  if (!p.sugestoes) return []
  return p.sugestoes.map((s) => (typeof s === 'string' ? s : s.texto)).filter(Boolean).slice(0, max)
}
