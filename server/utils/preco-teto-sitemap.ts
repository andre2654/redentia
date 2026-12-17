/**
 * URLs de /calculadora/preco-teto/{TICKER} que entram no sitemap.
 *
 * Allowlist de cliques mais os lotes abertos, e só quem a rota responde 200.
 * Ticker sem página não entra: a rota responde 404 (ou 410, se deslistado).
 * A ordem em PRECO_TETO_ORDEM não muda: cada lote aberto segue com 100.
 */
import { PRECO_TETO_COM_CLIQUE, PRECO_TETO_INDEXAVEIS, modificacaoPrecoTeto, precoTetoPublicavel } from '../../app/content/seo/preco-teto-indexaveis.ts'
import { PRECO_TETO_ELEGIVEIS } from '../data/preco-teto-elegiveis.ts'
import { PRECO_TETO_LOTE_LASTMOD } from '../data/preco-teto-lotes.ts'

export { PRECO_TETO_FORA_DO_SITEMAP } from '../../app/content/seo/preco-teto-indexaveis.ts'
export const precoTetoNoSitemap = precoTetoPublicavel

export interface PaginaPrecoTetoIndexavel {
  path: string
  title: string
  description: string
  lastmod?: string
}

const CLIQUE = new Set<string>(PRECO_TETO_COM_CLIQUE)

export function paginasPrecoTetoIndexaveis(): PaginaPrecoTetoIndexavel[] {
  const lastmod = new Map(PRECO_TETO_ELEGIVEIS.map((t) => [t.ticker, t.lastmod]))
  return [...PRECO_TETO_INDEXAVEIS]
    .filter((ticker) => lastmod.has(ticker) && precoTetoNoSitemap(ticker))
    .sort((a, b) => a.localeCompare(b))
    .map((ticker) => {
      const data = CLIQUE.has(ticker) ? lastmod.get(ticker) : PRECO_TETO_LOTE_LASTMOD
      return {
        path: `/calculadora/preco-teto/${ticker}`,
        title: `Preço Teto ${ticker} hoje`,
        description: 'Estimativa educacional, não é recomendação.',
        lastmod: modificacaoPrecoTeto(data),
      }
    })
}
