/**
 * A agenda de dividendos tem duas formas (cartões e tabela) e cada uma hidrata com uma
 * media query (AgendaLista.vue). As duas condições têm de ser complementares em QUALQUER
 * largura, inclusive fracionária (zoom do navegador: 800,5 px), e casar com o CSS que mostra
 * cada forma. Este teste lê as condições do componente e mede, no Chromium, iframes com
 * larguras fracionárias em volta da fronteira.
 *
 *   CHROME=<chromium> PW=<playwright-core> node scripts/desempenho/agenda-fronteira.mjs
 * Sai com código 1 se alguma largura não hidrata nenhuma forma, hidrata as duas, ou
 * hidrata uma forma que o CSS esconde.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core')

const src = readFileSync(new URL('../../app/components/dividendos/AgendaLista.vue', import.meta.url), 'utf8')
const cond = (comp) => src.match(new RegExp(`<Lazy${comp} hydrate-on-media-query="([^"]+)"`))?.[1]
const cartoes = cond('AgendaCartoes')
const tabela = cond('AgendaTabela')
const css = src.match(/@media ([^{]+)\{\s*\.agl \.agl__cards \{ display: flex/)?.[1]?.trim()
if (!cartoes || !tabela || !css) { console.error('condições não encontradas', { cartoes, tabela, css }); process.exit(1) }

// Largura fracionária de verdade: fator de escala forçado + janela (é o que o zoom do navegador
// faz). Iframes não servem: o Chromium arredonda a largura deles para inteiro.
const CASOS = [[1, 799], [1, 800], [1.05, 800], [1.333, 800], [1.2, 800], [1, 801], [1.2, 801], [1, 1440]]
const URL_AGENDA = process.argv[2] // opcional: http://127.0.0.1:<porta>/dividendos/agenda
let falhas = 0
console.log(`cartões: ${cartoes} | tabela: ${tabela} | CSS dos cartões: ${css}`)
for (const [fator, janela] of CASOS) {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: [`--force-device-scale-factor=${fator}`, `--window-size=${janela},700`] })
  const ctx = await b.newContext({ viewport: null })
  await ctx.route('**/*', (r) => (/^https?:\/\/127\.0\.0\.1[:/]/.test(r.request().url()) || r.request().url().startsWith('about:') ? r.continue() : r.abort()))
  const p = await ctx.newPage()
  await p.setContent('<p>x</p>')
  const l = await p.evaluate(({ cartoes, tabela, css }) => ({
    largura: document.documentElement.getBoundingClientRect().width,
    cartoes: matchMedia(cartoes).matches, tabela: matchMedia(tabela).matches, cssMostraCartoes: matchMedia(css).matches,
    tabelaAntiga: matchMedia('(min-width: 801px)').matches,
  }), { cartoes, tabela, css })
  const ok = l.cartoes !== l.tabela && l.cartoes === l.cssMostraCartoes
  if (!ok) falhas++
  let pagina = ''
  if (URL_AGENDA) {
    // a forma visível hidratou? clique num link de ativo dela: navegação no app (sem recarregar)
    await p.goto(URL_AGENDA, { waitUntil: 'networkidle' })
    await p.waitForTimeout(1500)
    await p.evaluate(() => { window.__semRecarga = 1 })
    const sel = l.cssMostraCartoes ? '.agl__cards a.agl__ticker' : '.agl__scroll a.agl__ticker'
    const link = p.locator(sel).first()
    const destino = await link.getAttribute('href')
    await link.click()
    await p.waitForURL((u) => u.pathname === destino, { timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
    const semRecarga = await p.evaluate(() => window.__semRecarga === 1).catch(() => false)
    pagina = ` | clique em ${destino}: ${semRecarga ? 'navegação no app' : 'RECARREGOU a página'}`
    if (!semRecarga) falhas++
  }
  console.log(`${l.largura.toFixed(3).padEnd(9)} cartões=${l.cartoes} tabela=${l.tabela} css-cartões=${l.cssMostraCartoes} ${ok ? 'ok' : 'FALHA'}${!l.cartoes && !l.tabelaAntiga ? ' (com min-width: 801px nenhuma hidratava)' : ''}${pagina}`)
  await b.close()
}
process.exit(falhas ? 1 : 0)
