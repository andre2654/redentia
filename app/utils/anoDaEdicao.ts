/**
 * O ano que marca a edição de uma lista viva ("Maiores ROEs da Bolsa Brasileira
 * 2026"). O dado da lista é o de hoje, então o ano também é: escrito à mão, ele
 * envelhece calado na virada.
 *
 * A data é a de São Paulo. A Vercel roda em UTC e, às 21h do dia 31, já estaria
 * no ano seguinte. Na página, use `useAnoDaEdicao()`, que leva o ano do servidor
 * para o navegador.
 *
 * Ano que é um fato não passa por aqui: "Quem lucrou mais na B3 em 2026" e a
 * tabela de imposto de um ano continuam com o número escrito no texto.
 */
import { spISODate } from './format.ts'

/** Texto fixo, ou uma função do ano quando ele marca a edição. */
export type TextoDaEdicao = string | ((ano: number) => string)

export function anoDaEdicao(): number {
  return Number(spISODate().slice(0, 4))
}

export function textoDaEdicao(texto: TextoDaEdicao, ano: number): string {
  return typeof texto === 'function' ? texto(ano) : texto
}
