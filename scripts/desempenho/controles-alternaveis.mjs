/**
 * Controles alternáveis com hidratação adiada (revisão da leva 1, R-M2): clica
 * cada `[aria-pressed]` de <main> logo depois da hidratação, filtra pelo segundo
 * e atravessa o ponto de quebra (390 ↔ 1440), comparando o que fica visível e os
 * erros de console entre a primeira porta (referência) e as outras.
 *   CHROME=<chromium> PW=<playwright-core> node scripts/desempenho/controles-alternaveis.mjs <rota> <porta-ref> <porta>...
 * Bloqueia todo host que não seja 127.0.0.1.
 */
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const [rota, ...portas] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME })
const visivel = () => {
  const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length)
  return { cartoes: [...document.querySelectorAll('.agl__card')].filter(vis).map(e => e.querySelector('.agl__ticker')?.textContent).join(','),
    linhas: [...document.querySelectorAll('.agl__table tbody tr')].filter(vis).map(e => e.querySelector('.agl__ticker')?.textContent).join(','),
    vazio: !!document.querySelector('.agl__vazio'),
    texto: [...(document.querySelector('main')?.innerText ?? '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0) }
}
const res = {}
for (const [larg, outra] of [[390, 1440], [1440, 390]]) for (const p of portas) {
  const ctx = await b.newContext({ viewport: { width: larg, height: 900 } })
  await ctx.route('**/*', r => r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort())
  const pg = await ctx.newPage(); const erros = []
  if (process.env.CPU) await (await ctx.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) })
  pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text()) || /hydrat|mismatch/i.test(m.text())) erros.push(m.text().slice(0, 150)) })
  pg.on('pageerror', e => erros.push('pageerror ' + e.message.slice(0, 150)))
  await pg.goto(`http://127.0.0.1:${p}${rota}`, { waitUntil: 'networkidle' })
  await pg.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  await pg.waitForTimeout(Number(process.env.ESPERA_MS ?? 800))
  const botoes = await pg.locator('main [aria-pressed]').count()
  const passos = []
  for (let i = 0; i < botoes; i++) {
    const bt = pg.locator('main [aria-pressed]').nth(i)
    const nome = (await bt.innerText()).replace(/\s+/g, ' ').trim()
    // controle fora da tela ou escondido (menu fechado, outra largura): pula, sem derrubar a rota
    const clicou = await bt.click({ timeout: 3000 }).then(() => true, () => false)
    await pg.waitForTimeout(300)
    passos.push({ nome: clicou ? nome : 'pulado: ' + nome, ...(await pg.evaluate(visivel)) })
  }
  // filtra pelo segundo botão e atravessa o ponto de quebra
  if (botoes > 1) { await pg.locator('main [aria-pressed]').nth(1).click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(300) }
  await pg.setViewportSize({ width: outra, height: 900 }); await pg.waitForTimeout(1200)
  passos.push({ nome: 'redimensionado para ' + outra, ...(await pg.evaluate(visivel)) })
  if (botoes > 2) { await pg.locator('main [aria-pressed]').nth(2).click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(300); passos.push({ nome: 'depois: ' + (await pg.locator('main [aria-pressed]').nth(2).innerText()).replace(/\s+/g, ' '), ...(await pg.evaluate(visivel)) }) }
  res[`${p}@${larg}`] = { passos, erros }
  await ctx.close()
}
await b.close()
const ref = portas[0]
for (const k of Object.keys(res)) {
  const [p, l] = k.split('@'); const r = res[`${ref}@${l}`]
  const dif = res[k].passos.filter((s, i) => JSON.stringify(s) !== JSON.stringify(r.passos[i])).map(s => s.nome)
  console.log(k, 'passos', res[k].passos.length, 'difs vs', ref, dif.length, dif.join(' | '), 'erros', res[k].erros.length, res[k].erros.slice(0, 2).join(' || '))
}
if (process.env.SAIDA) (await import('node:fs')).writeFileSync(process.env.SAIDA, JSON.stringify(res, null, 1))
