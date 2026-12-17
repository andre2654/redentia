// Como funciona a Aportou: um fio só. Em papel, uma linha de tinta atravessa a tela e cada passo muda
// o que ela é: os quatro atalhos abertos pendurados nela; os bancos descendo em fios até virar uma linha
// só; a linha explodindo nos 2.000 futuros; o leque recolhendo de volta numa semana calma com um aviso
// na quinta. A régua no pé mostra os quatro passos desde a primeira dobra. O céu fica só no fecho.
// Textos e ordem: os quatro passos da página atual (H2 + parágrafo), o H1 e o fecho em <p>.
import { pagina, cabeca, esc, MARCA } from './fonte.mjs'
import { menu, fecho, rodapeScripts } from './comum.mjs'

const CSS = `
/* ——— o fio: uma seção alta com o palco preso; a rolagem anda pelos passos ——— */
.ad-fio { position: relative; height: 520svh; }
.ad-fio-palco { position: sticky; top: 0; height: 100svh; min-height: 560px; display: flex; flex-direction: column; padding: clamp(80px, 11vh, 104px) clamp(16px, 2.4vw, 36px) clamp(14px, 2.4vh, 24px); overflow: hidden; }
.ad .ad-fio-h1 { display: flex; align-items: center; gap: 10px; font-size: clamp(17px, 1.4vw, 21px); font-weight: 400; letter-spacing: -0.005em; color: var(--cinza); }
.ad-fio-h1 .ad-rio { width: 18px; }
.ad-passos { display: grid; margin-top: clamp(12px, 2.2vh, 22px); }
.ad-passo { grid-area: 1 / 1; max-width: 640px; opacity: var(--v, 0); transform: translateY(calc((1 - var(--v, 0)) * 14px)); visibility: hidden; }
.ad-passo.ad-vivo { visibility: visible; }
.ad .ad-passo-n { color: var(--cinza); }
.ad .ad-passo h2 { margin-top: 10px; font-family: var(--serifa); font-weight: 300; font-size: clamp(34px, min(4.6vw, 7.4vh), 72px); line-height: 1.02; letter-spacing: -0.02em; text-wrap: balance; }
.ad .ad-passo > p:not(.ad-passo-n) { margin-top: 14px; max-width: 54ch; font-size: clamp(15px, 1.15vw, 17px); line-height: 1.5; color: var(--texto); text-wrap: pretty; }
.ad-passo-peca { display: none; }

/* a faixa do fio: a tela de desenho e o que fica pendurado nela */
.ad-faixa { position: relative; flex: 1; min-height: 150px; margin-top: 18px; }
.ad-fio-tela { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ad-pendura { position: absolute; left: 0; top: 0; opacity: var(--a, 0); visibility: hidden; will-change: transform; }
.ad-pendura.ad-vivo { visibility: visible; }
a.ad-atalho { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 10px; margin: 0 -10px; border-radius: 6px; font-size: 14.5px; white-space: nowrap; color: var(--tinta); transform: translate(-50%, 0); transition: background-color .25s, color .25s; }
a.ad-atalho i { font-style: normal; color: var(--cinza); transition: transform .35s var(--curva), color .25s; }
a.ad-atalho.ad-atalho--cima { transform: translate(-50%, -100%); }
@media (hover: hover) and (pointer: fine) { a.ad-atalho:hover { background: rgba(14,13,11,.05); } a.ad-atalho:hover i { transform: translateX(3px); color: var(--azul); } .ad-faixa:hover a.ad-atalho:not(:hover) { color: rgba(14,13,11,.5); } }
.ad-banco { transform: translate(-50%, -50%); }
.ad-banco img { display: block; width: 34px; height: 34px; border-radius: 50%; background: #fff; object-fit: cover; filter: grayscale(1); box-shadow: 0 0 0 1px var(--fio), 0 8px 20px -10px rgba(14,13,11,.4); transition: filter .3s, transform .35s var(--curva); }
@media (hover: hover) and (pointer: fine) { .ad-banco:hover img { filter: none; transform: scale(1.12); } }
.ad-dia-l { transform: translate(-50%, 12px); font-size: 13px; color: var(--cinza); white-space: nowrap; }
.ad-dia-l.ad-qui { color: var(--tinta); font-weight: 500; }
.ad-aviso-l { transform: translate(-50%, calc(-100% - 16px)); display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 8px; background: #fff; box-shadow: 0 0 0 1px var(--fio), 0 18px 40px -20px rgba(14,13,11,.35); font-size: 13.5px; white-space: nowrap; }
.ad-aviso-l .ad-rio { width: 14px; }
.ad-dois-mil { right: 0; left: auto !important; text-align: right; }
.ad .ad-dois-mil b { display: block; font-family: var(--serifa); font-weight: 300; font-size: clamp(56px, min(8vw, 12vh), 128px); line-height: .9; letter-spacing: -0.03em; }
.ad-dois-mil span { color: var(--cinza); }
.ad-dois-mil b, .ad-dois-mil span { text-shadow: 0 0 18px var(--papel), 0 0 6px var(--papel); }
.ad-eixo { font-size: 11px; color: var(--cinza); transform: translate(0, 12px); white-space: nowrap; }
.ad-eixo--fim { transform: translate(-100%, 12px); }
.ad-fio-ilus { position: absolute; right: 0; bottom: 0; color: var(--cinza); opacity: var(--a, 0); }

/* a régua dos quatro passos: aparece desde a primeira dobra e leva a cada um */
.ad-regua { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 10px; list-style: none; }
.ad-regua button { position: relative; display: flex; align-items: baseline; gap: 10px; width: 100%; min-height: 48px; padding: 14px 0 6px; text-align: left; color: var(--cinza); transition: color .25s; }
.ad-regua button::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 2px; border-radius: 2px; background: var(--fio); transition: transform .35s var(--curva); }
.ad-regua button::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, #1d4ed8, #4a82f8 55%, #ffd2a8); transform-origin: 0 50%; transform: scaleX(var(--k, 0)); }
.ad-regua button.ad-aqui { color: var(--tinta); }
.ad-regua .ad-mono { flex: none; }
.ad-regua span:last-child { font-size: 14.5px; }
@media (hover: hover) and (pointer: fine) { .ad-regua button:hover { color: var(--tinta); background: linear-gradient(rgba(14,13,11,.035), transparent); } .ad-regua button:hover::before { transform: scaleY(2.5); background: rgba(14,13,11,.25); } }

/* sem o filme (pouco movimento ou tela deitada baixa): os passos em fila, cada um com a sua peça */
.ad-fio.ad-parado { height: auto; }
.ad-parado .ad-fio-palco { position: relative; height: auto; min-height: 0; padding-bottom: clamp(50px, 8vh, 90px); }
.ad-parado .ad-faixa, .ad-parado .ad-regua { display: none; }
.ad-parado .ad-passos { display: block; }
.ad-parado .ad-passo { opacity: 1; transform: none; visibility: visible; max-width: 760px; margin-top: clamp(36px, 6vh, 60px); padding-top: 22px; border-top: 1px solid var(--fio); }
.ad-parado .ad-passo-peca { display: block; margin-top: 18px; }
.ad-peca-fios { list-style: none; max-width: 420px; border-top: 1px solid var(--fio); }
.ad-peca-fios li { display: flex; justify-content: space-between; align-items: center; min-height: 44px; border-bottom: 1px solid var(--fio); font-size: 15px; }
.ad-peca-fios a { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 44px; transition: padding .35s var(--curva); }
@media (hover: hover) and (pointer: fine) { .ad-peca-fios a:hover { padding-left: 6px; } }
.ad-peca-bancos { display: flex; flex-wrap: wrap; gap: 10px; }
.ad-peca-bancos img { width: 34px; height: 34px; border-radius: 50%; background: #fff; filter: grayscale(1); box-shadow: 0 0 0 1px var(--fio); }
.ad .ad-peca-n { font-family: var(--serifa); font-weight: 300; font-size: 72px; line-height: 1; letter-spacing: -0.03em; }

@media (max-width: 860px) {
  .ad-regua { gap: 6px; }
  .ad-regua span:last-child { display: none; }
  .ad-regua button { justify-content: center; }
  .ad .ad-passo > p:not(.ad-passo-n) { font-size: 15px; }
  a.ad-atalho { font-size: 13px; }
}
`

const JS = `
(() => {
  const { $, $$, trava, reduz, fx } = AD
  const fio = $('#fio'), palco = $('.ad-fio-palco', fio), faixa = $('.ad-faixa', fio), tela = $('.ad-fio-tela', fio), g = tela.getContext('2d')
  const passos = $$('.ad-passo', fio), marcas = $$('.ad-regua button', fio), N = passos.length
  const pend = (q) => $$(q, faixa), atalhos = pend('.ad-atalho'), bancos = pend('.ad-banco'), dias = pend('.ad-dia-l'), aviso = $('.ad-aviso-l', faixa), dois = $('.ad-dois-mil', faixa), eixos = pend('.ad-eixo'), ilus = $('.ad-fio-ilus', fio)
  const parado = () => reduz || matchMedia('(max-height: 520px)').matches
  const ini = performance.now()
  let W = 0, H = 0, x0 = 0, x1 = 0, xm = 0, yc = 0, bh = 0, k = 0, caminhos = null, desenhado = ''

  // os 2.000 (aqui 600 traços): passeios com semente fixa, o desenho é sempre o mesmo
  function sortear() {
    let s = 20261212; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.7
    caminhos = []; for (let c = 0; c < 600; c++) { let v = 0; const ys = [0]; for (let j = 1; j <= 40; j++) { v += normal() * Math.sqrt(1 / 40); ys.push(v) } caminhos.push(ys) }
  }
  function medir() {
    const d = Math.min(2, devicePixelRatio || 1); W = faixa.offsetWidth; H = faixa.offsetHeight
    tela.width = Math.max(2, W * d); tela.height = Math.max(2, H * d); g.setTransform(d, 0, 0, d, 0, 0)
    x0 = 0; x1 = W; xm = W * (W < 700 ? .22 : .3); yc = H * .52; bh = Math.min(H * .42, 200)
    const ux = (u) => x0 + (x1 - x0) * u
    atalhos.forEach((a, i) => { const x = ux([.1, .36, .62, .88][i]), m = a.offsetWidth / 2; a.dataset.x = x; a.style.left = trava(x, m, W - m) + 'px'; a.style.top = (i % 2 ? yc - 10 : yc + 10) + 'px' })
    bancos.forEach((b, i) => { b.dataset.x = ux(.06 + i * (.86 / (bancos.length - 1))); b.dataset.y = Math.max(20, yc - bh * 1.15 + (i % 2) * 14); b.style.left = b.dataset.x + 'px'; b.style.top = b.dataset.y + 'px' })
    dias.forEach((e, i) => { e.style.left = (xm + (x1 - xm) * (.12 + i * .2)) + 'px'; e.style.top = yc + 'px' })
    aviso.style.left = (xm + (x1 - xm) * .72) + 'px'; aviso.style.top = yc + 'px'
    dois.style.top = Math.max(0, yc - bh - 10) + 'px'
    eixos[0].style.left = xm + 'px'; eixos[0].style.top = (yc + bh * .55) + 'px'; eixos[1].style.left = x1 + 'px'; eixos[1].style.top = (yc + bh * .55) + 'px'
    desenhado = ''; pintar(true)
  }
  const ponto = (b) => [+b.dataset.x, +b.dataset.y + 17]
  function pintar(forca) {
    const t = (performance.now() - ini) / 1000, linha = reduz ? 1 : 1 - Math.pow(1 - trava(t / 1.1), 3)
    const a0 = 1 - fx(k, .75, 1.05), a1 = fx(k, .8, 1.1) * (1 - fx(k, 1.85, 2.1)), a2 = fx(k, 1.85, 2.15) * (1 - fx(k, 2.95, 3.25)), a3 = fx(k, 2.9, 3.2)
    const pulso = a3 > .5 && !reduz
    const chave = [W, H, linha.toFixed(3), k.toFixed(4)].join('|')
    if (!forca && !pulso && chave === desenhado) return; desenhado = chave
    g.clearRect(0, 0, W, H)
    // a linha de tinta
    g.lineCap = 'round'; g.strokeStyle = 'rgba(14,13,11,.7)'; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(x0, yc); g.lineTo(x0 + (x1 - x0) * linha, yc); g.stroke()
    // 1. os atalhos: um traço curto em cada um
    if (a0 > .01) { g.strokeStyle = 'rgba(14,13,11,' + (.6 * a0) + ')'; atalhos.forEach((a, i) => { const x = +a.dataset.x; g.beginPath(); g.moveTo(x, yc); g.lineTo(x, yc + (i % 2 ? -8 : 8)); g.stroke(); g.fillStyle = 'rgba(14,13,11,' + a0 + ')'; g.beginPath(); g.arc(x, yc, 3, 0, 7); g.fill() }) }
    // 2. os bancos: um fio de cada um desce até a linha
    if (a1 > .01) bancos.forEach((b, i) => {
      const [bx, by] = ponto(b), e = fx(k, 1 + i * .08, 1.45 + i * .08), cx = (bx + xm) / 2
      g.strokeStyle = 'rgba(14,13,11,' + (.45 * a1) + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by)
      for (let j = 1; j <= 30 * e; j++) { const u = j / 30, x = (1 - u) * (1 - u) * bx + 2 * u * (1 - u) * cx + u * u * xm, y = (1 - u) * (1 - u) * by + 2 * u * (1 - u) * (yc + (by - yc) * .05) + u * u * yc; g.lineTo(x, y) }
      g.stroke(); if (e >= 1) { g.fillStyle = 'rgba(37,99,235,' + a1 + ')'; g.beginPath(); g.arc(xm, yc, 4, 0, 7); g.fill() }
    })
    // 3. os 2.000 futuros: o leque sai do ponto e, no passo 4, recolhe de volta para a linha
    const abre = fx(k, 2, 2.6), junta = 1 - fx(k, 2.95, 3.4)
    if (abre > .01 && junta > .01 && a2 + a3 > .01) {
      if (!caminhos) sortear(); const ate = Math.max(1, Math.round(abre * 40)), alfa = Math.min(1, a2 + .4 * a3)
      g.lineWidth = 1
      caminhos.forEach((ys, c) => { g.strokeStyle = c % 3 === 0 ? 'rgba(232,140,80,' + (.07 * alfa) + ')' : 'rgba(37,99,235,' + (.06 * alfa) + ')'; g.beginPath(); g.moveTo(xm, yc)
        for (let j = 1; j <= ate; j++) { const u = j / 40; g.lineTo(xm + (x1 - xm) * u, yc - (ys[j] * .3 + u * .2) * bh * junta) } g.stroke() })
      g.fillStyle = 'rgba(37,99,235,' + alfa + ')'; g.beginPath(); g.arc(xm, yc, 4, 0, 7); g.fill()
    }
    // 4. a semana: um tique por dia; na quinta, a luz que avisa
    if (a3 > .01) {
      g.strokeStyle = 'rgba(14,13,11,' + (.5 * a3) + ')'; g.lineWidth = 1.5
      dias.forEach((e) => { const x = parseFloat(e.style.left); g.beginPath(); g.moveTo(x, yc - 5); g.lineTo(x, yc + 5); g.stroke() })
      const qx = parseFloat(aviso.style.left), r = pulso ? (t % 1.8) / 1.8 : .4
      const luz = g.createLinearGradient(qx - 90, 0, qx + 30, 0); luz.addColorStop(0, 'rgba(29,78,216,0)'); luz.addColorStop(.6, 'rgba(74,130,248,' + a3 + ')'); luz.addColorStop(1, 'rgba(255,190,140,' + a3 + ')')
      g.strokeStyle = luz; g.lineWidth = 3; g.beginPath(); g.moveTo(qx - 90, yc); g.lineTo(qx, yc); g.stroke()
      g.fillStyle = 'rgba(37,99,235,' + a3 + ')'; g.beginPath(); g.arc(qx, yc, 5, 0, 7); g.fill()
      g.strokeStyle = 'rgba(37,99,235,' + (a3 * (1 - r) * .6) + ')'; g.lineWidth = 1.5; g.beginPath(); g.arc(qx, yc, 5 + r * 26, 0, 7); g.stroke()
    }
    const mostra = (els, a) => els.forEach((e) => { e.style.setProperty('--a', a.toFixed(3)); e.classList.toggle('ad-vivo', a > .02) })
    mostra(atalhos, a0); mostra(bancos, a1); mostra([dois, ...eixos], a2); mostra([...dias, aviso], a3)
    ilus.style.setProperty('--a', Math.max(a1, a2, a3).toFixed(3))
  }

  // cada passo ocupa uma fatia do percurso
  const PARTE = 1 / N
  function quem(p, i) { const a = i * PARTE; return i === 0 ? 1 - fx(p, a + PARTE * .78, a + PARTE) : i === N - 1 ? fx(p, a - PARTE * .18, a + PARTE * .02) : fx(p, a - PARTE * .18, a + PARTE * .02) * (1 - fx(p, a + PARTE * .78, a + PARTE)) }
  function rolar() {
    if (fio.classList.toggle('ad-parado', parado())) { passos.forEach((e) => e.classList.add('ad-vivo')); return }
    const r = fio.getBoundingClientRect(), p = trava(-r.top / Math.max(1, r.height - innerHeight))
    k = trava(p * N * 1.06, 0, N)
    passos.forEach((e, i) => { const v = quem(p, i); e.style.setProperty('--v', v.toFixed(3)); e.classList.toggle('ad-vivo', v > .02) })
    marcas.forEach((m, i) => { m.style.setProperty('--k', trava((p - i * PARTE) / PARTE).toFixed(3)); m.classList.toggle('ad-aqui', quem(p, i) > .5) })
    pintar()
  }
  addEventListener('scroll', rolar, { passive: true })
  AD.aoMedir(() => { if (!parado()) medir(); rolar() })
  AD.quadro(() => { if (!fio.classList.contains('ad-parado')) pintar() })
  marcas.forEach((m, i) => m.addEventListener('click', () => scrollTo({ top: Math.round(fio.getBoundingClientRect().top + scrollY + (fio.offsetHeight - innerHeight) * (i * PARTE + PARTE * .4)), behavior: reduz ? 'auto' : 'smooth' })))
  medir(); rolar()
})();`

export function how() {
  const info = pagina('app/pages/institucional/how-works.vue'), { steps } = info.dados
  const src = info.template
  const fraseP = src.includes('<p class="nu-secao__titulo hwf__frase">{{ MARCA.frase }}</p>') ? MARCA.frase : null
  const botao = src.match(/<NuBotaoSeta to="([^"]+)"[^>]*>([^<]+)<\/NuBotaoSeta>/)
  const h1 = src.match(/<LegalHero eyebrow="([^"]+)" title="([^"]+)"/)
  const BANCOS = [['nubank', 'Nubank'], ['itau', 'Itaú'], ['xp', 'XP'], ['inter', 'Inter'], ['btg', 'BTG'], ['rico', 'Rico']]
  const ATALHOS = [['O mercado do dia', '/'], ['Calculadoras', '/calculadoras'], ['Rankings', '/rankings'], ['Guias', '/guias']]
  const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex']
  // a peça de cada passo quando não há filme (pouco movimento, tela deitada baixa)
  const PECAS = [
    `<ul class="ad-peca-fios">${ATALHOS.map(([r, h]) => `<li><a href="${h}"><span>${r}</span><span aria-hidden="true">→</span></a></li>`).join('')}</ul>`,
    `<div class="ad-peca-bancos">${BANCOS.map(([s, n]) => `<img src="../_base/logos/${s}.svg" alt="${n}">`).join('')}</div>`,
    `<p class="ad-peca-n">2.000</p><p class="ad-mono" style="color:var(--cinza)">futuros · cinco anos · ilustração</p>`,
    `<ul class="ad-peca-fios">${DIAS.map((d, i) => `<li><span>${d}</span><span>${i === 3 ? '1 aviso' : 'tudo normal'}</span></li>`).join('')}</ul>`,
  ]
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu('/institucional/how-works')}
<main>
<section class="ad-fio" id="fio">
  <div class="ad-fio-palco">
    <h1 class="ad-serifa ad-fio-h1"><span class="ad-rio" aria-hidden="true"></span>${esc(h1[2])}</h1>
    <div class="ad-passos">
      ${steps.map((s, k) => `<div class="ad-passo${k === 0 ? ' ad-vivo' : ''}"${k === 0 ? ' style="--v:1"' : ''}><p class="ad-mono ad-passo-n">${String(k + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}</p><h2>${esc(s.title)}</h2><p>${esc(s.description)}</p><div class="ad-passo-peca">${PECAS[k]}</div></div>`).join('\n      ')}
    </div>
    <div class="ad-faixa">
      <canvas class="ad-fio-tela" aria-hidden="true"></canvas>
      ${ATALHOS.map(([r, h], i) => `<a class="ad-pendura ad-atalho${i % 2 ? ' ad-atalho--cima' : ''} ad-vivo" style="--a:1" href="${h}">${r} <i aria-hidden="true">→</i></a>`).join('')}
      ${BANCOS.map(([s, n]) => `<span class="ad-pendura ad-banco" aria-hidden="true"><img src="../_base/logos/${s}.svg" alt="" title="${n}"></span>`).join('')}
      <div class="ad-pendura ad-dois-mil" aria-hidden="true"><b>2.000</b><span class="ad-mono">futuros, em dinheiro de hoje</span></div>
      <span class="ad-pendura ad-eixo ad-mono" aria-hidden="true">Hoje</span><span class="ad-pendura ad-eixo ad-eixo--fim ad-mono" aria-hidden="true">Daqui a 5 anos</span>
      ${DIAS.map((d, i) => `<span class="ad-pendura ad-dia-l${i === 3 ? ' ad-qui' : ''}" aria-hidden="true">${d}</span>`).join('')}
      <span class="ad-pendura ad-aviso-l" aria-hidden="true"><span class="ad-rio"></span>Quinta, 9h12 · 1 aviso</span>
      <span class="ad-fio-ilus ad-mono" aria-hidden="true">Ilustração</span>
    </div>
    <ol class="ad-regua" aria-label="Passos">${steps.map((s, k) => `<li><button type="button" aria-label="Passo ${k + 1}: ${esc(s.title)}"${k === 0 ? ' class="ad-aqui"' : ''}><span class="ad-mono">${String(k + 1).padStart(2, '0')}</span><span>${esc(s.title)}</span></button></li>`).join('')}</ol>
  </div>
</section>
</main>
${fecho({ titulo: esc(fraseP), botao: { rotulo: botao[2].trim(), href: botao[1].replace(/&/g, '&amp;') } })}
${rodapeScripts(JS)}`
  return { html, info, conta: { h1: 1, h2: steps.length, h3: 0 } }
}
