/**
 * A conta de /calculadora/ipca: corrigir um valor pela inflação do IPCA entre
 * dois meses (14/12/2026). Pura: só importa a série guardada
 * (utils/ipca-serie.ts), que também é pura (o node --test importa direto).
 *
 * Convenções (escritas também na página):
 *   - o mês é um número AAAAMM (201601 = janeiro de 2016);
 *   - a série é a variação mensal do IPCA em %, a série 433 do SGS do Banco
 *     Central, a partir de julho de 1994, o primeiro mês do real. Antes disso
 *     a moeda era outra, e a conta pediria conversão;
 *   - a correção multiplica (1 + IPCA do mês) de todos os meses do intervalo,
 *     INCLUINDO o mês inicial e o mês final. É a convenção da Calculadora do
 *     Cidadão do Banco Central, conferida em 14/12/2026 em três períodos
 *     (01/2020 a 12/2020 = 1,04517340; 07/1994 a 11/2026 = 9,02200300;
 *     01/2015 a 11/2026 = 1,90507420; 01/2016 a 11/2026 = 1,72134630). Ela
 *     escreve o índice com sete casas e um zero no fim; aqui são sete casas;
 *   - a média ao ano é a taxa composta que, repetida, dá a mesma correção:
 *     fator^(12 ÷ meses) − 1.
 */
import { IPCA_INICIO, IPCA_VARIACOES_GUARDADAS } from './ipca-serie.ts'

export interface SerieIpca {
  /** o mês do primeiro ponto, AAAAMM */
  inicio: number
  /** a variação de cada mês, em % */
  variacoes: readonly number[]
}

export const SERIE_IPCA_GUARDADA: SerieIpca = { inicio: IPCA_INICIO, variacoes: IPCA_VARIACOES_GUARDADAS }

export const MESES_DO_ANO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const

/** AAAAMM válido (mês de 1 a 12)? */
export function mesValido(ym: number): boolean {
  if (!Number.isInteger(ym)) return false
  const m = ym % 100
  return ym >= 100001 && m >= 1 && m <= 12
}

const ordinal = (ym: number) => Math.floor(ym / 100) * 12 + (ym % 100) - 1
const doOrdinal = (o: number) => Math.floor(o / 12) * 100 + (o % 12) + 1

/** O mês `n` meses depois (ou antes, com n negativo). */
export function somarMeses(ym: number, n: number): number {
  return doOrdinal(ordinal(ym) + n)
}

/** Quantos meses há de `de` a `ate`, contando os dois. */
export function mesesEntre(de: number, ate: number): number {
  return ordinal(ate) - ordinal(de) + 1
}

/** O último mês com IPCA publicado na série. */
export function ultimoMesIpca(serie: SerieIpca): number {
  return somarMeses(serie.inicio, serie.variacoes.length - 1)
}

/** "janeiro de 2016" */
export function mesPorExtenso(ym: number): string {
  return `${MESES_DO_ANO[(ym % 100) - 1]} de ${Math.floor(ym / 100)}`
}

/**
 * Lê a resposta do SGS ([{ data: '01/07/1994', valor: '6.84' }, ...]) e devolve
 * a série a partir de `inicio`. Null se faltar mês, se um valor não for número
 * ou se a série não começar em `inicio`: melhor a cópia guardada do que uma
 * série com buraco.
 */
export function lerSerieDoSgs(bruto: unknown, inicio = IPCA_INICIO): SerieIpca | null {
  if (!Array.isArray(bruto)) return null
  const variacoes: number[] = []
  let esperado = inicio
  for (const ponto of bruto) {
    const data = String((ponto as { data?: unknown })?.data ?? '')
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data)
    if (!m) return null
    const ym = Number(m[3]) * 100 + Number(m[2])
    if (ym < inicio) continue
    if (ym !== esperado) return null
    const bruta = (ponto as { valor?: unknown }).valor
    const v = typeof bruta === 'number' ? bruta : Number(String(bruta ?? '').replace(',', '.'))
    if (!Number.isFinite(v) || v <= -100 || v > 100) return null
    variacoes.push(v)
    esperado = somarMeses(esperado, 1)
  }
  return variacoes.length ? { inicio, variacoes } : null
}

/**
 * A série mais comprida entre a do Banco Central e a guardada, desde que as
 * duas concordem nos meses que têm em comum. Se a do Banco Central for mais
 * curta ou divergir do que já foi publicado, vale a guardada.
 */
export function escolherSerieIpca(doBc: SerieIpca | null, guardada: SerieIpca = SERIE_IPCA_GUARDADA): { serie: SerieIpca; fonte: 'bcb' | 'guardada' } {
  if (!doBc || doBc.inicio !== guardada.inicio || doBc.variacoes.length < guardada.variacoes.length) return { serie: guardada, fonte: 'guardada' }
  const igual = guardada.variacoes.every((v, i) => Math.abs(v - doBc.variacoes[i]!) < 0.005)
  return igual ? { serie: doBc, fonte: 'bcb' } : { serie: guardada, fonte: 'guardada' }
}

export interface ContaIpca {
  de: number
  ate: number
  /** meses de inflação na conta, contando o inicial e o final */
  meses: number
  valor: number
  /** o índice de correção: o produto de (1 + IPCA) dos meses */
  fator: number
  corrigido: number
  /** a inflação do período, em fração (0,73 = 73%) */
  variacao: number
  /** a inflação média ao ano, composta, em fração */
  mediaAnual: number
  /** quanto do poder de compra o valor parado perdeu, em fração */
  perdaDoPoderDeCompra: number
  /** o valor de `ate` em dinheiro de `de`: valor ÷ fator */
  equivalenteNoInicio: number
}

function fatorEntre(serie: SerieIpca, de: number, ate: number): number {
  let f = 1
  const i0 = mesesEntre(serie.inicio, de) - 1
  const i1 = mesesEntre(serie.inicio, ate) - 1
  for (let i = i0; i <= i1; i++) f *= 1 + serie.variacoes[i]! / 100
  return f
}

/** Corrige `valor` pelo IPCA de `de` a `ate` (os dois meses entram). */
export function corrigirPeloIpca(serie: SerieIpca, valor: number, de: number, ate: number): ContaIpca | null {
  if (!Number.isFinite(valor) || valor <= 0) return null
  if (!mesValido(de) || !mesValido(ate)) return null
  if (de < serie.inicio || ate > ultimoMesIpca(serie) || de > ate) return null
  const meses = mesesEntre(de, ate)
  const fator = fatorEntre(serie, de, ate)
  return {
    de,
    ate,
    meses,
    valor,
    fator,
    corrigido: valor * fator,
    variacao: fator - 1,
    mediaAnual: fator ** (12 / meses) - 1,
    perdaDoPoderDeCompra: 1 - 1 / fator,
    equivalenteNoInicio: valor / fator,
  }
}

export interface LinhaAnoIpca {
  ano: number
  /** meses desse ano que entram na conta */
  meses: number
  /** a inflação desses meses, em fração */
  variacao: number
  /** o valor corrigido até o último mês desse ano que entra na conta */
  valor: number
}

/** A correção ano a ano: a inflação dos meses de cada ano e o valor acumulado. */
export function porAnoIpca(serie: SerieIpca, valor: number, de: number, ate: number): LinhaAnoIpca[] {
  if (!corrigirPeloIpca(serie, valor, de, ate)) return []
  const linhas: LinhaAnoIpca[] = []
  let acumulado = valor
  for (let ano = Math.floor(de / 100); ano <= Math.floor(ate / 100); ano++) {
    const a = Math.max(de, ano * 100 + 1)
    const b = Math.min(ate, ano * 100 + 12)
    const f = fatorEntre(serie, a, b)
    acumulado *= f
    linhas.push({ ano, meses: mesesEntre(a, b), variacao: f - 1, valor: acumulado })
  }
  return linhas
}

/** O valor mês a mês: o ponto 0 é o valor informado, o último é o corrigido. */
export function curvaIpca(serie: SerieIpca, valor: number, de: number, ate: number): number[] {
  if (!corrigirPeloIpca(serie, valor, de, ate)) return []
  const pontos = [valor]
  let v = valor
  const i0 = mesesEntre(serie.inicio, de) - 1
  const i1 = mesesEntre(serie.inicio, ate) - 1
  for (let i = i0; i <= i1; i++) {
    v *= 1 + serie.variacoes[i]! / 100
    pontos.push(v)
  }
  return pontos
}

/** O IPCA de um ano fechado (janeiro a dezembro), em fração; null se o ano não está inteiro na série. */
export function ipcaDoAno(serie: SerieIpca, ano: number): number | null {
  const de = ano * 100 + 1
  const ate = ano * 100 + 12
  if (de < serie.inicio || ate > ultimoMesIpca(serie)) return null
  return fatorEntre(serie, de, ate) - 1
}

/** O IPCA acumulado nos 12 meses que terminam no último mês publicado, em fração. */
export function ipca12Meses(serie: SerieIpca): number | null {
  const ate = ultimoMesIpca(serie)
  const de = somarMeses(ate, -11)
  if (de < serie.inicio) return null
  return fatorEntre(serie, de, ate) - 1
}

/** "201601", "2016-01" ou "01/2016" → 201601. Lixo → NaN. */
export function mesDoLink(texto: string): number {
  const s = String(texto ?? '').trim()
  let m = /^(\d{4})-?(\d{2})$/.exec(s)
  let ym = m ? Number(m[1]) * 100 + Number(m[2]) : Number.NaN
  if (!m) {
    m = /^(\d{1,2})\/(\d{4})$/.exec(s)
    if (m) ym = Number(m[2]) * 100 + Number(m[1])
  }
  return mesValido(ym) ? ym : Number.NaN
}
