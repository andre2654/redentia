/**
 * GET /api/glossario/<slug> — o termo, os relacionados e anterior/próximo (auditoria #91).
 * No SSR da /glossario/<slug> o Nitro resolve por dentro; na navegação interna entre termos
 * o navegador pede aqui (o índice de todos os termos não vai mais ao cliente). O conteúdo só
 * muda com deploy: o mesmo cache público do /glossario.
 */
import { allTerms } from '../../../app/content/glossario'
import { navegacao } from '../../../app/content/glossario/navegacao'
import { paginaDoTermo } from '../../../app/content/glossario/pagina'

const nav = navegacao(allTerms)

export default defineEventHandler((event) => {
  const pagina = paginaDoTermo(String(getRouterParam(event, 'slug') ?? ''), nav)
  if (!pagina) throw createError({ statusCode: 404, statusMessage: 'Termo não encontrado' })
  setResponseHeader(event, 'cache-control', 'public, s-maxage=86400, stale-while-revalidate=604800')
  return pagina
})
