/**
 * Os cartões de ativo e a figurinha da resposta (leva 2 da conversa,
 * 05/12/2026), ligados ao fio: os eventos `ativos` e `figurinha` do motor novo
 * do chat-service, ao vivo e de volta do histórico (meta.forma.ativos e
 * meta.forma.figurinha). Os componentes (PecaAtivo, ChatCarrosselDeAtivos,
 * ChatFigurinha) e o contrato do cartão (types/chat-pecas.ts) ficam onde
 * estão; aqui só se lê o evento, se confere e se guarda na mensagem.
 *
 * Funções puras: quem chama (useNuChat) passa a mensagem, a base pública das
 * figurinhas (o chat serve em GET /figurinhas/<chave>.webp) e os conferentes
 * do contrato (ehCartaoDeAtivo e ehFigurinha de types/chat-pecas.ts). Eles
 * entram por parâmetro de propósito: o import de valor com `.ts` (o que o
 * node --test exige) soma um TS5097 no vue-tsc; o de tipo some na execução.
 */
import type { CartaoDeAtivo, Figurinha } from '../types/chat-pecas'

/** Os conferentes do contrato (types/chat-pecas.ts). */
export interface ConferentesDosCartoes {
  cartao: (x: unknown) => x is CartaoDeAtivo
  figurinha: (x: unknown) => x is Figurinha
}

/** No máximo dez cartões por resposta (o carrossel do WhatsApp também é assim). */
export const MAX_CARTOES = 10

/** Os cartões de ativo de uma resposta. `apos`: quantos caracteres do texto já tinham chegado (a ordem do fio). */
export interface CartoesNaResposta {
  id: string
  texto?: string
  cartoes: Array<{ id: string; cartao: CartaoDeAtivo }>
  apos?: number
}

/** A figurinha de uma resposta: a chave do repertório e onde está o arquivo. */
export interface FigurinhaNaResposta {
  chave: Figurinha
  base: string
}

/** O que esta leva acrescenta à mensagem do assistente. */
export interface MensagemComCartoes {
  content: string
  cartoesDeAtivo?: CartoesNaResposta
  figurinha?: FigurinhaNaResposta
}

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** O evento `ativos` (ou meta.forma.ativos) conferido: só os cartões que passam no contrato; nenhum, null. */
export function cartoesDoEvento(data: unknown, conferir: ConferentesDosCartoes): CartoesNaResposta | null {
  if (!ehObj(data) || typeof data.id !== 'string' || !Array.isArray(data.cartoes)) return null
  const cartoes = data.cartoes
    .filter((c): c is { id: string; cartao: CartaoDeAtivo } => ehObj(c) && typeof c.id === 'string' && conferir.cartao(c.cartao))
    .slice(0, MAX_CARTOES)
    .map((c) => ({ id: c.id, cartao: c.cartao }))
  if (!cartoes.length) return null
  const texto = typeof data.texto === 'string' && data.texto.trim() ? data.texto.trim() : undefined
  return { id: data.id, ...(texto ? { texto } : {}), cartoes }
}

/**
 * O redutor dos dois eventos novos. Devolve false quando o evento não é deles
 * (quem chamou trata os outros). Malformado é engolido: nada muda.
 */
export function aplicarEventoDeCartoes(
  resposta: MensagemComCartoes,
  nome: string,
  data: unknown,
  baseDasFigurinhas: string,
  conferir: ConferentesDosCartoes,
): boolean {
  switch (nome) {
    case 'ativos': {
      const c = cartoesDoEvento(data, conferir)
      // um conjunto por resposta (o servidor já garante; aqui só o primeiro vale)
      if (c && !resposta.cartoesDeAtivo) resposta.cartoesDeAtivo = { ...c, apos: resposta.content.length }
      return true
    }
    case 'figurinha': {
      const chave = ehObj(data) ? data.chave : undefined
      if (conferir.figurinha(chave) && !resposta.figurinha) resposta.figurinha = { chave, base: baseDasFigurinhas }
      return true
    }
    default:
      return false
  }
}

/** Os cartões e a figurinha guardados no histórico (meta.forma), do bloco de mensagens do assistente. */
export function cartoesDoBloco(
  metas: unknown[],
  baseDasFigurinhas: string,
  conferir: ConferentesDosCartoes,
): Pick<MensagemComCartoes, 'cartoesDeAtivo' | 'figurinha'> {
  let cartoesDeAtivo: CartoesNaResposta | undefined
  let figurinha: FigurinhaNaResposta | undefined
  for (const m of metas) {
    const f = ehObj(m) && ehObj(m.forma) ? m.forma : null
    if (!f) continue
    const c = f.ativos ? cartoesDoEvento(f.ativos, conferir) : null
    if (c) cartoesDeAtivo = c
    if (conferir.figurinha(f.figurinha)) figurinha = { chave: f.figurinha, base: baseDasFigurinhas }
  }
  return { ...(cartoesDeAtivo ? { cartoesDeAtivo } : {}), ...(figurinha ? { figurinha } : {}) }
}

/** Os cartões vão antes do texto quando chegaram antes dele (ou vieram do histórico, onde o modelo os chama primeiro). */
export function cartoesNoTopo(m: MensagemComCartoes): boolean {
  return !!m.cartoesDeAtivo && (m.cartoesDeAtivo.apos ?? 0) === 0
}
