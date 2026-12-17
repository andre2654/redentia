// Lê as páginas salvas do site (fonte/*.html, baixadas de aportou.com.br em 11/12/2026) e escreve
// conteudo/<pagina>.json: o <head> de busca (title, description, canonical, og, twitter, JSON-LD)
// copiado como está e o miolo da <main> em ordem, como blocos semânticos (títulos, parágrafos,
// listas, tabelas, perguntas). O montar.py só arruma esses blocos na identidade nova; não redigita.
// Rode de _design-aportou/tools (onde está o playwright-core):
//   node ../paginas/ativo/_montar/extrair.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const aqui = dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright-core')
const { acharExecutavel } = await import('/Users/saraiva/.claude/skills/aportou-identidade/scripts/_navegador.mjs')
const PAGINAS = {
  'ativo-petr4': 'asset_PETR4.html',
  'dividendos-petr4': 'dividendos_PETR4.html',
  'quanto-rende-petr4': 'quanto-rende_PETR4.html',
  'imposto-de-renda-petr4': 'imposto-de-renda_PETR4.html',
  'quanto-rende-tesouro': 'qr_tesouro-prefixado-2029.html',
}
mkdirSync(join(aqui, 'conteudo'), { recursive: true })
const nav = await chromium.launch({ executablePath: acharExecutavel() })
const ctx = await nav.newContext({ javaScriptEnabled: false })

for (const [nome, arq] of Object.entries(PAGINAS)) {
  const bruto = readFileSync(join(aqui, 'fonte', arq), 'utf8')
  // o head de busca, copiado tag a tag
  const cab = bruto.slice(0, bruto.indexOf('</head>'))
  const head = [
    ...cab.matchAll(/<title[^>]*>[\s\S]*?<\/title>/g),
    ...cab.matchAll(/<meta[^>]+(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g),
    ...cab.matchAll(/<link[^>]+rel="canonical"[^>]*>/g),
  ].map((m) => m[0].replace(/ data-hid="[^"]*"| data-n-head="[^"]*"/g, ''))
  const jsonld = [...bruto.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  const p = await ctx.newPage()
  await p.setContent(bruto.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<link[^>]+stylesheet[^>]*>/g, ''), { waitUntil: 'domcontentloaded' })
  const fluxo = await p.evaluate(() => {
    const PULA = (e) => e.matches('svg, img, script, style, input, button[aria-pressed], .nu-tabela__so-cel, [aria-hidden="true"], noscript, form, [role="radiogroup"]')
    const MANTEM = new Set(['A', 'B', 'STRONG', 'EM', 'BR', 'TIME', 'ABBR', 'SUP', 'SUB', 'CODE'])
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const limpa = (s) => s.replace(/\s+/g, ' ').replace(/ ([.,;:!?)])/g, '$1').replace(/\( /g, '(').trim()
    function linha(n) {
      if (n.nodeType === 3) return esc(n.textContent)
      if (n.nodeType !== 1 || PULA(n)) return ''
      const dentro = [...n.childNodes].map(linha).join('')
      if (MANTEM.has(n.tagName)) {
        if (n.tagName === 'BR') return '<br>'
        let at = ''
        if (n.tagName === 'A') { at = ` href="${n.getAttribute('href')}"`; if (n.getAttribute('target')) at += ` target="${n.getAttribute('target')}" rel="${n.getAttribute('rel') || 'noopener'}"` }
        if (n.tagName === 'TIME') at = ` datetime="${n.getAttribute('datetime')}"`
        const t = n.tagName.toLowerCase(); return `<${t}${at}>${dentro.replace(/\s+/g, ' ').trim()}</${t}>`
      }
      return /^(DIV|P|LI|DT|DD|SECTION|ARTICLE|HEADER|SPAN)$/.test(n.tagName) ? ` ${dentro} ` : dentro
    }
    const L = (n) => limpa(linha(n))
    const out = []
    function anda(n) {
      if (n.nodeType === 3) { const t = limpa(n.textContent); if (t) out.push({ t: 'txt', x: esc(t) }); return }
      if (n.nodeType !== 1 || PULA(n)) return
      const tg = n.tagName, cl = n.classList
      if (/^H[1-4]$/.test(tg)) { out.push({ t: 'h', n: +tg[1], x: limpa(n.textContent) }); return }
      if (tg === 'P') { const x = L(n); if (x) out.push({ t: 'p', x }); return }
      if (tg === 'UL' || tg === 'OL') {
        if (n.getAttribute('aria-label') && n.closest('figure')) { out.push({ t: 'barras', rotulo: n.getAttribute('aria-label'), itens: [...n.children].map((li) => li.getAttribute('aria-label')) }); return }
        out.push({ t: tg.toLowerCase(), itens: [...n.children].filter((li) => li.tagName === 'LI').map((li) => {
          const a = li.querySelector(':scope a[href]'), h3 = li.querySelector('h3')
          if (a && h3) return { href: a.getAttribute('href'), titulo: limpa(h3.textContent), texto: limpa([...a.querySelectorAll('span, p')].filter((s) => !s.querySelector('h3, span, p') && !s.closest('h3') && limpa(s.textContent) !== 'Abrir').map((s) => s.textContent).join(' ')) }
          return L(li)
        }) }); return
      }
      if (tg === 'TABLE') {
        const cel = (c) => L(c)
        out.push({ t: 'table', cab: [...n.querySelectorAll('thead th')].map((c) => limpa(c.textContent)), linhas: [...n.querySelectorAll('tbody tr')].map((r) => [...r.children].map(cel)), pe: [...n.querySelectorAll('tfoot tr')].map((r) => [...r.children].map(cel)) }); return
      }
      if (tg === 'DL') {
        const pares = []; for (const c of n.querySelectorAll('dt, dd')) { if (c.tagName === 'DT') pares.push([L(c), []]); else if (pares.length) pares[pares.length - 1][1].push(L(c)) }
        out.push({ t: 'dl', pares }); return
      }
      if (cl.contains('dvt__next-grid')) { out.push({ t: 'dl', pares: [...n.querySelectorAll('.dvt__next-card')].map((c) => [L(c.querySelector('.dvt__next-label')), [L(c.querySelector('.dvt__next-value'))]]) }); return }
      if (cl.contains('nfa')) {
        out.push({ t: 'faq', itens: [...n.querySelectorAll('.nac')].map((it) => ({ q: limpa(it.querySelector('button').textContent), a: L(it.querySelector('[id$="-dobra"]') || it.lastElementChild) })) }); return
      }
      if (tg === 'DETAILS' && n.closest('.nfa') == null && n.querySelector(':scope > summary') && !n.querySelector(':scope > summary h2')) {
        // pergunta em <details> (página do ativo)
        const par = n.parentElement
        if (par && [...par.children].every((c) => c.tagName === 'DETAILS' || c.tagName === 'ASIDE')) {
          if (n === par.firstElementChild) out.push({ t: 'faq', itens: [...par.children].filter((c) => c.tagName === 'DETAILS').map((d) => ({ q: limpa(d.querySelector('summary').textContent), a: L(d.querySelector('p') || d) })) })
          return
        }
      }
      if (cl.contains('crz__tabela')) {
        const rel = (c) => c && c.querySelector('.crz__oque') ? { oque: L(c.querySelector('.crz__oque')), valor: c.querySelector('.crz__valor') ? L(c.querySelector('.crz__valor')) : '', fonte: c.querySelector('.crz__fonte') ? limpa(c.querySelector('.crz__fonte').textContent.replace(/·\s*provas/, '')) : '' } : null
        out.push({ t: 'cadeia', cab: [...n.querySelectorAll('[role=columnheader]')].map((c) => limpa(c.textContent)), linhas: [...n.querySelectorAll('.crz__linha:not(.crz__linha--cab)')].map((r) => ({ compra: rel(r.querySelector('.crz__rel--compra')), venda: rel(r.querySelector('.crz__rel--venda')), href: r.querySelector('a').getAttribute('href'), ticker: limpa(r.querySelector('.crz__ticker').textContent), nome: limpa(r.querySelector('.crz__nome').textContent), ambas: r.querySelector('.crz__ambas') ? limpa(r.querySelector('.crz__ambas').textContent) : '' })) }); return
      }
      if (tg === 'BLOCKQUOTE') { out.push({ t: 'citacao', x: L(n) }); return }
      if (tg === 'A' && n.getAttribute('href') && n.querySelector('h3')) { out.push({ t: 'cartao', href: n.getAttribute('href'), titulo: limpa(n.querySelector('h3').textContent), texto: limpa(n.querySelector('p') ? n.querySelector('p').textContent : '') }); return }
      if (tg === 'A' && n.getAttribute('href')) { out.push({ t: 'a', href: n.getAttribute('href'), x: limpa(n.textContent) }); return }
      if (tg === 'BUTTON') { const t = limpa(n.textContent); if (t && !n.closest('h2')) out.push({ t: 'botao', x: t }); return }
      for (const c of n.childNodes) anda(c)
    }
    anda(document.querySelector('main'))
    return out
  })
  // o FAQ de <details> da página do ativo: as perguntas ficam no bloco, a <aside> segue depois
  writeFileSync(join(aqui, 'conteudo', `${nome}.json`), JSON.stringify({ fonte: `https://aportou.com.br (salva em 11/12/2026): ${arq}`, head, jsonld, fluxo }, null, 1))
  await p.close()
  console.log(nome, fluxo.length, 'blocos,', fluxo.filter((b) => b.t === 'h').length, 'títulos')
}
await nav.close()
