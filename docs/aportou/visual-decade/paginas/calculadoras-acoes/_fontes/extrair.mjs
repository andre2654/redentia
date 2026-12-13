// Lê a página atual do site (HTML renderizado, sem rodar script) e devolve o texto de busca
// num esqueleto limpo: cabeça (title, description, canonical, og, JSON-LD) e o miolo com
// títulos, parágrafos, listas, tabelas, sanfonas, perguntas e links, sem as classes do site.
//   node extrair.mjs <arquivo.html> <saida.json>     (rode de uma pasta com playwright-core)
import { readFileSync, writeFileSync } from 'node:fs'
import { carregarChromium, acharExecutavel } from '/Users/saraiva/.claude/skills/aportou-identidade/scripts/_navegador.mjs'
const [arq, saida] = process.argv.slice(2)
const nav = await carregarChromium().launch({ executablePath: acharExecutavel(), headless: true })
const ctx = await nav.newContext({ javaScriptEnabled: false }); const p = await ctx.newPage()
await p.route('**/*', (r) => r.abort())
await p.setContent(readFileSync(arq, 'utf8'), { waitUntil: 'domcontentloaded' })
const r = await p.evaluate(() => {
  const meta = (s) => document.querySelector(s)?.getAttribute('content') ?? null
  const cabeca = {
    title: document.title, description: meta('meta[name="description"]'), canonical: document.querySelector('link[rel="canonical"]')?.href ?? null,
    ogTitle: meta('meta[property="og:title"]'), ogDescription: meta('meta[property="og:description"]'), ogUrl: meta('meta[property="og:url"]'),
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
  }
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const INLINE = new Set(['A', 'STRONG', 'B', 'EM', 'I', 'SUP', 'SUB', 'CODE', 'SMALL', 'SPAN', 'BR', 'ABBR', 'TIME'])
  const soInline = (n) => [...n.childNodes].every((c) => c.nodeType === 3 || (c.nodeType === 1 && INLINE.has(c.tagName) && soInline(c)))
  const texto = (n) => n.textContent.replace(/\s+/g, ' ').trim()
  function conv(n) {
    if (n.nodeType === 3) return esc(n.textContent.replace(/\s+/g, ' '))
    if (n.nodeType !== 1) return ''
    const t = n.tagName, c = n.classList, filhos = () => [...n.childNodes].map(conv).join('')
    if (['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'TEMPLATE', 'CANVAS', 'IMG', 'svg', 'FORM'].includes(t) || n.getAttribute('aria-hidden') === 'true') return ''
    if (c.contains('nac') || c.contains('nfa__item')) { const q = n.querySelector('.nfa__q-text, .nac__titulo'), a = n.querySelector('.nfa__a, .nac__corpo'); return q ? `\n<details class="faq"><summary>${esc(texto(q))}</summary><p>${a ? [...a.childNodes].map(conv).join('').trim() : ''}</p></details>` : '' }
    if (c.contains('ncl')) { const ti = n.querySelector('.ncl__titulo'), tx = n.querySelector('.ncl__texto'), h = n.querySelector('h3'); return `<a href="${esc(n.getAttribute('href') || '')}" class="cartao">${h ? `<h3>${esc(texto(h))}</h3>` : ti ? `<b>${esc(texto(ti))}</b>` : ''}${tx ? `<span>${esc(texto(tx))}</span>` : ''}</a>` }
    if (c.contains('cfc')) { const f = n.querySelector('.cfc__formula'); return `\n<div class="formula">${f ? `<p class="f">${esc(texto(f))}</p>` : ''}${[...n.querySelectorAll('.cfc__term')].map((x) => `<p class="t"><b>${esc(texto(x.querySelector('.cfc__sym') || x))}</b> <span>=</span> ${esc(texto(x.querySelector('.cfc__desc') || x))}</p>`).join('')}</div>` }
    if (t === 'BUTTON') return `<button>${esc(texto(n))}</button>`
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return `<input data-rotulo="${esc(n.getAttribute('aria-label') || '')}" value="${esc(n.value || '')}"/>`
    if (t === 'A') return `<a href="${esc(n.getAttribute('href') || '')}">${filhos()}</a>`
    if (/^H[1-4]$/.test(t)) return `\n<${t.toLowerCase()}${n.id ? ` id="${n.id}"` : ''}>${esc(texto(n))}</${t.toLowerCase()}>`
    if (['P', 'LI', 'DT', 'DD', 'TH', 'TD', 'SUMMARY', 'FIGCAPTION', 'BLOCKQUOTE', 'CAPTION'].includes(t)) {
      let dentro = filhos().trim(); if (t === 'LI') dentro = dentro.replace(/^\s*\d+\s*(?=\n?<h4)/, '')
      return `${['LI', 'P', 'DT', 'DD', 'SUMMARY'].includes(t) ? '\n' : ''}<${t.toLowerCase()}>${dentro}</${t.toLowerCase()}>`
    }
    if (['UL', 'OL', 'DL', 'TABLE', 'THEAD', 'TBODY', 'TR', 'DETAILS', 'SECTION', 'ARTICLE', 'NAV', 'FIGURE'].includes(t)) {
      const extra = (t === 'DETAILS' && n.open ? ' open' : '') + (n.id ? ` id="${n.id}"` : '')
      return `\n<${t.toLowerCase()}${extra}>${filhos()}\n</${t.toLowerCase()}>`
    }
    if (INLINE.has(t)) { if (t === 'BR') return '<br/>'; if (t === 'SPAN' || t === 'TIME' || t === 'ABBR') return filhos(); if (t === 'SMALL') return `<small>${filhos()}</small>`; return `<${t.toLowerCase()}>${filhos()}</${t.toLowerCase()}>` }
    // div e o resto: transparentes; um div só com texto e inline vira parágrafo
    if (texto(n) && soInline(n)) return `\n<p class="solto">${filhos().trim()}</p>`
    return filhos()
  }
  const main = document.querySelector('main')
  return { cabeca, miolo: conv(main).replace(/\n\s*\n+/g, '\n') }
})
writeFileSync(saida, JSON.stringify(r, null, 1)); await nav.close()
console.log(saida, r.cabeca.title, r.miolo.length)
