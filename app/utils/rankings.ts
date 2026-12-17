/**
 * Formatters e definição das colunas da RankTable (auto-importados —
 * app/utils é dir padrão do Nuxt). Fonte única do mapeamento coluna →
 * campo da API → formato, compartilhada entre RankTable, RankLeader e o hub.
 *
 * Regras de dado (PLANO-RANKINGS.md + comportamento verificado na antiga):
 *  - dy/roe/net_margin/growth_5y vêm como FRAÇÃO (0.0834 = 8,34%) → ×100;
 *  - change_percent e upside_pct já vêm em pontos percentuais;
 *  - change_percent ausente → travessão, zero medido → 0,0%;
 *  - nomes crus da B3 → usar o mesmo nome da página de ativo;
 *  - redentia_score é 0-10 comprimido → nota exibida /100 (×10, mesma
 *    régua do /asset, decisão PR2).
 */
import { nomeDaEmpresa } from './nomeB3.ts'
import type { RankingAssetType, RankingColumnKey, RankingMeta, RankingRowApi, RankingTypeFilter } from '~/types/rankings'

const nfBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

function num(v: number | string | null | undefined): number | null {
  if (v == null || (typeof v === 'string' && !v.trim())) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Mesmo nome da página do ativo. O código ao lado preserva a classe da ação. */
export function rankingName(row: RankingRowApi): string {
  const nome = (row.name ?? '').trim()
  if (!nome || nome !== nome.toUpperCase() || row.type === 'REIT') return nome.replace(/\s+/g, ' ')
  return nomeDaEmpresa(nome) || nome
}

export function rankingTicker(row: RankingRowApi): string {
  return String(row.ticker ?? row.stock ?? '').toUpperCase()
}

/** Cotação (market_price ?? close) formatada, ou '—' quando ausente. */
export function rankingPrice(row: RankingRowApi): string {
  const p = num(row.market_price) ?? num(row.close)
  return p == null ? '—' : nfBrl.format(p)
}

/** 'R$ 3,5 bi' · 'R$ 850,0 mi' · 'R$ 12,0 mil' — dinheiro compacto pt-BR. */
export function fmtCompactBrl(v: number | string | null | undefined): string {
  return fmtCompactMoney(v, 'BRL')
}

/** O mesmo compacto em real ou dólar: 'US$ 459,0 mi' (a cadeia de fornecimento cita 20-F). */
export function fmtCompactMoney(v: number | string | null | undefined, currency: string | null | undefined): string {
  const n = num(v)
  if (n == null) return '—'
  if (currency && currency !== 'BRL' && currency !== 'USD') return '—'
  const sym = currency === 'USD' ? 'US$' : 'R$'
  const abs = Math.abs(n)
  if (abs >= 1e12) return `${sym} ${nf1.format(n / 1e12)} tri`
  if (abs >= 1e9) return `${sym} ${nf1.format(n / 1e9)} bi`
  if (abs >= 1e6) return `${sym} ${nf1.format(n / 1e6)} mi`
  if (abs >= 1e3) return `${sym} ${nf1.format(n / 1e3)} mil`
  return currency === 'USD' ? `US$ ${nf1.format(n)}` : nfBrl.format(n)
}

/** '+12,3%' / '-4,5%'. 1 casa é decisão da tabela Nu (densidade); a tabela
 *  da antiga usava 2 casas ('33,83%') e '+' em todo positivo. */
function fmtPct1Signed(n: number): string {
  if (Math.abs(n) < 0.05) return '0,0%'
  return `${n > 0 ? '+' : ''}${nf1.format(n)}%`
}

export interface RankingColumnDef {
  label: string
  /** valor de exibição pronto (null → '—' já resolvido). */
  format: (row: RankingRowApi) => string
  /** valor numérico cru (semântica de cor no change). */
  raw: (row: RankingRowApi) => number | null
  /** colore verde/vermelho pelo sinal. */
  signed?: boolean
}

export const RANKING_COLUMNS: Record<RankingColumnKey, RankingColumnDef> = {
  marketCap: {
    label: 'Valor de mercado',
    raw: (r) => num(r.market_cap),
    format: (r) => fmtCompactBrl(r.market_cap),
  },
  dy: {
    label: 'DY em 12 meses',
    raw: (r) => (num(r.dividend_yield) == null ? null : num(r.dividend_yield)! * 100),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf1.format(v)}%`
    },
  },
  pe: {
    label: 'P/L',
    raw: (r) => num(r.trailing_pe),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : nf1.format(v)
    },
  },
  change: {
    label: 'No pregão', // sobrescrito por meta.changeLabel ('30d', '12m')
    raw: (r) => r.has_change === false ? null : num(r.change_percent),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : fmtPct1Signed(v)
    },
    signed: true,
  },
  roe: {
    label: 'ROE',
    raw: (r) => (num(r.roe) == null ? null : num(r.roe)! * 100),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf1.format(v)}%`
    },
  },
  netMargin: {
    label: 'Margem líq.',
    raw: (r) => (num(r.net_margin) == null ? null : num(r.net_margin)! * 100),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf1.format(v)}%`
    },
  },
  revenue: {
    label: 'Receita 12m',
    raw: (r) => num(r.total_revenue),
    format: (r) => fmtCompactBrl(r.total_revenue),
  },
  netIncome: {
    label: 'Lucro líq.',
    raw: (r) => num(r.net_income),
    format: (r) => fmtCompactBrl(r.net_income),
  },
  cash: {
    label: 'Caixa',
    raw: (r) => num(r.total_cash),
    format: (r) => fmtCompactBrl(r.total_cash),
  },
  grahamPrice: {
    label: 'Preço Graham',
    raw: (r) => num(r.graham_price),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : nfBrl.format(v)
    },
  },
  bazinPrice: {
    label: 'Preço Bazin',
    raw: (r) => num(r.bazin_price),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : nfBrl.format(v)
    },
  },
  upsidePct: {
    label: 'Diferença',
    raw: (r) => num(r.upside_pct),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : fmtPct1Signed(v)
    },
    signed: true,
  },
  profitYears: {
    label: 'Anos com lucro',
    raw: r => num(r.consecutive_profit_years),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : nf0.format(v)
    },
  },
  buyHoldScore: {
    label: 'Nota de 0 a 10',
    raw: (r) => num(r.buy_hold_score),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf0.format(v)}/10`
    },
  },
  revenueGrowth5y: {
    label: 'Receita ao ano',
    raw: (r) => (num(r.revenue_growth_5y) == null ? null : num(r.revenue_growth_5y)! * 100),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : fmtPct1Signed(v)
    },
    signed: true,
  },
  netIncomeGrowth5y: {
    label: 'Lucro ao ano',
    raw: (r) => (num(r.net_income_growth_5y) == null ? null : num(r.net_income_growth_5y)! * 100),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : fmtPct1Signed(v)
    },
    signed: true,
  },
  mentionCount: {
    label: 'Menções 30d',
    raw: (r) => num(r.mention_count),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : nf0.format(v)
    },
  },
  // redentia_score 0-10 → percentil /100 (×10; mesma régua do /asset — PR2).
  score: {
    label: 'Aportou Score',
    raw: (r) => (num(r.redentia_score) == null ? null : Math.min(100, Math.round(num(r.redentia_score)! * 10))),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf0.format(v)}/100`
    },
  },
  rankingCount: {
    label: 'Rankings',
    raw: (r) => num(r.ranking_count),
    format(r) {
      const v = this.raw(r)
      return v == null ? '—' : `${nf0.format(v)} de 15`
    },
  },
}

/** Tab do registry → tipo da API. */
export const RANKING_API_TYPE: Record<RankingAssetType, 'STOCK' | 'REIT' | 'BDR'> = {
  acoes: 'STOCK',
  fiis: 'REIT',
  bdrs: 'BDR',
}

/**
 * O "Todos" de um ranking: o universo que ele DECLARA em meta.types, na forma
 * da API (lista). Página e prévia do hub pedem o mesmo universo.
 */
export function rankingApiTypes(types: RankingAssetType[]): Array<'STOCK' | 'REIT' | 'BDR'> {
  return types.map((t) => RANKING_API_TYPE[t])
}

/** Colunas da tab ativa: as da classe, se o ranking declarar, senão as padrão. */
export function rankingColumnsFor(meta: RankingMeta, type: RankingTypeFilter): RankingColumnKey[] {
  return (type !== 'todos' && meta.columnsByType?.[type]) || meta.columns
}

/** Linha com cotação (market_price ?? close). */
function rankingRowPriced(row: RankingRowApi): boolean {
  return (num(row.market_price) ?? num(row.close) ?? 0) > 0
}

/**
 * Linha com cotação e com TODAS as colunas pedidas. Pra entrar na tabela
 * basta a métrica principal (`rankingRowComplete(r, [primary])`, ver
 * rankingTable); coluna secundária vazia não tira a linha.
 */
export function rankingRowComplete(row: RankingRowApi, columns: RankingColumnKey[]): boolean {
  if (!rankingRowPriced(row)) return false
  return columns.every((key) => RANKING_COLUMNS[key].raw(row) != null)
}

export interface RankingTable {
  rows: RankingRowApi[]
  /** colunas exibidas: as da tab, menos as vazias na maioria das linhas (a métrica principal fica) */
  columns: RankingColumnKey[]
}

/** Nunca complete o pódio com linhas sem a métrica. Preserve a ordem da API. */
export function rankingTable(
  rows: RankingRowApi[],
  columns: RankingColumnKey[],
  primary: RankingColumnKey,
  limit: number,
): RankingTable {
  const shown = rows.filter(r => rankingTicker(r) && rankingRowComplete(r, [primary])).slice(0, limit)
  return {
    rows: shown,
    columns: columns.filter((c) => c === primary
      || shown.filter((r) => RANKING_COLUMNS[c].raw(r) != null).length * 2 >= shown.length),
  }
}

/**
 * Data do dado de um ranking ('YYYY-MM-DD'): o pregão mais recente entre as
 * linhas exibidas. É o dateModified do JSON-LD — nunca a data do calendário
 * (o `new Date()` que estava aqui dizia "hoje" mesmo com o preço parado).
 */
export function rankingDataDate(rows: RankingRowApi[]): string | null {
  let latest: string | null = null
  for (const r of rows) {
    const d = typeof r.price_date === 'string' ? r.price_date.slice(0, 10) : null
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && (latest === null || d > latest)) latest = d
  }
  return latest
}

/**
 * Slug do ranking_breakdown do backend → título humano + página Nu.
 * Portado do RANKINGS_MAP da página antiga (redentia-score.vue): espelha os
 * 15 rankings que compõem o Redentia Score. Usado pelos chips do breakdown
 * expansível da RankTable (15 links internos por linha).
 */
export const SCORE_BREAKDOWN_MAP: Record<string, { title: string; url?: string }> = {
  'market-cap': { title: 'Maior Valor de Mercado', url: '/ranking/maiores-valor-mercado' },
  'dividend-yield': { title: 'Maior Dividend Yield', url: '/ranking/maiores-dividend-yield' },
  'graham-discount': { title: 'Mais Barata (Graham)', url: '/ranking/mais-baratas-graham' },
  'bazin-discount': { title: 'Mais Barata (Bazin)', url: '/ranking/mais-baratas-bazin' },
  'net-margin': { title: 'Maior Margem Líquida', url: '/ranking/maiores-margem-liquida' },
  'buy-and-hold': { title: 'Buy and Hold', url: '/ranking/buy-and-hold' },
  'revenue': { title: 'Valor de mercado · 0 < P/S < 5' },
  'net-income': { title: 'Valor de mercado · margem > 5%' },
  'roe': { title: 'Maior ROE', url: '/ranking/maiores-roe' },
  'low-pe': { title: 'Menor P/L', url: '/ranking/menores-pl' },
  'cash': { title: 'Maior Caixa', url: '/ranking/maiores-caixa' },
  'revenue-growth': { title: 'Crescimento da receita em 5 anos', url: '/ranking/crescimento-receita-5-anos' },
  'net-income-growth': { title: 'Crescimento do lucro em 5 anos', url: '/ranking/crescimento-lucro-5-anos' },
  'upside': { title: 'Maior Upside', url: '/ranking/maior-potencial-upside' },
  'never-loss': { title: 'Nunca Teve Prejuízo', url: '/ranking/nunca-tiveram-prejuizo' },
}

/** Mesmo termo no catálogo, nos papéis e nos títulos, com ou sem acentos. */
export function termoRanking(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
export function correspondeRanking(texto: string, termo?: string) {
  if (!termo) return true
  const alvo = termoRanking(texto)
  return termo.split(' ').every(parte => alvo.includes(parte))
}
export const indicesTesouro = [
  { valor: 'prefixado', rotulo: 'Prefixado' },
  { valor: 'ipca', rotulo: 'IPCA+' },
  { valor: 'selic', rotulo: 'Selic' },
] as const

export function porIndexador<T extends { indexer: string }>(titulos: T[], indice: string) {
  return titulos.filter(t => termoRanking(t.indexer).split(' ').includes(indice))
}

export type ItemDeBusca = { ticker?: string; stock?: string; nome?: string; name?: string | null; indexer?: string }

/** Os índices são sempre os da lista original, inclusive ao fixar o primeiro colocado. */
export function posicoesRanking(itens: readonly ItemDeBusca[], busca: string) {
  const termo = termoRanking(busca)
  if (!termo) return undefined
  const posicoes = new Set<number>()
  itens.forEach((item, i) => {
    const texto = [item.ticker ?? item.stock, item.nome ?? item.name, item.indexer, item.name && !item.indexer ? rankingName(item) : undefined].join(' ')
    if (correspondeRanking(texto, termo) || (item.ticker && termo.replaceAll(' ', '') === item.ticker.toLowerCase())) posicoes.add(i)
  })
  return posicoes
}
