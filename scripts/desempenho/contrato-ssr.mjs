// Executar na raiz do projeto, depois de nuxt build. Sem credenciais ou APIs reais.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { setTimeout as esperar } from 'node:timers/promises'

const dados = JSON.parse(readFileSync(new URL('./itub4-amostra.json', import.meta.url)))
const noticias = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  title: 'Manchete ' + (i + 1),
  url: 'https://example.org/' + i,
  publishedAt: '2026-12-16T12:00:00Z',
  source: 'Fonte',
  atlasReading: 'Texto de teste',
  tickers: [],
}))
let feed = 'ok'
let statusPerfil = 503
const chamados = []
const api = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/api/, '')
  chamados.push(path)
  function responder(code, body) {
    res.writeHead(code, { 'content-type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  if (path.includes('news')) {
    if (feed === 'falha') return responder(503, {})
    return responder(200, { data: feed === 'ok' ? noticias : [], proxima: null })
  }
  if (path === '/tickers/AAPL') return responder(statusPerfil, {})
  if (path === '/tickers/VELH3')
    return responder(200, { data: { ticker: 'NOVO3' }, meta: { alias_resolved_from: 'VELH3' } })
  if (path === '/tickers/SAIU3')
    return responder(200, { data: { ticker: 'SAIU3' }, meta: { delisted: true, event_date: '2025-12-10' } })
  if (path === '/tickers/PETR4') return responder(503, {})
  if (path === '/sectors') return responder(200, { data: [] })
  if (Object.hasOwn(dados, path)) return responder(200, { data: dados[path] })
  return responder(404, {})
})
await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve))
const porta = Number(process.env.PORTA_TESTE || 39505)
const base = 'http://127.0.0.1:' + porta
const apiBase = 'http://127.0.0.1:' + api.address().port + '/api'
const app = spawn(
  process.execPath,
  ['--import', fileURLToPath(new URL('./dia.mjs', import.meta.url)), '.output/server/index.mjs'],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NITRO_HOST: '127.0.0.1',
      NITRO_PORT: String(porta),
      NUXT_BACKEND_DIRECT_BASE: apiBase,
      NUXT_BACKEND_URL: apiBase,
      NUXT_CHAT_SERVICE_URL: apiBase + '/chat',
    },
  },
)
async function visitar(path, status, cookie = '') {
  const res = await fetch(base + path, {
    headers: { Accept: 'text/html', Cookie: cookie },
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  })
  const html = await res.text()
  assert.equal(res.status, status, path)
  if (status === 503) {
    assert.match(res.headers.get('cache-control') ?? '', /no-store/)
    assert.equal(res.headers.get('retry-after'), '120')
  }
  if (cookie || path.includes('?')) assert.match(res.headers.get('cache-control') ?? '', /private, no-store/)
  if (status === 200) {
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path)
    assert.ok(html.includes('rel="canonical"'), path)
    assert.ok(html.includes('name="description"'), path)
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
    assert.ok(schemas.length, path)
    for (const schema of schemas) JSON.parse(schema[1])
  }
  return { res, html }
}
try {
  for (let i = 0; i < 60; i++) {
    if (app.exitCode != null) throw new Error('Nuxt encerrou antes da verificação')
    try {
      await fetch(base + '/icone-bandeirinha.svg')
      break
    } catch {
      await esperar(100)
    }
  }
  const teto = '/calculadora/preco-teto'
  for (const path of [teto, teto + '/ITUB4']) {
    const { html } = await visitar(path, 200)
    assert.match(html, /class="ctp__preco"[^>]*>[^]*?30,57<\/div>/)
    assert.match(html, /Estimativa educacional. Não prevê retornos nem recomenda compra ou venda./)
  }
  const n = chamados.length
  const manual = await visitar(
    teto + '?ticker=ITUB4&price=28&lpa=3.5&vpa=18&dividend=1.8&sectorPL=10&exemplo=1',
    200,
  )
  assert.ok(manual.html.includes('Exemplo ilustrativo'))
  assert.ok(!chamados.slice(n).includes('/tickers/ITUB4'))
  for (const status of [429, 503, 500]) {
    statusPerfil = status
    await visitar('/asset/AAPL', 503)
    assert.ok(!chamados.includes('/crypto/AAPL'))
  }
  statusPerfil = 404
  await visitar('/asset/AAPL', 404)
  assert.ok(chamados.includes('/crypto/AAPL'))
  await visitar('/asset/PETR4', 503)
  const alias = await visitar('/asset/VELH3', 301)
  assert.ok(alias.res.headers.get('location').includes('/asset/NOVO3'))
  await visitar('/asset/SAIU3', 410)
  const { html } = await visitar('/noticias', 200)
  assert.match(html, /Manchete 8/)
  assert.match(html, /"ItemList"/)
  feed = 'vazio'
  assert.ok(!(await visitar('/noticias', 200)).html.includes('"ItemList"'))
  feed = 'falha'
  await visitar('/noticias', 503)
  for (const cookie of ['', 'nu:name=AmostraAlfa', 'nu:name=AmostraBeta', '']) {
    const { res, html: guia } = await visitar('/guias/open-finance', 200, cookie)
    if (!cookie) assert.match(res.headers.get('cache-control') ?? '', /public/)
    for (const nome of ['AmostraAlfa', 'AmostraBeta'])
      if (!cookie.includes(nome)) assert.ok(!guia.includes(nome))
  }
  console.log(
    'OK: preço teto, edição manual, fontes, 404/410/301, 429/5xx, notícias, metadados e cache de sessão.',
  )
} finally {
  app.kill()
  api.close()
}
