// Com servidor.mjs e Nuxt no loopback, use CHROME=/caminho/do/chrome
// node scripts/homologacao-visual/testar-carteira.cjs (playwright-core).
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const porta = Number(process.env.PORTA_DEMO || 3696)

async function testar(browser, caminho, banco, verificar) {
  const host = 'http://127.0.0.1:' + (porta + Number(banco))
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-BR' })
  const erros = [], pedidos = []
  const contar = (trecho) => pedidos.filter((r) => r.includes(trecho)).length
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => erros.push(e.message))
  p.on('request', (r) => {
    const u = new URL(r.url())
    if (u.pathname.startsWith('/api/')) pedidos.push(r.method() + ' ' + u.pathname + u.search)
  })
  await p.route('**/*', (r) => new URL(r.request().url()).origin === host ? r.continue() : r.abort())
  const resposta = await p.goto(host + caminho, { waitUntil: 'domcontentloaded' })
  assert.equal(resposta.status(), 200)
  await p.locator('#selo-demo').waitFor()
  await verificar(p, contar)
  assert.deepEqual(erros, [])
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  console.log('OK', new URL(p.url()).pathname, pedidos.length, pedidos.length === 1 ? 'chamada local' : 'chamadas locais')
  await p.close()
}

async function principal() {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    await testar(b, '/carteira', false, async (p, contar) => {
      await p.locator('.fut__abrir').waitFor()
      await p.locator('#ativos').scrollIntoViewIfNeeded()
      await p.waitForLoadState('networkidle')
      assert.equal(contar('parte=caminhos'), 0)
      const detalhes = p.waitForResponse((r) => r.url().includes('parte=caminhos'))
      await p.locator('.fut__abrir').click()
      assert.equal((await detalhes).status(), 200)
      assert.equal(contar('parte=caminhos'), 1)
      assert.equal(contar('POST /api/backend/me/carteira/ativos'), 3)
    })
    await testar(b, '/conta', false, async (p, contar) => {
      await p.locator('.conta__name').filter({ hasText: 'Marina' }).waitFor()
      await p.waitForLoadState('networkidle')
      assert.equal(contar('GET /api/backend/me/notification-preferences'), 1)
    })
    await testar(b, '/avisos', false, async (p, contar) => {
      const botoes = p.locator('.av__canal:not(:disabled)')
      await botoes.first().click()
      await botoes.last().click()
      await p.getByText('Salvar', { exact: true }).click()
      await p.locator('.av__salvo').waitFor()
      assert.equal(contar('PUT /api/backend/me/notification-preferences'), 1)
      assert.equal(contar('notification-preferences/lote'), 1)
    })
    for (const valido of [true, false]) {
      await testar(b, '/verificar-whatsapp#' + (valido ? 'a' : 'b').repeat(48), false, async (p, contar) => {
        await p.getByText('Confirmar meu número').evaluate((el) => { el.click(); el.click() })
        await p.getByText(valido ? 'Número confirmado' : 'Pedir outro link').first().waitFor()
        assert.equal(new URL(p.url()).hash, '')
        assert.equal(contar('POST /api/backend/me/verificar-whatsapp'), 1)
      })
    }
    await testar(b, '/conectar/exemplo-expirado', true, async (p, contar) => {
      await p.getByText('Este link venceu.').waitFor()
      assert.equal(contar('POST '), 0)
    })
    for (const sucesso of [false, true]) {
      await testar(b, '/conectar/exemplo-conectar?itemId=abcdef01&status=' + (sucesso ? 'SUCCESS' : 'CLOSED'), true, async (p, contar) => {
        await p.locator(sucesso ? '.cpl__selo--ok' : '.cpl__marca-banco').waitFor()
        assert.equal(new URL(p.url()).search, '')
        if (sucesso) {
          await p.reload()
          await p.locator('.cpl__marca-banco').waitFor()
        }
        assert.equal(contar('POST /api/backend/conexao-por-link/'), Number(sucesso))
      })
    }
    await testar(b, '/carteira', true, async (p, contar) => {
      await p.locator('.cpb__botao').first().click()
      await p.locator('[data-banco="0"]').click()
      const pronta = p.waitForResponse(async (r) => r.url().endsWith('/connections/1/estado') && (await r.json()).data.status === 'UPDATED')
      await p.locator('.demo-avancar').click()
      await pronta
      assert.equal(contar('POST /api/backend/pluggy/connections'), 1)
      assert.ok(contar('GET /api/backend/pluggy/connections') - contar('/connections/1/estado') <= 1)
    })
  } finally { await b.close() }
}

principal().catch((e) => { console.error(e); process.exitCode = 1 })
