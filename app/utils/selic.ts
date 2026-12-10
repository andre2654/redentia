/**
 * A conta de /calculadora/selic: quanto rende o Tesouro Selic, com valor
 * inicial e aporte mensal, líquido de IR, IOF e taxa de custódia (10/12/2026).
 * Pura: só importa utils/rendaFixa.ts e utils/cdi.ts, que também são puras
 * (o node --test importa direto).
 *
 * Convenções (escritas também na página):
 *   - o Tesouro Selic rende a Selic de cada dia útil mais a taxa contratada na
 *     compra (que pode ser 0, positiva ou negativa). Ao ano:
 *     (1 + Selic) × (1 + taxa) − 1. A Selic é a efetiva, anualizada na base de
 *     252 dias úteis (série 1178 do SGS);
 *   - prazo, aporte no fim do mês, IOF e IR aplicação por aplicação: as mesmas
 *     de utils/cdi.ts (N meses = round(N × 365 ÷ 12) dias corridos);
 *   - IR sobre o rendimento bruto menos o IOF, como no material do Tesouro
 *     Direto; a custódia sai depois, à parte;
 *   - taxa de custódia da B3: 0,20% ao ano, pro rata, só sobre o saldo do
 *     Tesouro Selic que passar de R$ 10.000 (tarifas do Tesouro Direto na B3,
 *     lidas em 10/12/2026). A B3 provisiona todo dia e cobra no resgate; aqui
 *     ela é somada mês a mês sobre o saldo bruto do início de cada mês;
 *   - poupança, para comparar: a taxa do mês informada (com a TR), composta
 *     por mês completo, aporte no fim do mês, isenta de IR.
 */
import { irRegressivoRf, iofRegressivoRf, prazoEmDiasRf } from './rendaFixa.ts'
import { diaDoAporteCdi, taxasDoPercentualCdi } from './cdi.ts'

export const MESES_MAX_SELIC = 600
export const CUSTODIA_ANUAL_SELIC = 0.002
export const LIMITE_ISENTO_CUSTODIA_SELIC = 10_000

export interface EntradaSelic {
  /** valor aplicado no dia 0 (R$); pode ser 0 se houver aporte */
  inicial: number
  /** aporte no fim de cada mês (R$) */
  mensal: number
  /** prazo em meses inteiros, de 1 a MESES_MAX_SELIC */
  meses: number
  /** Selic efetiva em % ao ano (base 252) */
  selicAnual: number
  /** a taxa do título acima (ou abaixo) da Selic, % ao ano */
  adicional: number
  /** false: sem taxa de custódia (corretora ou situação que isenta) */
  custodia: boolean
}

export interface ContaSelic {
  meses: number
  dias: number
  taxaAnual: number
  taxaMensal: number
  investido: number
  bruto: number
  rendimentoBruto: number
  iof: number
  ir: number
  custodia: number
  liquido: number
  rendimentoLiquido: number
  /** IR ÷ (rendimento − IOF): a alíquota média das aplicações (fração) */
  aliquotaMediaIr: number
  aplicacoes: number
}

/** A taxa do Tesouro Selic em % ao ano e % ao mês. */
export function taxasTesouroSelic(selicAnual: number, adicional: number): { anual: number; mensal: number } | null {
  if (!Number.isFinite(selicAnual) || selicAnual <= -100) return null
  if (!Number.isFinite(adicional) || adicional <= -100) return null
  const anual = ((1 + selicAnual / 100) * (1 + adicional / 100) - 1) * 100
  if (anual <= -100) return null
  const mensal = ((1 + anual / 100) ** (1 / 12) - 1) * 100
  return { anual, mensal }
}

interface Lote { valor: number; entra: number }

function lotesDa(e: EntradaSelic, inicial: number, mensal: number): Lote[] {
  const lotes: Lote[] = []
  if (inicial > 0) lotes.push({ valor: inicial, entra: 0 })
  if (mensal > 0) for (let k = 1; k <= e.meses; k++) lotes.push({ valor: mensal, entra: diaDoAporteCdi(k) })
  return lotes
}

export function simularSelic(e: EntradaSelic): ContaSelic | null {
  if (!Number.isFinite(e.inicial) || e.inicial < 0 || !Number.isFinite(e.mensal) || e.mensal < 0) return null
  const inicial = e.inicial > 0 ? e.inicial : 0
  const mensal = e.mensal > 0 ? e.mensal : 0
  if (inicial + mensal <= 0) return null
  if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_SELIC) return null
  const taxas = taxasTesouroSelic(e.selicAnual, e.adicional)
  if (!taxas) return null
  const dias = prazoEmDiasRf(e.meses, 'meses')
  const fatorAno = 1 + taxas.anual / 100
  const lotes = lotesDa(e, inicial, mensal)

  let investido = 0
  let bruto = 0
  let iof = 0
  let ir = 0
  for (const l of lotes) {
    const idade = dias - l.entra
    const b = l.valor * fatorAno ** (idade / 365)
    const rend = b - l.valor
    const iofLote = rend > 0 ? rend * iofRegressivoRf(idade) : 0
    const irLote = rend - iofLote > 0 ? (rend - iofLote) * irRegressivoRf(idade) : 0
    investido += l.valor
    bruto += b
    iof += iofLote
    ir += irLote
  }

  // custódia: mês a mês, sobre o saldo bruto do início do mês acima de R$ 10.000
  let custodia = 0
  if (e.custodia) {
    for (let m = 0; m < e.meses; m++) {
      const ini = diaDoAporteCdi(m)
      const fim = diaDoAporteCdi(m + 1)
      let saldo = 0
      for (const l of lotes) if (l.entra <= ini) saldo += l.valor * fatorAno ** ((ini - l.entra) / 365)
      const excedente = saldo - LIMITE_ISENTO_CUSTODIA_SELIC
      if (excedente > 0) custodia += excedente * ((1 + CUSTODIA_ANUAL_SELIC) ** ((fim - ini) / 365) - 1)
    }
  }

  const rendimentoBruto = bruto - investido
  const liquido = bruto - iof - ir - custodia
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
    custodia,
    liquido,
    rendimentoLiquido: liquido - investido,
    aliquotaMediaIr: baseIr > 0 ? ir / baseIr : 0,
    aplicacoes: lotes.length,
  }
}

/** A poupança com o mesmo dinheiro: taxa do mês (com a TR), aporte no fim do mês, sem IR. */
export function poupancaComAportes(inicial: number, mensal: number, meses: number, taxaMensal: number): number | null {
  if (!Number.isFinite(inicial) || inicial < 0 || !Number.isFinite(mensal) || mensal < 0) return null
  if (!Number.isInteger(meses) || meses < 1 || !Number.isFinite(taxaMensal) || taxaMensal < 0) return null
  if (inicial + mensal <= 0) return null
  const f = 1 + taxaMensal / 100
  let saldo = inicial
  for (let m = 1; m <= meses; m++) saldo = saldo * f + mensal
  return saldo
}

/** Um CDB a X% do CDI com o mesmo dinheiro, para comparar (taxa em % ao ano). */
export function taxaCdbParaComparar(cdiAnual: number, percentual: number): number | null {
  return taxasDoPercentualCdi(cdiAnual, percentual)?.anual ?? null
}

export interface LinhaSelic { mes: number; investido: number; bruto: number; descontos: number; liquido: number }

/** O resgate em cada marco: mês a mês até 24, depois ano a ano e o último mês. */
export function evolucaoSelic(e: EntradaSelic): LinhaSelic[] {
  if (!simularSelic(e)) return []
  const marcos: number[] = []
  if (e.meses <= 24) for (let m = 1; m <= e.meses; m++) marcos.push(m)
  else {
    for (let m = 12; m < e.meses; m += 12) marcos.push(m)
    marcos.push(e.meses)
  }
  return marcos.map((m) => {
    const c = simularSelic({ ...e, meses: m })!
    return { mes: m, investido: c.investido, bruto: c.bruto, descontos: c.iof + c.ir + c.custodia, liquido: c.liquido }
  })
}
