// Monta index/index.html a partir de molde.html, pagina.js e dados.json (o conteúdo de busca copiado
// por script da home do site, ver extrair.mjs) e confere o que não pode mudar: title, description,
// os títulos H1–H3 na mesma ordem, o JSON-LD e os links internos.   node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const aqui = new URL('.', import.meta.url).pathname
const D = JSON.parse(readFileSync(aqui + 'dados.json', 'utf8'))
let html = readFileSync(aqui + 'molde.html', 'utf8')
const js = readFileSync(aqui + 'pagina.js', 'utf8')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ler = (cam) => cam.split('.').reduce((o, k) => (o == null ? o : o[k]), D)
const seta = '<i class="ad-seta" aria-hidden="true">→</i>'

// —— os desenhos que se repetem ——
const LOGO_MIOLO = '<g fill="none" stroke="currentColor" stroke-width="25"><circle cx="50" cy="50" r="37.5"/><circle cx="173" cy="50" r="37.5"/><circle cx="280.5" cy="50" r="37.5"/><circle cx="520.5" cy="50" r="37.5"/><path d="M593.5 2 V54 A35.25 35.25 0 0 0 664 54"/></g><g fill="currentColor"><rect x="83" y="2" width="25" height="98"/><path d="M121 2 H146 V124 A12 12 0 0 1 134 136 H121 Z"/><path d="M340 100 V26 A26 26 0 0 1 366 0 H399 V23 H372 Q365 23 365 31 V100 Z"/><path d="M408 -25 Q408 -38 421 -38 H433 V62 Q433 77 448 77 H463 V101 H440 Q408 101 408 69 Z"/><rect x="651.5" y="2" width="25" height="98"/></g>'
const LOGO = `<svg viewBox="-2 -40 681 178" aria-hidden="true">${LOGO_MIOLO}<path fill="#2563eb" d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>`
const BANDEIRA = '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>'
const ZAP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8Zm-3 3.9c-.2 0-.5 0-.7.3-.3.3-1 1-1 2.3s.9 2.6 1.1 2.8c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-1.9-.9c-.3-.1-.5-.2-.6.1l-.9 1.1c-.2.2-.3.2-.6.1-.3-.2-1.2-.4-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5v-.5l-.9-2.1c-.2-.5-.4-.5-.6-.5H9Z"/></svg>'
const ENVIA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'

// —— as conversas do celular da pergunta. Os números da PETR4 e dos proventos são os da home do site
// (dados.json); os da VALE3 vêm da página /calculadora/preco-teto/VALE3 do mesmo dia; a conta de juros é exemplo ——
const num = (s) => +String(s).replace(/[^\d,]/g, '').replace(',', '.')
const pct = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const C = D.calc, abaixo = (C.selo.match(/[\d,]+%/) || [''])[0]
const R = D.rank.linhas
const CONVERSAS = {
  petr: [
    { m: 'eu', t: `Quanto pagar pela ${C.ativo.nome}?` },
    { m: 'ela', h: `Pela média dos métodos, o preço teto de <b>${C.ativo.cod}</b> é <b>${C.teto}</b>. Hoje ela está em <b>${C.ativo.preco}</b>.`, barra: { w: pct(num(C.ativo.preco) / num(C.teto) * 100).replace(',', '.'), x: 100, e: `Hoje: ${C.ativo.preco}`, d: `Teto: ${C.teto}` }, ir: { href: C.ativo.href, txt: `Ver a conta de ${C.ativo.cod}` } },
    { m: 'eu', t: 'E isso é bom?' },
    { m: 'ela', h: `Ela está ${abaixo} abaixo do teto. É uma conta, não uma recomendação: a decisão é sua.` },
  ],
  vale: [
    { m: 'eu', t: D.azul.sugestoes[0] },
    { m: 'ela', h: 'Pela média dos métodos, o preço teto de <b>VALE3</b> é <b>R$ 42,06</b>. Hoje ela está em <b>R$ 58,37</b>.', barra: { w: 100, x: pct(42.06 / 58.37 * 100).replace(',', '.'), e: 'Hoje: R$ 58,37', d: 'Teto: R$ 42,06' }, ir: { href: '/calculadora/preco-teto/VALE3', txt: 'Ver a conta de VALE3' } },
    { m: 'eu', t: 'E isso é bom?' },
    { m: 'ela', h: `Pela conta, ela está ${pct((58.37 / 42.06 - 1) * 100)}% acima do teto. É uma conta, não uma recomendação: a decisão é sua.` },
  ],
  prov: [
    { m: 'eu', t: D.azul.sugestoes[1] },
    { m: 'ela', h: `Em doze meses, quem mais pagou em proporção ao preço foi <b>${R[0].cod}</b> (${R[0].valor}), depois <b>${R[1].cod}</b> (${R[1].valor}) e <b>${R[2].cod}</b> (${R[2].valor}).`, ir: { href: D.rank.h2.href, txt: 'Ver o ranking' } },
    { m: 'eu', t: 'Vale comprar por isso?' },
    { m: 'ela', h: 'Um ano de provento alto pode não se repetir. É uma conta, não uma recomendação: a decisão é sua.' },
  ],
  juros: [
    { m: 'eu', t: D.azul.sugestoes[2] },
    { m: 'ela', h: 'Depende da taxa. Numa conta de exemplo, R$ 1.000 por mês a 0,8% ao mês viram <b>R$ 200.217,47</b> em dez anos. Do seu bolso saíram R$ 120.000,00.', ir: { href: '/calculadora/juros-compostos', txt: 'Fazer a minha conta' } },
    { m: 'eu', t: 'E a 1% ao mês?' },
    { m: 'ela', h: 'Aí viram <b>R$ 230.038,69</b>. A taxa é de exemplo, não uma promessa de rendimento.' },
  ],
}
const msgHtml = (m) => m.m === 'eu' ? `<p class="ad-msg ad-msg--eu" data-m="eu">${esc(m.t)}</p>`
  : `<div class="ad-msg ad-msg--ela" data-m="ela"><small>Aportou</small>${m.h}${m.barra ? `<div class="ad-msg-barra"><i style="--w: ${m.barra.w}%"></i><u style="--x: ${m.barra.x}%"></u></div><div class="ad-msg-leg"><span>${m.barra.e}</span><span>${m.barra.d}</span></div>` : ''}${m.ir ? `<a class="ad-msg-ir" href="${esc(m.ir.href)}">${m.ir.txt}</a>` : ''}</div>`

// —— os blocos ——
const B = {
  head: [
    `<title>${esc(D.head.title)}</title>`,
    `<meta name="description" content="${esc(D.head.description)}">`,
    `<link rel="canonical" href="${esc(D.head.canonical)}">`,
    D.head.og_title && `<meta property="og:title" content="${esc(D.head.og_title)}">`,
    D.head.og_description && `<meta property="og:description" content="${esc(D.head.og_description)}">`,
    D.head.og_url && `<meta property="og:url" content="${esc(D.head.og_url)}">`,
    D.head.og_type && `<meta property="og:type" content="${esc(D.head.og_type)}">`,
    D.head.og_image && `<meta property="og:image" content="${esc(D.head.og_image)}">`,
    D.head.twitter_card && `<meta name="twitter:card" content="${esc(D.head.twitter_card)}">`,
  ].filter(Boolean).join('\n'),
  logo: LOGO, logoMiolo: LOGO_MIOLO, bandeira: BANDEIRA, zap: ZAP, envia: ENVIA,
  sugestoes: D.azul.sugestoes.map((s, i) => `<li><button type="button" data-conversa="${['vale', 'prov', 'juros'][i]}" aria-pressed="false">${esc(s)}</button></li>`).join('\n        '),
  provLinhas: D.prov.linhas.map((l) => `<li><a href="${esc(l.href)}"><span class="ad-mono">${esc(l.data)}</span><span><b>${esc(l.cod)}</b><small>${esc(l.nome)}</small></span><em>${esc(l.valor)}</em></a></li>`).join(''),
  rankLinhas: (() => { const max = Math.max(...R.map((l) => num(l.valor))); return R.map((l, i) => `<li><a href="${esc(l.href)}"><span class="ad-mono">${esc(l.pos)}</span><span><b>${esc(l.cod)}</b><small>${esc(l.nome)}</small><span class="ad-prov-barra" aria-hidden="true"><i style="--w: ${(num(l.valor) / max * 100).toFixed(1)}%; --i: ${i}"></i></span></span><em>${esc(l.valor)}</em></a></li>`).join('') })(),
  c2kPontos: D.c2k.pontos.map((p) => `<li>${esc(p)}</li>`).join(''),
  passos: (() => {
    const vidros = [
      '<div class="ad-vidro">Patrimônio somado<big>R$ 163.480,52</big>Em 4 bancos</div>',
      '<div class="ad-vidro"><div>Nubank<u class="ad-sim"></u></div><div>Inter<u class="ad-sim"></u></div><div>BTG<u class="ad-sim"></u></div><div>Rico<u></u></div></div>',
      '<div class="ad-vidro"><span class="ad-vidro-eu">Quanto a Vale pesa na carteira?</span><span class="ad-vidro-ela">12%, somando o BOVA11 e a VALE3 que você comprou direto.</span></div>',
    ]
    return D.sobre.pontos.map((p, i) => `<li class="ad-passo"><div class="ad-passo-img" aria-hidden="true"><span class="ad-grao"></span>${vidros[i]}</div><h3>${esc(p.h3)}</h3><p>${esc(p.p)}</p></li>`).join('\n    ')
  })(),
  grupos: D.ferr.grupos.map((g) => `<li class="ad-grupo"><a class="ad-grupo-t" href="${esc(g.titulo.href)}">${esc(g.titulo.txt)}${seta}</a><ul>${g.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.txt)}</a></li>`).join('')}</ul></li>`).join('\n      '),
  chips: D.ferr.chips.map((c) => `<li><a href="${esc(c.href)}"><b>${esc(c.cod)}</b>${esc(c.nome)}</a></li>`).join(''),
  // a pergunta dos 2.000 fica aberta: liga com a página. A do preço fica fechada (ela fala de cartão e cobrança)
  faqItens: D.faq.itens.map((q, i) => `<details name="ad-faq"${i === 1 ? ' open' : ''}><summary><h3>${esc(q.h3)}</h3></summary><p>${esc(q.p)}</p></details>`).join('\n    '),
  maisBlocos: [
    // como funciona
    `<div class="ad-bloco"><div><p class="ad-bloco-rot ad-mono">${esc(D.como.rotulo)}</p><h2 class="ad-serifa">${esc(D.como.h2)}</h2><p class="ad-bloco-dek">${esc(D.como.dek)}</p></div>
        <ul class="ad-tres-l">${D.como.cartoes.map((c) => `<li><h3>${esc(c.h3)}</h3><div><p>${esc(c.p)}</p>${c.bancos.length ? `<small class="ad-mono">${c.bancos.map(esc).join(' · ')}</small>` : ''}${c.telaRotulo ? `<small class="ad-mono">${esc(c.telaRotulo)} · ${esc(c.telaPe)}</small>` : ''}${c.estados.map((e) => `<small class="ad-mono">${esc(e.selo)}: ${esc(e.frase)}${e.sub ? ' ' + esc(e.sub) : ''}</small>`).join('')}</div></li>`).join('')}</ul></div>`,
    // o que a Aportou não é
    `<div class="ad-bloco"><div><p class="ad-bloco-rot ad-mono">${esc(D.naoE.rotulo)}</p><h2 class="ad-serifa">${esc(D.naoE.h2)}</h2></div>
        <div><ul class="ad-nao">${D.naoE.itens.map((x) => `<li><strong>${esc(x.forte)}</strong><span>${esc(x.txt)}</span></li>`).join('')}</ul>
        <h3 class="ad-dados-t">${esc(D.naoE.h3)}</h3><ul class="ad-checks">${D.naoE.checks.map((c) => `<li>${c}</li>`).join('')}</ul></div></div>`,
    // a bolsa do dia
    `<div class="ad-bloco"><div><p class="ad-bloco-rot ad-mono">Dado do site em 11/12/2026, ${esc(D.bolsa.aoVivo.split('·').pop().trim())}</p><h2 class="ad-serifa">${esc(D.bolsa.h2)}</h2></div>
        <div><p class="ad-bolsa-sub">${esc(D.bolsa.sub)}</p><p class="ad-bolsa-deixa"><strong>${esc(D.bolsa.deixaForte)}</strong> ${esc(D.bolsa.deixa.replace(D.bolsa.deixaForte, '').trim())}<a href="#pergunte">${esc(D.bolsa.bt)}</a></p>
        <h3 class="ad-mercado-t">${esc(D.bolsa.h3)}</h3><ul class="ad-indices">${D.bolsa.indices.map((x) => `<li><span class="ad-mono">${esc(x.nome)}</span><b>${esc(x.var)}</b></li>`).join('')}</ul><p class="ad-indices-nota">${esc(D.bolsa.nota)}</p></div></div>`,
    // os rankings
    `<div class="ad-bloco ad-bloco--rk"><div><p class="ad-bloco-rot ad-mono">${esc(D.rankings.rotulo)}</p><h2 class="ad-serifa">${esc(D.rankings.h2)}</h2><p class="ad-bloco-dek">${esc(D.rankings.dek)}</p><a class="ad-bloco-mais" href="${esc(D.rankings.mais.href)}">${esc(D.rankings.mais.txt)} <span aria-hidden="true">→</span></a></div>
        <div><p class="ad-quando ad-mono">${esc(D.rankings.atualizado)}</p><div class="ad-rk">${D.rankings.cartoes.map((c) => `<div><h3>${esc(c.h3)}</h3><p>${esc(c.sub)}</p><table><caption>${esc(c.h3)}</caption><tbody>${c.linhas.map((l) => `<tr><td>${esc(l.pos)}</td><td><a href="${esc(l.href)}">${esc(l.nome)}<small>${esc(l.cod)}</small></a></td><td>${esc(l.valor)}</td></tr>`).join('')}</tbody></table><a class="ad-rk-ver" href="${esc(c.ver.href)}">${esc(c.ver.txt)} <span aria-hidden="true">→</span></a></div>`).join('')}</div><p class="ad-rk-total">${esc(D.rankings.total)}</p></div></div>`,
    // as ferramentas abertas
    `<div class="ad-bloco"><div><p class="ad-bloco-rot ad-mono">${esc(D.ferramentas.rotulo)}</p><h2 class="ad-serifa">${esc(D.ferramentas.h2)}</h2><p class="ad-bloco-dek">${esc(D.ferramentas.dek)}</p></div>
        <div><nav aria-label="${esc(D.ferramentas.rotulo)}"><ul class="ad-fios">${D.ferramentas.cartoes.map((c) => `<li><a href="${esc(c.href)}"><b>${esc(c.titulo)}</b><span>${esc(c.texto)}</span>${seta}</a></li>`).join('')}</ul></nav>
        <p class="ad-extras">${D.ferramentas.extras.map((l) => `<a href="${esc(l.href)}">${esc(l.txt)}</a>`).join('')}</p></div></div>`,
  ].join('\n      '),
  ld: D.ld.map((s) => `<script type="application/ld+json">${s}</script>`).join('\n') + `\n<script type="application/json" id="ad-conversas">${JSON.stringify(CONVERSAS)}</script>`,
  script: js,
}

html = html.replace('<div class="ad-fone-corpo" aria-live="polite"></div>', `<div class="ad-fone-corpo" aria-live="polite">${CONVERSAS.petr.map(msgHtml).join('')}</div>`)
html = html.replace(/<!--@(\w+)-->/g, (_, k) => { if (!(k in B)) throw new Error('bloco sem dono: ' + k); return B[k] })
html = html.replace(/\{\{([\w.]+)\}\}/g, (_, k) => { const v = ler(k); if (v == null) throw new Error('dado sem valor: ' + k); return esc(v) })
writeFileSync(aqui + 'index/index.html', html)

// —— conferência: o que é de busca saiu igual ——
const limpa = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
const titulos = [...html.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[1].toUpperCase() + ' ' + limpa(m[2]))
const erros = []
if (titulos.join('\n') !== D.titulos.join('\n')) { erros.push('títulos diferentes'); titulos.forEach((t, i) => { if (t !== D.titulos[i]) console.log('  ', i, 'tem', JSON.stringify(t), 'era', JSON.stringify(D.titulos[i])) }) }
const titulo = limpa(html.match(/<title>([\s\S]*?)<\/title>/)[1]); if (titulo !== D.head.title) erros.push('title: ' + titulo)
const desc = html.match(/<meta name="description" content="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'); if (desc !== D.head.description) erros.push('description')
const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]); if (lds.join('|') !== D.ld.join('|')) erros.push('JSON-LD')
// links internos: todo endereço que a home do site tinha no conteúdo (fora menu e rodapé do layout) tem de estar aqui
const fonte = readFileSync(aqui + 'fonte-ssr-2026-12-11.html', 'utf8'), corpo = fonte.slice(fonte.indexOf('class="hct"'), fonte.indexOf('class="npm__p"'))
const hrefs = (s) => new Set([...s.matchAll(/href="([^"#][^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&')).filter((h) => !/^https?:\/\/(fonts|icons)/.test(h)))
const antes = hrefs(corpo), agora = hrefs(html), faltam = [...antes].filter((h) => !agora.has(h))
if (faltam.length) erros.push('links que sumiram: ' + faltam.join(', '))
console.log(`${titulos.length} títulos (H1 ${titulos.filter((t) => t.startsWith('H1')).length}, H2 ${titulos.filter((t) => t.startsWith('H2')).length}, H3 ${titulos.filter((t) => t.startsWith('H3')).length}); ${lds.length} blocos JSON-LD; ${antes.size} links do conteúdo da home, ${antes.size - faltam.length} presentes; title: ${titulo}`)
if (erros.length) { console.error('PROBLEMAS:\n  ' + erros.join('\n  ')); process.exit(1) } else console.log('conferido: igual à home do site')
