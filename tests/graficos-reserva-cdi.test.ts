/**
 * Revisão final do front, M2: /graficos não pode perder a borda por causa do SGS do Banco
 * Central (fonte de fora do produto). Antes, cada falha do CDI deixava a página `private,
 * no-store` por 10 min na instância; se o SGS recusar as funções de forma crônica, para sempre.
 *  - leitura nova do CDI falhou: sai a última leitura boa, com a data dela, enquanto tiver até
 *    24 h (a idade que a memória já admite: a leitura do dia vale até a virada);
 *  - sem leitura boa: página sem o CDI, com cache público curto (mostra menos, nunca errado);
 *  - falha da própria API (proventos, FIIs): continua sem cache compartilhado.
 * Leitura (graficos-dados) e handler de verdade; o relógio e as respostas são dublês.
 */
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'

let sgsOk = true
let backendOk = true
let leiturasSgs = 0
/** o dia de São Paulo no relógio (dublê) do teste */
const hoje = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
globais({
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api', public: {} }),
  defineEventHandler: (f: unknown) => f,
  setHeader: (e: { cabecalhos: Record<string, string> }, k: string, v: string) => { e.cabecalhos[k] = v },
  $fetch: async (url: string) => {
    if (url.includes('api.bcb.gov.br')) {
      leiturasSgs++
      if (!sgsOk) throw Object.assign(new Error('recusado'), { statusCode: 403 })
      return url.includes('.4389/') ? [{ data: '16/12/2026', valor: '14.90' }] : [{ data: '16/12/2026', valor: '0.055131' }]
    }
    if (!backendOk) throw Object.assign(new Error('503'), { statusCode: 503 })
    if (url.includes('/dividends/upcoming')) return { data: [{ date: hoje(), items: [{ ticker: 'ITUB4', type: 'Dividendo', value: 0.5 }] }] }
    if (url.includes('/rankings/top-dividend-yield')) {
      return { data: [{ ticker: 'MXRF11', name: 'Maxi Renda FII', type: 'REIT', dividend_yield: 0.121, market_price: 9.8, price_date: hoje() }] }
    }
    throw new Error('url inesperada ' + url)
  },
})

mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-17T12:00:00-03:00') })
const quando = (iso: string) => mock.timers.setTime(Date.parse(iso))

const { carregarGraficos, esquecerGraficos, RESERVA_MS } = await import('../server/utils/graficos-dados.ts')
const handler = (await import('../server/api/graficos.get.ts')).default as unknown as (e: { cabecalhos: Record<string, string> }) => Promise<Awaited<ReturnType<typeof carregarGraficos>>>
const { CACHE_GRAFICOS_SEM_FONTE_EXTERNA } = await import('../app/utils/graficos.ts')

async function api() {
  const e = { cabecalhos: {} as Record<string, string> }
  const r = await handler(e)
  return { r, cc: e.cabecalhos['cache-control'], ids: r.graficos.map((g) => g.id) }
}

test('CDI falhou com uma leitura boa de menos de 24 h: sai a leitura boa, com a data dela, e a página fica na borda', async () => {
  esquecerGraficos(); sgsOk = true; backendOk = true
  quando('2026-12-17T12:00:00-03:00')
  const ok = await api()
  assert.deepEqual(ok.ids, ['cdi', 'proventos', 'fiis'])
  assert.equal(ok.cc, 'public, max-age=0, s-maxage=86400')
  const cdi = ok.r.graficos[0]
  // dia seguinte (a memória do dia virou), SGS recusando
  quando('2026-12-18T09:00:00-03:00'); sgsOk = false
  const antes = leiturasSgs
  const r = await api()
  assert.ok(leiturasSgs > antes, 'tentou ler de novo')
  assert.deepEqual(r.ids, ['cdi', 'proventos', 'fiis'])
  assert.equal(r.r.graficos[0], cdi, 'a última leitura boa, a mesma')
  assert.equal(r.r.graficos[0]!.dataReferencia, '2026-12-16', 'com a data de referência dela')
  assert.equal(r.r.parcial, undefined)
  assert.equal(r.cc, 'public, max-age=0, s-maxage=86400')
})

test('leitura boa com mais de 24 h não é servida: página sem o CDI e com cache público curto', async () => {
  esquecerGraficos(); sgsOk = true; backendOk = true
  quando('2026-12-17T12:00:00-03:00')
  await api()
  quando(new Date(Date.parse('2026-12-17T12:00:00-03:00') + RESERVA_MS + 60_000).toISOString()); sgsOk = false
  const r = await api()
  assert.deepEqual(r.ids, ['proventos', 'fiis'])
  assert.equal(r.r.parcial, true)
  assert.equal(r.r.soFonteExterna, true)
  assert.equal(r.cc, CACHE_GRAFICOS_SEM_FONTE_EXTERNA)
  assert.match(CACHE_GRAFICOS_SEM_FONTE_EXTERNA, /^public, max-age=0, s-maxage=300$/)
})

test('sem leitura boa nenhuma do CDI: degradada com cache público curto, não no-store', async () => {
  esquecerGraficos(); sgsOk = false; backendOk = true
  quando('2026-12-18T10:00:00-03:00')
  const r = await api()
  assert.deepEqual(r.ids, ['proventos', 'fiis'])
  assert.equal(r.cc, CACHE_GRAFICOS_SEM_FONTE_EXTERNA)
})

test('falha da própria API continua no-store, com ou sem o CDI', async () => {
  esquecerGraficos(); sgsOk = true; backendOk = false
  quando('2026-12-18T10:00:00-03:00')
  const a = await api()
  assert.deepEqual(a.ids, ['cdi'])
  assert.equal(a.r.soFonteExterna, undefined)
  assert.equal(a.cc, 'no-store')
  esquecerGraficos(); sgsOk = false
  const b = await api()
  assert.equal(b.cc, 'no-store')
})
