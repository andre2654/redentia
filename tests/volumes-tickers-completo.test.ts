/**
 * /rankings/fiis: ranking de liquidez só com a leitura completa dos volumes
 * (auditoria 17/12/2026, #35). Sob API lenta ou com falha, um FII grande sem volume
 * caía da lista e o ranking errado ficava 15 min guardado e no JSON-LD.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

const g = globalThis as Record<string, unknown>
let opcoesDoCache: { validate?: (e: { value?: unknown }) => boolean } = {}
g.defineCachedFunction = (f: unknown, o: typeof opcoesDoCache) => { opcoesDoCache = o; return f }
g.useRuntimeConfig = () => ({ backendDirectBase: 'http://api.test/api' })
g.createError = (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o)
const { lerLeva, volumesDeTickers } = await import('../server/utils/volumes-tickers.ts')

const vol = (v: number) => ({ data: { volume: v, price_date: '2026-12-17', market_price: 10 } })

test('todos respondem: completo, guardado e publicado', async () => {
  g.$fetch = async (url: string) => vol(url.includes('HGLG11') ? 5e6 : 1e6)
  const r = await lerLeva(['HGLG11', 'MXRF11'])
  assert.equal(r.completo, true)
  assert.deepEqual(Object.keys(r.volumes).sort(), ['HGLG11', 'MXRF11'])
  assert.equal(opcoesDoCache.validate!({ value: r }), true)
  assert.deepEqual(Object.keys(await volumesDeTickers(['HGLG11', 'MXRF11'])).sort(), ['HGLG11', 'MXRF11'])
})

test('um candidato com 503 ou rede: incompleto, não guardado, e a API responde 503', async () => {
  g.$fetch = async (url: string) => { if (url.includes('HGLG11')) throw Object.assign(new Error('503'), { statusCode: 503 }); return vol(1e6) }
  const r = await lerLeva(['HGLG11', 'MXRF11'])
  assert.equal(r.completo, false)
  assert.equal(opcoesDoCache.validate!({ value: r }), false)
  await assert.rejects(volumesDeTickers(['HGLG11', 'MXRF11']), (e: { statusCode?: number }) => e.statusCode === 503)
})

test('404 de um candidato é veredito (sem cotação): a leitura continua completa', async () => {
  g.$fetch = async (url: string) => { if (url.includes('XXXX11')) throw Object.assign(new Error('404'), { statusCode: 404 }); return vol(1e6) }
  const r = await lerLeva(['XXXX11', 'MXRF11'])
  assert.equal(r.completo, true)
  assert.deepEqual(Object.keys(r.volumes), ['MXRF11'])
})
