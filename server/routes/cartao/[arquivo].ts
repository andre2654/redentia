/**
 * GET /cartao/{conta}.png?{a mesma query da página} — a imagem do link.
 *
 * `/cartao/juros-compostos.png?initial=0&monthly=500&rate=10&years=30` desenha o resultado que a
 * página /calculadora/juros-compostos mostra com essa query. `&f=pe` devolve a versão em pé
 * (1080×1920), para guardar ou postar.
 *
 * O número é refeito aqui pela função da página; do endereço só entram os parâmetros da conta.
 * Conta que não fecha, nome fora da lista ou falha do desenho mandam para a imagem padrão da marca:
 * quem lê prévia de link (WhatsApp, LinkedIn, X) segue o redirecionamento e nunca fica sem figura.
 */
import type { H3Event } from 'h3'
import { defineEventHandler, getQuery, getRouterParam, sendRedirect, setHeader, setResponseStatus } from 'h3'
import { cartaoDaConta } from '../../../app/utils/cartao/contas.ts'
import type { Cartao, FormatoDoCartao } from '../../../app/utils/cartao/desenho.ts'
import { pngDoCartao } from '../../utils/cartao-png.ts'
import { ehPng } from '../../utils/resvg.ts'

/** O desenho só muda com deploy (que zera a borda) ou com a query (que é outra chave). */
const CACHE = 'public, max-age=86400, s-maxage=2592000'
export const IMAGEM_PADRAO = '/og-aportou.png'

function paraAPadrao(event: H3Event) {
  setHeader(event, 'cache-control', 'no-store')
  return sendRedirect(event, IMAGEM_PADRAO, 302)
}

export async function responderCartao(
  event: H3Event,
  cartao: Cartao | null,
  formato: FormatoDoCartao,
  nome: string,
  desenhar: (c: Cartao, f: FormatoDoCartao) => Promise<Buffer> = pngDoCartao,
) {
  if (!cartao) return paraAPadrao(event)
  const png = await desenhar(cartao, formato).catch(() => null)
  if (!png || !ehPng(png)) return paraAPadrao(event)
  setResponseStatus(event, 200)
  setHeader(event, 'content-type', 'image/png')
  setHeader(event, 'cache-control', CACHE)
  setHeader(event, 'content-disposition', `inline; filename="aportou-${nome}.png"`)
  setHeader(event, 'x-content-type-options', 'nosniff')
  setHeader(event, 'cross-origin-resource-policy', 'cross-origin')
  // a imagem é do link, não uma página para o Google Imagens indexar por query
  setHeader(event, 'x-robots-tag', 'noindex')
  return png
}

export default defineEventHandler(async (event) => {
  const arquivo = String(getRouterParam(event, 'arquivo') ?? '')
  const nome = arquivo.endsWith('.png') ? arquivo.slice(0, -4) : ''
  const q = getQuery(event)
  let cartao: Cartao | null = null
  try {
    cartao = nome ? cartaoDaConta(nome, q) : null
  } catch {
    cartao = null
  }
  return responderCartao(event, cartao, q.f === 'pe' ? 'emPe' : 'link', nome)
})
