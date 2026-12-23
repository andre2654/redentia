/**
 * A conta de /calculadora/cdb: CDB, LCI/LCA e poupança para um valor e um prazo.
 * Pura, sem fetch e sem import (o node --test importa este arquivo direto).
 *
 * Convenção de dias: o prazo conta em DIAS CORRIDOS, e a taxa anual do título
 * rende por dias corridos ÷ 365 (a mesma de /quanto-rende). Meses viram
 * round(meses × 365 ÷ 12) dias (12 meses = 365, 6 meses = 183) e anos, 365 por
 * ano. O "% do CDI" é aplicado à taxa do CDI por dia útil (base 252) e
 * anualizado na mesma base: é como o mercado escreve "110% do CDI". O site não
 * tem calendário de feriados, então o dia útil só entra nessa conversão.
 *
 * IR (CDB): a tabela regressiva da Lei 11.033/2004, art. 1º, pelo prazo em dias
 * corridos: 22,5% até 180, 20% de 181 a 360, 17,5% de 361 a 720, 15% acima de 720.
 * A base é o rendimento líquido do IOF (Lei 8.981/1995, art. 65, § 1º).
 * IOF: a tabela do anexo do Decreto 6.306/2007, de 96% do rendimento no 1º dia
 * a 0% no 30º. Só entra na conta do CDB; a conta não aplica IOF em LCI e LCA.
 *
 * IR (LCI e LCA, pessoa física): depende de quando o título foi emitido (Lei
 * 15.588/2026, arts. 36, 38 e 40, IV). Emitido e pago até 31/12/2026: isento,
 * mesmo se revendido depois. Emitido a partir de 1º/01/2027: 5% na fonte sobre o
 * rendimento, em qualquer prazo. A regra é a mesma para CRI, CRA e LIG; a lei não
 * cita LCD nem debênture incentivada.
 *
 * Poupança (Lei 8.177/1991, art. 12, redação da Lei 12.703/2012): com a meta da
 * Selic acima de 8,5% ao ano, 0,5% ao mês; igual ou abaixo, 70% da meta
 * mensalizada. Mais a TR, que aqui é um número informado (a página sugere a TR
 * implícita na série 195 do SGS quando a tem). A parcela adicional e a TR são
 * compostas. Rende por mês completo (o aniversário): o que passa do último
 * aniversário não rende. Isenta de IR para pessoa física (Lei 8.981/1995, art. 68, III).
 */

export type UnidadePrazoRf = 'dias' | 'meses' | 'anos'
export type IndexadorRf = 'cdi' | 'pre' | 'ipca'
export type TituloRf = 'cdb' | 'lci'
/** Quando a LCI ou LCA foi emitida: 2026 é até 31/12/2026; 2027, daí em diante. */
export type EmissaoRf = 2026 | 2027

/** Os indicadores da conta, em % ao ano. */
export interface PremissasRf {
  cdiAnual: number
  ipcaAnual: number
}

/** [até quantos dias, alíquota]. Lei 11.033/2004, art. 1º. */
export const FAIXAS_IR_RENDA_FIXA: readonly (readonly [number, number])[] = [
  [180, 0.225],
  [360, 0.2],
  [720, 0.175],
  [Number.POSITIVE_INFINITY, 0.15],
]

/** % do rendimento retido de IOF no dia N (índice 0 = dia 1). Anexo do Decreto 6.306/2007. */
export const TABELA_IOF_REGRESSIVO: readonly number[] = [
  96, 93, 90, 86, 83, 80, 76, 73, 70, 66,
  63, 60, 56, 53, 50, 46, 43, 40, 36, 33,
  30, 26, 23, 20, 16, 13, 10, 6, 3, 0,
]

export const LIMIAR_SELIC_POUPANCA_RF = 8.5

export function prazoEmDiasRf(qtd: number, unidade: UnidadePrazoRf): number {
  if (!Number.isFinite(qtd) || qtd <= 0) return 0
  if (unidade === 'dias') return Math.round(qtd)
  if (unidade === 'meses') return Math.round((qtd * 365) / 12)
  return Math.round(qtd * 365)
}

export function irRegressivoRf(dias: number): number {
  for (const [ate, aliq] of FAIXAS_IR_RENDA_FIXA) if (dias <= ate) return aliq
  return 0.15
}

/** A alíquota de IR da LCI ou LCA, pela emissão. Lei 15.588/2026, arts. 36 e 38. */
export function irLciLcaRf(emissao: EmissaoRf): number {
  return emissao === 2027 ? 0.05 : 0
}

/** A emissão de um título feito `dias` corridos depois de `inicio` (AAAA-MM-DD, o dia em São Paulo). */
export function emissaoNoDiaRf(inicio: string, dias = 0): EmissaoRf {
  return Date.parse(inicio) + dias * 86_400_000 >= Date.parse('2027-01-01') ? 2027 : 2026
}

/** O `emitida` do link ou da conta guardada. Outro valor não escolhe nada. */
export function emissaoDoLinkRf(v: unknown): EmissaoRf | null {
  const n = Number(v)
  return n === 2026 || n === 2027 ? n : null
}

/** Fração do rendimento retida de IOF num resgate com `dias` corridos. */
export function iofRegressivoRf(dias: number): number {
  if (!Number.isFinite(dias) || dias < 1) return 0
  if (dias >= 30) return 0
  return (TABELA_IOF_REGRESSIVO[Math.floor(dias) - 1] ?? 0) / 100
}

/** "X% do CDI" ao ano: o CDI por dia útil × X, composto em 252 dias. Em %. */
export function taxaPercentualDoCdiRf(cdiAnual: number, percentual: number): number {
  const diario = (1 + cdiAnual / 100) ** (1 / 252) - 1
  return ((1 + diario * (percentual / 100)) ** 252 - 1) * 100
}

/** A taxa do título em % ao ano. `taxa`: % do CDI, % ao ano (pré) ou a taxa acima do IPCA. */
export function taxaAnualDoTituloRf(indexador: IndexadorRf, taxa: number, premissas: PremissasRf): number | null {
  if (!Number.isFinite(taxa) || taxa < 0) return null
  if (indexador === 'cdi') {
    if (!Number.isFinite(premissas.cdiAnual) || premissas.cdiAnual <= -100) return null
    return taxaPercentualDoCdiRf(premissas.cdiAnual, taxa)
  }
  if (indexador === 'pre') return taxa
  if (!Number.isFinite(premissas.ipcaAnual) || premissas.ipcaAnual <= -100) return null
  return ((1 + premissas.ipcaAnual / 100) * (1 + taxa / 100) - 1) * 100
}

export interface EntradaRf {
  valor: number
  dias: number
  titulo: TituloRf
  /** quando a LCI ou LCA foi emitida; no CDB não muda a conta */
  emissao: EmissaoRf
  indexador: IndexadorRf
  taxa: number
  premissas: PremissasRf
}

export interface ContaRf {
  valor: number
  dias: number
  titulo: TituloRf
  /** a taxa do título, % ao ano */
  taxaAnual: number
  bruto: number
  rendimentoBruto: number
  aliquotaIof: number
  iof: number
  aliquotaIr: number
  ir: number
  liquido: number
  rendimentoLiquido: number
  /** frações: 0,1155 = 11,55% */
  rentabilidadeLiquidaPeriodo: number
  rentabilidadeLiquidaAno: number
}

function anualiza(fatorPeriodo: number, dias: number): number {
  return fatorPeriodo ** (365 / dias) - 1
}

export function simularRendaFixa(e: EntradaRf): ContaRf | null {
  if (!Number.isFinite(e.valor) || e.valor <= 0) return null
  if (!Number.isFinite(e.dias) || e.dias < 1) return null
  const taxaAnual = taxaAnualDoTituloRf(e.indexador, e.taxa, e.premissas)
  if (taxaAnual == null || !Number.isFinite(taxaAnual)) return null
  const bruto = e.valor * (1 + taxaAnual / 100) ** (e.dias / 365)
  const rendimentoBruto = bruto - e.valor
  const lci = e.titulo === 'lci'
  const aliquotaIof = lci ? 0 : iofRegressivoRf(e.dias)
  const iof = rendimentoBruto > 0 ? rendimentoBruto * aliquotaIof : 0
  const aliquotaIr = lci ? irLciLcaRf(e.emissao) : irRegressivoRf(e.dias)
  const ir = rendimentoBruto - iof > 0 ? (rendimentoBruto - iof) * aliquotaIr : 0
  const liquido = bruto - iof - ir
  return {
    valor: e.valor,
    dias: e.dias,
    titulo: e.titulo,
    taxaAnual,
    bruto,
    rendimentoBruto,
    aliquotaIof,
    iof,
    aliquotaIr,
    ir,
    liquido,
    rendimentoLiquido: liquido - e.valor,
    rentabilidadeLiquidaPeriodo: liquido / e.valor - 1,
    rentabilidadeLiquidaAno: anualiza(liquido / e.valor, e.dias),
  }
}

/**
 * A taxa que o OUTRO tipo de título (mesmo indexador, mesmo prazo) precisa
 * para entregar o mesmo líquido. LCI de 85% do CDI em 365 dias → o CDB de
 * Y% do CDI que empata; `e.emissao` diz de quando é a LCI, nos dois sentidos.
 * Busca por bisseção (a conta é monótona na taxa).
 */
export function equivalenciaRf(e: EntradaRf, para: TituloRf): number | null {
  const base = simularRendaFixa(e)
  if (!base) return null
  if (para === e.titulo) return e.taxa
  const alvo = base.liquido
  const liquidoCom = (t: number) => simularRendaFixa({ ...e, titulo: para, taxa: t })?.liquido ?? Number.NaN
  let lo = 0
  let hi = Math.max(10, e.taxa * 4 + 50)
  if (!(liquidoCom(lo) <= alvo)) return 0
  for (let i = 0; i < 40 && liquidoCom(hi) < alvo; i++) hi *= 2
  if (!(liquidoCom(hi) >= alvo)) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (liquidoCom(mid) < alvo) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** A remuneração da poupança ao mês, em %. TR em % ao mês. */
export function taxaMensalPoupancaRf(selicMetaAnual: number, trMensal: number): number | null {
  if (!Number.isFinite(selicMetaAnual) || selicMetaAnual < 0) return null
  if (!Number.isFinite(trMensal) || trMensal < 0) return null
  const adicional = selicMetaAnual > LIMIAR_SELIC_POUPANCA_RF
    ? 0.005
    : (1 + (0.7 * selicMetaAnual) / 100) ** (1 / 12) - 1
  return ((1 + adicional) * (1 + trMensal / 100) - 1) * 100
}

/** A TR que a série 195 (rendimento do período, com a TR) traz embutida. Nunca negativa. */
export function trImplicitaRf(poupancaMensal: number, selicMetaAnual: number): number | null {
  const semTr = taxaMensalPoupancaRf(selicMetaAnual, 0)
  if (semTr == null || !Number.isFinite(poupancaMensal)) return null
  const tr = ((1 + poupancaMensal / 100) / (1 + semTr / 100) - 1) * 100
  return Math.max(0, Math.round(tr * 10_000) / 10_000)
}

export interface ContaPoupancaRf {
  valor: number
  dias: number
  meses: number
  taxaMensal: number
  liquido: number
  rendimentoLiquido: number
  rentabilidadeLiquidaPeriodo: number
  rentabilidadeLiquidaAno: number
}

/** Meses completos (aniversários) dentro de `dias` corridos. */
export function mesesCompletosRf(dias: number): number {
  return Math.floor((dias * 12) / 365 + 1e-9)
}

export function simularPoupancaRf(valor: number, dias: number, selicMetaAnual: number, trMensal: number): ContaPoupancaRf | null {
  if (!Number.isFinite(valor) || valor <= 0 || !Number.isFinite(dias) || dias < 1) return null
  const taxaMensal = taxaMensalPoupancaRf(selicMetaAnual, trMensal)
  if (taxaMensal == null) return null
  const meses = mesesCompletosRf(dias)
  const liquido = valor * (1 + taxaMensal / 100) ** meses
  return {
    valor,
    dias,
    meses,
    taxaMensal,
    liquido,
    rendimentoLiquido: liquido - valor,
    rentabilidadeLiquidaPeriodo: liquido / valor - 1,
    rentabilidadeLiquidaAno: anualiza(liquido / valor, dias),
  }
}

/* ——— números no formato brasileiro ——— */

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "R$ 11.155,00" */
export function reaisRf(v: number): string {
  return `R$ ${nf2.format(Math.round(v * 100) / 100)}`
}

/** 0,1155 → "11,55%"; 13.65 (já em %) com `jaEmPct` → "13,65%" */
export function pctRf(v: number, jaEmPct = false, casas = 2): string {
  const n = jaEmPct ? v : v * 100
  return `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)}%`
}

/** "13,65" ou "13.65" ou "10.000" (milhar) → número. Vazio ou lixo → NaN. */
export function numeroBrRf(texto: string, milhar = false): number {
  let s = String(texto ?? '').trim().replace(/\s|R\$|%/g, '')
  if (!s) return Number.NaN
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (milhar) s = s.replace(/\./g, '')
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN
}

/**
 * O valor em reais que vem na query. Aceita o formato brasileiro ("10.000",
 * "10.000,50") e o número cru do link de uma conta guardada ("10000.5"): um
 * ponto seguido de um ou dois algarismos no fim é centavo, nunca milhar.
 */
export function reaisDoLinkRf(texto: string): number {
  const s = String(texto ?? '').trim()
  return /^\d+\.\d{1,2}$/.test(s) ? Number(s) : numeroBrRf(s, true)
}
