// Extrai o texto de busca das páginas atuais (HTML do servidor, sem script) em blocos limpos.
import { createRequire } from 'node:module'
import { writeFileSync, readFileSync } from 'node:fs'
const { chromium } = createRequire(process.cwd() + '/x.js')('playwright-core')
import { acharExecutavel } from '/Users/saraiva/.claude/skills/aportou-identidade/scripts/_navegador.mjs'
const D = process.env.DE || '/private/tmp/claude-501/s/497417947819/scratchpad/'
const nav = await chromium.launch({ executablePath: acharExecutavel(), headless: true })
const p = await (await nav.newContext({ javaScriptEnabled: false })).newPage()
for (const n of process.argv.slice(2)) {
  const bruto = readFileSync(D + 'vivo/' + n + '.html', 'utf8')
  const head = bruto.slice(0, bruto.indexOf('</head>'))
  const metas = [...head.matchAll(/<meta (?:name|property)="(?:description|og:[a-z:_]+|twitter:[a-z]+|robots)"[^>]*>|<link rel="canonical"[^>]*>/g)].map((m) => m[0])
  const ld = [...bruto.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  const title = /<title[^>]*>([\s\S]*?)<\/title>/.exec(head)[1]
  await p.goto('file://' + D + 'vivo/' + n + '.html')
  const r = await p.evaluate(() => {
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const tem = (e, c) => e.classList && [...e.classList].some((k) => k === c || k.startsWith(c + '--'))
    const PULA = ['SVG', 'svg', 'SCRIPT', 'STYLE', 'BUTTON', 'INPUT', 'IMG', 'CANVAS', 'NOSCRIPT', 'SELECT', 'TEXTAREA', 'LABEL']
    const PULA_C = ['ntc__pe', 'ntc__veu', 'ntc__cartoes', 'cnp', 'csv', 'ntr', 'cese', 'nmx', 'nu-sr-only', 'cpa__lado']
    const MANTEM = { P: 'p', STRONG: 'strong', B: 'strong', EM: 'em', UL: 'ul', OL: 'ol', LI: 'li', H3: 'h3', H4: 'h4', H2: 'h2', TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TFOOT: 'tfoot', TR: 'tr', TH: 'th', TD: 'td', CAPTION: 'caption', BR: 'br', SUP: 'sup', SUB: 'sub', CODE: 'code', TIME: 'time', SMALL: 'small', DL: 'dl', DT: 'dt', DD: 'dd', BLOCKQUOTE: 'blockquote' }
    function san(el) {
      let s = ''
      for (const c of el.childNodes) {
        if (c.nodeType === 3) { s += esc(c.textContent.replace(/\s+/g, ' ')); continue }
        if (c.nodeType !== 1 || PULA.includes(c.tagName) || PULA_C.some((k) => tem(c, k))) continue
        if (tem(c, 'cfc') && c.tagName === 'DIV') { // o cartão da fórmula
          const f = c.querySelector('.cfc__formula')?.textContent.trim() || ''
          const t = [...c.querySelectorAll('.cfc__term')].map((x) => `<p class="ad-form-t"><b>${esc(x.querySelector('.cfc__sym')?.textContent.trim() || '')}</b> <span>=</span> ${esc(x.querySelector('.cfc__desc')?.textContent.trim() || '')}</p>`).join('')
          s += `<div class="ad-form"><p class="ad-form-f ad-serifa">${esc(f)}</p>${t}</div>`; continue
        }
        if (tem(c, 'nps')) { // passos
          s += '<ol class="ad-passos-l">' + [...c.querySelectorAll('.nps__passo')].map((x) => `<li><h4>${san(x.querySelector('.nps__titulo'))}</h4><p>${san(x.querySelector('.nps__texto'))}</p></li>`).join('') + '</ol>'; continue
        }
        if (c.tagName === 'UL' && tem(c, 'nu-grade-cartoes')) { // cartões de link viram linhas de fio
          s += '<ul class="ad-fios ad-fios--h3">' + [...c.querySelectorAll('a')].map((a) => { const t = a.querySelector('[class*="ncl__titulo"]'); const tx = a.querySelector('.ncl__texto'); const h = t && t.tagName === 'H3' ? `<h3>${esc(t.textContent.trim())}</h3>` : `<span class="ad-t">${esc((t || a).textContent.trim())}</span>`; return `<li><a href="${a.getAttribute('href')}"><div>${h}${tx ? `<p>${esc(tx.textContent.trim())}</p>` : ''}</div><i class="ad-seta" aria-hidden="true">→</i></a></li>` }).join('') + '</ul>'; continue
        }
        if (tem(c, 'nac')) { s += `<div class="ad-q"><p class="ad-q-t">${esc(c.querySelector('.nac__cabeca')?.textContent.trim() || '')}</p>${san(c.querySelector('.nac__corpo'))}</div>`; continue }
        if (c.tagName === 'DETAILS') { s += `<details class="ad-sub"><summary>${san(c.querySelector('summary'))}</summary><div class="ad-san-corpo">${san(c.querySelector('.csf__corpo') || c)}</div></details>`; continue }
        if (c.tagName === 'SUMMARY') continue
        if (c.tagName === 'A') { const h = c.getAttribute('href') || ''; const ext = /^https?:/.test(h); s += `<a href="${h}"${ext ? ' target="_blank" rel="noopener nofollow"' : ''}>${san(c)}</a>`; continue }
        const tg = MANTEM[c.tagName]
        if (tg) {
          let at = ''
          if ((tg === 'td' || tg === 'th') && tem(c, 'nu-tabela__num')) at = ' class="num"'
          if ((tg === 'td' || tg === 'th') && tem(c, 'ntc__forte')) at = ' class="num forte"'
          if (tg === 'tr' && tem(c, 'nu-tabela__total')) at = ' class="total"'
          if (c.colSpan > 1) at += ` colspan="${c.colSpan}"`
          if (tg === 'table') { s += `<div class="ad-tab"><table>${san(c)}</table></div>`; continue }
          if (tg === 'time') at = c.getAttribute('datetime') ? ` datetime="${c.getAttribute('datetime')}"` : ''
          s += `<${tg}${at}>${san(c)}</${tg}>`; if (tg === 'br') s = s.replace(/<br><\/br>$/, '<br>'); continue
        }
        if ([...(c.classList || [])].some((k) => /pe-linha$/.test(k))) { s += [...c.classList].some((k) => /pe-linha--forte$/.test(k)) ? `<strong>${san(c)}</strong>` : `<span>${san(c)}</span>`; continue }
        if (tem(c, 'nu-tabela__sub')) { s += ` <small>${san(c)}</small>`; continue }
        if (tem(c, 'ntc__nota') || tem(c, 'ntc__apoio') || tem(c, 'jc__sub-p') || tem(c, 'cbd__dek') || tem(c, 'cpa-dek') || tem(c, 'cbd-secao__dek') || tem(c, 'csp__dek')) { const i = san(c); s += /<p[ >]/.test(i) ? i : `<p class="ad-nota">${i}</p>`; continue }
        // div/span/section: desembrulha; um div com texto solto vira parágrafo
        const i = san(c)
        if (['DIV', 'SECTION', 'ARTICLE'].includes(c.tagName) && [...c.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) s += `<p>${i}</p>`
        else s += i
      }
      return s
    }
    const main = document.querySelector('main')
    const out = { h1: '', apoio: '', calc: null, blocos: [] }
    const h1 = main.querySelector('h1'); out.h1 = h1 ? h1.innerHTML.replace(/<!--.*?-->/g, '') : ''
    out.h1txt = h1 ? h1.textContent.trim() : ''
    out.apoio = main.querySelector('.cpa__apoio, .chb__sub')?.textContent.trim() || ''
    out.trilha = [...main.querySelectorAll('.ntr__item')].map((x) => ({ t: x.textContent.replace('/', '').trim(), href: x.querySelector('a')?.getAttribute('href') || null }))
    // a seção da conta (cartão): o H2 e os H3 dela
    const cart = main.querySelector('.cpa__cartao')
    if (cart) out.calc = { id: cart.id, h2: cart.querySelector('h2')?.textContent.trim(), h3: [...cart.querySelectorAll('h3')].map((h) => h.textContent.trim()), depois: san(cart.querySelector('.cpa__depois') || document.createElement('div')) }
    const corpo = main.querySelector('.cpa-corpo') || main
    const blocos = corpo === main ? [...main.querySelectorAll('section.chb__band, section.chb__hero ~ section, div.chb__cta')] : [...corpo.children]
    for (const b of blocos) {
      if (b.closest('footer.nfa')) continue
      if (tem(b, 'cft')) { out.blocos.push({ tipo: 'cta', h2: b.querySelector('h2')?.textContent.trim(), texto: b.querySelector('.cft__texto')?.textContent.trim(), beneficios: [...b.querySelectorAll('.cft__beneficio')].map((x) => x.textContent.trim()), links: [...b.querySelectorAll('.cft__acoes a')].map((a) => ({ t: a.textContent.trim(), href: a.getAttribute('href') })), botoes: [...b.querySelectorAll('.cft__acoes button')].map((a) => a.textContent.trim()) }); continue }
      if (tem(b, 'cpg')) { out.blocos.push({ tipo: 'faq', h2: b.querySelector('h2')?.textContent.trim(), dek: b.querySelector('.cpg__lado p')?.textContent.trim() || '', itens: [...b.querySelectorAll('.nac')].map((x) => ({ q: x.querySelector('.nac__cabeca')?.textContent.trim(), a: san(x.querySelector('.nac__corpo')) })) }); continue }
      if (tem(b, 'nvt')) { out.blocos.push({ tipo: 'veja', titulo: b.querySelector('.nvt__titulo-lista')?.textContent.trim(), links: [...b.querySelectorAll('a')].map((a) => ({ t: a.querySelector('.nll__rotulo')?.textContent.trim() || a.textContent.trim(), sub: a.querySelector('.nll__texto')?.textContent.trim() || '', href: a.getAttribute('href') })) }); continue }
      if (b.tagName === 'FOOTER') { out.blocos.push({ tipo: 'fonte', html: san(b) }); continue }
      if (tem(b, 'cpa-sanfonas')) { for (const d of b.querySelectorAll(':scope > details, :scope details.csf')) out.blocos.push({ tipo: 'sanfona', h2: d.querySelector('summary h2, summary h3')?.textContent.trim(), nivel: d.querySelector('summary h2') ? 2 : 3, html: san(d.querySelector('.csf__corpo')) }); continue }
      const h2 = b.querySelector('h2')
      const clone = b.cloneNode(true); clone.querySelector('h2')?.remove()
      out.blocos.push({ tipo: 'secao', h2: h2?.textContent.trim() || null, html: san(clone), classe: b.className })
    }
    return out
  })
  writeFileSync((process.env.PARA || D + 'ex/') + n + '.json', JSON.stringify({ title, metas, ld, ...r }, null, 1))
  console.log(n, r.blocos.length, r.blocos.map((b) => b.tipo[0] + ':' + (b.h2 || b.titulo || '').slice(0, 30)).join(' | '))
}
await nav.close()
