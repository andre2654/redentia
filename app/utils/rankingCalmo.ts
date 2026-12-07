/**
 * Os rankings no desenho novo (R1Rankings, 07/12/2026): o topo azul com o
 * número do 1º e a régua dos papéis, o seletor que navega entre as páginas de
 * verdade, a tabela calma de dez linhas e os rankings irmãos.
 *
 * Aqui mora só o que não depende do Vue (os testes importam direto): a linha
 * da tabela calma, a escala da régua, o número gigante em pedaços, a data do
 * pregão por extenso, os rótulos curtos e a lista de irmãos de cada página.
 * Sem import de valor de propósito (node --test).
 */

/** Uma linha da tabela calma: o que a tela mostra, já formatado. */
export interface LinhaCalma {
  ticker: string
  /** o nome que a gente fala ("Riachuelo"); sem nome, o ticker */
  nome: string
  /** a página do papel (/asset/X, /tesouro/slug) */
  href: string
  /** o número do ranking, formatado ("43,7%", "R$ 3,5 tri") */
  valor: string
  /** o mesmo número cru, para a barrinha e a régua (null = sem número) */
  bruto: number | null
  /** a cotação formatada ("R$ 5,69"), ou '—' */
  preco: string
  /** a linha de baixo do nome: o ticker, ou o indexador no Tesouro */
  sub: string
  /** mostra a logo do ativo (o Tesouro não tem) */
  logo: boolean
}

/** A escala da régua: o domínio e as marcas do pé. */
export interface EscalaDaRegua {
  min: number
  max: number
  marcas: number[]
}

const PASSOS = [1, 1.5, 2, 2.5, 3, 5, 10]

/**
 * O domínio "redondo" que cobre os valores, com o zero dentro, em
 * `intervalos` passos iguais: 43,7 → 0, 15, 30, 45 (o quadro).
 */
export function escalaDaRegua(valores: readonly number[], intervalos = 3): EscalaDaRegua {
  const v = valores.filter((x) => Number.isFinite(x))
  let lo = Math.min(0, ...v)
  let hi = Math.max(0, ...v)
  if (hi - lo <= 0) hi = lo + 1
  const bruto = (hi - lo) / intervalos
  const ordem = 10 ** Math.floor(Math.log10(bruto))
  const passo = (PASSOS.find((p) => p * ordem >= bruto - 1e-9) ?? 10) * ordem
  lo = Math.floor(lo / passo + 1e-9) * passo
  hi = Math.ceil(hi / passo - 1e-9) * passo
  const marcas: number[] = []
  for (let x = lo; x <= hi + passo / 1000; x += passo) marcas.push(Math.round(x * 1e6) / 1e6)
  return { min: lo, max: hi, marcas }
}

/** A posição de um valor na régua, de 0 a 1. */
export function posicaoNaRegua(v: number, e: EscalaDaRegua): number {
  const span = e.max - e.min
  if (span <= 0) return 0
  return Math.min(1, Math.max(0, (v - e.min) / span))
}

/** Os pedaços do número gigante do azul (NuAzulNumero). */
export interface PartesDoNumero {
  valor: string
  moeda?: string
  sinal?: '+' | '−'
  sufixo?: string
  tom: 'alta' | 'queda' | 'neutro'
}

/**
 * "43,7%" → 43,7 + %; "+12,3%" → + 12,3 %; "R$ 3,5 tri" → R$ 3,5 tri;
 * "85/100" → 85 /100. O texto já vem no jeito brasileiro da tabela.
 */
export function partesDoNumero(texto: string): PartesDoNumero {
  let t = texto.replace(/ /g, ' ').trim()
  const p: PartesDoNumero = { valor: t, tom: 'neutro' }
  if (/^[+\-−]/.test(t)) {
    p.sinal = t[0] === '+' ? '+' : '−'
    p.tom = p.sinal === '+' ? 'alta' : 'queda'
    t = t.slice(1).trim()
  }
  const moeda = /^(R\$|US\$)\s*/.exec(t)
  if (moeda) { p.moeda = moeda[1]; t = t.slice(moeda[0].length) }
  const fim = /^([\d.,]+)\s*(.*)$/.exec(t)
  if (fim) {
    p.valor = fim[1]!
    const resto = fim[2]!.trim()
    if (resto) p.sufixo = resto === '%' || resto.startsWith('/') ? resto : ` ${resto}`
  } else {
    p.valor = t
  }
  return p
}

/** "12,34%" · "R$ 1,0 mi" · "R$ 161,00" → o número (12.34, 1e6, 161). Sem número, null. */
export function numeroDoTexto(texto: string): number | null {
  const t = texto.replace(/ /g, ' ')
  const m = /(-|−)?\s*([\d.]+(?:,\d+)?)/.exec(t)
  if (!m) return null
  let n = Number(m[2]!.replace(/\./g, '').replace(',', '.'))
  if (!Number.isFinite(n)) return null
  if (/\btri\b/.test(t)) n *= 1e12
  else if (/\bbi\b/.test(t)) n *= 1e9
  else if (/\bmi\b/.test(t)) n *= 1e6
  else if (/\bmil\b/.test(t)) n *= 1e3
  return m[1] ? -n : n
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** '2026-12-04' → 'sexta, 04/12/2026'. Data fora do formato: null. */
export function pregaoPorExtenso(iso: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''))
  if (!m) return null
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!))
  if (Number.isNaN(d.getTime())) return null
  return `${DIAS[d.getUTCDay()]}, ${m[3]}/${m[2]}/${m[1]}`
}

/** '2026-12-04' → '04/12/2026'. */
export function dataCurtaBr(iso: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null
}

/** O universo de uma lista em palavras: ['acoes', 'bdrs'] → 'Ações e BDRs.' */
export function universoEmPalavras(tipos: readonly string[]): string {
  const nomes: Record<string, string> = { acoes: 'Ações', fiis: 'FIIs', bdrs: 'BDRs' }
  const lista = tipos.map((t) => nomes[t]).filter((n): n is string => !!n)
  if (!lista.length) return ''
  if (lista.length === 1) return `${lista[0]}.`
  return `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}.`
}

/* ————— nomes curtos e páginas ————— */

export interface PaginaDeRanking {
  /** o nome curto (pílula, trilha, cartão de irmão) */
  rotulo: string
  /** uma linha que diz o que a lista é */
  resumo: string
  to: string
}

/** Os rankings do registry, no nome curto e numa linha cada. */
export const RANKING_CURTO: Record<string, { rotulo: string; resumo: string }> = {
  'redentia-score': { rotulo: 'Aportou Score', resumo: 'A nota de 0 a 100 que cruza 15 rankings.' },
  'buy-and-hold': { rotulo: 'Buy and hold', resumo: 'A nota de longo prazo, da maior para a menor.' },
  'maiores-roe': { rotulo: 'Maiores ROE', resumo: 'Lucro sobre o patrimônio, do maior.' },
  'maiores-margem-liquida': { rotulo: 'Maiores margens líquidas', resumo: 'O lucro que sobra de cada real vendido.' },
  'nunca-tiveram-prejuizo': { rotulo: 'Nunca tiveram prejuízo', resumo: 'Lucro em todos os balanços anuais de 5 anos ou mais.' },
  'maiores-dividend-yield': { rotulo: 'Maiores dividend yields', resumo: 'Proventos de 12 meses sobre o preço de hoje.' },
  'mais-baratas-graham': { rotulo: 'Mais baratas por Graham', resumo: 'Preço contra o valor de Graham.' },
  'mais-baratas-bazin': { rotulo: 'Mais baratas por Bazin', resumo: 'Preço contra o teto de Bazin.' },
  'menores-pl': { rotulo: 'Menores P/L', resumo: 'Preço dividido pelo lucro, do menor.' },
  'maior-potencial-upside': { rotulo: 'Maior upside teórico', resumo: 'Distância até o preço justo das fórmulas.' },
  'maiores-valor-mercado': { rotulo: 'Maiores valores de mercado', resumo: 'As empresas que mais valem na bolsa.' },
  'maiores-receitas': { rotulo: 'Maiores receitas', resumo: 'Quem mais faturou em 12 meses.' },
  'maiores-lucros': { rotulo: 'Maiores lucros', resumo: 'Quem mais lucrou em 12 meses.' },
  'maiores-caixa': { rotulo: 'Maiores caixas', resumo: 'O caixa e equivalentes de cada empresa.' },
  'crescimento-receita-5-anos': { rotulo: 'Crescimento da receita', resumo: 'Quanto a receita cresceu por ano em 5 anos.' },
  'crescimento-lucro-5-anos': { rotulo: 'Crescimento do lucro', resumo: 'Quanto o lucro cresceu por ano em 5 anos.' },
  'maiores-altas-mes': { rotulo: 'Maiores altas em 30 dias', resumo: 'Quem mais subiu no último mês.' },
  'maiores-baixas-mes': { rotulo: 'Maiores baixas em 30 dias', resumo: 'Quem mais caiu no último mês.' },
  'maiores-altas-12-meses': { rotulo: 'Maiores altas em 12 meses', resumo: 'Quem mais subiu em um ano.' },
  'maiores-baixas-12-meses': { rotulo: 'Maiores baixas em 12 meses', resumo: 'Quem mais caiu em um ano.' },
  'mais-aparece-noticias': { rotulo: 'Mais citadas em notícias', resumo: 'Quem mais apareceu no noticiário em 30 dias.' },
  'tesouro-direto': { rotulo: 'Tesouro Direto', resumo: 'Os títulos públicos pela taxa de hoje.' },
}

/** As páginas de ranking que não moram em /ranking/<slug>. */
export const PAGINAS_SOLTAS: Record<string, PaginaDeRanking> = {
  'acoes-que-pagam-dividendos': { rotulo: 'Ações que pagam dividendos', resumo: 'Último pagamento e meses com provento.', to: '/acoes-que-pagam-dividendos' },
  'dividendos-mensais': { rotulo: 'Pagamentos em muitos meses', resumo: 'Ações com provento em muitos meses do ano.', to: '/acoes-que-pagam-dividendos-mensais' },
  'agenda': { rotulo: 'Agenda de dividendos', resumo: 'Quem paga no mês, dia a dia.', to: '/dividendos/agenda' },
  'fiis': { rotulo: 'Rankings de FIIs', resumo: 'Fundos imobiliários lado a lado.', to: '/rankings/fiis' },
  'small-caps': { rotulo: 'Small caps', resumo: 'Empresas com valor de mercado abaixo de R$ 2 bilhões.', to: '/rankings/small-caps' },
  'acoes-baratas': { rotulo: 'Ações pelas fórmulas', resumo: 'Graham e Bazin lado a lado.', to: '/ranking/acoes-baratas' },
  'todos': { rotulo: 'Todos os rankings', resumo: 'Os rankings da Aportou, por tema.', to: '/rankings' },
}

/** A página de um slug do registry ou de uma página solta. */
export function paginaDoRanking(chave: string): PaginaDeRanking | null {
  const solta = PAGINAS_SOLTAS[chave]
  if (solta) return solta
  const curto = RANKING_CURTO[chave]
  return curto ? { ...curto, to: `/ranking/${chave}` } : null
}

/** A base dos irmãos (a ordem do quadro R1Rankings). */
const IRMAOS_BASE = [
  'acoes-que-pagam-dividendos', 'dividendos-mensais', 'agenda', 'fiis',
  'mais-baratas-graham', 'mais-baratas-bazin', 'menores-pl', 'small-caps',
  'maiores-valor-mercado', 'redentia-score',
]

/**
 * Os nove rankings irmãos de uma página: os do mesmo tema primeiro (até
 * cinco), depois a base do quadro, sem a própria página; o último é sempre
 * "Todos os rankings" (menos no próprio /rankings).
 *   chave   o slug do registry ou a chave da página solta ('fiis', 'todos'…)
 *   mesmoTema  os slugs do mesmo tema, na ordem do registry
 */
export function irmaosDoRanking(chave: string, mesmoTema: readonly string[] = [], total = 9): PaginaDeRanking[] {
  const comTodos = chave !== 'todos'
  const vagas = comTodos ? total - 1 : total
  const vistas = new Set<string>([chave])
  const saida: PaginaDeRanking[] = []
  const tema = mesmoTema.filter((c) => c !== chave).slice(0, 5)
  for (const c of [...tema, ...IRMAOS_BASE]) {
    if (saida.length >= vagas) break
    if (vistas.has(c)) continue
    const p = paginaDoRanking(c)
    if (!p) continue
    vistas.add(c)
    saida.push(p)
  }
  if (comTodos) saida.push(PAGINAS_SOLTAS.todos!)
  return saida
}

/** As pílulas fixas do seletor (o quadro: DY, Graham, Bazin, FIIs). */
export const PILULAS_DO_SELETOR: { chave: string; rotulo: string; to: string }[] = [
  { chave: 'maiores-dividend-yield', rotulo: 'Maiores dividend yields', to: '/ranking/maiores-dividend-yield' },
  { chave: 'mais-baratas-graham', rotulo: 'Graham', to: '/ranking/mais-baratas-graham' },
  { chave: 'mais-baratas-bazin', rotulo: 'Bazin', to: '/ranking/mais-baratas-bazin' },
  { chave: 'fiis', rotulo: 'FIIs', to: '/rankings/fiis' },
]

/* ————— o que o número quer dizer ————— */

/** O substantivo da métrica, para "é {substantivo} de X". */
const SUBSTANTIVO: Record<string, string> = {
  dy: 'o dividend yield de 12 meses',
  pe: 'o P/L',
  roe: 'o ROE',
  netMargin: 'a margem líquida',
  marketCap: 'o valor de mercado',
  revenue: 'a receita de 12 meses',
  netIncome: 'o lucro líquido de 12 meses',
  cash: 'o caixa',
  upsidePct: 'o upside teórico',
  buyHoldScore: 'a nota de buy and hold',
  revenueGrowth5y: 'o crescimento anual da receita em 5 anos',
  netIncomeGrowth5y: 'o crescimento anual do lucro em 5 anos',
  mentionCount: 'o número de menções em notícias em 30 dias',
  score: 'a nota no Aportou Score',
  change: 'a variação',
}

export function substantivoDaMetrica(metrica: string, periodo?: string): string {
  if (metrica === 'change') return periodo ? `a variação em ${periodo}` : 'a variação'
  return SUBSTANTIVO[metrica] ?? 'o número'
}

/** A frase ao lado do número gigante. */
export function fraseDoLider(metrica: string, nome: string, periodo?: string): string {
  if (metrica === 'dy') return `é quanto ${nome} pagou em proventos em 12 meses, sobre o preço de hoje.`
  return `é ${substantivoDaMetrica(metrica, periodo)} de ${nome}, o 1º da lista.`
}

/** A conta de cada métrica, quando ela é uma divisão (a figura "A conta"). */
export interface ContaDaMetrica {
  cima: string
  baixo: string
  resultado: string
  exemplo: { conta: string; texto: string }
}

export const CONTA_DA_METRICA: Record<string, ContaDaMetrica> = {
  dy: {
    cima: 'Proventos de 12 meses', baixo: 'Preço de hoje', resultado: 'DY',
    exemplo: { conta: 'R$ 10 ÷ R$ 100 = 10%.', texto: 'Um papel a R$ 100 que pagou R$ 10 em 12 meses tem DY de 10%.' },
  },
  pe: {
    cima: 'Preço de hoje', baixo: 'Lucro por ação', resultado: 'P/L',
    exemplo: { conta: 'R$ 50 ÷ R$ 5 = 10.', texto: 'Um papel a R$ 50 que lucrou R$ 5 por ação tem P/L de 10.' },
  },
  roe: {
    cima: 'Lucro líquido', baixo: 'Patrimônio líquido', resultado: 'ROE',
    exemplo: { conta: 'R$ 20 ÷ R$ 100 = 20%.', texto: 'Uma empresa que lucrou R$ 20 com R$ 100 de patrimônio tem ROE de 20%.' },
  },
  netMargin: {
    cima: 'Lucro líquido', baixo: 'Receita', resultado: 'Margem',
    exemplo: { conta: 'R$ 15 ÷ R$ 100 = 15%.', texto: 'De cada R$ 100 vendidos, sobraram R$ 15 de lucro.' },
  },
  upsidePct: {
    cima: 'Preço justo − preço de hoje', baixo: 'Preço de hoje', resultado: 'Upside',
    exemplo: { conta: '(R$ 30 − R$ 20) ÷ R$ 20 = 50%.', texto: 'Um papel a R$ 20 com preço justo de R$ 30 tem upside teórico de 50%.' },
  },
  change: {
    cima: 'Preço de hoje − preço do início', baixo: 'Preço do início', resultado: 'Variação',
    exemplo: { conta: '(R$ 12 − R$ 10) ÷ R$ 10 = 20%.', texto: 'Um papel que foi de R$ 10 a R$ 12 no período subiu 20%.' },
  },
}

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** Dinheiro curto para as marcas da régua: 'R$ 2 bi', 'R$ 1,5 tri'. */
function dinheiroCurto(v: number): string {
  const a = Math.abs(v)
  if (a === 0) return 'R$ 0'
  if (a >= 1e12) return `R$ ${nf1.format(v / 1e12)} tri`
  if (a >= 1e9) return `R$ ${nf1.format(v / 1e9)} bi`
  if (a >= 1e6) return `R$ ${nf1.format(v / 1e6)} mi`
  if (a >= 1e3) return `R$ ${nf1.format(v / 1e3)} mil`
  return `R$ ${nf1.format(v)}`
}

const EM_PORCENTO = new Set(['dy', 'roe', 'netMargin', 'upsidePct', 'change', 'revenueGrowth5y', 'netIncomeGrowth5y', 'taxa'])
const EM_DINHEIRO = new Set(['marketCap', 'revenue', 'netIncome', 'cash', 'dinheiro'])

/** Como escrever as marcas do pé da régua de uma métrica. */
export function formatoDaRegua(metrica: string): (v: number) => string {
  if (EM_PORCENTO.has(metrica)) return (v) => `${nf0.format(v)}%`
  if (EM_DINHEIRO.has(metrica)) return dinheiroCurto
  return (v) => nf1.format(v)
}

/** A ordem da lista de um ranking, em palavras. */
export function ordemEmPalavras(crescente: boolean): string {
  return crescente ? 'do menor para o maior' : 'do maior para o menor'
}

/** Uma linha de recorte (FIIs, small caps: o número e a cotação já formatados) na tabela calma. */
export function linhaDoRecorte(item: { ticker: string; nome: string; numeros: { rotulo: string; valor: string }[] }): LinhaCalma {
  const valor = item.numeros[0]?.valor ?? '—'
  return {
    ticker: item.ticker,
    nome: item.nome || item.ticker,
    href: `/asset/${item.ticker}`,
    valor,
    bruto: numeroDoTexto(valor),
    preco: item.numeros.find((n) => n.rotulo === 'Cotação')?.valor ?? '—',
    sub: item.ticker,
    logo: true,
  }
}
