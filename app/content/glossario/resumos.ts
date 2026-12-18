import termos from '#build/biblioteca/termos'
import { navegacao } from './navegacao'

export const allTerms = termos
export const { getTerm, byLetter, LETTERS, ALPHABET, neighbors, relatedTerms, TERM_COUNT } = navegacao(allTerms)
