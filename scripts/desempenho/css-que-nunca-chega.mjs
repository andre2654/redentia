/**
 * Revisão da leva 1, R-M3: se um .css do <head> nunca chega (pendurado) ou falha
 * sem resposta HTTP (ABORTAR=1), a página hidrata no teto (3 s) ou na hora, e os
 * controles respondem. Os .css que o import dinâmico pede (o Vite espera por eles
 * sem teto, em qualquer versão) não são tocados: só os <link> do HTML servido.
 * Confere que um botão com aria-expanded alterna e que a busca responde.
 *   CHROME=… PW=… node scripts/desempenho/css-que-nunca-chega.mjs <porta> [rota...]
 */
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const [porta, ...rotas] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME })
let falhou = false
for (const rota of rotas.length ? rotas : ['/', '/busca', '/calculadora/preco-teto', '/asset/PETR4']) {
  const html = await (await fetch(`http://127.0.0.1:${porta}${rota}`)).text()
  const doHead = new Set([...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(m => /href="([^"]+)"/.exec(m[0])?.[1]).filter(Boolean).map(h => new URL(h, `http://127.0.0.1:${porta}`).href))
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  await ctx.route('**/*', r => {
    const u = r.request().url()
    if (!u.startsWith('http://127.0.0.1')) return r.abort()
    if (doHead.has(u)) return process.env.ABORTAR === '1' ? r.abort('failed') : undefined // pendurado: nunca responde
    return r.continue()
  })
  const pg = await ctx.newPage()
  const t0 = Date.now()
  await pg.goto(`http://127.0.0.1:${porta}${rota}`, { waitUntil: 'commit' })
  await pg.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false, null, { timeout: 30000 })
  const hidratou = Date.now() - t0
  const botao = pg.locator('button[aria-expanded]:visible').first()
  let alterna = null
  if (await botao.count()) {
    const antes = await botao.getAttribute('aria-expanded')
    await botao.click({ timeout: 3000 }).catch(() => {})
    await pg.waitForTimeout(300)
    alterna = antes !== await botao.getAttribute('aria-expanded')
  }
  let busca = null
  if (rota === '/busca') {
    const campo = pg.locator('main input').first()
    await campo.fill('itau'); await pg.waitForTimeout(800)
    busca = await pg.evaluate(() => /ITUB/.test(document.querySelector('main')?.innerText ?? ''))
  }
  const ok = hidratou < 6000 && alterna !== false && busca !== false
  if (!ok) falhou = true
  console.log(JSON.stringify({ rota, folhas_do_head: doHead.size, hidratou_ms: hidratou, botao_alterna: alterna, busca_responde: busca, ok }))
  await ctx.close()
}
await b.close()
process.exit(falhou ? 1 : 0)
