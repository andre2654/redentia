// Somente em desenvolvimento. Copiar e compartilhar ficam interceptados.
// Nenhuma mensagem, solicitação de cadastro ou navegação externa é enviada.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { carregarChromium, acharExecutavel } from './_navegador.mjs'

const [origem, pasta, filtro] = process.argv.slice(2)
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(origem).hostname))
if (pasta) await mkdir(pasta, { recursive: true })
const registry = await readFile(new URL('../../../../app/content/rankings/registry.ts', import.meta.url), 'utf8')
const paginas = ['rankings', 'rankings/fiis', 'rankings/small-caps', 'ranking/acoes-baratas', 'acoes-que-pagam-dividendos', 'acoes-que-pagam-dividendos-mensais',
  ...Array.from(registry.matchAll(/^    slug: '([^']+)'/gm), m => 'ranking/' + m[1])]
assert.ok(paginas.length >= 28)
const browser = await carregarChromium().launch({ executablePath: acharExecutavel() })
async function testar([slug, width]) {
  const nome = width + '-' + slug.replaceAll('/', '-')
  const page = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 900 }, hasTouch: width < 900, locale: 'pt-BR', reducedMotion: 'reduce' })
  page.setDefaultTimeout(Number(process.env.RANKINGS_TIMEOUT_MS) || 5500)
  const erros = []
  page.on('pageerror', e => erros.push(e.message))
  page.on('console', m => { if (/hydration.*mismatch/i.test(m.text())) erros.push(m.text()) })
  await page.context().addCookies([{ name: 'redentia_consent', value: '1.denied', url: origem }])
  await page.route('**/*', r => new URL(r.request().url()).origin === origem && r.request().method() === 'GET' ? r.continue() : r.abort())
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async url => { window.linkSimulado = url } } })
    Object.defineProperty(navigator, 'share', { value: async ({url}) => { window.linkSimulado = url } })
  })
  const $ = sel => page.locator(sel).first()
  const foto = async nomeFoto => {
    if (pasta && [390,1366].includes(width)) await page.screenshot({ path: join(pasta, nome + '-' + nomeFoto + '.png'), animations: 'disabled' })
  }
  const rolar = sel => $(sel).evaluate(el => {
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - 86, behavior: 'instant' })
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  try {
    const url = origem + '/' + slug
    assert.ok((await page.goto(url + '?utm_source=qa', { waitUntil:'domcontentloaded' })).ok(), url)
    await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__ && !window.$nuxt?.isHydrating)
    await page.evaluate(() => document.fonts.ready)
    await $('.cba').waitFor()
    await page.evaluate(() => Promise.allSettled(Array.from(document.querySelectorAll('.rkl img'), i => i.decode())))
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('.rkl img')).some(i => i.complete && !i.naturalWidth))
    if (width < 820) {
      const pos = await $('.rpa .nwa__acao').boundingBox()
      assert.ok(pos.y + pos.height < (await $('.cba').boundingBox()).y, 'Convite sob o campo flutuante')
    }
    await foto('inicio')
    assert.deepEqual(erros, [])
    assert.equal(await $('.cto__voltar').getAttribute('href'), slug === 'rankings' ? '/' : slug === 'ranking/tesouro-direto' ? '/rankings?classe=renda-fixa' : '/rankings')
    assert.equal(await page.locator('.rpa__cartao + .nwa--faixa').count(), 1)
    assert.ok(await $('.rkl__linha').isVisible(), 'Sem dados')
    const extra = await page.evaluate(() => [...document.querySelectorAll('html,.rkt,.rkl,.rpa,.rkh,.rcl,.rkt__cell--main,.rkt__asset-id .nsl,.rkl__valor')]
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.className + ' ' + el.scrollWidth + '/' + el.clientWidth))
    if (extra.length) erros.push(extra.slice(0, 3))
    await $('.rpa .ccp').click()
    assert.equal(await page.evaluate(() => window.linkSimulado), url)
    if (slug === 'ranking/tesouro-direto') assert.match(await $('.rkl__valor').innerText(), /%$/)
    if (slug === 'rankings') assert.equal(await page.locator('.rkh [data-slug]').count(), paginas.length - 6)
    const criterios = $('.rpa__acoes button')
    if (await criterios.count()) {
      await criterios.click()
      assert.ok(await $('.rpa__criterios').isVisible())
      assert.ok((await $('.rpa__criterios').innerText()).length > 10)
      await criterios.click()
    }
    const faixa = $('.rpa .nwa')
    await faixa.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}))
    await faixa.click()
    const modal = $('.nwa-modal[open]')
    await modal.waitFor()
    assert.equal(await modal.locator('a').count(), 1)
    const botao = modal.getByRole('link', { name: 'Abrir WhatsApp' })
    if (process.env.EXIGIR_CANAL) await modal.locator('a[data-destino="exemplo"]').waitFor()
    const alvo = new URL(await botao.getAttribute('href'))
    assert.equal(alvo.origin + alvo.pathname, 'https://wa.me/5511940804337')
    const link = await botao.getAttribute('data-destino')
    assert.ok(alvo.searchParams.get('text'))
    if (link === 'contato') assert.match(alvo.searchParams.get('text'), /^Oi, Aportou!/)
    if (process.env.EXIGIR_CANAL) assert.notEqual(link, 'contato')
    await foto('conversa')
    const titulo = await modal.locator('h2').innerText()
    if (pasta && width === 390) {
      const pergunta = await $('.nwa__pergunta').evaluate(el => el.firstChild.textContent.trim())
      await writeFile(join(pasta, nome + '.json'),JSON.stringify({slug,titulo,pergunta, nome:await $('main h1').innerText()}))
    }
    await page.keyboard.press('Escape')
    await modal.waitFor({ state:'hidden' })
    if (slug !== 'rankings') {
      await rolar('#lista')
      await foto('lista')
      const exp = $('#lista :is(.rkt__abrir,summary):visible')
      if (width <= 1250) {
        await exp.click()
        assert.ok(await $('#lista dl:visible').isVisible(), 'Detalhes')
        await exp.click()
      }
      const busca = $('#lista input')
      if (await busca.count()) {
        const linhas = page.locator('#lista .rkt__row:visible, #lista .rcl li:visible')
        const antes = await linhas.count()
        assert.ok(antes > 1, 'A busca deve estar ligada a uma lista')
        const idx = Math.min(3, antes - 1)
        const codigos = linhas.nth(idx).locator('.rkt__asset-id .nsl, .rcl__nome strong, .rkt__nome')
        const codigo = await codigos.evaluate(el => (el.matches('strong') ? el.firstChild : el).textContent.trim())
        assert.ok(codigo)
        await busca.fill('  ' + codigo.toLowerCase() + ' ')
        const pos = linhas.locator('.rkt__cell--pos, .rcl__nome > span:first-child')
        assert.equal(parseInt(await pos.first().innerText()), idx + 1, codigo)
        const qt = await linhas.count()
        const comparar = $('#lista .rks__comparar button')
        await comparar.click()
        assert.equal(await linhas.count(), qt + 1)
        assert.equal(parseInt(await pos.first().innerText()), 1)
        assert.equal(parseInt(await pos.nth(1).innerText()), idx + 1)
        await rolar('#lista')
        await foto('comparar')
        await comparar.click()
        assert.equal(await linhas.count(), qt)
        await busca.fill('zzzzzzzzzzzzz')
        assert.equal(await linhas.count(), 0)
        await $('#lista .rks__vazio button').click()
        assert.equal(await linhas.count(), antes)
        await busca.fill(codigo)
        await busca.press('Escape')
        assert.equal(await busca.inputValue(), '')
        assert.equal(await linhas.count(), antes)
        await busca.blur()
      }
      const faq = $('.cdu .nfa__item button')
      if (await faq.count()) {
        await rolar('.cdu')
        await faq.click()
        assert.ok(await $('.cdu .nfa__a--open').count())
      }
    } else {
      await rolar('#temas')
      await foto('lista')
      const pesquisa = $('#temas input')
      for (const [palavra, caminho] of [['DY','/ranking/maiores-dividend-yield'],['FREQUENCIA','/acoes-que-pagam-dividendos-mensais'],['IPCA','/ranking/tesouro-direto']]) {
        await pesquisa.fill(palavra)
        assert.ok(await $('.rkh a[href="' + caminho + '"]').isVisible())
        if (palavra === 'DY') await foto('comparar')
      }
      await pesquisa.fill('zzzzzz')
      assert.equal(await page.locator('.rkh a').count(), 0)
      await $('.rkh__vazio button').click()
      assert.ok(await pesquisa.evaluate(el => document.activeElement === el))
      assert.ok(!await $('.cba').isVisible(), 'Campo recolhido ao editar')
      await pesquisa.press('Enter')
      await $('.cba').waitFor()
      assert.equal(await page.locator('.rkh [data-slug]').count(), paginas.length - 6)
    }
    assert.equal(await page.locator('footer.nfa').count(), 1)
    assert.equal(await page.locator('.nfe__acao :is(a,button)').count(), 1)
    const gap = await page.evaluate(() => document.querySelector('footer.nfa').getBoundingClientRect().top - document.querySelector('main .nfe').getBoundingClientRect().bottom)
    assert.ok(Math.abs(gap)<1,'Espaço antes do rodapé ' + gap)
    for (const sel of ['.nfe','footer.nfa']) {
      await rolar(sel)
      assert.ok(await $('.cba').isVisible(),sel)
    }
    if (width === 390 || width === 1366) {
      await rolar('.nfe')
      await $('.nfe__acao button').click()
      await $('.ncf__card').waitFor()
      await page.keyboard.press('Escape')
      await $('.ncf__card').waitFor({ state: 'hidden' })
    }
    await rolar('.cto')
    if (await $('.nwa--topo:visible').count()) {
      await $('.nwa--topo:visible').click()
      assert.equal(await modal.locator('h2').innerText(), titulo)
      await page.keyboard.press('Escape')
      await modal.waitFor({ state:'hidden' })
    }
    if ([390,1366].includes(width)) {
      const selecionar = async (label, param, conteudo) => {
        const seletor = $('.rpa select:visible')
        if (await seletor.count()) await seletor.selectOption({ label })
        else await page.locator('.rpa__escolha button').filter({ hasText:label }).first().click()
        await page.waitForURL(url + '?*' + param + '*')
        await page.waitForFunction(texto => document.querySelector('.rpa .nwa')?.textContent.includes(texto) &&
          document.querySelector('.rkl__linha') && !document.querySelector('.rpa [aria-busy=true]'), conteudo)
        await $('.rpa .ccp').click()
        assert.equal(await page.evaluate(() => window.linkSimulado), url + '?' + param)
      }
      if (slug === 'rankings') {
        await selecionar('FIIs','classe=fiis','FIIs')
        assert.equal(await $('.rpa__acoes a').getAttribute('href'), '/ranking/maiores-dividend-yield?type=fiis')
        await selecionar('BDRs','classe=bdrs','BDRs')
        assert.equal(await $('.rpa__acoes a').getAttribute('href'), '/ranking/maiores-valor-mercado?type=bdrs')
        await selecionar('Renda fixa','classe=renda-fixa','prefixados')
        assert.match(await $('.rkl__valor').innerText(), /%$/)
      }
      if (slug === 'ranking/tesouro-direto') {
        await selecionar('IPCA+', 'indice=ipca', 'IPCA')
        assert.match(await $('.rkl__linha').innerText(), /IPCA/i)
        await selecionar('Selic', 'indice=selic', 'Selic')
        assert.match(await $('.rkl__linha').innerText(), /Selic/i)
      }
      if (slug === 'rankings/fiis') await selecionar('Volume','por=volume','negociados')
      if (slug === 'ranking/acoes-baratas') await selecionar('Bazin','metodo=bazin','renda')
      if (slug === 'ranking/maiores-dividend-yield') await selecionar('FIIs','type=fiis','FIIs')
      if (slug === 'acoes-que-pagam-dividendos') await selecionar('10 meses ou mais','meses=mensal','dividendos')
      if (slug === 'acoes-que-pagam-dividendos-mensais') await selecionar('6 a 9 meses','faixa=alta','dividendos')
      const ancora = $('.rpa__acoes a[href*="#"]')
      if (await ancora.count()) {
        const antes = new URL(await page.evaluate(() => window.linkSimulado)).search
        await ancora.click()
        await page.waitForFunction(() => location.hash && Math.abs(document.querySelector(location.hash)?.getBoundingClientRect().top) < 155)
        assert.equal(new URL(page.url()).search, antes)
      }
    }
    assert.deepEqual(erros, [])
    console.log('OK',nome,titulo,link)
  } catch(e) {
    await foto('erro').catch(() => {})
    console.error('FALHA',nome, JSON.stringify(erros).slice(0,200), e.message.slice(0,200), e.stack.split('\n').find(l=>l.includes('rankings.mjs')))
    process.exitCode=1
  } finally { await page.close() }
}
const fila = [390,1366,320,768,1080].flatMap(w => paginas.map(p => [p,w])).filter(([p,w])=>!filtro || new RegExp(filtro).test(w+'-'+p))
try {
  await Promise.all(Array.from({ length:4 },async()=>{ while(fila.length) await testar(fila.shift()) }))
} finally { await browser.close() }
