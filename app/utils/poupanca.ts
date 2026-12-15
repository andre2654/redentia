/**
 * A conta de /calculadora/poupanca: quanto rende a poupança com valor inicial
 * e depósito mensal (15/12/2026). Pura: só importa utils/rendaFixa.ts, que
 * também é pura (o node --test importa direto).
 *
 * Convenções (escritas também na página):
 *   - a poupança rende uma vez por mês, no aniversário de cada depósito. Dia
 *     quebrado não rende: a conta usa meses inteiros;
 *   - o valor inicial entra no dia 0; o depósito mensal entra no fim de cada
 *     mês, no aniversário do inicial, como em /calculadora/cdi. O depósito do
 *     último mês entra no dia do saque, sem render;
 *   - a taxa é o rendimento de um mês em %, já com a TR (a série 195 do SGS do
 *     Banco Central), e a conta supõe que ela se repete no prazo todo;
 *   - regra da remuneração (Lei 8.177/1991, art. 12, com a Lei 12.703/2012):
 *     com a Selic meta acima de 8,5% ao ano, 0,5% ao mês mais a TR; com a
 *     Selic em 8,5% ou menos, 70% da Selic meta, mensalizada, mais a TR;
 *   - pessoa física não paga imposto de renda sobre o rendimento (Lei
 *     8.981/1995, art. 68, III). Não há IOF.
 */
import { LIMIAR_SELIC_POUPANCA_RF, taxaMensalPoupancaRf } from './rendaFixa.ts'

export const MESES_MAX_POUPANCA = 600

export interface EntradaPoupanca {
  /** valor depositado no dia 0 (R$); pode ser 0 se houver depósito mensal */
  inicial: number
  /** depósito no fim de cada mês (R$) */
  mensal: number
  /** prazo em meses inteiros, de 1 a MESES_MAX_POUPANCA */
  meses: number
  /** rendimento de um mês, em %, já com a TR */
  taxaMensal: number
}

export interface ContaPoupanca {
  meses: number
  taxaMensal: number
  /** a taxa do mês repetida por 12 meses, em % */
  taxaAnual: number
  investido: number
  total: number
  rendimento: number
}

/** A taxa do mês composta por 12 meses, em %. */
export function taxaAnualDaPoupanca(taxaMensal: number): number | null {
  if (!Number.isFinite(taxaMensal) || taxaMensal < 0 || taxaMensal > 100) return null
  return ((1 + taxaMensal / 100) ** 12 - 1) * 100
}

function valida(e: EntradaPoupanca): boolean {
  if (!Number.isFinite(e.inicial) || e.inicial < 0 || !Number.isFinite(e.mensal) || e.mensal < 0) return false
  if (e.inicial + e.mensal <= 0) return false
  if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_POUPANCA) return false
  return taxaAnualDaPoupanca(e.taxaMensal) != null
}

function saldoEm(e: EntradaPoupanca, meses: number): number {
  const f = 1 + e.taxaMensal / 100
  let saldo = e.inicial
  for (let m = 1; m <= meses; m++) saldo = saldo * f + e.mensal
  return saldo
}

export function simularPoupanca(e: EntradaPoupanca): ContaPoupanca | null {
  if (!valida(e)) return null
  const investido = e.inicial + e.mensal * e.meses
  const total = saldoEm(e, e.meses)
  return {
    meses: e.meses,
    taxaMensal: e.taxaMensal,
    taxaAnual: taxaAnualDaPoupanca(e.taxaMensal)!,
    investido,
    total,
    rendimento: total - investido,
  }
}

export interface LinhaPoupanca { mes: number; investido: number; rendimento: number; total: number }

/** O saldo no tempo: mês a mês até 24 meses; acima disso, ano a ano e o último mês. */
export function evolucaoPoupanca(e: EntradaPoupanca): LinhaPoupanca[] {
  if (!valida(e)) return []
  const passos: number[] = []
  if (e.meses <= 24) for (let m = 1; m <= e.meses; m++) passos.push(m)
  else {
    for (let m = 12; m < e.meses; m += 12) passos.push(m)
    passos.push(e.meses)
  }
  return passos.map((mes) => {
    const investido = e.inicial + e.mensal * mes
    const total = saldoEm(e, mes)
    return { mes, investido, rendimento: total - investido, total }
  })
}

/** Qual regra vale com essa Selic meta: 0,5% ao mês ou 70% da Selic, sempre mais a TR. */
export function regraDaPoupanca(selicMetaAnual: number): 'meio-por-cento' | 'setenta-da-selic' | null {
  if (!Number.isFinite(selicMetaAnual) || selicMetaAnual < 0) return null
  return selicMetaAnual > LIMIAR_SELIC_POUPANCA_RF ? 'meio-por-cento' : 'setenta-da-selic'
}

/** O rendimento do mês pela regra, em %, com a TR informada (em % ao mês). */
export function taxaMensalPelaRegra(selicMetaAnual: number, trMensal: number): number | null {
  return taxaMensalPoupancaRf(selicMetaAnual, trMensal)
}
