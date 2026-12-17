const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const host = 'http://127.0.0.1:' + Number(process.argv[2])
    for (const width of [390, 1440]) {
      const p = await b.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        isMobile: width === 390,
        hasTouch: width === 390,
        locale: 'pt-BR',
        reducedMotion: 'reduce',
      })
      const chamadas = [],
        erros = []
      p.on('pageerror', (e) => erros.push(e.message))
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (u.origin !== host || r.request().method() !== 'GET') return r.abort()
        if (u.pathname.includes('/api/')) {
          chamadas.push(u.pathname)
          if (u.pathname.endsWith('tickers-full'))
            return r.fulfill({
              json: { data: [{ ticker: 'ITUB4', name: 'Itaú Unibanco', type: 'STOCK', market_price: 38.41 }] },
            })
        }
        return r.continue()
      })
      p.setDefaultTimeout(5000)
      await p.goto(host + '/', { waitUntil: 'domcontentloaded' })
      await p.waitForTimeout(700)
      const filial = () => chamadas.filter((x) => /crypto\/btc|market\/snapshot|tickers\/PETR4/.test(x))
      assert.equal(filial().length, 0)
      if (width === 390) {
        await p.locator('.nuh__burger').click()
        await p.waitForTimeout(600)
        assert.equal(filial().length, 3)
        await p.keyboard.press('Escape')
        await p.waitForTimeout(400)
      }
      await p
        .locator(width === 390 ? '.nuh__pill' : '.nuh__chamada')
        .first()
        .click()
      await p.locator('.aqz').waitFor()
      await p.waitForTimeout(560)
      assert.ok(
        await p.evaluate(() => document.activeElement.closest('.aqz') != null),
        'O quiz deve receber o foco',
      )
      await p.keyboard.press('Escape')
      await p.goto(host + '/busca', { waitUntil: 'domcontentloaded' })
      await p.waitForTimeout(700)
      const campo = p.locator('.bp input').first()
      await campo.fill('itau')
      await p.locator('.bp a[href*="ITUB4"]').first().waitFor()
      console.log('busca', width, await p.locator('.bp a[href*="ITUB4"]').first().innerText(), erros)
      assert.deepEqual(erros, [])
      await p.close()
    }
  } finally {
    await b.close()
  }
})()
