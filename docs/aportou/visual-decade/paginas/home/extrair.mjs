// Copia o conteúdo de busca da home atual (HTML do servidor de aportou.com.br, salvo em
// fonte-ssr-2026-12-11.html) para dados.json. Nada é redigitado: o molde só lê daqui.
// node extrair.mjs   (rodar de _design-aportou/tools ou com o playwright-core alcançável)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
const aqui = new URL('.', import.meta.url).pathname
const req = createRequire('/Users/saraiva/Documents/GitHub/Redentia/_design-aportou/tools/x.js')
const { chromium } = req('playwright-core')
const { acharExecutavel } = await import('/Users/saraiva/.claude/skills/aportou-identidade/scripts/_navegador.mjs')
const b = await chromium.launch({ executablePath: acharExecutavel() })
const p = await (await b.newContext({ javaScriptEnabled: false })).newPage()
await p.setContent(readFileSync(aqui + 'fonte-ssr-2026-12-11.html', 'utf8'))
const d = await p.evaluate(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null)
  const tx = (s, r) => t($(s, r))
  const lk = (a) => a && ({ href: a.getAttribute('href'), txt: t(a) })
  // html limpo: só texto, <strong>, <b>, <em> e <a href>; sem svg, sem classes
  const limpo = (e) => { const c = e.cloneNode(true); c.querySelectorAll('svg, [aria-hidden="true"]').forEach((x) => x.remove()); c.querySelectorAll('*').forEach((x) => { for (const at of [...x.attributes]) if (!(x.tagName === 'A' && at.name === 'href')) x.removeAttribute(at.name) }); c.querySelectorAll('span, div, p').forEach((x) => x.replaceWith(...x.childNodes)); return c.innerHTML.replace(/\s+/g, ' ').replace(/<!--.*?-->/g, '').trim() }
  const meta = (n) => $(`meta[name="${n}"],meta[property="${n}"]`)?.content
  const out = { fonte: 'aportou.com.br, HTML do servidor, 11/12/2026', head: { title: document.title, description: meta('description'), canonical: $('link[rel=canonical]')?.getAttribute('href'), og_title: meta('og:title'), og_description: meta('og:description'), og_image: meta('og:image'), og_type: meta('og:type'), og_url: meta('og:url'), twitter_card: meta('twitter:card') },
    ld: $$('script[type="application/ld+json"]').map((s) => s.textContent.trim()),
    titulos: $$('.hct h1, .hct h2, .hct h3').map((h) => h.tagName + ' ' + t(h)) }
  // o azul (a conversa do topo)
  const az = $('.hct')
  out.azul = { chamada: t($('.naz__chamada', az)), pontos: tx('.haz__pontos', az), apoio: tx('.haz__apoio', az), calc: lk($('.haz__chamada', az)),
    sugestoes: $$('.ncv__sug', az).map(t), zap: $('.ncv__zap', az)?.getAttribute('href'), conviteTitulo: tx('.hcv__titulo', az), conviteTexto: tx('.hcv__texto', az),
    criar: lk($('.hcv__chamada', az)), fantasmas: $$('.hcv__fantasma', az).map(lk), mcp: lk($('.hcv__mcp', az)), mcpTitulo: tx('.hcv__mcp-t b', az), mcpTxt: tx('.hcv__mcp-t > span', az), entrar: lk($('.naz__topo a[href="/login"]', az)) }
  // as três portas
  const [cc, cp, cr] = $$('.hac__cartao')
  out.calc = { rotulo: tx('.hac__rotulo', cc), ver: lk($('.hac__ver', cc)), h2: tx('h2', cc), ativo: { href: $('.hac__ativo', cc).getAttribute('href'), cod: tx('.hac__ativo-nome b', cc), nome: tx('.hac__ativo-nome span', cc), preco: tx('.hac__ativo-preco', cc) }, tetoRotulo: tx('.hac__res-rotulo', cc), teto: tx('.hac__res-num', cc), selo: tx('.hac__selo--abaixo', cc), abrir: lk($('.hac__abrir', cc)) }
  out.prov = { rotulo: tx('.hac__rotulo', cp), ver: lk($('.hac__ver', cp)), h2: tx('h2', cp), conta: tx('.hac__conta', cp), contaN: tx('.hac__conta b', cp), contaTxt: tx('.hac__conta span', cp),
    linhas: $$('.hac__linha', cp).map((a) => ({ href: a.getAttribute('href'), data: tx('.hac__data', a), cod: a.getAttribute('href').split('/').pop(), nome: t([...a.querySelectorAll('span')].find((s) => !s.className)), valor: tx('.hac__valor', a) })) }
  out.rank = { rotulo: tx('.hac__rotulo', cr), ver: lk($('.hac__ver', cr)), h2: lk($('h2 a', cr)), sub: t($('h2', cr).parentElement.querySelector(':scope > span')),
    linhas: $$('.hac__linha', cr).map((a) => ({ href: a.getAttribute('href'), pos: tx('.hac__pos', a), cod: a.getAttribute('href').split('/').pop(), nome: t([...a.querySelectorAll('span')].find((s) => !s.className && s.children.length === 0)), valor: tx('.hac__valor', a) })) }
  // os 2.000 cenários
  const ac = $('.acn')
  out.c2k = { rotulo: tx('.nu-secao__rotulo', ac), h2: tx('h2', ac), dek: tx('.acn__dek', ac), pontos: $$('.acn__pontos li', ac).map(t), bt: lk($('a.nbs', ac)), telaRotulo: tx('.acn__tela-rotulo', ac), telaPe: tx('.acn__tela-pe', ac) }
  // o que é a Aportou
  const [b1, b2, b3] = $$('.hso__bloco')
  out.sobre = { rotulo: tx('.hso__rotulo', b1), h1: tx('h1', b1), apoio: tx('.hso__apoio', b1), dek: t([...$('.hso__dek', b1).childNodes].filter((n) => n.nodeType === 3)[0]) || tx('.hso__dek', b1), naoE: tx('.hso__nota span', b1), pontos: $$('.hso__pontos li', b1).map((li) => ({ h3: tx('h3', li), p: tx('p', li) })) }
  out.ferr = { rotulo: tx('.hso__rotulo', b2), h2: tx('h2', b2), grupos: $$('.hso__grupo', b2).map((g) => ({ titulo: lk($('.hso__grupo-t', g)), links: $$('.hso__link', g).map(lk) })), h3: tx('h3', b2), chips: $$('.hso__chips a', b2).map((a) => ({ href: a.getAttribute('href'), cod: tx('.ncl__titulo', a), nome: tx('.ncl__texto', a) })) }
  out.faq = { rotulo: tx('.hso__rotulo', b3), h2: tx('h2', b3), dek: tx('.hso__faq-dek', b3), itens: $$('details', b3).map((d) => ({ h3: tx('h3', d), p: tx('p', d) })) }
  // a sanfona "mais"
  const ms = $('.hso__mais')
  out.mais = { resumo: tx('summary span', ms), dek: tx('.hso__dek', ms) }
  const cf = $('.hcf', ms)
  out.como = { rotulo: tx('.nu-secao__rotulo', cf), h2: tx('h2', cf), dek: tx('.nu-secao__dek', cf), cartoes: $$('.hcf__cartao', cf).map((c) => ({ h3: tx('h3', c), p: tx('.hcf__texto', c), bancos: $$('.hcf__bancos span', c).map(t), telaRotulo: tx('.hcf__tela-rotulo', c), telaPe: tx('.hcf__tela-pe', c), estados: $$('.nsl', c).map((s) => ({ selo: t(s), frase: t(s.parentElement.querySelector('.hcf__estado-frase')), sub: t(s.parentElement.querySelector('.hcf__estado-sub')) })) })) }
  const ne = $('.hne', ms)
  out.naoE = { rotulo: tx('.nu-secao__rotulo', ne), h2: tx('h2', ne), itens: $$('.hne__lista li', ne).map((li) => ({ forte: tx('strong', li), txt: tx('.hne__frase > span', li) })), h3: tx('h3', ne), checks: $$('.hne__checks li', ne).map(limpo) }
  const bo = $('.hbo', ms)
  out.bolsa = { aoVivo: t([...bo.querySelectorAll('span')].find((s) => /Ao vivo/.test(s.textContent) && s.children.length === 0)), h2: tx('h2', bo), sub: tx('.hbo__sub', bo), deixa: tx('.hbo__deixa-txt', bo), deixaForte: tx('.hbo__deixa-txt strong, strong', bo), bt: tx('.nbs__txt', bo), h3: tx('h3', bo),
    indices: $$('.hbm__chave', bo).map((k) => ({ nome: [...k.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim(), var: tx('strong', k) })), nota: tx('.hbm__nota', bo) }
  const rk = $('.hrk', ms)
  out.rankings = { rotulo: tx('.nu-secao__rotulo', rk), h2: tx('h2', rk), dek: tx('.nu-secao__dek', rk), aoVivo: tx('.nsl', rk), atualizado: t($('.nsl', rk).nextElementSibling), mais: lk($('.nu-secao__mais', rk)),
    cartoes: $$('.hrk__cartao', rk).map((c) => ({ h3: tx('h3', c), sub: tx('.hrk__cartao-sub', c), linhas: $$('tbody tr, tr', c).filter((tr) => tr.querySelector('td')).map((tr) => ({ pos: tx('.nu-tabela__pos', tr), href: $('a', tr).getAttribute('href'), nome: tx('.nu-tabela__ativo-nome', tr), cod: tx('.nu-tabela__ativo-codigo', tr), valor: tx('.nu-tabela__principal', tr) })), ver: lk($('a.nls', c)) })), total: tx('.hrk__total', rk) }
  const hm = $('.hms', ms)
  out.ferramentas = { rotulo: tx('.nu-secao__rotulo', hm), h2: tx('h2', hm), dek: tx('.nu-secao__dek', hm), cartoes: $$('nav a.ncl', hm).map((a) => ({ href: a.getAttribute('href'), titulo: tx('.ncl__titulo', a), texto: tx('.ncl__texto', a) })), extras: $$('a:not(.ncl)', hm).map(lk) }
  out.pe = tx('.npm__p')
  return out
})
writeFileSync(aqui + 'dados.json', JSON.stringify(d, null, 1))
console.log(d.titulos.length + ' títulos'); d.titulos.forEach((x) => console.log('  ' + x))
await b.close()
