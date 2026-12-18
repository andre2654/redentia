/**
 * O universo de ativos conhecido sem ir à rede (auditoria 17/12/2026, N6, ressalva R3).
 *
 * A página do ativo adianta as dez leituras que não dependem do perfil para
 * ganhar um estágio no SSR. Com um ticker inventado que tem forma da B3
 * (robô testando códigos), isso trocaria 1 pedido (o perfil, que dá 404) por
 * 11. Por isso o adiantamento só vale para ticker que o sitemap de ativos
 * declara: a semente gravada no build (scripts/atualizar-sitemap-semente.mjs).
 * Ticker fora dela segue o caminho antigo (perfil primeiro), com o mesmo
 * resultado e as mesmas regras de 404, 410, 301 e 503.
 */
import { SEMENTES_SITEMAP } from '../data/sitemap-semente.ts'

const ATIVO_NO_LOC = /<loc>[^<]*?\/asset\/([A-Z0-9][A-Z0-9.-]*)<\/loc>/g

/** Os tickers de `/asset/{T}` de um XML de sitemap. */
export function tickersDoSitemapDeAtivos(xml: string): Set<string> {
  const tickers = new Set<string>()
  for (const m of xml.matchAll(ATIVO_NO_LOC)) tickers.add(m[1]!)
  return tickers
}

let universo: Set<string> | null = null

/** O ticker está no sitemap de ativos da semente. Sem semente, ninguém está (caminho antigo). */
export function tickerNoUniverso(ticker: string): boolean {
  universo ??= tickersDoSitemapDeAtivos(String((SEMENTES_SITEMAP as Record<string, { xml?: unknown }>).ativos?.xml ?? ''))
  return universo.has(ticker.trim().toUpperCase())
}
