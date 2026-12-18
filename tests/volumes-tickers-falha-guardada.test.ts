/**
 * Revisão da leva 2a, R1: leitura incompleta dos volumes fica guardada como
 * FALHA por pouco tempo (30 s, memória do processo): as visitas seguintes
 * respondem 503 na hora em vez de refazer até 100 pedidos. O ranking
 * incompleto nunca é guardado como bom; passado o prazo, lê de novo.
 */
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'

const g = globalThis as Record<string, unknown>
g.defineCachedFunction = (f: unknown) => f
g.useRuntimeConfig = () => ({ backendDirectBase: 'http://api.test/api' })
g.createError = (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o)
const { volumesDeTickers, FALHA_MS } = await import('../server/utils/volumes-tickers.ts')
const vol = { data: { volume: 1e6, price_date: '2026-12-17', market_price: 10 } }

test('falha: 503 e, dentro do prazo, 503 de novo sem nenhum pedido; depois do prazo, lê e publica', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-17T15:00:00Z') })
  let pedidos = 0
  let api503 = true
  g.$fetch = async () => { pedidos++; if (api503) throw Object.assign(new Error('503'), { statusCode: 503 }); return vol }
  const lista = ['HGLG11', 'MXRF11']
  await assert.rejects(volumesDeTickers(lista), (e: { statusCode?: number }) => e.statusCode === 503)
  const primeira = pedidos
  assert.ok(primeira >= 2)
  await assert.rejects(volumesDeTickers([...lista].reverse()), (e: { statusCode?: number }) => e.statusCode === 503)
  assert.equal(pedidos, primeira, 'a mesma lista (em outra ordem) não refaz pedido dentro do prazo')
  api503 = false
  mock.timers.tick(FALHA_MS - 1)
  await assert.rejects(volumesDeTickers(lista))
  assert.equal(pedidos, primeira)
  mock.timers.tick(2)
  const v = await volumesDeTickers(lista)
  assert.deepEqual(Object.keys(v).sort(), lista)
  assert.equal(pedidos, primeira + 2)
  mock.timers.reset()
})

test('outra lista não herda a falha', async () => {
  g.$fetch = async (url: string) => { if (url.includes('KNRI11')) throw Object.assign(new Error('503'), { statusCode: 503 }); return vol }
  await assert.rejects(volumesDeTickers(['KNRI11']))
  assert.deepEqual(Object.keys(await volumesDeTickers(['XPML11'])), ['XPML11'])
})
