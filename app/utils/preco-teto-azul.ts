/**
 * O topo azul da calculadora de preço teto (site novo, 07/12/2026, ZPrecoTeto):
 * a régua "Hoje · Teto" embaixo do número gigante e a pergunta que a caixa de
 * conversa já traz escrita. Só desenho e texto: nenhuma conta de preço teto
 * mora aqui (essa é a do utils/preco-teto.ts, que não muda).
 */

export interface ReguaDoTeto {
  /** onde fica o preço de hoje, em % da largura (0 a 100) */
  hoje: number
  /** onde fica o teto, em % da largura */
  teto: number
  /** o preço de hoje está abaixo do teto (ou nele) */
  abaixo: boolean
  /** de que lado do ponto cada etiqueta abre, no computador (régua de ~1080px) e no celular (~350px) */
  ancoras: { pc: AncorasDaRegua; cel: AncorasDaRegua }
}

/** c: centrada no ponto; e: abre para a esquerda; d: abre para a direita */
export type Ancora = 'c' | 'e' | 'd'
export interface AncorasDaRegua {
  hoje: Ancora
  teto: Ancora
  /** perto uma da outra: a de hoje desce para baixo do trilho, e nenhuma cobre a outra */
  separadas: boolean
}

/** a etiqueta "Teto R$ 32,41" tem ~116px; a ponta dela passa 14px do ponto quando abre de lado */
const ETIQUETA = 116

/**
 * Como as etiquetas ficam numa régua de `largura` px: centradas no ponto;
 * colada numa borda, abre para dentro; perto uma da outra, a de hoje desce
 * para baixo do trilho (cada uma numa fileira, nenhuma cobre a outra).
 */
export function ancorasDaRegua(hoje: number, teto: number, largura: number): AncorasDaRegua {
  const meia = ((ETIQUETA / 2) / largura) * 100
  const lado = (pos: number): Ancora => (pos < meia ? 'd' : pos > 100 - meia ? 'e' : 'c')
  return {
    hoje: lado(hoje),
    teto: lado(teto),
    separadas: Math.abs(teto - hoje) < (ETIQUETA / largura) * 100 + 1,
  }
}

/**
 * A régua vai de um pouco abaixo do menor ao um pouco acima do maior dos dois,
 * em múltiplos de 5, para os dois pontos nunca encostarem na borda (no quadro,
 * R$ 41,78 e R$ 61,00 caem em 29% e 77%). Sem preço ou sem teto, não há régua.
 */
export function reguaDoTeto(preco: number, teto: number): ReguaDoTeto | null {
  if (!(Number.isFinite(preco) && preco > 0 && Number.isFinite(teto) && teto > 0)) return null
  const lo = Math.floor((Math.min(preco, teto) * 0.7) / 5) * 5
  const hi = Math.ceil((Math.max(preco, teto) * 1.15) / 5) * 5
  const largura = hi - lo
  const pos = (v: number) => Math.round(((v - lo) / largura) * 10000) / 100
  const hoje = pos(preco)
  const teto_ = pos(teto)
  return {
    hoje, teto: teto_, abaixo: preco <= teto,
    ancoras: { pc: ancorasDaRegua(hoje, teto_, 1080), cel: ancorasDaRegua(hoje, teto_, 350) },
  }
}

/**
 * A pergunta que já vem escrita na conversa, a partir do resultado. Diz só o
 * que a conta mostra (acima ou abaixo do teto), sem número de margem e sem
 * nada que leia como recomendação.
 */
export function perguntaDoTeto(ticker: string, preco: number, teto: number, tetoFmt: string): string {
  const t = ticker.trim().toUpperCase()
  if (!t) return 'Como funciona o preço teto?'
  if (!(preco > 0 && teto > 0)) return `Como se calcula o preço teto de ${t}?`
  return `Por que ${t} está ${preco <= teto ? 'abaixo' : 'acima'} do teto de ${tetoFmt}?`
}
