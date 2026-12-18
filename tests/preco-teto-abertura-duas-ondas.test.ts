/**
 * Preço Teto geral no SSR (auditoria 17/12/2026, fecho da leva 2a, item 1):
 * a lista de setores não depende do ticker e vai na mesma onda de overview,
 * cotação e proventos. Ficam 2 ondas (era 3 com a lista fria) e a base é a
 * mesma, número a número, da conta publicada (baseDaCalculadora).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globais } from './montar-sfc.ts'

const fx = JSON.parse(readFileSync(new URL('./fixtures/preco-teto-calculadora-ITUB4.json', import.meta.url), 'utf8'))

function apiFalsa(log: { url: string; onda: number }[], setoresFalham = false) {
  let onda = 0
  let emVoo = 0
  return async (url: string) => {
    log.push({ url, onda })
    emVoo++
    await new Promise((r) => setTimeout(r, 5))
    emVoo--
    if (emVoo === 0) onda++
    if (url.endsWith('/fundamentals/ITUB4/overview')) return fx.overview
    if (url.endsWith('/tickers/ITUB4')) return fx.quote
    if (url.endsWith('/dividends/ITUB4')) return fx.dividends
    if (url.endsWith('/sectors')) {
      if (setoresFalham) throw Object.assign(new Error('503'), { statusCode: 503 })
      return { data: [{ slug: 'financial-services', name: 'Financial Services' }] }
    }
    if (url.endsWith('/sectors/financial-services/tickers?limit=200')) return { aggregates: { avg_trailing_pe: 9.876 }, data: [] }
    throw new Error('rota inesperada ' + url)
  }
}

test('SSR: lista de setores na 1ª onda, média do setor na 2ª; base igual à da conta publicada', async () => {
  const mod = await import('../app/composables/usePrecoTetoTicker.ts?duas-ondas')
  const log: { url: string; onda: number }[] = []
  globais({ $fetch: apiFalsa(log) })
  const { mercado, completa } = await mod.baseDaAberturaNoServidor('/api/backend', 'ITUB4', 5000)
  assert.equal(completa, true)
  const porOnda = (o: number) => log.filter((l) => l.onda === o).map((l) => l.url.replace('/api/backend', '')).sort()
  assert.deepEqual(porOnda(0), ['/dividends/ITUB4', '/fundamentals/ITUB4/overview', '/sectors', '/tickers/ITUB4'])
  assert.deepEqual(porOnda(1), ['/sectors/financial-services/tickers?limit=200'])
  assert.equal(log.length, 5)

  // a mesma base, lida pelo caminho do cliente (sequencial, como a página publicada)
  const mod2 = await import('../app/composables/usePrecoTetoTicker.ts?cliente')
  const log2: { url: string; onda: number }[] = []
  globais({ $fetch: apiFalsa(log2) })
  const cliente = await mod2.baseDaCalculadora('/api/backend', 'ITUB4')
  assert.equal(new Set(log2.map((l) => l.onda)).size, 3)
  const { data: _d1, ...a } = mercado!
  const { data: _d2, ...b } = cliente
  assert.deepEqual(a, b)
  assert.equal(mercado!.pl, 9.88)
})

test('SSR: lista de setores em 503 deixa a base incompleta (sem cache), como antes', async () => {
  const mod = await import('../app/composables/usePrecoTetoTicker.ts?setores-503')
  const log: { url: string; onda: number }[] = []
  globais({ $fetch: apiFalsa(log, true) })
  const { completa } = await mod.baseDaAberturaNoServidor('/api/backend', 'ITUB4', 5000)
  assert.equal(completa, false)
})

test('SSR: cotação sem setor não conta a falha da lista de setores', async () => {
  const mod = await import('../app/composables/usePrecoTetoTicker.ts?sem-setor')
  const quote = { data: { ...fx.quote.data, sector: null } }
  const falsa = apiFalsa([], true)
  globais({ $fetch: async (url: string) => (url.endsWith('/tickers/ITUB4') ? (await falsa(url), quote) : falsa(url)) })
  const { mercado, completa } = await mod.baseDaAberturaNoServidor('/api/backend', 'ITUB4', 5000)
  assert.equal(completa, true)
  assert.equal(mercado?.pl, 0)
})
