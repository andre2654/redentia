/**
 * Auditoria #69: o ofetch repete GET depois de 5xx e de queda de conexão (e de
 * timeout), dobrando a carga quando a API já está ruim. As leituras com
 * `timeout` de server/utils/ saem com `retry: 0`; onde o resultado é guardado,
 * só junto de um `validate` (ou memória curta) que não guarde a falha única.
 * Aqui com o ofetch de verdade contra um servidor local: uma chamada só.
 */
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { readFileSync } from 'node:fs'
import { ofetch } from 'ofetch'

let modo: '503' | 'queda' = '503'
const hits = new Map<string, number>()
const srv = http.createServer((req, res) => {
  const p = req.url ?? ''
  hits.set(p, (hits.get(p) ?? 0) + 1)
  if (modo === 'queda') return req.socket.destroy()
  res.writeHead(503, { 'content-type': 'application/json' }); res.end('{"message":"ocupado"}')
})
await new Promise<void>((r) => srv.listen(0, '127.0.0.1', () => r()))
after(() => srv.close())
const porta = (srv.address() as { port: number }).port

const g = globalThis as Record<string, unknown>
const opcoes = new Map<string, { validate?: (e: { value?: unknown }) => boolean }>()
g.defineCachedFunction = (f: unknown, o: { name: string }) => { opcoes.set(o.name, o); return f }
g.useRuntimeConfig = () => ({ backendDirectBase: `http://127.0.0.1:${porta}/api` })
g.createError = (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o)
g.$fetch = ofetch

const leituras: Array<[string, () => Promise<unknown>]> = [
  ['dividend-payers', async () => (await import('../server/utils/dividend-payers.ts')).fetchDividendPayers()],
  ['theses-feed', async () => (await import('../server/utils/theses-feed.ts')).fetchThesesCached()],
  ['setor-linhas', async () => (await import('../server/utils/setor-linhas.ts')).fetchSetorLinhasCached('energia')],
  ['setores-cotacao', async () => (await import('../server/utils/setores-cotacao.ts')).fetchCotacaoSetor('PETR4')],
  ['volumes-tickers', async () => (await import('../server/utils/volumes-tickers.ts')).lerLeva(['HGLG11'])],
  ['agenda-dividendos', async () => {
    const { limparCacheAgenda } = await import('../app/utils/agendaDividendos.ts')
    limparCacheAgenda()
    return (await import('../server/utils/agenda-dividendos.ts')).carregarFontesAgenda('2026-12-17')
  }],
]

for (const m of ['503', 'queda'] as const) {
  for (const [nome, ler] of leituras) {
    test(`${nome}: ${m} → cada caminho pedido uma vez só`, async () => {
      modo = m
      hits.clear()
      await ler().catch(() => null)
      assert.ok(hits.size > 0, 'leu alguma coisa')
      for (const [p, n] of hits) assert.equal(n, 1, `${p} pedido ${n} vezes`)
    })
  }
}

test('setores-cotacao: falha de uma das duas leituras não fica guardada 6 h', async () => {
  const { fetchCotacaoSetor } = await import('../server/utils/setores-cotacao.ts')
  modo = '503'
  void fetchCotacaoSetor
  const v = opcoes.get('setores-cotacao-v2')!.validate!
  assert.equal(v({ value: { completo: false, cotacao: {} } }), false)
  assert.equal(v({ value: { completo: true, cotacao: {} } }), true)
})

test('agenda: leitura parcial fica só 30 s na memória (completa, 10 min)', async () => {
  const { fontesDaAgenda, limparCacheAgenda } = await import('../app/utils/agendaDividendos.ts')
  limparCacheAgenda()
  let pedidos = 0
  const t0 = Date.parse('2026-12-17T15:00:00Z')
  const getJson = async (p: string) => { pedidos++; if (p.startsWith('/dividends/upcoming')) throw new Error('503'); return { data: [] } }
  const a = await fontesDaAgenda(getJson, '2026-12-17', t0)
  assert.equal(a.completa, false)
  const n = pedidos
  await fontesDaAgenda(getJson, '2026-12-17', t0 + 29_000)
  assert.equal(pedidos, n, 'dentro de 30 s, da memória')
  await fontesDaAgenda(getJson, '2026-12-17', t0 + 31_000)
  assert.ok(pedidos > n, 'depois de 30 s, lê de novo')
})

test('toda leitura com timeout da lista do Anexo B tem retry: 0', () => {
  const lista = ['acoes-dividendos', 'agenda-dividendos', 'bolsa-do-dia', 'dividend-payers', 'graficos-dados', 'ipca-serie',
    'setor-linhas', 'setores-cotacao', 'teses-painel', 'theses-feed', 'volumes-tickers']
  let total = 0
  for (const f of lista) {
    const src = readFileSync(new URL(`../server/utils/${f}.ts`, import.meta.url), 'utf8')
    const timeouts = src.match(/timeout: \d[\d_]*/g) ?? []
    const comRetry = src.match(/timeout: \d[\d_]*, retry: 0/g) ?? []
    assert.equal(comRetry.length, timeouts.length, f)
    total += timeouts.length
  }
  assert.equal(total, 17)
})
