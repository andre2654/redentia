// Termos, privacidade e cookies: leitura limpa. O texto legal sai da árvore LegalDocData da página
// atual (sem mudar uma palavra); aqui só entram o índice, a tipografia e o fecho com o aviso.
import { pagina, cabeca, legalBlocos, textoPuro, esc } from './fonte.mjs'
import { menu, fecho, rodapeScripts } from './comum.mjs'

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const dataLonga = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : v }
const ROMANO = /^[IVXLC]+\s+–\s+/

const CSS = `
/* o topo de leitura: o rótulo, o título e o que a pessoa vai ler */
.ad-lei-topo { padding-block: clamp(120px, 18vh, 180px) clamp(36px, 6vh, 64px); }
.ad-lei-topo-in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px 48px; align-items: end; padding-bottom: clamp(28px, 4vh, 44px); border-bottom: 1px solid var(--fio); }
.ad-trilha { display: flex; align-items: center; gap: 10px; color: var(--cinza); }
.ad-trilha a { display: inline-flex; align-items: center; min-height: 28px; transition: color .25s; }
@media (hover: hover) and (pointer: fine) { .ad-trilha a:hover { color: var(--tinta); } }
.ad .ad-lei-h1 { margin-top: 18px; max-width: 16ch; font-size: clamp(44px, 6.4vw, 104px); line-height: .98; text-wrap: balance; }
.ad .ad-lei-h1--m { font-size: clamp(40px, min(5vw, 8vh), 80px); }
.ad-lei-h1 .ad-rio { display: inline-block; width: auto; height: .5em; margin-left: .18em; vertical-align: .06em; }
.ad-lei-meta { display: grid; gap: 6px; justify-items: end; text-align: right; color: var(--cinza); font-size: 14px; }
.ad-lei-meta b { color: var(--tinta); font-weight: 500; }
.ad-prefs { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 22px; padding: 14px 16px 14px 18px; border-radius: 8px; background: var(--painel); }
.ad .ad-prefs p { color: var(--texto); font-size: 15px; }


/* ——— três aberturas de leitura, uma por documento ——— */
/* privacidade: a frase do próprio texto que responde o que a política faz */
.ad-lei-frase { margin-top: clamp(26px, 4vh, 44px); max-width: 30ch; font-family: var(--serifa); font-weight: 300; font-size: clamp(26px, min(3.3vw, 5.4vh), 50px); line-height: 1.14; letter-spacing: -0.02em; color: var(--cinza); text-wrap: balance; }
.ad-lei-frase em { font-style: normal; color: var(--tinta); background: linear-gradient(90deg, #1d4ed8, #4a82f8 55%, #ffd2a8) no-repeat 0 92% / 100% 2px; }
/* termos: os capítulos em algarismos, enormes; o mouse acende um e diz o nome */
.ad-caps { margin-top: clamp(22px, 4vh, 40px); }
.ad-caps ol { list-style: none; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 clamp(4px, 1.4vw, 26px); }
.ad-caps a { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; font-family: var(--serifa); font-weight: 300; font-size: clamp(36px, min(6.4vw, 8vh), 86px); line-height: 1; letter-spacing: -0.02em; color: var(--tinta); transition: color .3s, transform .35s var(--curva); }
.ad-caps-nome { display: flex; align-items: center; gap: 10px; min-height: 28px; margin-top: 14px; color: var(--cinza); font-size: 15px; }
.ad-caps-nome .ad-rio { width: 16px; }
@media (hover: hover) and (pointer: fine) { .ad-caps ol:hover a:not(:hover) { color: rgba(14,13,11,.22); } .ad-caps a:hover { transform: translateY(-4px); } }
.ad-caps a:focus-visible { color: var(--azul); }
/* cookies: a escolha mora no topo, com o que muda em cada lado */
.ad-escolha { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; margin-top: clamp(24px, 4vh, 40px); }
.ad-escolha > div { display: grid; align-content: space-between; gap: 18px; padding: clamp(18px, 2vw, 26px); border-radius: 8px; background: var(--painel); transition: box-shadow .3s, background-color .3s; }
.ad-escolha > div.ad-feita { background: #fff; box-shadow: 0 0 0 1.5px var(--tinta); }
.ad .ad-escolha h2 { font-family: var(--serifa); font-weight: 300; font-size: clamp(24px, 2.2vw, 32px); letter-spacing: -0.015em; }
.ad .ad-escolha p { margin-top: 8px; max-width: 46ch; color: var(--texto); font-size: 15.5px; line-height: 1.55; }
.ad-escolha .ad-mono { color: #5a5855; }
.ad-escolha-pe { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ad .ad-escolha-estado { min-height: 20px; margin-top: 12px; color: var(--cinza); font-size: 14px; }
@media (max-width: 760px) { .ad-escolha { grid-template-columns: minmax(0, 1fr); } }

/* o documento: o índice preso à esquerda, a coluna de leitura no meio */
.ad-lei { display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 700px) minmax(0, 1fr); gap: clamp(28px, 5vw, 96px); align-items: start; padding-bottom: clamp(90px, 14vh, 160px); }
.ad-indice { position: sticky; top: 84px; max-height: calc(100svh - 104px); overflow: auto; scrollbar-width: none; padding-bottom: 12px; }
.ad-indice::-webkit-scrollbar { display: none; }
.ad-indice-rot { display: flex; justify-content: space-between; align-items: center; padding-bottom: 12px; color: var(--cinza); }
.ad-indice-barra { position: relative; height: 2px; margin-bottom: 6px; border-radius: 2px; background: var(--fio); overflow: hidden; }
.ad-indice-barra i { position: absolute; inset: 0; transform-origin: 0 50%; transform: scaleX(var(--lido, 0)); background: linear-gradient(90deg, #1d4ed8, #4a82f8 45%, #ffd2a8); }
.ad-indice ol { list-style: none; counter-reset: ind; }
.ad-indice li { counter-increment: ind; }
.ad-indice a { position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: baseline; min-height: 40px; padding: 9px 0; border-bottom: 1px solid var(--fio); font-size: 14px; line-height: 1.35; color: var(--cinza); transition: color .25s, padding .35s var(--curva); }
.ad-indice a::before { content: counter(ind, decimal-leading-zero); font-family: var(--mono); font-size: 11px; letter-spacing: .06em; color: var(--cinza); }
.ad-indice a.ad-aqui { color: var(--tinta); }
.ad-indice a .ad-rio { position: absolute; left: -22px; top: 50%; width: 15px; height: auto; margin-top: -6px; opacity: 0; transform: scale(.4); transition: opacity .3s, transform .45s var(--curva); }
.ad-indice a.ad-aqui .ad-rio { opacity: 1; transform: none; }
@media (hover: hover) and (pointer: fine) { .ad-indice a:hover { color: var(--tinta); padding-left: 6px; } }
.ad-indice-curto { display: none; }
.ad-indice--sem-n a { grid-template-columns: minmax(0, 1fr); }
.ad-indice--sem-n a::before { display: none; }

.ad-doc { min-width: 0; }
.ad .ad-doc .ad-lede { font-size: clamp(18px, 1.5vw, 20px); line-height: 1.6; color: var(--tinta); }
.ad .ad-doc .ad-lede + .ad-lede { margin-top: 18px; }
.ad .ad-doc .ad-lede:not(:first-child) { color: var(--texto); font-size: 17px; }
.ad-doc section { padding-top: clamp(44px, 7vh, 72px); }
.ad .ad-doc h2 { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: 14px; scroll-margin-top: 92px; font-family: var(--serifa); font-weight: 300; font-size: clamp(28px, 2.6vw, 38px); line-height: 1.1; letter-spacing: -0.02em; text-wrap: balance; }
.ad .ad-doc h2::before { content: attr(data-n); font-family: var(--mono); font-size: 11px; letter-spacing: .08em; color: var(--cinza); transform: translateY(-.5em); }
.ad .ad-doc h2[data-n=""] { grid-template-columns: minmax(0, 1fr); }
.ad .ad-doc h2[data-n=""]::before { display: none; }
.ad .ad-doc h3 { margin-top: 28px; font-size: 18px; font-weight: 500; letter-spacing: -0.01em; }
.ad .ad-doc p { margin-top: 16px; max-width: 68ch; font-size: 17px; line-height: 1.7; color: var(--texto); }
.ad .ad-doc .ad-lede:first-child { margin-top: 0; }
.ad .ad-doc strong { font-weight: 500; color: var(--tinta); }
.ad .ad-doc a { color: var(--tinta); text-decoration: underline; text-decoration-color: var(--claro); text-underline-offset: 3px; overflow-wrap: anywhere; transition: color .25s, text-decoration-color .25s; }
@media (hover: hover) and (pointer: fine) { .ad .ad-doc a:hover { color: var(--azul); text-decoration-color: var(--azul); } }
.ad-lista-l { list-style: none; counter-reset: it; margin-top: 18px; max-width: 68ch; }
.ad-lista-l > li { position: relative; counter-increment: it; padding: 12px 0 12px 42px; border-top: 1px solid var(--fio); font-size: 17px; line-height: 1.65; color: var(--texto); }
.ad-lista-l > li:last-child { border-bottom: 1px solid var(--fio); }
.ad-lista-l > li::before { content: counter(it); position: absolute; left: 0; top: 14px; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-family: var(--mono); font-size: 11px; color: var(--cinza); box-shadow: inset 0 0 0 1px rgba(14,13,11,.16); }
ul.ad-lista-l > li::before { content: ''; top: 25px; left: 9px; width: 6px; height: 6px; background: var(--claro); box-shadow: none; }
.ad-lista-l--sub { margin-top: 8px; }
.ad-lista-l--sub > li { padding: 8px 0 8px 34px; font-size: 16px; }
.ad-lista-l--sub > li::before { content: counter(it, lower-alpha); top: 9px; width: 22px; height: 22px; box-shadow: none; }
.ad-lista-l--sub > li:last-child { border-bottom: 0; }
.ad-sub { margin-top: 8px; }

@media (max-width: 1100px) {
  .ad-lei { grid-template-columns: minmax(0, 1fr); max-width: 740px; margin-inline: auto; }
  .ad-indice { display: none; }
  .ad-indice-curto { display: block; margin-bottom: 30px; border-top: 1px solid var(--fio); border-bottom: 1px solid var(--fio); }
  .ad-indice-curto > summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; min-height: 52px; color: var(--cinza); transition: color .25s; }
  .ad-indice-curto > summary::-webkit-details-marker { display: none; }
  .ad-indice-curto > summary::after { content: '+'; font-size: 20px; font-weight: 300; transition: transform .3s; }
  .ad-indice-curto[open] > summary::after { transform: rotate(45deg); }
  .ad-indice-curto ol { list-style: none; padding-bottom: 10px; }
  .ad-indice-curto a { display: flex; align-items: center; min-height: 44px; padding: 6px 0; font-size: 15px; color: var(--texto); border-top: 1px solid var(--fio); transition: color .25s; }
  .ad-lei-topo-in { grid-template-columns: minmax(0, 1fr); }
  .ad-lei-meta { justify-items: start; text-align: left; }
}
@media (hover: hover) and (pointer: fine) { .ad-indice-curto > summary:hover, .ad-indice-curto a:hover { color: var(--tinta); } }
@media (max-width: 640px) {
  .ad-trilha a { min-height: 40px; }
  .ad .ad-doc p, .ad-lista-l > li { font-size: 16px; }
  .ad-lista-l > li { padding-left: 36px; }
  .ad-prefs { flex-direction: column; align-items: flex-start; }
}
`

const JS = `
(() => {
  const { $, $$, trava } = AD
  const links = $$('.ad-indice a'), alvos = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))), barra = $('.ad-indice-barra'), doc = $('.ad-doc')
  function ver() {
    let i = 0; alvos.forEach((t, k) => { if (t.getBoundingClientRect().top < innerHeight * .32) i = k })
    links.forEach((a, k) => a.classList.toggle('ad-aqui', k === i))
    const r = doc.getBoundingClientRect(); barra.style.setProperty('--lido', trava((innerHeight * .5 - r.top) / r.height).toFixed(3))
  }
  addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver); ver()
  // o índice curto (celular e tablet) fecha ao escolher
  $$('.ad-indice-curto a').forEach((a) => a.addEventListener('click', () => a.closest('details').open = false))
  // termos: o algarismo apontado diz o nome do capítulo
  const nome = $('[data-caps-nome]'); if (nome) { const padrao = nome.textContent; $$('.ad-caps a').forEach((a) => { const mostra = () => { nome.textContent = a.dataset.nome }; a.addEventListener('pointerenter', mostra); a.addEventListener('focus', mostra); a.addEventListener('pointerleave', () => { nome.textContent = padrao }); a.addEventListener('blur', () => { nome.textContent = padrao }) }) }
  // cookies: a escolha do topo grava o mesmo aceite do aviso do site
  const estado = $('[data-escolha-estado]')
  if (estado) {
    const ler = () => { try { return localStorage.getItem('ad-consent') } catch { return null } }
    const pinta = () => { const v = ler(); $$('[data-lado]').forEach((d) => d.classList.toggle('ad-feita', d.dataset.lado === v)); estado.textContent = v === 'aceito' ? 'Hoje: você aceitou. Dá para mudar quando quiser.' : v === 'recusado' ? 'Hoje: você recusou. Dá para mudar quando quiser.' : 'Você ainda não escolheu.' }
    $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => { try { localStorage.setItem('ad-consent', b.dataset.escolha) } catch {} pinta() }))
    document.addEventListener('ad-consent', pinta); pinta()
  }
})();`

// a abertura de cada documento, tirada do próprio texto
function abrir(abertura, doc) {
  if (abertura === 'frase') {
    // a frase da introdução que diz o que a política faz; repetida em grande (o texto continua inteiro abaixo)
    const p = doc.intro.map((b) => textoPuro(b.text)).find((t) => /coletamos, armazenamos e protegemos/.test(t))
    return `<p class="ad-lei-frase" aria-hidden="true">${esc(p).replace('coletamos, armazenamos e protegemos', '<em>coletamos, armazenamos e protegemos</em>')}</p>`
  }
  if (abertura === 'capitulos') {
    const caps = doc.sections.filter((s) => ROMANO.test(s.title)).map((s) => ({ id: s.id, n: s.title.match(/^[IVXLC]+/)[0], nome: s.title.replace(ROMANO, '') }))
    return `<nav class="ad-caps" aria-label="Capítulos"><ol>${caps.map((c) => `<li><a href="#${c.id}" data-nome="${esc(c.nome)}" aria-label="${c.n}: ${esc(c.nome)}">${c.n}</a></li>`).join('')}</ol><p class="ad-caps-nome" aria-hidden="true"><span class="ad-rio"></span><span data-caps-nome>${caps.length} capítulos, depois das definições e das informações preliminares</span></p></nav>`
  }
  // cookies: os dois lados da escolha, com as palavras do próprio documento
  const sec = doc.sections.find((s) => s.id === 'cookies-terceiros'), ps = sec.blocks.filter((b) => b.kind === 'p').map((b) => textoPuro(b.text))
  const lista = sec.blocks.find((b) => b.kind === 'list'), ferramentas = lista.items.map((i) => textoPuro(i.text).split(':')[0])
  const [aceita] = ps[1].replace(/:$/, '.').split(/(?<=\.) /)
  return `<div class="ad-escolha" aria-label="A sua escolha">
    <div data-lado="recusado"><div><p class="ad-mono">Recusar</p><p>O navegador não recebe as ferramentas de análise e anúncio e não grava os cookies delas.</p></div><div class="ad-escolha-pe"><span class="ad-mono">Só a medição anônima</span><button type="button" class="ad-bt ad-bt--linha" data-escolha="recusado">Recusar</button></div></div>
    <div data-lado="aceito"><div><p class="ad-mono">Aceitar</p><p>${esc(aceita)}</p></div><div class="ad-escolha-pe"><span class="ad-mono">${ferramentas.map(esc).join(' · ')}</span><button type="button" class="ad-bt ad-bt--tinta" data-escolha="aceito">Aceitar</button></div></div>
  </div><p class="ad-escolha-estado" data-escolha-estado aria-live="polite"></p>`
}

export function legal(caminho, atual, { cookies = false, abertura = 'frase' } = {}) {
  const info = pagina(caminho), doc = info.dados.doc
  const temRomano = doc.sections.some((s) => ROMANO.test(s.title))
  const palavras = [...(doc.intro ?? []), ...doc.sections.flatMap((s) => s.blocks)].map(function conta(b) { return b.kind === 'p' ? textoPuro(b.text) : b.kind === 'list' ? b.items.map((i) => textoPuro(i.text) + ' ' + (i.children ?? []).map((c) => textoPuro(c.text)).join(' ')).join(' ') : b.blocks.map(conta).join(' ') }).join(' ').split(/\s+/).length
  const minutos = Math.max(1, Math.round(palavras / 200))
  const itens = doc.sections.map((s) => `<li><a href="#${s.id}"><span class="ad-rio" aria-hidden="true"></span>${esc(s.title)}</a></li>`).join('')
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu(atual)}
<main>
<section class="ad-lei-topo ad-borda" id="topo">
  <div class="ad-lei-topo-in">
    <div>
      <nav class="ad-trilha ad-mono" aria-label="Trilha"><a href="/">Início</a><span aria-hidden="true">/</span><span>${esc(doc.eyebrow)}</span></nav>
      <h1 class="ad-serifa ad-lei-h1${abertura === 'frase' ? '' : ' ad-lei-h1--m'}">${esc(doc.title)}</h1>
    </div>
    <div class="ad-lei-meta">${doc.updated ? `<span>Atualizado em <b>${esc(dataLonga(doc.updated))}</b></span>` : ''}<span>${doc.sections.length} seções · ${minutos} min de leitura</span></div>
  </div>
  ${abrir(abertura, doc)}
</section>
<section class="ad-lei ad-borda" id="documento">
  <aside class="ad-indice${temRomano ? ' ad-indice--sem-n' : ''}" aria-label="Nesta página">
    <p class="ad-indice-rot ad-mono"><span>Nesta página</span><span>${doc.sections.length}</span></p>
    <div class="ad-indice-barra" aria-hidden="true"><i></i></div>
    <ol>${itens}</ol>
  </aside>
  <article class="ad-doc">
    <details class="ad-indice-curto"><summary class="ad-mono">Nesta página · ${doc.sections.length} seções</summary><ol>${doc.sections.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ol></details>
    ${doc.intro?.length ? `<div class="ad-intro">${legalBlocos(doc.intro, true)}</div>` : ''}
    ${doc.sections.map((s, i) => `<section><h2 id="${s.id}" data-n="${temRomano ? '' : String(i + 1).padStart(2, '0')}">${esc(s.title)}</h2>\n${legalBlocos(s.blocks)}</section>`).join('\n')}
  </article>
</section>
</main>
${fecho({ titulo: 'Ficou alguma dúvida? A gente responde', texto: 'Escreva para a equipe. Segunda a sexta, das 9h às 18h.', botao: { rotulo: 'Fale com a Aportou', href: '/institucional/contact' }, curto: true })}
${rodapeScripts(JS)}`
  return { html, info, conta: { h1: 1, h2: doc.sections.length, h3: doc.sections.flatMap((s) => s.blocks).filter((b) => b.kind === 'subsection').length } }
}
