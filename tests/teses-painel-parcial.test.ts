/**
 * Revisão da leva 2b, A5 (Auditoria #69): com `retry: 0`, uma convicção que
 * falhava (timeout, 5xx) deixava a tese sem a série e o painel era guardado
 * 5 min no Nitro e na borda. Agora a falha (não 404) marca o painel como
 * parcial: não é guardado e a API responde no-store. 404 continua sendo "sem
 * série" (veredito), e o painel completo segue guardado e público.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'
import { defineCachedFunction, limpar } from './cache-nitro-dubles.ts'

let respostas: Record<string, number | object> = {}
let pedidos = 0
type Evento = { cabecalhos: Record<string, string> }
globais({
  defineCachedFunction,
  defineEventHandler: (f: unknown) => f,
  setHeader: (e: Evento, k: string, v: string) => { e.cabecalhos[k] = v },
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }),
  fetchThesesCached: async () => [{ id: 'bancos' }, { id: 'petroleo' }],
  $fetch: async (url: string) => {
    pedidos++
    const r = respostas[url]
    if (typeof r === 'number') throw Object.assign(new Error(String(r)), { statusCode: r })
    return r
  },
})
const { fetchTesesPainel } = await import('../server/utils/teses-painel.ts')
globais({ fetchTesesPainel }) // o handler usa o auto-import do Nitro
const handler = (await import('../server/api/teses-painel.get.ts')).default as unknown as (e: Evento) => Promise<{ teses: Record<string, { conviccao: unknown }>; parcial?: boolean }>
const serie = { data: { series: [{ date: '2026-12-16', conviction: 3 }, { date: '2026-12-17', conviction: 4 }] } }

async function pedir() {
  const e: Evento = { cabecalhos: {} }
  const corpo = await handler(e)
  return { corpo, cc: e.cabecalhos['cache-control'] }
}

test('uma tese falhando (503): painel parcial, não guardado, API no-store; a próxima lê de novo', async () => {
  limpar(); pedidos = 0
  respostas = { '/theses/bancos/conviction-history': serie, '/theses/petroleo/conviction-history': 503 }
  const r = await pedir()
  assert.equal(r.corpo.parcial, true)
  assert.ok(r.corpo.teses.bancos!.conviccao)
  assert.equal(r.corpo.teses.petroleo!.conviccao, null)
  assert.equal(r.cc, 'no-store')
  respostas['/theses/petroleo/conviction-history'] = serie
  const r2 = await pedir()
  assert.equal(r2.corpo.parcial, undefined)
  assert.ok(r2.corpo.teses.petroleo!.conviccao, 'a tese que falhou volta na leitura seguinte')
  assert.equal(r2.cc, 'public, max-age=0, s-maxage=300, stale-while-revalidate=900')
})

test('tese sem série (404): veredito, o painel é completo e guardado', async () => {
  limpar(); pedidos = 0
  respostas = { '/theses/bancos/conviction-history': serie, '/theses/petroleo/conviction-history': 404 }
  const r = await pedir()
  assert.equal(r.corpo.parcial, undefined)
  assert.equal(r.cc, 'public, max-age=0, s-maxage=300, stale-while-revalidate=900')
  const antes = pedidos
  await fetchTesesPainel()
  assert.equal(pedidos, antes, 'o painel completo veio do cache')
})
