// CHROME=<Chrome> node scripts/desempenho/preco-teto-mobile.cjs [raiz de outra versão]
// Requer playwright-core e um build Nuxt. Somente tráfego local e dados de teste.
const { chromium } = require('playwright-core')
const { createServer } = require('node:http')
const { spawn } = require('node:child_process')
const { resolve } = require('node:path')
const { setTimeout: esperar } = require('node:timers/promises')
const assert = require('node:assert/strict')
const dados = require('./itub4-amostra.json')
const local = 'http://127.0.0.1:39506'
const servir = (path) => ({
  data: path === '/tickers-full' ? [{ ticker: 'ITUB4', name: 'Itaú', type: 'STOCK' }] : dados[path] || [],
})
const api = createServer((req, res) => {
  const path = new URL(req.url, local).pathname.replace(/^\/api/, '')
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(JSON.stringify(servir(path)))
})
async function medir(browser) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'pt-BR',
    isMobile: true,
    hasTouch: true,
    timezoneId: 'America/Sao_Paulo',
  })
  const erros = []
  let catalogos = 0
  p.on('pageerror', (e) => erros.push(e.message))
  await p.clock.setFixedTime(new Date('2026-12-17T14:30:00.000Z'))
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== local || r.request().method() !== 'GET') return r.abort()
    if (u.pathname.startsWith('/_vercel/')) return r.fulfill({ status: 204 })
    if (!u.pathname.startsWith('/api/')) return r.continue()
    const path = u.pathname.replace(/^\/api\/backend/, '')
    if (path === '/tickers-full') catalogos++
    return r.fulfill({ json: servir(path) })
  })
  await p.addInitScript(() => {
    window.sinais = { cls: 0, lcp: 0, preco: 0 }
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.sinais.cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => {
      window.sinais.lcp = Math.round(l.getEntries().at(-1).startTime)
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    requestAnimationFrame(function quadro() {
      const el = document.querySelector('.ctp__preco')
      if (!el?.getBoundingClientRect().height || !el.innerText.trim()) return requestAnimationFrame(quadro)
      window.sinais.preco = Math.round(performance.now())
    })
  })
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 90,
    downloadThroughput: 500000,
    uploadThroughput: 125000,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.goto(local + '/calculadora/preco-teto', { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(
    () => window.sinais.preco && document.querySelector('#__nuxt')?.__vue_app__,
    undefined,
    { timeout: 30000 },
  )
  await p.waitForTimeout(1300)
  const linha = await p.evaluate(() => ({
    ...window.sinais,
    tela: document.querySelector('.ctp__preco').innerText,
  }))
  const inicial = catalogos
  await p.locator('.ctp__ativo .cfa__valor').first().tap()
  const input = p.getByPlaceholder('Buscar ação ou FII')
  await input.waitFor({ state: 'visible', timeout: 5000 })
  assert.equal(await input.evaluate((el) => el === document.activeElement), true)
  await input.fill('ITUB')
  await p.locator('.cfa__item').filter({ hasText: 'ITUB4' }).first().waitFor({ timeout: 5000 })
  assert.equal(catalogos, 1)
  assert.deepEqual(erros, [])
  console.log(JSON.stringify({ ...linha, catalogosIniciais: inicial, catalogosAposBusca: catalogos }))
  await p.close()
}
api.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + api.address().port + '/api'
  const app = spawn(process.execPath, ['--import', resolve(__dirname, 'dia.mjs'), '.output/server/index.mjs'], {
    cwd: process.argv[2] || process.cwd(),
    stdio: 'inherit',
    env: {
      ...process.env,
      NUXT_BACKEND_DIRECT_BASE: url,
      NUXT_BACKEND_URL: url,
      NUXT_CHAT_SERVICE_URL: url + '/chat',
      NITRO_HOST: '127.0.0.1',
      NITRO_PORT: '39506',
    },
  })
  let b
  try {
    b = await chromium.launch({ executablePath: process.env.CHROME })
    for (let i = 0; i < 40; i++) {
      if (app.exitCode != null) throw new Error('Falha ao iniciar Nuxt')
      try {
        await fetch(local + '/icone-bandeirinha.svg')
        break
      } catch {
        await esperar(250)
      }
    }
    for (let i = 0; i < 5; i++) await medir(b)
  } finally {
    if (b) await b.close()
    app.kill()
    api.close()
  }
})
