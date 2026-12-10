/**
 * Juros compostos: a conta da calculadora /calculadora/juros-compostos (10/12/2026).
 *
 * Convenção (escrita também na página):
 *   - os juros são compostos todo mês, sobre o saldo do começo do mês;
 *   - o aporte mensal entra no FIM de cada mês, depois dos juros daquele mês
 *     (é a fórmula M = C × (1 + i)ⁿ + P × [((1 + i)ⁿ − 1) / i]);
 *   - taxa ao ano vira a taxa mensal equivalente, (1 + a)^(1/12) − 1, e não a/12;
 *   - "valor de hoje" desconta a inflação anual informada pelo prazo inteiro;
 *   - com a correção ligada, o aporte sobe pela inflação uma vez por ano
 *     (do 13º mês em diante, depois do 25º etc.).
 * Função pura, sem arredondamento no meio: só a formatação arredonda.
 */

export type UnidadeTaxa = 'ano' | 'mes'
export type UnidadePrazo = 'anos' | 'meses'

export interface EntradaJuros {
  /** valor inicial (R$) */
  inicial: number
  /** aporte mensal (R$) */
  mensal: number
  /** taxa em % (ao ano ou ao mês, conforme unidadeTaxa) */
  taxa: number
  unidadeTaxa?: UnidadeTaxa
  /** prazo (em anos ou meses, conforme unidadePrazo) */
  prazo: number
  unidadePrazo?: UnidadePrazo
  /** inflação em % ao ano, para o valor de hoje e a correção do aporte */
  inflacao?: number
  /** corrige o aporte pela inflação uma vez por ano */
  corrigirAporte?: boolean
}

export interface LinhaJuros {
  /** o mês do fim do período (12, 24… ou 1, 2…) */
  mes: number
  /** aporte feito no período (sem o valor inicial) */
  aportePeriodo: number
  /** juros ganhos no período */
  jurosPeriodo: number
  /** valor inicial + aportes até aqui */
  investido: number
  /** juros acumulados até aqui */
  juros: number
  /** saldo no fim do período */
  saldo: number
  /** saldo descontada a inflação até aqui */
  saldoHoje: number
}

export interface ResultadoJuros {
  meses: number
  /** taxa mensal em fração (0,01 = 1%) */
  taxaMensal: number
  /** taxa anual equivalente em fração */
  taxaAnual: number
  total: number
  investido: number
  juros: number
  /** total descontada a inflação do prazo (igual ao total sem inflação) */
  totalHoje: number
  /** linha por mês (mes = 1..n) */
  porMes: LinhaJuros[]
  /** linha por ano (12, 24…; o último pedaço entra se o prazo não fecha o ano) */
  porAno: LinhaJuros[]
}

/** % ao ano → taxa mensal equivalente (fração). */
export function mensalDeAnual(pctAno: number): number {
  return Math.pow(1 + pctAno / 100, 1 / 12) - 1
}

/** % ao mês → taxa anual equivalente (fração). */
export function anualDeMensal(pctMes: number): number {
  return Math.pow(1 + pctMes / 100, 12) - 1
}

export function mesesDoPrazo(prazo: number, unidade: UnidadePrazo = 'anos'): number {
  const n = unidade === 'meses' ? prazo : prazo * 12
  return Math.max(0, Math.round(n))
}

/** M = C × (1 + i)ⁿ + P × [((1 + i)ⁿ − 1) / i], i em fração, aporte no fim do mês. */
export function jcMontante(inicial: number, mensal: number, i: number, n: number): number {
  const f = Math.pow(1 + i, n)
  return i !== 0 ? inicial * f + (mensal * (f - 1)) / i : inicial + mensal * n
}

export function simularJuros(e: EntradaJuros): ResultadoJuros {
  const unidadeTaxa = e.unidadeTaxa ?? 'ano'
  const i = unidadeTaxa === 'mes' ? e.taxa / 100 : mensalDeAnual(e.taxa)
  const taxaAnual = Math.pow(1 + i, 12) - 1
  const n = mesesDoPrazo(e.prazo, e.unidadePrazo ?? 'anos')
  const infl = Math.max(0, e.inflacao ?? 0) / 100
  const inflMes = Math.pow(1 + infl, 1 / 12) - 1

  const porMes: LinhaJuros[] = []
  const porAno: LinhaJuros[] = []
  let saldo = e.inicial
  let investido = e.inicial
  let aporteAno = 0
  let jurosAno = 0
  for (let k = 1; k <= n; k++) {
    const jurosMes = saldo * i
    const aporte = e.corrigirAporte ? e.mensal * Math.pow(1 + infl, Math.floor((k - 1) / 12)) : e.mensal
    saldo += jurosMes + aporte
    investido += aporte
    aporteAno += aporte
    jurosAno += jurosMes
    const linha: LinhaJuros = {
      mes: k,
      aportePeriodo: aporte,
      jurosPeriodo: jurosMes,
      investido,
      juros: saldo - investido,
      saldo,
      saldoHoje: saldo / Math.pow(1 + inflMes, k),
    }
    porMes.push(linha)
    if (k % 12 === 0 || k === n) {
      porAno.push({ ...linha, aportePeriodo: aporteAno, jurosPeriodo: jurosAno })
      aporteAno = 0
      jurosAno = 0
    }
  }
  return {
    meses: n,
    taxaMensal: i,
    taxaAnual,
    total: saldo,
    investido,
    juros: saldo - investido,
    totalHoje: saldo / Math.pow(1 + inflMes, n),
    porMes,
    porAno,
  }
}

/** Juros simples sobre o capital: C × (1 + i × n). */
export function jurosSimples(inicial: number, i: number, n: number): number {
  return inicial * (1 + i * n)
}

/** Anos para dobrar: exato, ln 2 ÷ ln(1 + a). */
export function anosParaDobrar(pctAno: number): number {
  return Math.log(2) / Math.log(1 + pctAno / 100)
}

/** Aporte mensal (fim do mês) que leva de `inicial` à `meta` em n meses à taxa i. */
export function aporteParaMeta(meta: number, inicial: number, i: number, n: number): number {
  const f = Math.pow(1 + i, n)
  const falta = meta - inicial * f
  return i !== 0 ? (falta * i) / (f - 1) : falta / n
}

/** 'R$ 1.234' (inteiro). */
export function jcReais(v: number): string {
  return 'R$ ' + Math.round(v).toLocaleString('pt-BR')
}

/** 'R$ 1.126,83' (com centavos). */
export function jcCentavos(v: number): string {
  return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** '12,68%' a partir da fração. */
export function jcPct(fracao: number, casas = 2): string {
  return (fracao * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + '%'
}
