/**
 * A conta de /calculadora/renda-fixa: o mesmo dinheiro, no mesmo prazo, em
 * quatro lugares, lado a lado (15/12/2026). Não tem matemática própria: chama
 * as contas que já existem e põe os resultados na mesma régua.
 *   - CDB a X% do CDI, com IR e IOF: utils/cdi.ts (simularCdi);
 *   - LCI ou LCA a Y% do CDI, isenta se emitida até 31/12/2026 e com 5% de IR
 *     se emitida a partir de 2027 (cada aporte pela sua data): utils/cdi.ts;
 *   - Tesouro Selic, com IR, IOF e a custódia da B3: utils/selic.ts;
 *   - poupança, isenta de IR: utils/poupanca.ts.
 * Pura: fora um tipo, só importa esses três, que também são puros (o node
 * --test importa direto).
 *
 * Convenções: as de cada conta (aporte no fim do mês, prazo em dias corridos
 * sobre 365 nos títulos, mês inteiro na poupança). "Descontos" é o que sai do
 * bruto: IR, IOF e, no Tesouro Selic, a custódia. A ordem é do maior líquido
 * para o menor; em empate, vale a ordem CDB, LCI, Tesouro Selic, poupança.
 */
import { simularCdi } from './cdi.ts'
import type { EmissaoRf } from './rendaFixa.ts'
import { simularSelic } from './selic.ts'
import { simularPoupanca } from './poupanca.ts'

export type ProdutoRf = 'cdb' | 'lci' | 'selic' | 'poupanca'

export const MESES_MAX_COMPARAR = 600

export interface EntradaComparar {
  /** valor aplicado no dia 0 (R$); pode ser 0 se houver aporte */
  inicial: number
  /** aporte no fim de cada mês (R$) */
  mensal: number
  /** prazo em meses inteiros, de 1 a MESES_MAX_COMPARAR */
  meses: number
  /** o CDB, em % do CDI */
  cdbPct: number
  /** a LCI ou LCA, em % do CDI */
  lciPct: number
  /** quando a LCI ou LCA do valor inicial foi emitida */
  emissao: EmissaoRf
  /** o dia 0 da conta (AAAA-MM-DD, em São Paulo): data cada aporte da LCI ou LCA */
  inicio: string
  /** CDI em % ao ano */
  cdiAnual: number
  /** Selic efetiva em % ao ano */
  selicAnual: number
  /** rendimento da poupança em % ao mês, já com a TR */
  poupancaMensal: number
}

export interface LinhaComparar {
  produto: ProdutoRf
  investido: number
  bruto: number
  /** IR + IOF + custódia: tudo o que sai do bruto */
  descontos: number
  liquido: number
  rendimentoLiquido: number
  /** a taxa bruta do produto em % ao ano (a poupança: a do mês composta 12 vezes) */
  taxaAnual: number
}

const ORDEM: ProdutoRf[] = ['cdb', 'lci', 'selic', 'poupanca']

/** As quatro contas com o mesmo dinheiro, do maior líquido para o menor. Null se alguma não fecha. */
export function compararRendaFixa(e: EntradaComparar): LinhaComparar[] | null {
  if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_COMPARAR) return null
  const dinheiro = { inicial: e.inicial, mensal: e.mensal, meses: e.meses }
  const cdb = simularCdi({ ...dinheiro, percentual: e.cdbPct, cdiAnual: e.cdiAnual, titulo: 'cdb' })
  const lci = simularCdi({ ...dinheiro, percentual: e.lciPct, cdiAnual: e.cdiAnual, titulo: 'lci', emissao: e.emissao, inicio: e.inicio })
  const selic = simularSelic({ ...dinheiro, selicAnual: e.selicAnual, adicional: 0, custodia: true })
  const poup = simularPoupanca({ ...dinheiro, taxaMensal: e.poupancaMensal })
  if (!cdb || !lci || !selic || !poup) return null
  const linhas: LinhaComparar[] = [
    { produto: 'cdb', investido: cdb.investido, bruto: cdb.bruto, descontos: cdb.ir + cdb.iof, liquido: cdb.liquido, rendimentoLiquido: cdb.rendimentoLiquido, taxaAnual: cdb.taxaAnual },
    { produto: 'lci', investido: lci.investido, bruto: lci.bruto, descontos: lci.ir + lci.iof, liquido: lci.liquido, rendimentoLiquido: lci.rendimentoLiquido, taxaAnual: lci.taxaAnual },
    { produto: 'selic', investido: selic.investido, bruto: selic.bruto, descontos: selic.ir + selic.iof + selic.custodia, liquido: selic.liquido, rendimentoLiquido: selic.rendimentoLiquido, taxaAnual: selic.taxaAnual },
    { produto: 'poupanca', investido: poup.investido, bruto: poup.total, descontos: 0, liquido: poup.total, rendimentoLiquido: poup.rendimento, taxaAnual: poup.taxaAnual },
  ]
  return linhas.sort((a, b) => b.liquido - a.liquido || ORDEM.indexOf(a.produto) - ORDEM.indexOf(b.produto))
}

/**
 * O percentual do CDI que a LCI ou LCA precisa pagar para empatar com o CDB,
 * com o mesmo dinheiro e o mesmo prazo. Bisseção: o líquido cresce com a taxa.
 */
export function lciQueEmpata(e: EntradaComparar): number | null {
  const dinheiro = { inicial: e.inicial, mensal: e.mensal, meses: e.meses }
  const alvo = simularCdi({ ...dinheiro, percentual: e.cdbPct, cdiAnual: e.cdiAnual, titulo: 'cdb' })?.liquido
  if (alvo == null) return null
  const liquidoCom = (pct: number) => simularCdi({ ...dinheiro, percentual: pct, cdiAnual: e.cdiAnual, titulo: 'lci', emissao: e.emissao, inicio: e.inicio })?.liquido ?? Number.NaN
  let lo = 0
  let hi = Math.max(1, e.cdbPct)
  if (!(liquidoCom(hi) >= alvo)) return null
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (liquidoCom(mid) < alvo) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
