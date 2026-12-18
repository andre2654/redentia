/**
 * O que a página de um termo do glossário precisa, montado no servidor (auditoria #91).
 *
 * A página calculava "relacionados" e anterior/próximo no navegador, com o índice de todos os
 * termos (18 KB) e o mapa de carregadores de todos os artigos (7,7 KB) no cliente. Agora o
 * servidor monta o termo, os relacionados e os vizinhos (`/api/glossario/<slug>`: no SSR o
 * Nitro resolve por dentro, na navegação interna o navegador pede) e a página só desenha.
 * Mesma ordem e mesmos termos de antes (a mesma `navegacao` sobre o mesmo `allTerms`).
 */
import type { GlossaryTerm } from '~/types/glossario'
import type { navegacao } from './navegacao'

export interface TermoVizinho { slug: string, term: string }
export interface PaginaDoTermo {
  term: GlossaryTerm
  related: TermoVizinho[]
  prev: TermoVizinho | null
  next: TermoVizinho | null
}

const vizinho = (t: { slug: string, term: string } | null): TermoVizinho | null => (t ? { slug: t.slug, term: t.term } : null)

export function paginaDoTermo(slug: string, nav: ReturnType<typeof navegacao<GlossaryTerm>>): PaginaDoTermo | null {
  const term = nav.getTerm(slug)
  if (!term) return null
  const { prev, next } = nav.neighbors(slug)
  return { term, related: nav.relatedTerms(term).map((r) => vizinho(r)!), prev: vizinho(prev), next: vizinho(next) }
}
