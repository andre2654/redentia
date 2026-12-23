/** A imagem do link de quem não tem uma própria, 1200×630. */
const PADRAO = '/og-aportou.png'

/**
 * As páginas de preço teto não mudam até 25/01/2027, e a imagem do link entra nisso: elas ficam com a
 * figura de antes da troca da etiqueta, guardada noutro arquivo. Depois da data, apague a exceção e o
 * public/og-aportou-preco-teto.png.
 */
const PRECO_TETO = /^\/(?:calculadora|planilha)\/preco-teto(?:\/|$)/
const DO_PRECO_TETO = '/og-aportou-preco-teto.png'

export function imagemPadraoDoLink(caminho: string): string {
  return PRECO_TETO.test(caminho) ? DO_PRECO_TETO : PADRAO
}
