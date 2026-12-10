/**
 * A conta de /calculadora/cdi: quanto rende um percentual do CDI, com valor
 * inicial e aporte mensal, líquido de IR (10/12/2026).
 * Pura: só importa utils/rendaFixa.ts, que também é pura (o node --test
 * importa os dois direto).
 *
 * Convenções (escritas também na página):
 *   - "X% do CDI" é o CDI por dia útil × X, composto em 252 dias
 *     (taxaPercentualDoCdiRf, a mesma conta de /calculadora/cdb);
 *   - o prazo conta em dias corridos sobre 365; N meses = round(N × 365 ÷ 12)
 *     dias, como em /calculadora/cdb;
 *   - o aporte mensal entra no FIM de cada mês, como em
 *     /calculadora/juros-compostos: o aporte do mês k entra no dia
 *     round(k × 365 ÷ 12), e o do último mês entra no dia do resgate, sem render;
 *   - cada aplicação (o valor inicial e cada aporte) tem o próprio prazo no
 *     resgate, então o próprio IOF (resgate em menos de 30 dias) e a própria
 *     alíquota de IR da tabela regressiva (Lei 11.033/2004). É assim que o banco
 *     retém: aplicação por aplicação;
 *   - título isento (LCI e LCA para pessoa física): sem IR e sem IOF nesta conta.
 */
import {
  irRegressivoRf,
  iofRegressivoRf,
  prazoEmDiasRf,
  taxaPercentualDoCdiRf,
} from './rendaFixa.ts'

export const MESES_MAX_CDI = 600

export interface EntradaCdi {
  /** valor aplicado no dia 0 (R$); pode ser 0 se houver aporte */
  inicial: number
  /** aporte no fim de cada mês (R$) */
  mensal: number
  /** prazo em meses inteiros, de 1 a MESES_MAX_CDI */
  meses: number
  /** percentual do CDI: 100 = o CDI inteiro */
  percentual: number
  /** CDI em % ao ano */
  cdiAnual: number
  /** true: LCI ou LCA, sem IR para pessoa física */
  isento: boolean
}

export interface ContaCdi {
  meses: number
  dias: number
  /** a taxa do título em % ao ano */
  taxaAnual: number
  /** a taxa do título em % ao mês, equivalente composta */
  taxaMensal: number
  investido: number
  bruto: number
  rendimentoBruto: number
  iof: number
  ir: number
  liquido: number
  rendimentoLiquido: number
  /** IR ÷ rendimento depois do IOF: a alíquota média de todas as aplicações (fração) */
  aliquotaMediaIr: number
  /** quantas aplicações entraram (o inicial, se > 0, e os aportes) */
  aplicacoes: number
}

/** Dia (corrido) em que entra o aporte do fim do mês k. */
export function diaDoAporteCdi(k: number): number {
  return Math.round((k * 365) / 12)
}

/** A taxa de X% do CDI em % ao ano e % ao mês. */
export function taxasDoPercentualCdi(cdiAnual: number, percentual: number): { anual: number; mensal: number } | null {
  if (!Number.isFinite(cdiAnual) || cdiAnual <= -100 || !Number.isFinite(percentual) || percentual < 0) return null
  const anual = taxaPercentualDoCdiRf(cdiAnual, percentual)
  const mensal = ((1 + anual / 100) ** (1 / 12) - 1) * 100
  return { anual, mensal }
}

export function simularCdi(e: EntradaCdi): ContaCdi | null {
  const inicial = Number.isFinite(e.inicial) && e.inicial > 0 ? e.inicial : 0
  const mensal = Number.isFinite(e.mensal) && e.mensal > 0 ? e.mensal : 0
  if (!Number.isFinite(e.inicial) || e.inicial < 0 || !Number.isFinite(e.mensal) || e.mensal < 0) return null
  if (inicial + mensal <= 0) return null
  if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_CDI) return null
  const taxas = taxasDoPercentualCdi(e.cdiAnual, e.percentual)
  if (!taxas) return null
  const dias = prazoEmDiasRf(e.meses, 'meses')
  const fatorAno = 1 + taxas.anual / 100

  const lotes: { valor: number; idade: number }[] = []
  if (inicial > 0) lotes.push({ valor: inicial, idade: dias })
  if (mensal > 0) for (let k = 1; k <= e.meses; k++) lotes.push({ valor: mensal, idade: dias - diaDoAporteCdi(k) })

  let investido = 0
  let bruto = 0
  let iof = 0
  let ir = 0
  for (const l of lotes) {
    const b = l.valor * fatorAno ** (l.idade / 365)
    const rend = b - l.valor
    const iofLote = !e.isento && rend > 0 ? rend * iofRegressivoRf(l.idade) : 0
    const irLote = !e.isento && rend - iofLote > 0 ? (rend - iofLote) * irRegressivoRf(l.idade) : 0
    investido += l.valor
    bruto += b
    iof += iofLote
    ir += irLote
  }
  const rendimentoBruto = bruto - investido
  const liquido = bruto - iof - ir
  const baseIr = rendimentoBruto - iof
  return {
    meses: e.meses,
    dias,
    taxaAnual: taxas.anual,
    taxaMensal: taxas.mensal,
    investido,
    bruto,
    rendimentoBruto,
    iof,
    ir,
    liquido,
    rendimentoLiquido: liquido - investido,
    aliquotaMediaIr: baseIr > 0 ? ir / baseIr : 0,
    aplicacoes: lotes.length,
  }
}

export interface LinhaCdi {
  mes: number
  investido: number
  bruto: number
  imposto: number
  liquido: number
}

/**
 * O resgate em cada marco: mês a mês até 24 meses, depois ano a ano, e sempre
 * o último mês. Cada linha é um resgate de verdade naquele mês (o IR de cada
 * aplicação pela idade dela naquele dia), não uma fatia da conta final.
 */
export function evolucaoCdi(e: EntradaCdi): LinhaCdi[] {
  if (!simularCdi(e)) return []
  const marcos: number[] = []
  if (e.meses <= 24) for (let m = 1; m <= e.meses; m++) marcos.push(m)
  else {
    for (let m = 12; m < e.meses; m += 12) marcos.push(m)
    marcos.push(e.meses)
  }
  return marcos.map((m) => {
    const c = simularCdi({ ...e, meses: m })!
    return { mes: m, investido: c.investido, bruto: c.bruto, imposto: c.iof + c.ir, liquido: c.liquido }
  })
}

/** "1 ano e 6 meses", "2 anos", "8 meses" */
export function mesesPorExtensoCdi(meses: number): string {
  const a = Math.floor(meses / 12)
  const m = meses % 12
  const pa = a === 0 ? '' : a === 1 ? '1 ano' : `${a} anos`
  const pm = m === 0 ? '' : m === 1 ? '1 mês' : `${m} meses`
  return pa && pm ? `${pa} e ${pm}` : pa || pm || '0 meses'
}
