/**
 * Preço Teto: overview e proventos começam junto com o perfil (auditoria 17/12/2026, N7).
 * Só muda QUANDO as chamadas saem: o conjunto é o mesmo, a média do setor continua depois do
 * perfil (depende do setor) e as regras do perfil decidem antes de qualquer uso das respostas.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'

const tique = () => new Promise((r) => setTimeout(r, 0))

function bancada(perfil: () => unknown) {
  const chamadas: string[] = []
  let soltar!: () => void
  const solto = new Promise<void>((r) => { soltar = r })
  globais({
    $fetch: async (url: string) => {
      chamadas.push(url)
      if (url.endsWith('/tickers/B3SA3')) { await solto; return perfil() }
      if (url.endsWith('/fundamentals/B3SA3/overview')) return { data: { key_statistics: { trailing_eps: 1.2345 } } }
      return { data: [] }
    },
  })
  return { chamadas, soltar }
}

test('overview e proventos saem antes de o perfil responder; a conta e o conjunto de chamadas não mudam', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  const { chamadas, soltar } = bancada(() => ({ data: { ticker: 'B3SA3', name: 'B3', type: 'STOCK', market_price: 14.35 } }))
  const carga = insumosPrecoTeto('/api/backend', 'B3SA3', true)
  await tique()
  assert.deepEqual([...chamadas].sort(), [
    '/api/backend/dividends/B3SA3',
    '/api/backend/fundamentals/B3SA3/overview',
    '/api/backend/tickers/B3SA3',
  ])
  soltar()
  const base = await carga
  assert.equal(base.nomeBruto, 'B3')
  assert.equal(base.preco, 14.35)
  assert.equal(base.lpa, 1.2345)
})

test('o perfil continua decidindo: 404 do perfil é 404 mesmo com as leituras adiantadas', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  globais({ createError: (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o) })
  const { soltar } = bancada(() => { throw Object.assign(new Error('perfil'), { statusCode: 404 }) })
  const carga = insumosPrecoTeto('/api/backend', 'B3SA3', true)
  soltar()
  await assert.rejects(carga, (e: { statusCode?: number }) => e.statusCode === 404)
})

test('ticker fora do universo conhecido (código inventado): 1 pedido, o perfil, e 404 (auditoria leva 2a, A8)', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  globais({ createError: (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o) })
  const { chamadas, soltar } = bancada(() => { throw Object.assign(new Error('perfil'), { statusCode: 404 }) })
  const carga = insumosPrecoTeto('/api/backend', 'B3SA3', false, false)
  await tique()
  assert.deepEqual(chamadas, ['/api/backend/tickers/B3SA3'])
  soltar()
  await assert.rejects(carga, (e: { statusCode?: number }) => e.statusCode === 404)
  assert.deepEqual(chamadas, ['/api/backend/tickers/B3SA3'])
})

test('fora do universo e o perfil existe: overview e proventos depois do perfil, mesmo resultado', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  const perfil = () => ({ data: { ticker: 'B3SA3', name: 'B3', type: 'STOCK', market_price: 14.35 } })
  const fora = bancada(perfil)
  const carga = insumosPrecoTeto('/api/backend', 'B3SA3', true, false)
  await tique()
  assert.deepEqual(fora.chamadas, ['/api/backend/tickers/B3SA3'])
  fora.soltar()
  const a = await carga
  assert.deepEqual([...fora.chamadas].sort(), [
    '/api/backend/dividends/B3SA3', '/api/backend/fundamentals/B3SA3/overview', '/api/backend/tickers/B3SA3',
  ])
  const dentro = bancada(perfil)
  const cargaB = insumosPrecoTeto('/api/backend', 'B3SA3', true, true)
  dentro.soltar()
  assert.deepEqual(await cargaB, a)
})
