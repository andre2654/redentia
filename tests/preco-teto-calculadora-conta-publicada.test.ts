/**
 * Preço Teto geral (/calculadora/preco-teto): a conta volta a ser a publicada
 * (45a05af2) e continua vindo no HTML (auditoria 17/12/2026, #1).
 *
 * Com as respostas gravadas do ITUB4, a página publicada mostrava média
 * R$ 43,02 e Bazin R$ 52,83 (proventos PAGOS nos últimos 365 dias = R$ 3,17).
 * A troca para a data-com (B) dava R$ 0,928944 de dividendo, Bazin R$ 15,48
 * e média R$ 30,57: este teste falha com aquela conta.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globais } from './montar-sfc.ts'

const fx = JSON.parse(readFileSync(new URL('./fixtures/preco-teto-calculadora-ITUB4.json', import.meta.url), 'utf8'))
const AGORA = Date.parse('2026-12-17T15:00:00-03:00')

test('ITUB4 com os dados gravados: as entradas e o teto da página publicada', async () => {
  const { montarBaseCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const { computeAll } = await import('../app/utils/preco-teto.ts')
  const base = montarBaseCalculadora({ overview: fx.overview, quote: fx.quote, dividends: fx.dividends, sectorPE: null, agora: AGORA })
  assert.ok(base)
  assert.deepEqual(
    { price: base.price, lpa: base.lpa, vpa: base.vpa, dividend: base.dividend, pl: base.pl, estimado: base.estimado, data: base.data },
    { price: 38.48, lpa: 4.33, vpa: 20.8, dividend: 3.17, pl: 0, estimado: false, data: '2026-12-17' },
  )
  const r = computeAll({ price: base.price, lpa: base.lpa, vpa: base.vpa, dividend: base.dividend, sectorPL: base.pl })
  assert.ok(r)
  assert.equal(Math.round(r.consensus.averageFairPrice * 100) / 100, 43.02)
  assert.equal(Math.round(r.bazin.fairPrice * 100) / 100, 52.83)
  // brutos: o teto dos controles se expande com o valor antes do arredondamento
  assert.equal(base.brutos.lpa, 4.331638)
})

test('provento conta pela data de pagamento, dentro de 365 dias, e só pago até hoje', async () => {
  const { montarBaseCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const quote = { data: { market_price: 10, price_date: '2026-12-17', name: 'X' } }
  const dividends = { data: [
    { payment_date: '2026-12-01', ex_date: '2025-11-20', rate: '1.00' }, // data-com velha, pagamento dentro: conta
    { payment_date: '2027-01-10', ex_date: '2026-12-10', rate: '2.00' }, // ainda não pago: não conta
    { payment_date: '2025-12-01', ex_date: '2025-11-28', rate: '4.00' }, // pago há mais de 365 dias: não conta
  ] }
  const base = montarBaseCalculadora({ overview: null, quote, dividends, sectorPE: null, agora: AGORA })
  assert.equal(base?.dividend, 1)
  assert.equal(base?.estimado, false)
})

test('sem provento pago: DY × cotação, marcado como estimado; sem cotação: nulo', async () => {
  const { montarBaseCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const overview = { data: { key_statistics: { dividend_yield: '5' } } }
  const base = montarBaseCalculadora({ overview, quote: { data: { market_price: 20 } }, dividends: { data: [] }, sectorPE: 13.3333, agora: AGORA })
  assert.equal(base?.dividend, 1)
  assert.equal(base?.estimado, true)
  assert.equal(base?.pl, 13.33)
  assert.equal(base?.data, null)
  assert.equal(montarBaseCalculadora({ overview, quote: null, dividends: null, sectorPE: null, agora: AGORA }), null)
})

test('baseDaCalculadora lê as mesmas rotas da página publicada, setor por nome exato e média do setor', async () => {
  const { baseDaCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const chamadas: string[] = []
  globais({
    $fetch: async (url: string) => {
      chamadas.push(url)
      if (url.endsWith('/fundamentals/ITUB4/overview')) return fx.overview
      if (url.endsWith('/tickers/ITUB4')) return fx.quote
      if (url.endsWith('/dividends/ITUB4')) return fx.dividends
      if (url.endsWith('/sectors')) return { data: [{ slug: 'financial-services', name: 'Financial Services' }] }
      if (url.endsWith('/sectors/financial-services/tickers?limit=200')) return { aggregates: { avg_trailing_pe: 9.876 }, data: [] }
      throw new Error('rota inesperada ' + url)
    },
  })
  const base = await baseDaCalculadora('/api/backend', 'ITUB4')
  assert.deepEqual(chamadas.slice(0, 3).sort(), [
    '/api/backend/dividends/ITUB4', '/api/backend/fundamentals/ITUB4/overview', '/api/backend/tickers/ITUB4',
  ])
  assert.deepEqual(chamadas.slice(3), ['/api/backend/sectors', '/api/backend/sectors/financial-services/tickers?limit=200'])
  assert.equal(base.pl, 9.88)
  assert.equal(base.nome, 'ITAUUNIBANCOPN  EJ  N1')
})
