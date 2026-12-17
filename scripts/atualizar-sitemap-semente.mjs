/**
 * Grava server/data/sitemap-semente.ts: a última cópia boa de /sitemap.xml e
 * de cada /sitemaps/{tipo}.xml, gerada pelo MESMO getSiteSections() +
 * urlsetXml() / entradasDoIndice() da rota.
 *
 * Falha de rede não apaga o arquivo anterior (sitemap vazio é pior que a
 * lista de ontem). Roda no build e pode rodar à mão:
 *   node scripts/atualizar-sitemap-semente.mjs
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const APP = join(ROOT, 'app')

// A origem canônica é a mesma do site (nuxt.config: runtimeConfig.public.siteUrl):
// na virada para aportou.com.br basta a env NUXT_PUBLIC_SITE_URL (auditoria, 12/11/2026).
const ORIGIN = (process.env.NUXT_PUBLIC_SITE_URL || 'https://aportou.com.br').replace(/\/+$/, '')
const BASE = process.env.NUXT_BACKEND_URL ?? 'https://redentia-api.saraivada.com/api'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../server/data/sitemap-semente.ts')

globalThis.defineCachedFunction = (fn) => fn
globalThis.useRuntimeConfig = () => ({
  backendDirectBase: BASE,
  public: { siteUrl: ORIGIN },
})

globalThis.$fetch = async (request, options = {}) => {
  const path = String(request)
  const base = String(options.baseURL || BASE).replace(/\/+$/, '')
  const url = path.startsWith('http') ? path : `${base}/${path.replace(/^\/+/, '')}`
  const timeout = typeof options.timeout === 'number' ? options.timeout : 20_000
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'RedentiaSitemap/1.0' },
    signal: AbortSignal.timeout(timeout),
  })
  if (!res.ok) {
    const err = new Error(`${res.status} ${url}`)
    err.statusCode = res.status
    err.status = res.status
    err.response = { status: res.status }
    throw err
  }
  return res.json()
}

function anteriorDoArquivo(jiti) {
  if (!existsSync(OUT)) return {}
  return jiti.import(OUT).then((mod) => mod.SEMENTES_SITEMAP ?? {}).catch(() => ({}))
}

function temCopia(sementes, tipo) {
  const item = sementes?.[tipo]
  return typeof item?.xml === 'string' && item.xml.includes('<loc>')
}

async function main() {
  const jiti = createJiti(import.meta.url, {
    interopDefault: true,
    moduleCache: false,
    alias: {
      '~': APP,
      '@': APP,
      '~~': ROOT,
      '@@': ROOT,
    },
  })
  if (process.argv.includes('--import-only')) {
    await jiti.import('../server/utils/site-pages.ts')
    await jiti.import('../server/utils/sitemap-xml.ts')
    console.log('import ok')
    return
  }

  const pages = await jiti.import('../server/utils/site-pages.ts')
  const xml = await jiti.import('../server/utils/sitemap-xml.ts')
  const cache = await jiti.import('../server/utils/sitemap-cache.ts')
  const anterior = await anteriorDoArquivo(jiti)
  const tipos = [...xml.SITEMAP_ORDEM, xml.SITEMAP_INDICE]
  console.log('gerando sitemaps (quanto rende lê o histórico, cerca de 2 min)...')
  const t0 = Date.now()
  const sections = await pages.getSiteSections()
  const storedAt = Date.now()
  const sementes = {}
  let todosCompletos = true
  for (const tipo of xml.SITEMAP_ORDEM) {
    const lista = xml.paginasDoGrupo(sections, tipo)
    const completo = xml.grupoEstaCompleto(tipo, lista.length, {
      sections,
      quantoRende: pages.quantoRendeGeracaoCompleta(),
      dividendos: pages.dividendosGeracaoCompleta(),
    })
    if (!completo) {
      todosCompletos = false
      console.warn(`sitemap ${tipo}: geração incompleta (${lista.length} urls); arquivo anterior fica`)
      continue
    }
    sementes[tipo] = {
      xml: xml.urlsetXml(ORIGIN, lista),
      storedAt,
      origin: ORIGIN,
      urls: lista.length,
    }
    console.log(`sitemap ${tipo}: ${lista.length} urls em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  }
  if (!todosCompletos) console.warn('sitemap: grupo incompleto fica com a cópia anterior; o índice usa essa cópia')

  const junto = { ...anterior, ...sementes }
  // O índice sai do XML que cada arquivo vai servir (a cópia nova ou a
  // anterior, com a poda e a allowlist aplicadas), não da lista de páginas.
  // Assim a data de cada entrada é a do arquivo que a borda entrega, mesmo
  // quando um grupo não fechou nesta geração.
  const servidos = {}
  for (const tipo of xml.SITEMAP_ORDEM) {
    const item = junto[tipo]
    if (!temCopia(junto, tipo)) continue
    servidos[tipo] = cache.xmlServido(cache.xmlNaOrigem(item.xml, item.origin || ORIGIN, ORIGIN))
  }
  const entradas = xml.entradasDosArquivos(ORIGIN, servidos)
  // Sem nenhum urlset novo, o índice anterior fica (descreve a mesma semente).
  if (entradas.length > 0 && Object.keys(sementes).length > 0) {
    junto[xml.SITEMAP_INDICE] = sementes[xml.SITEMAP_INDICE] = {
      xml: xml.sitemapIndexXml(entradas),
      storedAt,
      origin: ORIGIN,
      urls: entradas.length,
    }
    console.log(`sitemap índice: ${entradas.length} arquivos em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  } else {
    console.warn('sitemap índice: nenhum arquivo com URL; arquivo anterior fica')
  }
  const faltam = tipos.filter((tipo) => !temCopia(junto, tipo))
  if (faltam.length) {
    console.error(`semente sem: ${faltam.join(', ')}`)
    const anteriorOk = tipos.every((tipo) => temCopia(anterior, tipo))
    process.exit(anteriorOk ? 0 : 1)
  }
  if (Object.keys(sementes).length === 0) {
    console.warn('geração falhou; semente anterior permanece')
    return
  }

  const arquivo = [
    '// Gerado por scripts/atualizar-sitemap-semente.mjs. Não editar à mão.',
    '// Última cópia boa para o handler devolver na hora e a borda (ISR) servir no primeiro acesso.',
    `export const SEMENTES_SITEMAP = ${JSON.stringify(junto)}`,
    '',
  ].join('\n')
  const tmp = `${OUT}.tmp`
  writeFileSync(tmp, arquivo)
  renameSync(tmp, OUT)
  // readFileSync confirma que o que foi para o disco é o que vamos servir
  const gravado = readFileSync(OUT, 'utf8')
  if (!gravado.includes(`<loc>${ORIGIN}/`)) {
    throw new Error('semente gravada sem <loc> canônico')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
