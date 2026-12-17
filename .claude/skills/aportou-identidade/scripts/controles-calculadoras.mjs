// Teste local. Intercepta o compartilhamento e a área de transferência.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { carregarChromium, acharExecutavel } from './_navegador.mjs'

const [origem, pasta, filtro] = process.argv.slice(2)
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origem).hostname))
if (pasta) await mkdir(pasta, { recursive: true })
const salvas = ['juros-compostos', 'aposentadoria', 'quanto-investir', 'planejamento', 'acoes', 'dividend-yield', 'imposto-renda']
const paginas = [
  ...salvas, 'ir-dividendos-jcp', 'cdb', 'cdi', 'selic', 'preco-teto',
  ...['graham', 'bazin', 'pl-setorial', 'projetivo', 'valor-patrimonial', 'fii'].map(m => 'preco-teto/' + m),
  ...['500-reais-por-mes', '1000-reais-por-mes', 'aposentar-com-1-milhao', '100-mil-em-5-anos', 'dobrar-dinheiro-regra-72'].map(m => 'juros-compostos/' + m),
  ...['juntar-1-milhao', 'juntar-100-mil', 'entrada-imovel', 'aposentadoria-2-milhoes'].map(m => 'quanto-investir/' + m),
  ...['aposentar-com-5000-mes', 'aposentar-com-10000-mes', 'regra-dos-4-por-cento', 'aposentadoria-fire-aos-45'].map(m => 'aposentadoria/' + m),
]
const browser = await carregarChromium().launch({ executablePath: acharExecutavel() })
async function testar([slug, width]) {
  const mobile = width <= 800
  const nome = width + '-' + slug.replaceAll('/', '-')
  const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 840 }, hasTouch: mobile, locale: 'pt-BR', reducedMotion: 'reduce' })
  page.setDefaultTimeout(7000)
  const erros = []
  page.on('pageerror', e => erros.push(e.message))
  page.on('console', m => { if (/hydration.*mismatch/i.test(m.text())) erros.push(m.text()) })
  await page.context().addCookies([{ name: 'redentia_consent', value: '1.denied', url: origem }])
  await page.route('**/*', r => new URL(r.request().url()).origin === origem && r.request().method() === 'GET' ? r.continue() : r.abort())
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async url => { window.linkSimulado = url } } })
    Object.defineProperty(navigator, 'share', { value: async ({ url }) => { window.linkSimulado = url } })
  })
  const compartilhar = page.locator('main .cco__topo .ccp')
  const valor = page.locator('.cco__resultado .cnu__valor .cnu__troca[aria-hidden=true]').first()
  const itens = page.locator('.cgu__indice button')
  const seletor = page.locator('.cgu__seletor select')
  async function carregar(url) {
    assert.ok((await page.goto(url, { waitUntil: 'domcontentloaded' })).ok(), url)
    await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__)
    await page.evaluate(() => document.fonts.ready)
    await valor.waitFor()
    await compartilhar.waitFor()
  }
  async function conferir(estado) {
    await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 900).map(a => a.finished))
    })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Rolagem horizontal em ' + estado)
    if (pasta && [390, 1366].includes(width)) await page.screenshot({ path: join(pasta, nome + '-' + estado + '.png'), caret: 'initial' })
  }
  try {
    await carregar(origem + '/calculadora/' + slug)
    assert.equal(await page.locator('.cto__voltar[href="/calculadoras"]').count(), 1)
    assert.equal(await page.locator('main nav[aria-label="Trilha"], main .cco__acoes .ccp, main .cco__acoes .csv__btn').count(), 0)
    assert.equal(await page.locator('.cco__topo .csv__btn').count(), +salvas.includes(slug.split('/')[0]))
    assert.equal(await page.locator('.cco__topo .cta-sino').count(), +(slug === 'preco-teto'))
    const fim = page.locator('main .nfe')
    assert.equal(await page.locator('footer.nfa').count(), 1)
    assert.equal(await fim.count(), 1)
    assert.equal(await fim.locator('button, a').count(), 1)
    assert.equal(await page.locator('main .acn, main .cft').count(), 0)
    assert.ok(await fim.evaluate(el => {
      const r = el.getBoundingClientRect()
      const topo = document.querySelector('footer.nfa').getBoundingClientRect().top
      return r.left === 0 && r.right === innerWidth && Math.abs(topo - r.bottom) < 1
    }), 'O fecho deve ocupar toda a largura e encostar no rodapé.')
    await conferir('inicio')
    const layout = await page.evaluate(() => {
      const grupo = document.querySelector('.cco__topo').getBoundingClientRect()
      const card = document.querySelector('.cco__cartao').getBoundingClientRect()
      const colisoes = [...document.querySelectorAll('.cco__frase :is(button, select, input)')].filter(e => {
        const r = e.getBoundingClientRect()
        return r.height && r.width && r.right > grupo.left && r.left < grupo.right && r.top < grupo.bottom && r.bottom > grupo.top
      }).map(e => e.getAttribute('aria-label') || e.innerText)
      return { topo: Math.round(grupo.top - card.top), direita: Math.round(card.right - grupo.right), colisoes }
    })
    assert.deepEqual(layout.colisoes, [], 'Sobreposição ' + JSON.stringify(layout))
    assert.ok(layout.topo >= 10 && layout.topo <= 22 && layout.direita >= 10 && layout.direita <= 22, JSON.stringify(layout))
    assert.equal(await seletor.isVisible(), mobile)
    assert.equal(await itens.first().isVisible(), !mobile)
    await page.locator('.cgu').evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 92, behavior: 'instant' }))
    await conferir('guia')
    for (let i = 0; i < await itens.count(); i++) {
      if (mobile) await seletor.selectOption({ index: i })
      else await itens.nth(i).click()
      assert.equal(await page.locator('.cgu__capitulo:visible').count(), 1)
      assert.ok(await page.locator('.cgu__capitulo:visible').evaluate(e => e.dataset.assunto === String([...e.parentElement.children].indexOf(e)) && e.innerText.trim().length > 10))
      assert.equal(await itens.nth(i).getAttribute('aria-pressed'), 'true')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Rolagem lateral no capítulo ' + i)
    }
    const barra = page.locator('.cba')
    assert.equal(await barra.count(), 1)
    assert.equal(await barra.evaluate(el => getComputedStyle(el, '::before').content), 'none')
    // O campo continua flutuante mesmo quando o conteúdo passa por baixo dele.
    const y = (await barra.boundingBox()).y
    for (const seletor of ['main [data-acao-whatsapp]', 'main .nfe h2', 'footer.nfa']) {
      await page.locator(seletor).first().evaluate((el, y) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - y, behavior: 'instant' })
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      }, y)
      assert.ok(await barra.isVisible(), 'Campo sumiu ao cruzar ' + seletor)
      assert.ok(Math.abs((await barra.boundingBox()).y - y) < 1, 'Posição do campo mudou em ' + seletor)
    }
    await fim.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }))
    await conferir('fecho')
    const faq = page.locator('.cdu .nfa__item button').first()
    await faq.click()
    assert.equal(await faq.getAttribute('aria-expanded'), 'true')
    if (width === 390 || width === 1366) {
      if (slug === 'preco-teto') await page.locator('[aria-controls="dados-teto"]').click()
      if (slug === 'preco-teto/fii') await page.locator('main input[inputmode=decimal]').first().fill('2,40')
      else {
        const edicao = page.locator(slug === 'preco-teto' ? '.pt__dados button.cfc__valor' : 'main button.cfc__valor')
        await edicao.first().click()
        const campo = page.locator('.cfc__campo:visible')
        const n = Number((await campo.inputValue()).replaceAll('.', '').replace(',', '.'))
        await campo.fill(String(Math.max(1, Math.round(n * 0.8))))
        await campo.press('Enter')
      }
      await valor.waitFor()
      await page.waitForTimeout(350)
      const antes = await valor.innerText()
      await compartilhar.click()
      const link = await page.evaluate(() => window.linkSimulado)
      assert.equal(new URL(link).origin, origem)
      assert.ok(new URL(link).search.length > 1)
      await carregar(link)
      assert.equal(await valor.innerText(), antes, 'Resultado mudou ao reabrir ' + link)
    }
    assert.deepEqual(erros, [])
    console.log(nome, 'ok')
  } catch (e) {
    process.exitCode = 1
    console.error(nome, e.message.slice(0, 220), erros.slice(0, 2))
  } finally { await page.close() }
}
try {
  const fila = paginas.filter(p => !filtro || new RegExp(filtro).test(p)).flatMap(p => [390, 1366, 320, 768].map(w => [p, w]))
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (fila.length) await testar(fila.shift())
  }))
} finally { await browser.close() }
