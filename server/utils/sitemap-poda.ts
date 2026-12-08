/**
 * Famílias que saem do XML servido em /sitemaps/*.xml e /sitemap.xml.
 *
 * Só do sitemap: as páginas seguem no ar, indexáveis, com os links internos
 * de sempre, e continuam em getSiteSections(), na semente e no llms-full.
 * A poda vale na hora de servir, como semPrecoTetoPorTicker, para pegar
 * também a semente do build, a cópia do cache e o fallback da borda.
 *
 * Medida (Search Console, 08/11 a 05/12/2026, aportou.com.br e
 * redentia.com.br somados pelo caminho):
 *  - /glossario/{slug}: 84 URLs, 1 clique.
 *  - /quanto-rende/{TICKER}: 907 URLs, 18 cliques.
 *  - /setores/{slug}: 18 URLs, 0 clique.
 * As páginas-índice (/glossario, /setores) e o resto de /quanto-rende
 * (tesouro e valor em reais) ficam.
 */

/**
 * /quanto-rende/{TICKER} com 2 cliques ou mais em 28 dias (08/11 a
 * 05/12/2026, os dois domínios somados): GRND3 3, GARE11 2. Ficam no sitemap.
 */
export const QUANTO_RENDE_EXCECOES_SITEMAP = ['GARE11', 'GRND3'] as const

const EXCECOES_QUANTO_RENDE = new Set<string>(QUANTO_RENDE_EXCECOES_SITEMAP)

/** Ticker em maiúsculas. O valor em reais (1-mil) e /tesouro/ não casam. */
const QUANTO_RENDE_TICKER = /^\/quanto-rende\/([A-Z][A-Z0-9]{3,7})$/

/** true = o caminho não sai no sitemap servido. */
export function foraDoSitemap(path: string): boolean {
  if (/^\/glossario\/[^/]+$/.test(path)) return true
  if (/^\/setores\/[^/]+$/.test(path)) return true
  const ticker = QUANTO_RENDE_TICKER.exec(path)?.[1]
  if (ticker) return !EXCECOES_QUANTO_RENDE.has(ticker)
  return false
}

/** Tira do urlset cada <url> cujo caminho está podado. */
export function semFamiliasPodadas(xml: string): string {
  return xml.replace(
    /[ \t]*<url><loc>([^<]*)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>\n?/g,
    (cheio, loc: string) => (foraDoSitemap(loc.replace(/^https?:\/\/[^/]+/, '')) ? '' : cheio),
  )
}
