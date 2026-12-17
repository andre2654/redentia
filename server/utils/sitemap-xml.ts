/**
 * XML do sitemap e o mapa de arquivos por tipo. /sitemap.xml é o índice;
 * cada tipo vive em /sitemaps/{tipo}.xml. A lista de URLs continua sendo
 * getSiteSections() — a mesma de /llms-full.txt.
 */
import type { H3Event } from 'h3'
import type { SitePage, SiteSection } from './site-pages'
import { SITEMAP_CACHE_CONTROL, SITEMAP_CONTENT_TYPE } from './sitemap-cache.ts'

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export const SITEMAP_GRUPOS: Record<string, Array<SiteSection['id']>> = {
  paginas: ['core', 'institucional'],
  calculadoras: ['calculadoras', 'cenarios'],
  rankings: ['rankings'],
  setores: ['setores'],
  glossario: ['glossario'],
  teses: ['teses'],
  tesouro: ['tesouro'],
  dividendos: ['dividendos'],
  'imposto-de-renda': ['imposto-de-renda'],
  'quanto-rende': ['quanto-rende'],
  'preco-teto': ['preco-teto'],
  ativos: ['ativos', 'cripto'],
}

export const SITEMAP_ORDEM = [
  'paginas', 'calculadoras', 'rankings', 'setores', 'glossario',
  'teses', 'tesouro', 'dividendos', 'imposto-de-renda', 'quanto-rende', 'preco-teto', 'ativos',
] as const

/** Chave da cópia de /sitemap.xml. Não é um arquivo em /sitemaps/. */
export const SITEMAP_INDICE = 'index'

/** Path público do índice ou de um urlset. */
export function caminhoDoSitemap(tipo: string): string {
  return tipo === SITEMAP_INDICE ? '/sitemap.xml' : `/sitemaps/${tipo}.xml`
}

/** Nome do arquivo na borda (ISR). O índice é sitemap.xml, não index.xml. */
export function arquivoDoSitemap(tipo: string): string {
  return tipo === SITEMAP_INDICE ? 'sitemap.xml' : `${tipo}.xml`
}

/** 'ativos.xml' → 'ativos'; tipo desconhecido → null. */
export function tipoDoSitemap(param: string | undefined): string | null {
  const tipo = String(param ?? '').replace(/\.xml$/i, '')
  return Object.prototype.hasOwnProperty.call(SITEMAP_GRUPOS, tipo) ? tipo : null
}

/**
 * Um urlset só substitui a cópia anterior quando a lista veio do dado certo.
 * Dividendos: o fallback de clássicos não conta. Quanto rende: fila incompleta
 * também não.
 */
export function grupoEstaCompleto(
  tipo: string,
  quantidade: number,
  sinais: { quantoRende?: boolean; dividendos?: boolean; sections?: SiteSection[] },
): boolean {
  if (quantidade <= 0) return false
  // Ex.: só a B3 já produz centenas de URLs, mesmo quando a fonte de
  // criptoativos falhou. Não deixar essa resposta apagar o restante do grupo.
  const sections = sinais.sections
  if (sections && SITEMAP_GRUPOS[tipo]?.some((id) => {
    const section = sections.find((s) => s.id === id)
    return !section?.pages.length || section.incompleta
  })) return false
  if (tipo === 'quanto-rende' && sinais.quantoRende === false) return false
  if (tipo === 'dividendos' && sinais.dividendos === false) return false
  return true
}

export function paginasDoGrupo(sections: SiteSection[], tipo: string): SitePage[] {
  const ids = SITEMAP_GRUPOS[tipo]
  if (!ids) return []
  const seen = new Set<string>()
  const out: SitePage[] = []
  for (const id of ids) {
    const section = sections.find((s) => s.id === id)
    if (!section) continue
    for (const page of section.pages) {
      if (seen.has(page.path)) continue
      seen.add(page.path)
      out.push(page)
    }
  }
  return out
}

export function latestLastmod(pages: SitePage[]): string | undefined {
  return pages.reduce<string | undefined>(
    (acc, page) => (page.lastmod && (!acc || page.lastmod > acc) ? page.lastmod : acc),
    undefined,
  )
}

/**
 * Entradas de /sitemap.xml. Arquivo vazio (backend fora, seção omitida) não
 * entra. <lastmod> é a data mais nova REAL das URLs daquele arquivo.
 */
export function entradasDoIndice(
  origin: string,
  sections: SiteSection[],
): Array<{ loc: string; lastmod?: string }> {
  return SITEMAP_ORDEM.flatMap((tipo) => {
    const pages = paginasDoGrupo(sections, tipo)
    if (!pages.length) return []
    return [{
      loc: `${origin}/sitemaps/${tipo}.xml`,
      lastmod: latestLastmod(pages),
    }]
  })
}

/** O <lastmod> mais novo de um urlset; sem data nenhuma, undefined. */
export function lastmodDoXml(xml: string): string | undefined {
  let maior: string | undefined
  for (const m of xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
    const d = m[1]!
    if (!maior || d > maior) maior = d
  }
  return maior
}

/**
 * Entradas de /sitemap.xml a partir do XML que cada /sitemaps/{tipo}.xml
 * SERVE (já filtrado). O índice não espera todos os grupos fecharem juntos:
 * cada entrada diz a data do arquivo que o leitor vai receber. Arquivo sem
 * <loc> (seção vazia ou família podada inteira) não entra.
 */
export function entradasDosArquivos(
  origin: string,
  servidos: Readonly<Record<string, string | null | undefined>>,
): Array<{ loc: string; lastmod?: string }> {
  return SITEMAP_ORDEM.flatMap((tipo) => {
    const xml = servidos[tipo]
    if (!xml || !xml.includes('<loc>')) return []
    return [{ loc: `${origin}/sitemaps/${tipo}.xml`, lastmod: lastmodDoXml(xml) }]
  })
}

export function urlsetXml(origin: string, pages: SitePage[]): string {
  const urls = pages.map((page) => {
    const loc = `<loc>${escapeXml(origin + page.path)}</loc>`
    const mod = page.lastmod ? `<lastmod>${escapeXml(page.lastmod)}</lastmod>` : ''
    return `  <url>${loc}${mod}</url>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function sitemapIndexXml(entries: Array<{ loc: string; lastmod?: string }>): string {
  const body = entries.map((entry) => {
    const loc = `<loc>${escapeXml(entry.loc)}</loc>`
    const mod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
    return `  <sitemap>${loc}${mod}</sitemap>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`
}

export function cacheSitemap(event: H3Event) {
  setHeader(event, 'content-type', SITEMAP_CONTENT_TYPE)
  setHeader(event, 'cache-control', SITEMAP_CACHE_CONTROL)
}
