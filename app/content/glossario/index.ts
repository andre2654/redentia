/**
 * Registry do Glossário (fonte única do hub A-Z /glossario E das páginas
 * /glossario/[slug]). Junta os 4 grupos (grupo-1..4.ts, preenchidos pelos port
 * agents) e expõe os helpers de leitura.
 *
 * KIT 2026-07-14: 80 termos herdando os SLUGS do glossário antigo (equity de
 * SEO). Cada termo = página de SEO forte + 1 backlink interno obrigatório.
 * Conteúdo NÃO é inventado dentro do componente; vive nos grupos.
 */
import type { GlossaryTerm } from '~/types/glossario'
import { GRUPO_1 } from './grupo-1'
import { GRUPO_2 } from './grupo-2'
import { GRUPO_3 } from './grupo-3'
import { GRUPO_4 } from './grupo-4'

const RAW: GlossaryTerm[] = [...GRUPO_1, ...GRUPO_2, ...GRUPO_3, ...GRUPO_4]

import { navegacao } from './navegacao'
export { glossaryLetter } from './navegacao'

/** Todos os termos, ordenados alfabeticamente (pt-BR, ignora acento/caixa). */
export const allTerms: GlossaryTerm[] = [...RAW].sort((a, b) =>
  a.term.localeCompare(b.term, 'pt-BR', { sensitivity: 'base' }),
)

export const { getTerm, byLetter, LETTERS, ALPHABET, neighbors, relatedTerms, TERM_COUNT } = navegacao(allTerms)
