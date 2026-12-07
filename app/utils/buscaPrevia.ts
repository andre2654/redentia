/**
 * A prévia do ativo marcado na /busca (07/12/2026, quadro Y1Busca): à direita
 * da lista no computador, no alto dela no celular. O nome, o preço do dia, a
 * linha de 12 meses e três números de proventos: o preço teto de Bazin, a
 * renda de 12 meses e o próximo pagamento.
 *
 * Os números são os das páginas: o nome, o preço, a variação e a linha saem
 * do montarEspiar (a mesma conta da janelinha de espiar e da página do
 * ativo); o dividendo do Bazin é o dividendoParaBazin (o da calculadora de
 * preço teto); a renda de 12 meses e o próximo pagamento, o proventos12m e o
 * proventosAgenda (os do /dividendos). Nenhum número novo.
 *
 * `paginasDoAtivo` diz que páginas do ativo entram nos resultados ("Preço teto
 * da PETR4", "Quanto rende a PETR4", "Proventos da PETR4"), e só as que
 * existem: quanto rende pede renda em 12 meses (a régua do 404 da página) e
 * proventos pede histórico.
 *
 * Sem import de valor do Nuxt de propósito: o `node --test` importa direto.
 */
import { montarEspiar, type EspiarEntrada } from './espiarAtivo.ts'
import { overviewDyOf, parseProventos, proventos12m, proventosAgenda, type ProventoRow } from './proventos.ts'
import { dividendoParaBazin } from './preco-teto-pagina.ts'
import { diferencaSobreTeto } from './preco-teto-diferenca.ts'

const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** provento por ação tem até 4 casas (R$ 0,6741), nunca menos de 2 */
const nf4 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export interface PreviaDoAtivo {
  ticker: string
  nome: string
  /** "PETR4 · Ação" */
  linhaDoNome: string
  classe: 'acao' | 'fii' | 'etf' | 'bdr'
  precoFmt: string | null
  /** "+0,94%" */
  variacaoFmt: string | null
  dir: 'up' | 'down' | null
  /** "hoje" ou "em 04/12" */
  quando: string | null
  /** os caminhos do SVG no viewBox 0 0 1000 160 (null sem série) */
  linha: { d: string; area: string; inicio: string; variacao: string | null; dir: 'up' | 'down' | null; rotulo: string } | null
  /** preço teto de Bazin ("R$ 61,00") e a distância da cotação até ele */
  teto: { valor: string; distancia: string | null; abaixo: boolean } | null
  /** renda de 12 meses por ação ("R$ 3,66") */
  renda12: string | null
  /** o próximo pagamento: valor por ação e o dia ("21/12") */
  proximo: { valor: string; dia: string } | null
  /** o último, quando não há próximo */
  ultimo: { valor: string; dia: string } | null
  /** o ativo em texto, para o chat */
  contexto: string
}

export const PREVIA_W = 1000
export const PREVIA_H = 160

/** Os caminhos da linha (e da área embaixo dela) num viewBox 1000×160, até 160 pontos. */
export function caminhoDaPrevia(serie: readonly { t: string; v: number }[]): { d: string; area: string } | null {
  const pts = serie.filter((p) => Number.isFinite(p.v) && p.v > 0)
  if (pts.length < 2) return null
  const passo = Math.max(1, Math.ceil(pts.length / 160))
  const vs = pts.filter((_, i) => i % passo === 0 || i === pts.length - 1).map((p) => p.v)
  const min = Math.min(...vs), max = Math.max(...vs)
  const faixa = max - min || 1
  const pad = 10
  const x = (i: number) => ((i / (vs.length - 1)) * PREVIA_W).toFixed(1)
  const y = (v: number) => (pad + (1 - (v - min) / faixa) * (PREVIA_H - pad * 2)).toFixed(1)
  const d = vs.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  return { d, area: `${d} L${PREVIA_W},${PREVIA_H} L0,${PREVIA_H} Z` }
}

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

/** Soma dos proventos de renda que pagam num dia ('YYYY-MM-DD'). */
function pagoNoDia(rows: readonly ProventoRow[], dia: string): number {
  return rows.filter((r) => r.income && r.payDate === dia).reduce((a, r) => a + r.rate, 0)
}

export interface PreviaEntrada extends Omit<EspiarEntrada, 'leituras'> {
  leituras?: EspiarEntrada['leituras']
}

export function montarPrevia(e: PreviaEntrada): PreviaDoAtivo {
  const vm = montarEspiar({ ...e, leituras: e.leituras ?? null })
  const moeda = vm.precoFmt?.startsWith('US$') ? 'US$' : 'R$'
  const preco = e.perfil.market_price ?? null
  const rows = e.proventos == null ? null : parseProventos(e.proventos)

  let linha: PreviaDoAtivo['linha'] = null
  const serie = vm.linha?.serie ?? []
  const cam = caminhoDaPrevia(serie)
  if (cam && serie.length) {
    const a = serie[0]!, z = serie[serie.length - 1]!
    const inicio = `${MESES[Number(a.t.slice(5, 7)) - 1] ?? ''} ${a.t.slice(0, 4)}`.trim()
    linha = {
      ...cam,
      inicio,
      variacao: vm.linha?.variacao ?? null,
      dir: vm.linha?.dir ?? null,
      rotulo: `A ${vm.ticker} em 12 meses: de ${moeda} ${nf2.format(a.v)} a ${moeda} ${nf2.format(z.v)}`,
    }
  }

  // Bazin só onde a calculadora faz a conta (ação e FII) e com cotação
  let teto: PreviaDoAtivo['teto'] = null
  if ((vm.classe === 'acao' || vm.classe === 'fii') && preco != null && preco > 0 && moeda === 'R$') {
    const div = dividendoParaBazin({ overviewDy: overviewDyOf(e.overview), price: preco, rows, today: e.hoje })
    if (div.valor > 0) {
      const t = div.valor / 0.06
      const x = diferencaSobreTeto(preco, t)
      teto = {
        valor: `R$ ${nf2.format(t)}`,
        distancia: x == null ? null : `${nf1.format(Math.abs(x) * 100)}% ${x <= 0 ? 'abaixo' : 'acima'}`,
        abaixo: x != null && x <= 0,
      }
    }
  }

  let renda12: string | null = null
  let proximo: PreviaDoAtivo['proximo'] = null
  let ultimo: PreviaDoAtivo['ultimo'] = null
  if (rows && rows.length && moeda === 'R$') {
    const r12 = proventos12m(rows, e.hoje).income12
    if (r12 > 0) renda12 = `R$ ${nf2.format(r12)}`
    const ag = proventosAgenda(rows, e.hoje)
    if (ag.next) {
      const v = pagoNoDia(rows, ag.next)
      if (v > 0) proximo = { valor: `R$ ${nf4.format(v)}`, dia: ddmm(ag.next) }
    }
    if (ag.last) {
      const v = pagoNoDia(rows, ag.last)
      if (v > 0) ultimo = { valor: `R$ ${nf4.format(v)}`, dia: ddmm(ag.last) }
    }
  }

  return {
    ticker: vm.ticker,
    nome: vm.nome,
    linhaDoNome: `${vm.ticker} · ${vm.classeRotulo}`,
    classe: vm.classe,
    precoFmt: vm.precoFmt,
    variacaoFmt: vm.variacaoFmt,
    dir: vm.dir,
    quando: vm.quando,
    linha,
    teto,
    renda12,
    proximo,
    ultimo,
    contexto: vm.contexto,
  }
}

export interface PaginaDoAtivo {
  id: string
  grupo: 'calculadora' | 'pagina'
  titulo: string
  sub: string
  href: string
  icone: 'calc' | 'juros' | 'calendario'
}

/**
 * As páginas do ativo que entram nos resultados. Sem a prévia (ainda
 * chegando, ou falhou), só o preço teto de ação, que existe para todo
 * ticker de ação da B3; quanto rende e proventos esperam a prévia dizer que
 * há renda (senão a página é 404).
 */
export function paginasDoAtivo(ticker: string, tipo: string, previa: PreviaDoAtivo | null): PaginaDoAtivo[] {
  const t = ticker.toUpperCase()
  const out: PaginaDoAtivo[] = []
  const unidade = tipo === 'REIT' ? 'por cota' : 'por ação'
  if (tipo === 'STOCK') {
    out.push({
      id: `pagina:teto:${t}`, grupo: 'calculadora', icone: 'calc',
      titulo: `Preço teto da ${t}`,
      sub: previa?.teto ? `${previa.teto.valor} pelo método de Bazin` : 'Cinco métodos para a mesma conta',
      href: `/calculadora/preco-teto?ticker=${t}`,
    })
  }
  if (!previa || !['STOCK', 'REIT', 'BDR'].includes(tipo)) return out
  if (previa.renda12) {
    out.push({
      id: `pagina:rende:${t}`, grupo: 'calculadora', icone: 'juros',
      titulo: `Quanto rende a ${t}`, sub: `${previa.renda12} ${unidade} em 12 meses`, href: `/quanto-rende/${t}`,
    })
  }
  if (previa.renda12 || previa.proximo || previa.ultimo) {
    out.push({
      id: `pagina:proventos:${t}`, grupo: 'pagina', icone: 'calendario',
      titulo: `Proventos da ${t}`,
      sub: previa.proximo ? `Próximo: ${previa.proximo.valor} em ${previa.proximo.dia}`
        : previa.ultimo ? `Último: ${previa.ultimo.valor} em ${previa.ultimo.dia}` : 'Os pagamentos dos últimos anos',
      href: `/dividendos/${t}`,
    })
  }
  return out
}
