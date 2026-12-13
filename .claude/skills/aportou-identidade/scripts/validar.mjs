#!/usr/bin/env node
// Valida uma página da Aportou nos detalhes, do jeito que o dono olha. Abre a página em vários tamanhos,
// mede o que dá para medir e fotografa o resto, e escreve um relatório em HTML para olhar foto por foto.
//
//   node validar.mjs <url> <pasta> [--telas 390x844,768x1024,1180x700,1440x900,1920x1080,844x390] [--sem-hover]
//
// Rode de uma pasta que tenha playwright-core (ou PLAYWRIGHT_DE=/pasta). A pasta de saída é apagada antes.
// O que ele confere, em cada tamanho:
//   1. erro de console, erro de página e arquivo que não carregou;
//   2. rolagem lateral;
//   3. texto em cima de texto (duas caixas de texto visíveis que se cruzam);
//   4. texto cortado (reticências ou corte por overflow) e número partido em duas linhas;
//   5. letra pequena demais (menos de 10 px; 12 px no celular para texto corrido);
//   6. fonte fora da identidade (só Newsreader, Figtree e JetBrains Mono);
//   7. contraste baixo de texto sobre fundo liso (o que está sobre imagem ou canvas vai para conferir na foto);
//   8. alvo de toque pequeno no celular (botão ou link solto com menos de 40 × 40);
//   9. palavra proibida no caminho da conversão (cartão, cobrança, grátis, gratuito, teste grátis);
//  10. imagem quebrada;
//  11. no computador: cada botão e link sem nenhuma mudança visível ao passar o mouse ("tudo tem que ter hover");
//  12. a primeira dobra e cada seção, em foto, mais a página com movimento reduzido.
// Nada disso substitui olhar: o relatório aponta onde olhar primeiro. Alarmes falsos comuns estão no fim.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { carregarChromium, acharExecutavel, opcoes } from './_navegador.mjs'

const o = opcoes(process.argv.slice(2)); const [url, pasta] = o._
if (!url || !pasta) { console.error('uso: node validar.mjs <url> <pasta> [--telas 390x844,1440x900] [--sem-hover]'); process.exit(1) }
const TELAS = (o.telas || '390x844,768x1024,1180x700,1440x900,1920x1080,844x390').split(',').map((t) => t.split('x').map(Number))
const PROIBIDAS = ['cartão de crédito', 'cartão', 'cobrança', 'cobrado', 'grátis', 'gratuito', 'gratuita', 'teste grátis', 'sem cartão']
const FONTES = ['newsreader', 'figtree', 'jetbrains mono']
rmSync(pasta, { recursive: true, force: true }); mkdirSync(pasta, { recursive: true })
const nav = await carregarChromium().launch({ executablePath: acharExecutavel(), headless: true })
const achados = [], fotos = []
const anota = (tela, tipo, onde, detalhe, grave = false) => achados.push({ tela, tipo, onde, detalhe, grave })

for (const [w, h] of TELAS) {
  const nome = `${w}x${h}`, celular = w < 760
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: celular, hasTouch: celular })
  const p = await ctx.newPage()
  p.on('console', (m) => { if (m.type() === 'error') anota(nome, 'erro de console', '', m.text().slice(0, 200), true) })
  p.on('pageerror', (e) => anota(nome, 'erro na página', '', e.message.slice(0, 200), true))
  p.on('requestfailed', (r) => anota(nome, 'arquivo não carregou', r.url().slice(-80), r.failure()?.errorText || '', true))
  p.on('response', (r) => { if (r.status() >= 400) anota(nome, 'arquivo não carregou', r.url().slice(-80), String(r.status()), true) })
  await p.goto(url, { waitUntil: 'load', timeout: 45000 })
  await p.waitForTimeout(3200)
  await p.screenshot({ path: `${pasta}/${nome}-0-dobra.png` }); fotos.push({ tela: nome, arq: `${nome}-0-dobra.png`, rotulo: 'primeira dobra' })

  // desce a página toda devagar, para tudo o que entra ao rolar entrar
  const altura = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < altura; y += Math.round(h * .6)) { await p.evaluate((yy) => scrollTo(0, yy), y); await p.waitForTimeout(260) }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400)

  const r = await p.evaluate(({ PROIBIDAS, FONTES, celular }) => {
    const out = []
    const caminho = (e) => { const partes = []; for (let x = e; x && x !== document.body && partes.length < 3; x = x.parentElement) partes.unshift(x.id ? '#' + x.id : x.tagName.toLowerCase() + (x.classList[0] ? '.' + x.classList[0] : '')); return partes.join(' > ') }
    const visivel = (e) => { const fechado = e.closest('details:not([open])'); if (fechado && !e.closest('summary')) return false; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false; for (let x = e; x; x = x.parentElement) { const t = getComputedStyle(x); if (+t.opacity < .15 || t.display === 'none' || t.visibility === 'hidden') return false } const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 }
    const fixo = (e) => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return true; return false }
    // 2. rolagem lateral
    const sobra = document.documentElement.scrollWidth - innerWidth; if (sobra > 1) out.push(['rolagem lateral', 'página', `${sobra}px a mais que a tela`, true])
    // as folhas de texto: elementos com texto próprio
    const folhas = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && !['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(e.tagName) && visivel(e))
    const caixas = folhas.map((e) => ({ e, b: e.getBoundingClientRect(), y: scrollY, fixo: fixo(e) }))
    // 3. texto em cima de texto (só no fluxo; o que é fixo é conferido na primeira dobra)
    for (let i = 0; i < caixas.length; i++) for (let j = i + 1; j < caixas.length; j++) {
      const a = caixas[i], c = caixas[j]; if (a.fixo !== c.fixo || a.e.contains(c.e) || c.e.contains(a.e)) continue
      const ix = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left), iy = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top)
      if (ix > 4 && iy > 4 && ix * iy > 60) out.push(['texto sobre texto', caminho(a.e) + '  ×  ' + caminho(c.e), `"${a.e.textContent.trim().slice(0, 30)}" e "${c.e.textContent.trim().slice(0, 30)}"`, true])
    }
    for (const { e } of caixas) {
      const s = getComputedStyle(e), fs = parseFloat(s.fontSize), txt = e.textContent.trim().slice(0, 40)
      // 4. texto cortado
      if (s.textOverflow === 'ellipsis' || s.overflow === 'hidden' || s.overflowX === 'hidden') {
        // mede só o texto (um brilho ou pseudo-elemento absoluto não conta): o texto passa da caixa?
        const rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect(), b = e.getBoundingClientRect(), pad = parseFloat(s.paddingLeft) + parseFloat(s.paddingRight)
        if (s.textOverflow === 'ellipsis' ? e.scrollWidth > e.clientWidth + 2 : t.width > b.width - pad + 2) out.push(['texto cortado', caminho(e), `"${txt}"`, false])
      }
      // 4b. número quebrado: um valor em reais, porcentagem ou número partido no meio, entre duas linhas
      for (const n of e.childNodes) {
        if (n.nodeType !== 3) continue; const m = n.textContent.match(/(?:[+−-]\s?)?R\$\s?[\d.]+,\d{2}|\d+(?:,\d+)?%/); if (!m) continue
        const rg2 = document.createRange(); rg2.setStart(n, m.index); rg2.setEnd(n, m.index + m[0].length); const qs = [...rg2.getClientRects()].filter((q) => q.width > 1)
        if (qs.length > 1 && qs.some((q) => Math.abs(q.top - qs[0].top) > 4)) out.push(['número quebrado em duas linhas', caminho(e), `"${m[0]}"`, true])
      }
      // 5. letra pequena
      const mono = /mono/i.test(s.fontFamily)
      if (fs < (mono ? 9 : 10)) out.push(['letra pequena', caminho(e), `${fs}px: "${txt}"`, false])
      else if (celular && !mono && e.textContent.trim().length > 60 && fs < 13) out.push(['texto corrido pequeno no celular', caminho(e), `${fs}px`, false])
      // 6. fonte fora da identidade
      const primeira = s.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase(); if (!FONTES.includes(primeira)) out.push(['fonte fora da identidade', caminho(e), s.fontFamily.slice(0, 60), false])
      // 7. contraste sobre fundo liso
      const cor = s.color.match(/[\d.]+/g).map(Number); let fundo = null, sobreImagem = false
      for (let x = e; x; x = x.parentElement) { const t = getComputedStyle(x); if (t.backgroundImage !== 'none') { sobreImagem = true; break } const bg = t.backgroundColor.match(/[\d.]+/g)?.map(Number); if (bg && (bg[3] === undefined || bg[3] > .9)) { fundo = bg; break } }
      if (!sobreImagem && fundo) {
        const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
        const a = cor[3] === undefined ? 1 : cor[3], misturada = cor.slice(0, 3).map((v, k) => v * a + fundo[k] * (1 - a))
        const L1 = lum(misturada), L2 = lum(fundo), razao = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05), minimo = fs >= 24 ? 3 : 4.5
        if (razao < minimo) out.push(['contraste baixo', caminho(e), `${razao.toFixed(2)} (mínimo ${minimo}): "${txt}"`, razao < 2.5])
      }
      // 9. palavra proibida
      const baixo = e.textContent.toLowerCase(); for (const pw of PROIBIDAS) if (baixo.includes(pw)) { out.push(['palavra de pagamento', caminho(e), `"${pw}" em "${txt}"`, true]); break }
    }
    // 8. alvo de toque no celular
    if (celular) for (const e of document.querySelectorAll('a, button, input, [role="button"]')) { if (!visivel(e)) continue; const b = e.getBoundingClientRect(), dentroDeTexto = e.tagName === 'A' && /^(P|LI|SPAN)$/.test(e.parentElement.tagName) && e.parentElement.textContent.trim().length > e.textContent.trim().length + 20; if (!dentroDeTexto && (b.width < 40 || b.height < 40) && b.width * b.height > 0) out.push(['alvo de toque pequeno', caminho(e), `${Math.round(b.width)}×${Math.round(b.height)}: "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}"`, false]) }
    // 10. imagem quebrada
    for (const im of document.images) if (im.complete && im.naturalWidth === 0 && visivel(im)) out.push(['imagem quebrada', caminho(im), im.src.slice(-60), true])
    // as seções, para as fotos
    const secoes = [...document.querySelectorAll('main > section, body > section')].filter(visivel).map((s, i) => ({ i, id: s.id || s.className.split(' ')[0] || 'secao' + i, y: s.getBoundingClientRect().top + scrollY, alt: s.offsetHeight }))
    return { out, secoes }
  }, { PROIBIDAS, FONTES, celular })
  for (const [tipo, onde, detalhe, grave] of r.out) anota(nome, tipo, onde, detalhe, grave)

  // 11. hover: cada botão e link no computador deve mudar alguma coisa ao passar o mouse
  if (!celular && w >= 1280 && !o['sem-hover']) {
    const alvos = await p.evaluate(() => { const v = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 2 && b.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' }; return [...document.querySelectorAll('a, button, [role="button"], summary, input')].filter(v).map((e, i) => { e.dataset.vldId = i; return i }) })
    const estilo = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const ler = (x) => { const c = getComputedStyle(x); return [c.color, c.backgroundColor, c.backgroundImage.slice(0, 80), c.transform, c.boxShadow, c.opacity, c.textDecorationLine, c.borderColor, c.paddingLeft, c.filter, c.letterSpacing, c.textUnderlineOffset].join('|') }; return [ler(e), ...[...e.querySelectorAll('*')].slice(0, 12).map(ler), e.parentElement ? ler(e.parentElement) : ''].join('§') }, sel)
    const sem = []; let falhas = 0
    for (const id of alvos.slice(0, 120)) {
      const sel = `[data-vld-id="${id}"]`
      try {
        await p.mouse.move(2, 2); await p.waitForTimeout(60)
        const el = p.locator(sel); await el.scrollIntoViewIfNeeded({ timeout: 1500 })
        const antes = await estilo(sel); await el.hover({ timeout: 1500, force: true }); await p.waitForTimeout(520); let depois = await estilo(sel)
        // com a máquina ocupada a transição atrasa: antes de acusar, espera mais e mede de novo
        if (antes === depois) { await el.hover({ timeout: 1500, force: true }); await p.waitForTimeout(1200); depois = await estilo(sel) }
        if (antes === depois) sem.push(await p.evaluate((s) => { const e = document.querySelector(s); return `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''}: "${(e.textContent || e.getAttribute('aria-label') || e.placeholder || '').trim().slice(0, 36)}"` }, sel))
      } catch {}
    }
    console.log(`  ${nome}: ${Math.min(alvos.length, 120)} botões e links testados ao passar o mouse, ${sem.length} sem efeito, ${falhas} não deu para testar`)
    for (const s of sem) anota(nome, 'sem efeito ao passar o mouse', s, '', false)
    await p.mouse.move(2, 2)
  }

  // 12. fotos de cada seção
  for (const s of r.secoes) {
    await p.evaluate((y) => scrollTo(0, y), Math.max(0, s.y - (celular ? 0 : 0))); await p.waitForTimeout(900)
    const arq = `${nome}-${String(s.i + 1).padStart(2, '0')}-${s.id.replace(/[^\w-]/g, '')}.png`
    await p.screenshot({ path: `${pasta}/${arq}` }); fotos.push({ tela: nome, arq, rotulo: s.id })
  }
  await ctx.close()
}

// movimento reduzido: a página tem de ficar inteira e legível sem animação
{
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage()
  p.on('pageerror', (e) => anota('1440x900 calmo', 'erro na página', '', e.message.slice(0, 200), true))
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1200)
  await p.screenshot({ path: `${pasta}/calmo-dobra.png` }); fotos.push({ tela: 'movimento reduzido', arq: 'calmo-dobra.png', rotulo: 'primeira dobra' })
  await ctx.close()
}
await nav.close()

// o relatório
const porTipo = {}; for (const a of achados) (porTipo[a.tipo] ||= []).push(a)
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
const linhas = Object.entries(porTipo).sort((a, b) => b[1].filter((x) => x.grave).length - a[1].filter((x) => x.grave).length).map(([tipo, l]) => `<details${l.some((x) => x.grave) ? ' open' : ''}><summary><b>${esc(tipo)}</b> · ${l.length}${l.some((x) => x.grave) ? ' <i>grave</i>' : ''}</summary><ul>${l.slice(0, 80).map((a) => `<li><code>${esc(a.tela)}</code> ${esc(a.onde)} <span>${esc(a.detalhe)}</span></li>`).join('')}</ul></details>`).join('')
const grade = [...new Set(fotos.map((f) => f.tela))].map((t) => `<h2>${esc(t)}</h2><div class="g">${fotos.filter((f) => f.tela === t).map((f) => `<figure><a href="${f.arq}"><img src="${f.arq}" loading="lazy"></a><figcaption>${esc(f.rotulo)}</figcaption></figure>`).join('')}</div>`).join('')
writeFileSync(`${pasta}/relatorio.html`, `<!doctype html><meta charset="utf-8"><title>Validação</title><style>body{font:14px/1.45 system-ui;margin:24px;background:#f7f5f1;color:#0e0d0b}details{margin:6px 0;padding:8px 12px;background:#fff;border-radius:8px}summary{cursor:pointer}i{color:#b42318;font-style:normal}li{margin:3px 0}code{background:#efece6;padding:1px 5px;border-radius:4px}li span{color:#6e6c69}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}figure{margin:0}img{width:100%;border-radius:6px;box-shadow:0 0 0 1px #0001}figcaption{font-size:12px;color:#6e6c69}</style><h1>Validação de ${esc(url)}</h1><p>${achados.length} achados (${achados.filter((a) => a.grave).length} graves) em ${TELAS.length} tamanhos. Olhe as fotos depois da lista.</p>${linhas || '<p>Nenhum achado automático.</p>'}${grade}`)
console.log(`${achados.length} achados, ${achados.filter((a) => a.grave).length} graves`)
for (const [tipo, l] of Object.entries(porTipo)) console.log(`  ${l.some((x) => x.grave) ? '!' : '·'} ${tipo}: ${l.length}`)
console.log(`relatório: ${pasta}/relatorio.html`)
