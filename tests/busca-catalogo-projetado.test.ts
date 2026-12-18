/**
 * Auditoria #76: o catálogo da busca deixa de baixar o /tickers-full (461 KB)
 * e o /crypto (203 KB) inteiros; o servidor projeta só os campos lidos
 * (server/utils/busca-catalogo.ts). Prova: a busca de hoje (com as projeções)
 * e a de antes (cópia literal do useBuscaIndex de db00a86c em
 * tests/referencias/, com as respostas cruas) dão os MESMOS resultados, na
 * mesma ordem, para a lista de consultas (inclui "itau" e as da leva 1), em
 * todas as pills, e a mesma lista navegável. Catálogo: CATALOGO_TICKERS /
 * CATALOGO_CRYPTO (respostas gravadas do gateway) quando dados; senão um
 * sintético com os casos de borda (apelidos, renomeações, campos ausentes,
 * números em texto, moedas).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { ref } from 'vue'
import { globais, urlDe } from './montar-sfc.ts'
import { projetarAtivos, projetarCripto } from '../server/utils/busca-catalogo.ts'

// `#build/…` (o catálogo dos guias que o módulo do Nuxt gera em .nuxt no prepare)
registerHooks({
  resolve(esp, ctx, prox) {
    if (!esp.startsWith('#build/')) return prox(esp, ctx)
    const u = new URL(`../.nuxt/${esp.slice(7)}.ts`, import.meta.url)
    return { url: u.href, shortCircuit: true }
  },
})

function sintetico() {
  const tipos = ['STOCK', 'REIT', 'BDR', 'ETF', 'US_STOCK', 'US_ETF', 'stock']
  const nomes = ['ITAU UNIBANCO', 'ITAUSA', 'PETROBRAS', 'VALE', 'BRADESCO', 'MAXI RENDA', 'APPLE', 'BANCO DO BRASIL', 'WEG', 'Itaú Unibanco Holding']
  const data: Record<string, unknown>[] = []
  for (let i = 0; i < 400; i++) {
    const nome = nomes[i % nomes.length]!
    data.push({
      ticker: i === 3 ? 'itub4' : `${nome.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase()}${i}`,
      name: i % 17 ? `${nome} ${i % 5 ? 'ON' : 'PN'}` : undefined,
      price_date: i % 11 ? '2026-12-17' : i % 2 ? '2026-12-17T13:00:00Z' : null,
      market_price: i % 13 ? (i * 1.37) % 90 : i % 2 ? 0 : '12,30',
      change_percent: i % 7 ? ((i % 9) - 4) / 3 : null,
      type: tipos[i % tipos.length],
      market_cap: i % 5 ? i * 1e8 : null,
      currency: i % 4 === 0 ? 'usd' : undefined,
      aliases: i % 19 === 0 ? [{ event_type: 'rename', old_symbol: `old${i}` }, { event_type: 'merge', old_symbol: 'X' }, { event_type: 'rename', old_symbol: 3 }] : i % 23 ? undefined : 'x',
      alias_of: i % 29 === 0 ? 'PETR4' : null,
      ohlc: [1, 2, 3], signals: { a: 1 }, sector: 'Financeiro', description: 'texto longo '.repeat(20),
    })
  }
  const cripto = Array.from({ length: 100 }, (_v, i) => ({
    symbol: i ? `c${i}` : 'btc', name: i ? `Moeda ${i}` : 'Bitcoin', slug: i % 3 ? `moeda-${i}` : undefined,
    price_brl: i % 7 ? i * 10.5 : null, change_24h_pct: i % 5 ? i / 10 : undefined, change_24h: i % 5 ? null : 1.5,
    market_cap_brl: i % 3 ? i * 1e9 : null, ohlc: [[1, 2, 3, 4]], signals: {}, tags: ['a'],
  }))
  return { tickers: { data }, crypto: { data: cripto } }
}

const real = process.env.CATALOGO_TICKERS && existsSync(process.env.CATALOGO_TICKERS)
const { tickers, crypto } = real
  ? { tickers: JSON.parse(readFileSync(process.env.CATALOGO_TICKERS!, 'utf8')), crypto: JSON.parse(readFileSync(process.env.CATALOGO_CRYPTO!, 'utf8')) }
  : sintetico()

const CONSULTAS = ['itau', 'itaú', 'itub', 'itub4', 'petr', 'petr4', 'petrobras', 'mxrf', 'vale', 'bradesco', 'banco do brasil', 'apple', 'aapl',
  'bitcoin', 'btc', 'tesouro selic', 'dividend yield', 'old19', 'ITAU UNIBANCO PN', 'a', 'zz', '']
const PILLS = ['todos', 'acoes', 'fiis', 'bdrs', 'etfs', 'eua', 'cripto'] as const

const utils = await Promise.all(['app/utils/buscaRanking.ts', 'app/utils/format.ts', 'app/utils/nomeB3.ts'].map(m => import(urlDe(m))))
async function rodar(modulo: string, rotas: Record<string, unknown>) {
  const estados = new Map<string, unknown>()
  globais(...utils, {
    useAuthState: () => ({ isAuthenticated: ref(false) }),
    ...(await import(urlDe('app/composables/useTesouro.ts'))),
    useState: (k: string, f?: () => unknown) => { if (!estados.has(k)) estados.set(k, ref(f ? f() : null)); return estados.get(k) },
    $fetch: async (url: string) => { if (!(url in rotas)) throw Object.assign(new Error(url), { statusCode: 404 }); return structuredClone(rotas[url]) },
    tesouroFetchList: async () => ({ data: [{ slug: 'tesouro-selic-2029', name: 'Tesouro Selic 2029', rate: 'SELIC + 0,1', indexer: 'SELIC', maturity_date: '2029-03-01', price_date: '2026-12-17' }] }),
    marketFetchTheses: async () => { throw new Error('sem teses') },
  })
  const { useBuscaIndex } = await import(urlDe(modulo) + `?v=${Math.random()}`)
  const b = useBuscaIndex()
  b.ensureUniverse()
  for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 0))
  const saida: Record<string, unknown> = {}
  for (const p of PILLS) {
    for (const q of CONSULTAS) saida[`${p}|${q}`] = b.search(q, p)
    saida[`browse|${p}`] = b.browse(p)
  }
  saida.maiores = b.maiores(10)
  return JSON.stringify(saida)
}

test(`mesmos resultados e mesma ordem com o catálogo projetado (${real ? 'gravado do gateway' : 'sintético'})`, async () => {
  const antes = await rodar('tests/referencias/useBuscaIndex-db00a86c.ts', { '/api/backend/tickers-full': tickers, '/api/backend/crypto?limit=100': crypto })
  const agora = await rodar('app/composables/useBuscaIndex.ts', { '/api/busca/ativos': projetarAtivos(tickers), '/api/busca/cripto': projetarCripto(crypto) })
  assert.ok(antes.length > 5000 && /ITUB4|itub4/i.test(antes), 'a busca achou coisas')
  assert.equal(agora, antes)
})

test('a projeção é bem menor que o cru e não leva campo que a busca não lê', () => {
  const cru = JSON.stringify(tickers).length + JSON.stringify(crypto).length
  const proj = JSON.stringify(projetarAtivos(tickers)).length + JSON.stringify(projetarCripto(crypto)).length
  console.log(`# catálogo: cru ${cru} bytes, projetado ${proj} bytes (${(100 * proj / cru).toFixed(1)}%)`)
  assert.ok(proj < cru * 0.6)
  assert.doesNotMatch(JSON.stringify(projetarAtivos(tickers)), /"ohlc"|"signals"|"description"|"alias_of"/)
  assert.doesNotMatch(JSON.stringify(projetarCripto(crypto)), /"ohlc"|"signals"|"tags"/)
})
