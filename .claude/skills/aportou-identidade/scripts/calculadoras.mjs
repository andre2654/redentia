// Use um servidor local e uma API de teste. Não abre o WhatsApp nem envia mensagens.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { carregarChromium, acharExecutavel } from './_navegador.mjs'

const [origem, pasta, filtro] = process.argv.slice(2)
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origem).hostname))
if (pasta) await mkdir(pasta, { recursive: true })
const telas = [
  ['juros-compostos', 'juros', 'Aportes e rendimento'],
  ['aposentadoria', 'aposentadoria', 'Renda da carteira'],
  ['quanto-investir', 'meta', 'Aporte mensal'],
  ['planejamento', 'plano', 'Progresso da meta'],
  ['cdb', 'cdb', 'Por emissor'],
  ['cdi', 'cdi', 'Carteira e CDI'],
  ['selic', 'selic', 'Exposição aos juros'],
  ['acoes', 'acoes', 'Retorno por ativo'],
  ['dividend-yield', 'dy', 'Renda por ativo'],
  ['imposto-renda', 'ir', 'Vendas do mês'],
  ['ir-dividendos-jcp', 'jcp', 'Pagamentos do mês'],
  ['preco-teto/fii', 'fii', 'Renda dos fundos'],
  ['preco-teto/graham', 'metodo', 'Peso e risco'],
  ['calculadoras', 'bancos', 'Seus investimentos'],
  ...['bazin', 'projetivo', 'pl-setorial', 'valor-patrimonial'].map(m => ['preco-teto/' + m, 'metodo', 'Peso e risco']),
  ...['500-reais-por-mes', '1000-reais-por-mes', 'aposentar-com-1-milhao', '100-mil-em-5-anos', 'dobrar-dinheiro-regra-72']
    .map(c => ['juros-compostos/' + c, 'juros', 'Aportes e rendimento']),
  ...['juntar-1-milhao', 'juntar-100-mil', 'entrada-imovel', 'aposentadoria-2-milhoes']
    .map(c => ['quanto-investir/' + c, 'meta', 'Aporte mensal']),
  ...['aposentar-com-5000-mes', 'aposentar-com-10000-mes', 'regra-dos-4-por-cento', 'aposentadoria-fire-aos-45']
    .map(c => ['aposentadoria/' + c, 'aposentadoria', 'Renda da carteira']),
]
const browser = await carregarChromium().launch({ executablePath: acharExecutavel() })
async function conferir([slug, tema, titulo], [width, height]) {
  const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', reducedMotion: 'reduce' })
  page.setDefaultTimeout(8000)
  const nome = width + '-' + slug.replaceAll('/', '-')
  const erros = []
  page.on('pageerror', e => erros.push(e.message))
  page.on('console', m => { if (/hydration.*mismatch/i.test(m.text())) erros.push(m.text()) })
  async function capturar(estado = '') {
    await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 1000).map(a => a.finished))
    })
    if (pasta) await page.screenshot({ path: join(pasta, nome + estado + '.png'), caret: 'initial' })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Rolagem lateral ' + estado)
  }
  try {
    await page.context().addCookies([{ name: 'redentia_consent', value: '1.denied', url: origem }])
    await page.route('**/*', route => {
      const req = route.request()
      return new URL(req.url()).origin === origem && req.method() === 'GET' ? route.continue() : route.abort()
    })
    const url = origem + (slug === 'calculadoras' ? '/calculadoras' : '/calculadora/' + slug)
    assert.ok((await page.goto(url, { waitUntil: 'domcontentloaded' })).ok(), url)
    await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__ && !window.$nuxt?.isHydrating)
    await page.evaluate(() => document.fonts.ready)
    const faixa = page.locator('main .nwa--faixa')
    await faixa.waitFor()
    await capturar()
    assert.equal(await page.locator('footer.nfa').count(), 1)
    assert.equal(await page.getByText(/Acompanhe o André/).count(), 0)
    assert.equal(await page.locator('.cco__cartao .nwa').count(), 0)
    const ver = page.locator('.cco__ver')
    if (await ver.isVisible()) {
      await ver.click()
      assert.equal(await ver.getAttribute('aria-expanded'), 'true')
      await capturar('-detalhes')
      await ver.click()
    }
    await faixa.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await capturar('-faixa')
    const previa = page.waitForResponse(r => r.url().endsWith('/whatsapp/previa'))
    await faixa.click()
    const resposta = await (await previa).json()
    const pergunta = resposta.perguntas?.['calc-' + tema]
    const modal = page.locator('.nwa-modal[open]')
    assert.equal(await modal.locator('h2').innerText(), titulo)
    assert.equal(await modal.locator('a').count(), 1)
    if (pergunta) await modal.locator('a[href*="?text="]').waitFor()
    const destino = new URL(await modal.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href'))
    assert.equal(destino.origin + destino.pathname, 'https://wa.me/5511940804337')
    assert.equal(destino.searchParams.get('text'), pergunta || null)
    await capturar('-chat')
    await page.keyboard.press('Escape')
    await modal.waitFor({ state: 'hidden' })
    const topo = page.locator('.nwa--topo:visible').first()
    if (await topo.isVisible()) {
      await topo.click()
      assert.equal(await modal.locator('h2').innerText(), titulo)
    }
    assert.deepEqual(erros, [])
    console.log(nome, pergunta ? 'com rascunho' : 'contato direto')
  } catch (e) {
    console.error(nome, e.message.slice(0, 380), erros.slice(0, 2))
    process.exitCode = 1
  } finally { await page.close() }
}
try {
  const fila = telas.filter(([slug]) => !filtro || new RegExp(filtro).test(slug)).flatMap(t => [[390, 844], [1366, 768], [320, 740], [1440, 900]].map(v => [t, v]))
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (fila.length) await conferir(...fila.shift())
  }))
} finally { await browser.close() }
