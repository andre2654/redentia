import { anoDaEdicao } from '../utils/anoDaEdicao.ts'

/**
 * O ano da edição desta página, resolvido no servidor a cada geração. Vai no
 * payload: o HTML feito às 23h59 de 31 de dezembro e aberto depois da meia-noite
 * mostra o mesmo ano no servidor e no navegador, e o ano vira quando a borda
 * refaz a página. Chame antes do primeiro `await` do setup.
 */
export function useAnoDaEdicao(): number {
  return useState('nu:ano-da-edicao', () => anoDaEdicao()).value
}
