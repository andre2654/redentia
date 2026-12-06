/**
 * Quais linhas de /tickers-full viram URL de /asset no sitemap.
 *
 * A página /asset/{T} responde 200 para STOCK, REIT, BDR e ETF vivos. Alias
 * (EMBR3 → EMBJ3) responde 301, símbolo inválido responde 404, deslistado
 * responde 410 e não vem nesta lista. US_STOCK/US_ETF ficam de fora: a rota
 * existe, mas não é o universo B3 que o sitemap de ativos declara.
 *
 * Desde 03/12/2026 o sitemap também deixa de fora duas famílias que respondem
 * 200 mas só gastam fila de rastreamento (tickerDoSitemapDeAtivos):
 *  - BDR: tipo BDR no /tickers-full ou código de BDR da B3 (final 31 a 35, e 39
 *    para BDR de ETF, que pode vir com tipo ETF).
 *  - Sem pregão recente: o último preço do ativo é mais de
 *    DIAS_SEM_PREGAO_FORA_DO_SITEMAP dias mais velho que o pregão mais recente
 *    da própria lista. É o papel que parou de negociar sem a B3 marcar o
 *    deslistamento, ou que negocia tão pouco que passa semanas sem negócio.
 * A página continua no ar, navegável e linkável. Sair do sitemap não é noindex.
 */
import { symbolShape } from './tickerClass.ts'

export const TIPOS_PAGINA_ATIVO = new Set(['STOCK', 'REIT', 'BDR', 'ETF'])

/** Final de código de BDR na B3: 31 a 35 (níveis e não patrocinado) e 39 (BDR de ETF). */
const FINAL_DE_BDR = /(?:3[1-5]|39)$/

/** Último preço mais velho que isso, contado do pregão mais recente da lista, sai do sitemap. */
export const DIAS_SEM_PREGAO_FORA_DO_SITEMAP = 15

export interface TickerSitemapRow {
  ticker?: string | null
  type?: string | null
  alias_of?: unknown
  /** pregão do último preço, 'YYYY-MM-DD' */
  price_date?: string | null
}

/** Ticker canônico (maiúsculo) ou null quando a URL não seria um 200 estável. */
export function tickerDePaginaAtivo(row: TickerSitemapRow): string | null {
  if (row.alias_of) return null
  const ticker = String(row.ticker ?? '').trim().toUpperCase()
  if (!ticker || symbolShape(ticker) !== 'b3') return null
  if (!TIPOS_PAGINA_ATIVO.has(String(row.type ?? ''))) return null
  return ticker
}

/** BDR pelo tipo do backend ou pelo código da B3. */
export function ehBdr(ticker: string, type?: string | null): boolean {
  return type === 'BDR' || FINAL_DE_BDR.test(ticker.toUpperCase())
}

function dia(v: unknown): string | undefined {
  const d = typeof v === 'string' ? v.slice(0, 10) : ''
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined
}

/**
 * O pregão mais recente entre as linhas que viram página, ou undefined.
 * Data depois de `hoje` é dado errado e não vale de referência: uma única
 * data no futuro tiraria quase todos os ativos do sitemap.
 */
export function pregaoMaisRecente(
  rows: readonly TickerSitemapRow[],
  hoje: string = new Date().toISOString().slice(0, 10),
): string | undefined {
  let mais: string | undefined
  for (const r of rows) {
    if (!tickerDePaginaAtivo(r)) continue
    const d = dia(r.price_date)
    if (d && d <= hoje && (!mais || d > mais)) mais = d
  }
  return mais
}

/** Dias corridos de `de` até `ate` ('YYYY-MM-DD'). */
function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000)
}

/**
 * Ticker que entra no sitemap de /asset, ou null. `pregaoRef` é o pregão mais
 * recente da mesma lista (pregaoMaisRecente). Sem ele, ou sem data no ativo,
 * a régua de pregão não corta ninguém: dado faltando não tira página.
 */
export function tickerDoSitemapDeAtivos(row: TickerSitemapRow, pregaoRef?: string): string | null {
  const ticker = tickerDePaginaAtivo(row)
  if (!ticker) return null
  if (ehBdr(ticker, row.type)) return null
  const data = dia(row.price_date)
  const ref = dia(pregaoRef)
  if (data && ref && diasEntre(data, ref) > DIAS_SEM_PREGAO_FORA_DO_SITEMAP) return null
  return ticker
}
