// Sobre a Aportou: a marca contando a si mesma. Abre no céu com a frase da marca e os bancos em órbita,
// acende a primeira frase do texto no escuro, lê o resto numa coluna, diz o que ela não é e fecha
// ao entardecer. Textos: os do documento da página e os do bloco "O que a Aportou não é" (HomeOQueNaoE).
import { pagina, ler, cabeca, legalTexto, esc, miolo, MARCA } from './fonte.mjs'
import { menu, fecho, rodapeScripts } from './comum.mjs'
import { createRequire } from 'node:module'
const esbuild = createRequire('/Users/saraiva/Documents/GitHub/Redentia/Frontend/package.json')('esbuild')

export const BANCOS_TODOS = [['nubank', 'Nubank'], ['itau', 'Itaú'], ['bradesco', 'Bradesco'], ['bb', 'Banco do Brasil'], ['santander', 'Santander'], ['xp', 'XP'], ['btg', 'BTG'], ['inter', 'Inter'], ['c6', 'C6'], ['rico', 'Rico']]
export const BANCOS = [['nubank', 'Nubank'], ['itau', 'Itaú'], ['xp', 'XP'], ['inter', 'Inter'], ['btg', 'BTG'], ['rico', 'Rico']]

export function blocoNaoE() {
  const src = ler('app/components/home/HomeOQueNaoE.vue')
  const js = esbuild.transformSync(src.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1], { loader: 'ts', charset: 'utf8' }).code
  const NAO_E = new Function(`${js}\nreturn NAO_E`)()
  const tpl = src.match(/<template>([\s\S]*)<\/template>/)[1]
  const rotulo = miolo(tpl, '<p class="nu-secao__rotulo">').trim()
  const h2 = miolo(tpl, '<h2 id="hne-titulo"').trim()
  const h3 = miolo(tpl, '<h3 class="hne__dados-t">').trim()
  const checks = [...miolo(tpl, '<ul class="hne__checks">').matchAll(/<li>[\s\S]*?<\/svg>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim())
  return { NAO_E, rotulo, h2, h3, checks }
}

const CSS = `
/* ——— 1. a abertura: a frase da marca em papel; a palavra "claro" é uma janela por onde corre a bandeira-rio ——— */
.ad-abre { position: relative; min-height: max(600px, 100svh); display: grid; align-content: center; padding-block: clamp(96px, 14vh, 140px) clamp(96px, 14vh, 130px); }
.ad .ad-abre-h1 { display: flex; align-items: center; gap: 10px; font-size: clamp(17px, 1.4vw, 21px); font-weight: 400; letter-spacing: -0.005em; color: var(--cinza); }
.ad-abre-h1 .ad-rio { width: 18px; }
.ad .ad-abre-frase { margin-top: clamp(10px, 2vh, 22px); font-size: clamp(56px, min(10.4vw, 17vh), 196px); line-height: .92; letter-spacing: -0.035em; }
.ad-abre-frase > span { display: inline-block; opacity: 0; filter: blur(10px); transform: translateY(12px); animation: ad-entra 1.1s var(--curva) forwards; animation-delay: calc(var(--i) * 110ms + 150ms); }
.ad-abre-frase .ad-janela { display: inline-block; padding-right: .04em; color: #2563eb; background: linear-gradient(100deg, #1d4ed8 0%, #3b6ff0 22%, #d2814f 42%, #3b6ff0 60%, #1d4ed8 80%, #3b6ff0 100%); background-size: 300% 100%; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: ad-entra 1.1s var(--curva) forwards, ad-rio 9s linear infinite; }
.ad-abre-bancos { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: clamp(26px, 5vh, 56px); }
@keyframes ad-logo { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.ad-abre-bancos .ad-mono { margin-right: 8px; color: var(--cinza); }
.ad-abre-bancos img { width: 30px; height: 30px; border-radius: 50%; background: #fff; object-fit: cover; filter: grayscale(1); box-shadow: 0 0 0 1px var(--fio); animation: ad-logo .9s var(--curva) backwards; animation-delay: calc(var(--i) * 70ms + 700ms); transition: filter .3s, transform .35s var(--curva), opacity .3s; }
@media (hover: hover) and (pointer: fine) { .ad-abre-bancos:hover img:not(:hover) { opacity: .45; } .ad-abre-bancos img:hover { filter: none; transform: scale(1.12); } }
.ad-abre-pe { position: absolute; left: clamp(16px, 2.4vw, 36px); right: clamp(16px, 2.4vw, 36px); bottom: clamp(14px, 2.4vh, 26px); display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 6px; border-top: 1px solid var(--fio); color: var(--cinza); }
.ad-abre-pe a { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; transition: color .25s; }
.ad-abre-pe a i { font-style: normal; transition: transform .35s var(--curva); }
@media (hover: hover) and (pointer: fine) { .ad-abre-pe a:hover { color: var(--tinta); } .ad-abre-pe a:hover i { transform: translateY(3px); } }

/* ——— 2. a primeira frase do texto, acendendo no escuro ——— */
.ad-diz { position: relative; height: 210svh; margin: 0 8px; background: var(--noite); color: #fff; border-radius: 14px 14px 46px 46px; }
.ad-diz-palco { position: sticky; top: 0; height: 100svh; overflow: hidden; display: grid; align-content: center; padding: clamp(84px, 12vh, 120px) clamp(18px, 2.6vw, 40px); }
.ad .ad-diz .ad-frase { max-width: 25ch; font-size: clamp(30px, min(4.6vw, 7.4vh), 76px); line-height: 1.06; }
.ad-frase span { color: rgba(255,255,255,.22); transition: color .5s; }
.ad-frase span.ad-on { color: #fff; }
.ad-diz-rot { margin-bottom: clamp(18px, 3vh, 30px); color: rgba(255,255,255,.62); display: flex; align-items: center; gap: 12px; }
.ad-diz-rot .ad-rio { width: 22px; }

/* ——— 3. o resto do texto, numa coluna ——— */
.ad .ad-texto p { max-width: 62ch; font-size: 18px; line-height: 1.65; color: var(--texto); }
.ad .ad-texto p + p { margin-top: 22px; }
.ad .ad-texto p.ad-texto-forte { font-family: var(--serifa); font-weight: 300; font-size: clamp(24px, 2.2vw, 32px); line-height: 1.2; letter-spacing: -0.015em; color: var(--tinta); }
.ad .ad-texto p.ad-texto-forte + p.ad-texto-forte { margin-top: 18px; }
.ad .ad-texto p.ad-texto-pe { margin-top: 34px; padding-top: 18px; border-top: 1px solid var(--fio); font-size: 16px; color: var(--cinza); }
.ad .ad-texto a { color: var(--tinta); text-decoration: underline; text-decoration-color: var(--claro); text-underline-offset: 3px; transition: color .25s, text-decoration-color .25s; }
@media (hover: hover) and (pointer: fine) { .ad .ad-texto a:hover { color: var(--azul); text-decoration-color: var(--azul); } }

/* ——— 4. o que ela não é: a linha de texto em cima, o painel com a bandeira embaixo ——— */
.ad-nao { padding-block: clamp(30px, 6vh, 70px) clamp(70px, 12vh, 140px); }
.ad-nao-topo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: clamp(16px, 3vw, 48px); align-items: end; padding-block: 18px 22px; border-top: 1px solid var(--fio); }
.ad .ad-nao-topo h2 { font-size: clamp(32px, 3.4vw, 52px); text-wrap: balance; }
.ad-nao-topo .ad-mono { color: var(--cinza); margin-bottom: 14px; }
.ad-nao-corpo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 8px; }
.ad-nao-lista { list-style: none; display: grid; align-content: center; padding: clamp(10px, 2vw, 30px) clamp(0px, 2vw, 30px) clamp(10px, 2vw, 30px) 0; }
.ad-nao-lista li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 16px; align-items: start; padding: 22px 0; border-bottom: 1px solid var(--fio); transition: opacity .35s; }
.ad-nao-lista li:first-child { border-top: 1px solid var(--fio); }
.ad-nao-x { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(14,13,11,.16); color: var(--cinza); transition: background-color .3s, color .3s; }
.ad-nao-lista strong { display: block; font-family: var(--serifa); font-weight: 300; font-size: clamp(24px, 2.2vw, 32px); letter-spacing: -0.015em; line-height: 1.12; }
.ad-nao-lista li > span:last-child > span { display: block; margin-top: 6px; color: var(--cinza); font-size: 16px; line-height: 1.5; }
@media (hover: hover) and (pointer: fine) { .ad-nao-lista:hover li:not(:hover) { opacity: .45; } .ad-nao-lista li:hover .ad-nao-x { background: var(--tinta); color: #fff; box-shadow: none; } }
.ad-nao .ad-painel { min-height: clamp(420px, 62vh, 600px); display: grid; place-items: center; padding: 40px 16px; }
.ad-dados { width: min(480px, 100%); }
.ad .ad-dados h3 { font-family: var(--serifa); font-weight: 400; font-size: 24px; letter-spacing: -0.01em; }
.ad-dados ul { list-style: none; margin-top: 14px; }
.ad-dados li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 12px; padding: 13px 0; border-top: 1px solid var(--fio); font-size: 15.5px; line-height: 1.5; color: var(--texto); }
.ad-dados li strong { font-weight: 500; color: var(--tinta); }
.ad-dados li svg { margin-top: 1px; color: var(--azul); }
.ad-dados li { opacity: 0; transform: translateY(8px); transition: opacity .6s, transform .8s var(--curva); transition-delay: calc(var(--i) * 140ms + 200ms); }
.ad-chegou .ad-dados li { opacity: 1; transform: none; }

/* ——— 5. as páginas irmãs ——— */
.ad-mais { padding-block: 0 clamp(70px, 12vh, 140px); }
.ad-mais .ad-cap-grade { padding-top: 22px; }

@media (max-width: 860px) {
  .ad-nao-topo, .ad-nao-corpo { grid-template-columns: minmax(0, 1fr); }
  .ad-nao-lista { padding-right: 0; }
}
@media (prefers-reduced-motion: reduce) { .ad-abre-frase > span, .ad-abre-bancos img { animation: none; opacity: 1; filter: none; transform: none; } .ad-abre-bancos img { filter: grayscale(1); } .ad-dados li { opacity: 1; transform: none; } }
`

const JS = `
(() => {
  const { $, $$, trava, reduz } = AD
  // a frase que acende com a rolagem
  const frase = $('#ad-frase'); frase.innerHTML = frase.innerHTML.trim().split(/\\s+/).map((w) => '<span>' + w + '</span>').join(' ')
  const palavras = $$('span', frase), diz = $('#missao')
  function rolar() {
    const r = diz.getBoundingClientRect(), p = trava(-r.top / (r.height - innerHeight))
    const ate = reduz || r.top > innerHeight * .5 ? palavras.length : Math.round(trava((p + .04) / .78) * palavras.length)
    palavras.forEach((w, i) => w.classList.toggle('ad-on', i < ate))
  }
  addEventListener('scroll', rolar, { passive: true }); rolar()
  // os dados entram ao chegar
  const nao = $('#nao-e'); new IntersectionObserver((es, ob) => es.forEach((e) => { if (e.isIntersecting) { nao.classList.add('ad-chegou'); ob.disconnect() } }), { threshold: .2 }).observe(nao)
})();`

export function about() {
  const info = pagina('app/pages/institucional/about.vue'), { doc, MAIS } = info.dados
  const intro = doc.intro, [p1, ...resto] = intro
  const NE = blocoNaoE()
  const ws = MARCA.frase.split(' '), fim = ws.pop()
  const frase = ws.map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ') + `<br><span class="ad-janela" style="--i:${ws.length}">${esc(fim)}</span>`
  const CHECK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  const X = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'
  // o resto do texto: o parágrafo da assinatura, a missão e o compromisso em serifa, a casa no pé
  const classe = (i) => (i === 1 || i === 2 ? ' class="ad-texto-forte"' : i === resto.length - 1 ? ' class="ad-texto-pe"' : '')
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu('/institucional/about')}
<main>
<section class="ad-abre ad-borda" id="topo">
  <h1 class="ad-serifa ad-abre-h1"><span class="ad-rio" aria-hidden="true"></span>${esc(doc.title)}</h1>
  <p class="ad-serifa ad-abre-frase" aria-label="${esc(MARCA.frase)}">${frase}</p>
  <div class="ad-abre-bancos"><span class="ad-mono">Os seus bancos, em um só lugar</span>${BANCOS_TODOS.map(([s, n], i) => `<img src="../_base/logos/${s}.svg" alt="${n}" title="${n}" style="--i:${i}">`).join('')}</div>
  <div class="ad-abre-pe"><span class="ad-mono">${esc(MARCA.assinatura)}</span><a class="ad-mono" href="#missao">Leia <i aria-hidden="true">↓</i></a></div>
</section>
<section class="ad-diz" id="missao">
  <div class="ad-diz-palco">
    <p class="ad-diz-rot ad-mono"><span class="ad-rio" aria-hidden="true"></span>${esc(doc.eyebrow)}</p>
    <p class="ad-frase ad-serifa" id="ad-frase">${legalTexto(p1.text)}</p>
  </div>
</section>
<section class="ad-cap ad-borda" id="texto">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">${esc(MARCA.nome)}</p>
    <div class="ad-col ad-texto">${resto.map((b, i) => `<p${classe(i)}>${legalTexto(b.text)}</p>`).join('\n')}</div>
  </div>
</section>
<section class="ad-nao ad-borda" id="nao-e" aria-labelledby="hne-titulo">
  <div class="ad-nao-topo"><div><p class="ad-mono">${esc(NE.rotulo)}</p><h2 class="ad-serifa" id="hne-titulo">${esc(NE.h2)}</h2></div></div>
  <div class="ad-nao-corpo">
    <ul class="ad-nao-lista">${NE.NAO_E.map((x) => `<li><span class="ad-nao-x">${X}</span><span><strong>${esc(x.t)}</strong><span>${esc(x.d)}</span></span></li>`).join('')}</ul>
    <div class="ad-painel"><canvas class="ad-faixas" aria-hidden="true"></canvas>
      <div class="ad-cartao ad-dados"><h3>${esc(NE.h3)}</h3><ul>${NE.checks.map((c, i) => `<li style="--i:${i}">${CHECK}<span>${c}</span></li>`).join('')}</ul></div>
    </div>
  </div>
</section>
<nav class="ad-mais ad-borda" aria-label="Mais sobre a Aportou">
  <div class="ad-cap-grade"><p class="ad-mono ad-cap-rotulo">Mais</p><ul class="ad-fios ad-col">${MAIS.map((l) => `<li><a href="${l.to}"><b>${esc(l.rotulo)}</b><span></span><i class="ad-seta" aria-hidden="true">→</i></a></li>`).join('')}</ul></div>
</nav>
</main>
${fecho({ titulo: 'Durma sabendo como a sua carteira está', texto: 'Junte os seus bancos hoje. A Aportou acompanha a partir de amanhã cedo.', botao: { rotulo: 'Conectar minha carteira', href: '/assinar?quiz=1&amp;de=institucional' } })}
${rodapeScripts(JS)}`
  return { html, info, conta: { h1: 1, h2: 1, h3: 1 } }
}
