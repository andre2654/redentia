/**
 * As contas do /asset no desenho novo (A1Ativo, 07/12/2026): o topo azul com o
 * preço e o teto, os três cartões (preço teto, proventos, números), a tabela
 * "Os últimos 12 meses", a frase de cada indicador e o eixo do gráfico.
 *
 * Funções puras: sem Vue, sem fetch. A janela de 12 meses é a de
 * utils/proventos.ts (data-com de hoje − 365 dias até hoje), a mesma do
 * /dividendos e do DY do site; o teto é o de Bazin da calculadora
 * (dividendoParaBazin ÷ 6%). Nada aqui recomenda: são relações entre números.
 */
import type { AcaoProventoEventoVM, AssetKind, SeriesPoint } from '../types/acao'
import { isoMinusDays, type ProventoRow } from './proventos.ts'

const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const nf4 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })

/** 'R$ 0,6741' (provento por ação, até 4 casas) */
export const reaisDoProvento = (v: number, moeda = 'R$') => `${moeda} ${nf4.format(v)}`
/** 'R$ 61,00' */
export const reais2 = (v: number, moeda = 'R$') => `${moeda} ${nf2.format(v)}`
/** '2026-12-21' → '21/12/2026' */
export function dataDoProvento(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso
}
/** '2026-12-21' → '21/12' */
export function diaMesDoProvento(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : iso
}

/**
 * Os proventos de RENDA com data-com na janela de 12 meses, do mais antigo ao
 * mais novo, UM por data-com (dividendo e JCP da mesma data-com somam numa
 * linha, a mesma regra de evento do proventos12m). A soma dos valores é o
 * `income12` (a amortização fica de fora, como na soma e no DY). Sem ex_date a
 * data é a do pagamento e cada linha fica sozinha.
 */
export function eventosDe12Meses(rows: readonly ProventoRow[], today: string): AcaoProventoEventoVM[] {
  const cutoff = isoMinusDays(today, 365)
  const porChave = new Map<string, AcaoProventoEventoVM>()
  rows.forEach((r, i) => {
    if (!r.income || r.date < cutoff || r.date > today) return
    const chave = r.hasExDate ? r.date : `${r.date}#${i}`
    const aReceber = !r.payDate || r.payDate > today
    const ja = porChave.get(chave)
    if (!ja) {
      porChave.set(chave, { data: r.date, comData: r.hasExDate, pagamento: r.payDate, valor: r.rate, tipo: r.label, aReceber })
      return
    }
    ja.valor += r.rate
    ja.aReceber = ja.aReceber || aReceber
    if (r.label && !ja.tipo.split(' + ').includes(r.label)) ja.tipo = ja.tipo ? `${ja.tipo} + ${r.label}` : r.label
    if (r.payDate && (!ja.pagamento || r.payDate > ja.pagamento)) ja.pagamento = r.payDate
  })
  return [...porChave.values()].sort((a, b) => (a.data === b.data ? a.pagamento.localeCompare(b.pagamento) : a.data.localeCompare(b.data)))
}

/** O próximo pagamento de renda com data: a soma das linhas que pagam nesse dia. */
export function proximoPagamento(rows: readonly ProventoRow[], today: string): { valor: number; pagamento: string } | null {
  let dia: string | null = null
  for (const r of rows) {
    if (!r.income || !r.payDate || r.payDate <= today) continue
    if (dia == null || r.payDate < dia) dia = r.payDate
  }
  if (!dia) return null
  const valor = rows.filter((r) => r.income && r.payDate === dia).reduce((a, r) => a + r.rate, 0)
  return valor > 0 ? { valor, pagamento: dia } : null
}

/**
 * Onde a cotação está em relação ao teto, em % do teto (o jeito da
 * calculadora: "31,5% abaixo" com cotação 41,78 e teto 61,00). Dentro de
 * ±0,05% é "no teto".
 */
export function distanciaDoTeto(preco: number | null | undefined, teto: number | null | undefined): { pct: number; lado: 'abaixo' | 'acima' | 'no'; texto: string } | null {
  if (!(preco != null && preco > 0) || !(teto != null && teto > 0)) return null
  const pct = ((teto - preco) / teto) * 100
  if (Math.abs(pct) < 0.05) return { pct: 0, lado: 'no', texto: 'no teto' }
  return pct > 0
    ? { pct, lado: 'abaixo', texto: `${nf1.format(pct)}% abaixo` }
    : { pct: -pct, lado: 'acima', texto: `${nf1.format(-pct)}% acima` }
}

/** '3,83' / '8,80%' / 'R$ 487,7 bi' → 3.83 / 8.8 / 487.7 (só o número, para a frase) */
export function numeroDe(v: string): number | null {
  const m = v.replace(/\./g, '').match(/-?\d+(,\d+)?/)
  if (!m) return null
  const n = Number(m[0].replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/**
 * A frase curta embaixo de cada indicador: o que o número quer dizer, com o
 * próprio número quando ajuda. Nunca diz se é bom ou ruim. Rótulo
 * desconhecido → null (o cartão fica sem frase).
 */
export function fraseDoIndicador(rotulo: string, valor: string, ctx: { unidade: 'ação' | 'cota'; preco?: string | null; renda12?: number | null; fundo?: boolean }): string | null {
  const n = numeroDe(valor)
  const quem = ctx.fundo ? 'o fundo' : 'a empresa'
  switch (rotulo) {
    case 'P/L':
      return n != null && n > 0 ? `O preço equivale a ${nf1.format(n)} ${n === 1 ? 'ano' : 'anos'} do lucro recente.` : 'O preço dividido pelo lucro por ação dos últimos 12 meses.'
    case 'Dividend Yield':
      return ctx.renda12 && ctx.renda12 > 0 && ctx.preco
        ? `R$ ${nf2.format(ctx.renda12)} de proventos sobre o preço de ${ctx.preco}.`
        : `Os proventos de 12 meses sobre o preço da ${ctx.unidade}.`
    case 'ROE':
      return `O lucro do ano sobre o patrimônio d${ctx.fundo ? 'o fundo' : 'a empresa'}.`
    case 'ROA':
      return `O lucro do ano sobre tudo o que ${quem} tem.`
    case 'P/VP':
      return n != null && n > 0 ? `O preço é ${nf2.format(n)} ${n >= 2 ? 'vezes' : 'vez'} o patrimônio por ${ctx.unidade}.` : `O preço sobre o patrimônio por ${ctx.unidade}.`
    case 'EV/EBITDA':
      return 'O valor da empresa com a dívida, em anos de resultado operacional.'
    case 'Margem Líquida':
      if (n == null) return 'A parte da receita que vira lucro.'
      return n < 0 ? `De cada R$ 100 vendidos, ficaram R$ ${nf2.format(-n)} de prejuízo.` : `De cada R$ 100 vendidos, R$ ${nf2.format(n)} viram lucro.`
    case 'Receita (12M)':
      return `O que ${quem} vendeu em 12 meses.`
    case 'Lucro Líquido (12M)':
      return 'O que sobrou depois de custos e impostos, em 12 meses.'
    case 'Dív. Líq./EBITDA':
      return n != null && n <= 0 ? 'O caixa é maior que a dívida.' : 'Quantos anos de resultado pagariam a dívida, tirado o caixa.'
    case 'VP por cota':
      return 'O patrimônio do fundo dividido pelo número de cotas.'
    case 'Renda média/cota (24M)':
      return 'A média do que cada cota pagou por mês em 24 meses.'
    case 'Participação no IFIX':
      return 'O peso do fundo no índice de fundos imobiliários da B3.'
    case 'Cotistas':
      return 'Quantos investidores têm cotas do fundo.'
    default:
      return null
  }
}

/** O nome curto do indicador no cartão ('Dívida líquida/EBITDA', 'Receita'), como no esboço. */
export function rotuloDoIndicador(rotulo: string): string {
  const mapa: Record<string, string> = {
    'Dividend Yield': 'Dividend yield',
    'Margem Líquida': 'Margem líquida',
    'Receita (12M)': 'Receita',
    'Lucro Líquido (12M)': 'Lucro líquido',
    'Dív. Líq./EBITDA': 'Dívida líquida/EBITDA',
  }
  return mapa[rotulo] ?? rotulo
}

/**
 * O que o código é, pela classe da B3 (3 ordinária, 4 a 6 preferencial, 11
 * unit) ou pelo tipo do ativo. null quando não dá para dizer.
 */
export function tipoDoPapel(ticker: string, kind: AssetKind): string | null {
  if (kind === 'fii') return 'Cota de fundo imobiliário'
  if (kind === 'etf') return 'Cota de ETF'
  if (kind === 'bdr') return 'BDR, recibo de ação de fora'
  if (kind === 'crypto') return null
  const m = ticker.match(/^[A-Z]{4}(\d{1,2})$/)
  if (!m) return null
  const c = Number(m[1])
  if (c === 3) return 'Ordinária (ON), com voto'
  if (c >= 4 && c <= 8) return 'Preferencial (PN)'
  if (c === 11) return 'Unit (ações juntas)'
  return null
}

const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/**
 * As legendas do pé do gráfico: a primeira e a última data inteiras ('dez
 * 2025', '4 dez 2026') e três meses no meio, na posição (em %) da data, a
 * mesma conta de x do caminho (pela data).
 */
export function eixoDoGrafico(serie: readonly SeriesPoint[], meio = 3): { rotulo: string; x: number }[] {
  if (serie.length < 2) return []
  const t0 = Date.parse(`${serie[0]!.t}T12:00:00Z`)
  const t1 = Date.parse(`${serie[serie.length - 1]!.t}T12:00:00Z`)
  if (!(t1 > t0)) return []
  const d = (ms: number) => new Date(ms)
  const ini = d(t0)
  const fim = d(t1)
  const dias = (t1 - t0) / 86_400_000
  const out: { rotulo: string; x: number }[] = [{ rotulo: `${MES_CURTO[ini.getUTCMonth()]} ${ini.getUTCFullYear()}`, x: 0 }]
  for (let i = 1; i <= meio; i++) {
    const ms = t0 + ((t1 - t0) * i) / (meio + 1)
    const m = d(ms)
    // o mês cheio mais perto (dia 1), e não um dia solto
    const um = Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + (m.getUTCDate() > 15 ? 1 : 0), 1, 12)
    const x = ((um - t0) / (t1 - t0)) * 100
    if (x <= 8 || x >= 92) continue
    const md = d(um)
    // em 5 anos, o ano; em 12 meses, o mês
    out.push({ rotulo: dias > 800 ? String(md.getUTCFullYear()) : MES_CURTO[md.getUTCMonth()]!, x })
  }
  out.push({ rotulo: `${fim.getUTCDate()} ${MES_CURTO[fim.getUTCMonth()]} ${fim.getUTCFullYear()}`, x: 100 })
  return out
}
