const { chromium } = require('playwright-core'),
  fs = require('fs')
// Compare dois servidores Nuxt no loopback, ambos com API simulada e sem usuário.
const hosts = process.argv.slice(2, 4).map(Number)
if (hosts.length !== 2 || !hosts.every((p) => Number.isInteger(p) && p > 0 && p <= 65535))
  throw new Error('Informe as portas da base e do candidato')
const pasta = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'aportou-qa-'))
console.log('Capturas e dados locais em', pasta)
const routes = [
  '/',
  '/busca',
  '/guias',
  '/guias/open-finance',
  '/glossario',
  '/glossario/dividend-yield',
  '/calculadoras',
  '/calculadora/juros-compostos',
  '/calculadora/quanto-investir',
  '/calculadora/imposto-renda',
  '/calculadora/preco-teto',
  '/login',
  '/institucional/privacy',
  '/assinar',
  '/noticias',
]
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    for (const width of [390, 1440])
      for (const route of routes) {
        const registros = []
        for (const port of hosts) {
          const host = 'http://127.0.0.1:' + port,
            errors = [],
            api = [],
            p = await b.newPage({
              viewport: { width, height: width === 390 ? 844 : 900 },
              locale: 'pt-BR',
              isMobile: width === 390,
              hasTouch: width === 390,
              reducedMotion: 'reduce',
            })
          p.on('pageerror', (e) => errors.push(e.message.slice(0, 100)))
          p.on('console', (m) => {
            if (/hydration/i.test(m.text())) errors.push(m.text().slice(0, 95))
          })
          await p.route('**/*', (r) => {
            const u = new URL(r.request().url())
            if (u.pathname.startsWith('/api/')) api.push(u.pathname)
            if (u.origin !== host || r.request().method() !== 'GET') return r.abort()
            return r.continue()
          })
          try {
            const res = await p.goto(host + route, { waitUntil: 'domcontentloaded', timeout: 30000 }),
              html = await res.text()
            await p.waitForTimeout(600)
            await p.evaluate(() => document.fonts.ready)
            const a = await p.evaluate((html) => {
              function seo(d) {
                return {
                  title: d.title,
                  desc: d.querySelector('[name=description]')?.content,
                  robots: d.querySelector('[name=robots]')?.content,
                  canonical: d.querySelector('[rel=canonical]')?.href,
                  h1: [...d.querySelectorAll('h1')].map((el) => el.textContent.trim()),
                  ld: [...d.querySelectorAll('script[type="application/ld+json"]')].map((el) =>
                    JSON.parse(el.textContent),
                  ),
                  links: [...d.querySelectorAll('main a')].map((a) => a.getAttribute('href')),
                }
              }
              const d = new DOMParser().parseFromString(html, 'text/html')
              const rect = (el) => {
                const r = el.getBoundingClientRect()
                return [r.x, r.y, r.width, r.height].map(Math.round)
              }
              return {
                ssr: seo(d),
                dom: seo(document),
                css: [...d.querySelectorAll('style')].reduce((a, b) => a + b.innerHTML.length, 0),
                overflow: document.documentElement.scrollWidth - innerWidth,
                rects: [...document.querySelectorAll('h1,main,header')].map(rect),
                js: performance
                  .getEntriesByType('resource')
                  .filter((r) => r.name.endsWith('.js'))
                  .reduce((s, r) => s + r.decodedBodySize, 0),
              }
            }, html)
            const slug = (route.replaceAll('/', '-') || 'index') + width
            if (width === 390 || ['/', '/busca', '/guias', '/calculadoras'].includes(route))
              await p.screenshot({ path: pasta + '/' + port + slug + '.png', animations: 'disabled' })
            const info = {
              status: res.status(),
              robotsHttp: res.headers()['x-robots-tag'] ?? null,
              ...a,
              api,
              errors,
            }
            registros.push(info)
            fs.writeFileSync(pasta + '/' + port + slug + '.json', JSON.stringify(info))
          } catch (e) {
            process.exitCode = 1
            console.log('ERRO', port, route, e.message.slice(0, 115))
          } finally {
            await p.close()
          }
        }
        const [a, c] = registros
        if (a && c) {
          const diff = (k, x, y) =>
            Object.keys(x[k]).filter((t) => JSON.stringify(x[k][t]) !== JSON.stringify(y[k][t]))
          const indisponivel = route === '/noticias' && a.status === 200 && c.status === 503
          if (
            c.errors.length ||
            c.overflow > 0 ||
            (!indisponivel &&
              (a.status !== c.status ||
                c.robotsHttp !== a.robotsHttp ||
                diff('ssr', a, c).length ||
                diff('dom', a, c).length ||
                JSON.stringify(a.rects) !== JSON.stringify(c.rects)))
          )
            process.exitCode = 1
          console.log(
            width,
            route,
            a.status,
            c.status,
            'SEO',
            diff('ssr', a, c),
            'DOM',
            diff('dom', a, c),
            'overflow',
            c.overflow,
            'rects',
            JSON.stringify(a.rects) === JSON.stringify(c.rects),
            'css',
            a.css,
            c.css,
            'JS',
            a.js,
            c.js,
            'market',
            c.api.filter((x) => /crypto\/btc|market\/snapshot|tickers\/PETR4/.test(x)).length,
            'erros',
            c.errors,
          )
        }
      }
  } finally {
    await b.close()
  }
})()
