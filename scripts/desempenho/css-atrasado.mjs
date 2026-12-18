/**
 * Proteção da poda do CSS embutido (auditoria 17/12/2026, N2, risco R7).
 *
 * A poda tira do <style> as regras que não casam com o HTML da resposta (menu
 * aberto, painel, passo seguinte). Elas continuam no .css do componente, que o
 * HTML pede sem bloquear a pintura. O risco: a página hidrata, a pessoa abre um
 * menu e o .css ainda não chegou, e o menu aparece sem estilo.
 *
 * Este teste atrasa TODO arquivo .css do candidato em ATRASO_MS (3 s), espera a
 * hidratação, abre cada menu, painel e acordeão que veio no SSR (um por carga da
 * página, para o clique cair logo depois da hidratação) e compara a captura com a
 * da base aberta sem atraso (o estado certo). Nada pode aparecer diferente.
 *
 *   BASE=http://127.0.0.1:39700 CANDIDATO=http://127.0.0.1:39702 \
 *   CHROME=<chrome-headless-shell> PW=<caminho do playwright-core> \
 *   node scripts/desempenho/css-atrasado.mjs [saida]
 *
 * SO_HEAD=1 atrasa só os .css que o <head> já pede (o Vite não os espera ao
 * hidratar): o caso mais duro, com o .css da página chegando depois do JS.
 *
 * Dois casos, separados pelo teto do plugin (TETO_MS, o mesmo `cssEsperaMs`,
 * 3 s; revisão da leva 2b, item 3 da leva 2e):
 *  - ATRASO_MS abaixo do teto: a hidratação espera as folhas; nada pode abrir
 *    sem estilo (diferença de captura falha o passo);
 *  - ATRASO_MS acima do teto: a página não fica refém da folha; tem de hidratar
 *    antes de a folha chegar (no teto) e o clique tem de responder. A captura
 *    é registrada, mas a diferença é esperada e não falha.
 * Atraso a menos de 500 ms do teto é recusado: é corrida na fronteira (o
 * relógio do teto e o da folha começam em momentos diferentes) e não decide.
 * Bloqueia todo host que não seja 127.0.0.1. Sai com código 1 se algum passo divergir.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { casoDoAtraso, folhasDoHtml, modoDoAtraso, passoOk } from './css-atrasado-veredito.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW || 'playwright-core')
const LADOS = { base: process.env.BASE, candidato: process.env.CANDIDATO }
if (!LADOS.base || !LADOS.candidato) throw new Error('defina BASE e CANDIDATO')
const SAIDA = process.argv[2] || 'css-atrasado'
const ATRASO = Number(process.env.ATRASO_MS || 2000)
const TETO = Number(process.env.TETO_MS || 3000)
const CASO = casoDoAtraso(ATRASO, TETO)
const ACIMA_DO_TETO = CASO === 'acima'
const LIMITE_PCT = Number(process.env.LIMITE_PCT || 0.05)
const MAX_GATILHOS = Number(process.env.MAX_GATILHOS || 8)
const ROTAS = (process.env.ROTAS || [
  '/', '/asset/PETR4', '/calculadora/preco-teto', '/calculadora/juros-compostos', '/glossario/dividend-yield',
  '/dividendos/agenda/dezembro-2026', '/ranking/maiores-dividend-yield', '/fiis', '/noticias', '/tese/bancos-brasileiros',
  '/busca', '/assinar', '/setores',
].join(',')).split(',')
const LARGURAS = (process.env.LARGURAS || '390,1440').split(',').map(Number)
const RELOGIO = new Date(process.env.RELOGIO || '2026-12-17T15:00:00-03:00')
const SEM_ANIMACAO = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}'
// O que abre ou troca alguma coisa: botões com aria-expanded, gatilhos de menu, acordeões nativos
// e controles alternáveis (aria-pressed: filtros da agenda, revisão da leva 1, R-M2).
const GATILHOS = 'button[aria-expanded], [role="button"][aria-expanded], [aria-haspopup="true"], [aria-haspopup="menu"], [aria-haspopup="dialog"], summary, button[aria-pressed]'

mkdirSync(`${SAIDA}/png`, { recursive: true })
const slug = (r) => (r === '/' ? 'home' : r.slice(1).replace(/[^a-zA-Z0-9]+/g, '_'))

// SO_HEAD=1: atrasa só os .css que o HTML já pede no <head> (os que o Vite não espera ao
// hidratar). É o caso mais duro: o .css do componente demora mais que o JS da página.
// SO_ESPERA=1 (padrão acima do teto): só as folhas data-espera, as que o plugin espera; atrasar
// todas mede o __vitePreload e, por HTTP/1.1, a fila das 6 conexões (item 4 do fe-final).
// BASE/CANDIDATO podem ser https://127.0.0.1:<porta> (proxy-h2.mjs): o certificado do proxy local é aceito.
const MODO = modoDoAtraso(CASO, process.env)
// o proxy HTTP/2 local usa certificado autoassinado: só para 127.0.0.1
if (Object.values(LADOS).some(u => u.startsWith('https://127.0.0.1'))) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
async function cssMarcadas(url) {
  const html = await (await fetch(url)).text()
  return folhasDoHtml(html, url, MODO === 'espera')
}

// A base é a referência do estado certo: por padrão abre sem atraso nenhum (ATRASAR_BASE=1 atrasa
// os dois lados). Sob atraso, a base também mostraria estados intermediários (menu ainda fechado
// esperando o chunk), e a comparação mediria a corrida, não o estilo.
const ATRASAR_BASE = process.env.ATRASAR_BASE === '1'
async function abrirPagina(browser, lado, rota, largura) {
  const atrasar = lado === 'candidato' || ATRASAR_BASE
  const doHead = MODO === 'todos' ? null : await cssMarcadas(LADOS[lado] + rota)
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: largura, height: largura === 390 ? 844 : 900 }, deviceScaleFactor: 1, locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo', isMobile: largura === 390, hasTouch: largura === 390, reducedMotion: 'reduce',
  })
  const pendentes = new Set()
  await ctx.route('**/*', async (r) => {
    const u = r.request().url()
    if (!/^https?:\/\/127\.0\.0\.1[:/]/.test(u) && !u.startsWith('data:') && !u.startsWith('blob:')) return r.abort()
    if (atrasar && /\.css(\?|$)/.test(new URL(u).pathname) && (!doHead || doHead.has(u))) {
      pendentes.add(u)
      await new Promise((ok) => setTimeout(ok, ATRASO))
      await r.continue().catch(() => {})
      return
    }
    return r.continue()
  })
  const p = await ctx.newPage()
  // pedidos em voo que não são .css (API, chunks): a página só é clicada quando eles acabam
  const emVoo = new Set()
  p.on('request', (q) => { if (!/\.css(\?|$)/.test(q.url())) emVoo.add(q) })
  const fim = (q) => { pendentes.delete(q.url()); emVoo.delete(q) }
  p.on('requestfinished', fim)
  p.on('requestfailed', fim)
  await p.clock.setFixedTime(RELOGIO)
  const erros = []
  p.on('pageerror', (e) => erros.push(e.message.slice(0, 160)))
  const t0 = Date.now()
  await p.goto(LADOS[lado] + rota, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await p.addStyleTag({ content: SEM_ANIMACAO }).catch(() => {})
  await p.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false, null, { timeout: 30000 })
  await quieta(p, emVoo, 3000)
  return { ctx, p, pendentes, emVoo, erros, hidratouEm: Date.now() - t0 }
}

/** Espera os pedidos em voo (fora os .css atrasados) acabarem e a página ficar parada por 150 ms. */
async function quieta(p, emVoo, teto) {
  const ate = Date.now() + teto
  while (emVoo.size && Date.now() < ate) await p.waitForTimeout(50)
  await p.waitForTimeout(150)
}

async function gatilhosVisiveis(p) {
  return p.evaluate(([sel, max]) => [...document.querySelectorAll(sel)]
    .map((el, i) => ({ el, i }))
    .filter(({ el }) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight * 3 && getComputedStyle(el).visibility !== 'hidden' })
    .slice(0, max)
    .map(({ el, i }) => ({ i, rotulo: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) })), [GATILHOS, MAX_GATILHOS])
}

async function diferenca(pagina, a, b) {
  return pagina.evaluate(async ([ua, ub]) => {
    const load = (u) => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = u })
    const [ia, ib] = await Promise.all([load(ua), load(ub)])
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height)
    const ca = new OffscreenCanvas(w, h), cb = new OffscreenCanvas(w, h)
    const xa = ca.getContext('2d'), xb = cb.getContext('2d')
    xa.drawImage(ia, 0, 0); xb.drawImage(ib, 0, 0)
    const da = xa.getImageData(0, 0, w, h).data, db = xb.getImageData(0, 0, w, h).data
    let n = 0
    for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) > 10 || Math.abs(da[i + 1] - db[i + 1]) > 10 || Math.abs(da[i + 2] - db[i + 2]) > 10) n++
    return +(100 * n / (w * h)).toFixed(3)
  }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')])
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--ignore-certificate-errors'] })
const comparador = await (await browser.newContext()).newPage()
const linhas = []
let falhas = 0
try {
  for (const rota of ROTAS) {
    for (const largura of LARGURAS) {
      // a lista de gatilhos vem da base; o candidato tem de ter a mesma
      const sonda = await abrirPagina(browser, 'base', rota, largura)
      const lista = await gatilhosVisiveis(sonda.p)
      await sonda.ctx.close()
      for (const g of lista) {
        const capturas = {}
        const info = {}
        for (const lado of ['base', 'candidato']) {
          const s = await abrirPagina(browser, lado, rota, largura)
          try {
            const alvos = await gatilhosVisiveis(s.p)
            const alvo = alvos.find((x) => x.i === g.i)
            if (!alvo || alvo.rotulo !== g.rotulo) { info[lado] = { erro: 'gatilho ausente ou diferente' }; continue }
            const el = (await s.p.$$(GATILHOS))[g.i]
            const cssPendenteAoAbrir = s.pendentes.size
            const cssAntes = new Set(s.pendentes)
            await el.click({ timeout: 3000 }).catch((e) => { info[lado] = { erro: 'clique: ' + e.message.slice(0, 80) } })
            await s.p.waitForTimeout(100)
            // O clique que baixa um chunk (menu preguiçoso) espera o chunk e o .css dele: o Vite
            // segura o componente até o estilo chegar, então isso não é o risco medido aqui.
            const chunk = s.emVoo.size > 0
            await quieta(s.p, s.emVoo, 8000)
            const ate = Date.now() + 8000
            while ([...s.pendentes].some((u) => !cssAntes.has(u)) && Date.now() < ate) await s.p.waitForTimeout(50)
            await s.p.waitForTimeout(250)
            info[lado] = { ...(info[lado] ?? {}), chunkNoClique: chunk }
            capturas[lado] = await s.p.screenshot()
            writeFileSync(`${SAIDA}/png/${lado}.${slug(rota)}.${largura}.${g.i}.png`, capturas[lado])
            info[lado] = { ...(info[lado] ?? {}), hidratouEm: s.hidratouEm, cssPendenteAoAbrir, cssPendenteNaCaptura: s.pendentes.size, erros: s.erros }
          } finally { await s.ctx.close() }
        }
        const pct = capturas.base && capturas.candidato ? await diferenca(comparador, capturas.base, capturas.candidato) : null
        // gatilho que nem a base consegue clicar (coberto, fora da tela) não mede nada: pula
        const pulado = !!info.base?.erro && !!info.candidato?.erro
        // acima do teto: hidratou antes de a folha chegar e o clique respondeu (o estilo pode faltar)
        const ok = passoOk({ caso: CASO, atrasoMs: ATRASO, pct, limitePct: LIMITE_PCT, base: info.base, candidato: info.candidato })
        if (!ok) falhas++
        // só discrimina se o candidato abriu com .css ainda a caminho (senão o estilo já estava lá)
        const discriminante = (info.candidato?.cssPendenteNaCaptura ?? 0) > 0
        const linha = { rota, largura, gatilho: g.i, rotulo: g.rotulo, pct, ok, pulado, discriminante, base: info.base, candidato: info.candidato }
        linhas.push(linha)
        console.log(`${pulado ? 'pula' : ok ? 'ok  ' : 'DIFF'} ${largura} ${rota} #${g.i} "${g.rotulo}" ${pct}% css pendente na captura (base/cand) ${info.base?.cssPendenteNaCaptura}/${info.candidato?.cssPendenteNaCaptura}${discriminante ? '' : ' (não discriminante)'} hidratou (base/cand) ${info.base?.hidratouEm}/${info.candidato?.hidratouEm} ms`)
      }
    }
  }
} finally {
  await browser.close()
  writeFileSync(`${SAIDA}/resultado.json`, JSON.stringify({ atrasoMs: ATRASO, tetoMs: TETO, acimaDoTeto: ACIMA_DO_TETO, modo: MODO, limitePct: LIMITE_PCT, falhas, passos: linhas.length, discriminantes: linhas.filter(l => l.discriminante).length, linhas }, null, 1))
}
console.log(`${linhas.length} passos (${linhas.filter(l => l.discriminante).length} com .css a caminho no candidato), ${falhas} divergentes`)
process.exit(falhas ? 1 : 0)
