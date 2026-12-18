import type { GlossaryTerm } from '~/types/glossario'

/**
 * Letra de agrupamento A-Z pra um nome de termo. Remove acentos, pega o 1º
 * caractere; se não for A-Z (número, símbolo, dígrafo estranho), cai em '#'.
 * Fonte de verdade pro campo `letter` — os grupos devem espelhar isto.
 */
export function glossaryLetter(term: string): string {
  const first = term
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .charAt(0)
    .toUpperCase()
  return /[A-Z]/.test(first) ? first : '#'
}

export function navegacao<T extends Pick<GlossaryTerm, 'slug' | 'letter' | 'term'>>(allTerms: T[]) {
  const bySlug = new Map(allTerms.map((t) => [t.slug, t]))

  /** Termo por slug (null = inexistente → 404 na página). */
  function getTerm(slug: string): T | null {
    return bySlug.get(slug) ?? null
  }

  /** Map letra → termos (já ordenados), pra montar as seções do hub A-Z. */
  const byLetter: Map<string, T[]> = (() => {
    const map = new Map<string, T[]>()
    for (const t of allTerms) {
      const key = t.letter || glossaryLetter(t.term)
      const bucket = map.get(key)
      if (bucket) bucket.push(t)
      else map.set(key, [t])
    }
    return map
  })()

  /** Letras COM termos, ordenadas (A-Z e '#' por último). */
  const LETTERS: string[] = [...byLetter.keys()].sort((a, b) => {
    if (a === '#') return 1
    if (b === '#') return -1
    return a.localeCompare(b)
  })

  /** Alfabeto completo pro nav sticky (letra sem termo fica desabilitada). */
  const ALPHABET: string[] = [
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    '#',
  ]

  /**
   * Navegação alfabética anterior/próximo (âncora de internal linking no rodapé
   * de cada termo). Retorna os vizinhos em `allTerms`.
   */
  function neighbors(slug: string): { prev: T | null; next: T | null } {
    const i = allTerms.findIndex((t) => t.slug === slug)
    if (i === -1) return { prev: null, next: null }
    return {
      prev: i > 0 ? allTerms[i - 1]! : null,
      next: i < allTerms.length - 1 ? allTerms[i + 1]! : null,
    }
  }

  /** Termos relacionados resolvidos (ignora slug quebrado). */
  function relatedTerms(term: Pick<GlossaryTerm, 'related'>): T[] {
    return term.related
      .map((s) => bySlug.get(s))
      .filter((t): t is T => !!t)
  }

  const TERM_COUNT = allTerms.length

  return { getTerm, byLetter, LETTERS, ALPHABET, neighbors, relatedTerms, TERM_COUNT }
}
