// /assinar, a abertura: fios em papel. Cada banco solta um feixe de fios finos de tinta que desce até a
// bandeirinha, onde os feixes se juntam (a carteira). Luzes correm do banco para a bandeira; passar o
// mouse num banco acende o feixe dele e recua os outros. É ilustração: os fios não medem saldo nenhum.
(() => {
  const { $, $$, reduz } = window.Aportou;
  const NS = 'http://www.w3.org/2000/svg';
  const caixa = $('#as-fios'), svg = $('#as-fios-svg'), no = $('#as-no'), dica = $('.as-fios-dica'), fontes = $$('.as-fonte', caixa);
  if (!caixa) return;
  const POR_BANCO = 6;
  let fios = [], cabo = null, primeira = true, mirado = null, luzes = [], vivo = true, medida = '';

  const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };

  function montar() {
    const C = caixa.getBoundingClientRect(); if (!C.width) return;
    const deitado = getComputedStyle($('.as-fontes', caixa)).flexDirection === 'row'; // no celular, os bancos ficam em fila em cima
    const W = C.width, H = C.height, esta = `${W}x${H}x${deitado}`;
    if (esta === medida) return; medida = esta;
    // onde os feixes se juntam
    const nx = deitado ? W / 2 : W * .12, ny = deitado ? H * .8 : H / 2;
    no.style.left = nx + 'px'; no.style.top = ny + 'px'; no.style.marginLeft = -no.offsetWidth / 2 + 'px'; no.style.marginTop = -no.offsetHeight / 2 + 'px';
    if (dica) { dica.style.left = nx + 'px'; dica.style.top = (deitado ? ny + no.offsetHeight * .5 + 14 : ny + no.offsetHeight / 2 + 18) + 'px'; }
    const meiaNo = (no.offsetWidth || 70) / 2;
    svg.innerHTML = ''; luzes.forEach((l) => l.g.remove()); luzes = [];
    const defs = el('defs', {}), gr = el('linearGradient', deitado ? { id: 'as-degrade', gradientUnits: 'userSpaceOnUse', x1: 0, y1: H, x2: 0, y2: 0 } : { id: 'as-degrade', gradientUnits: 'userSpaceOnUse', x1: nx, y1: 0, x2: W, y2: 0 });
    [['0', '#2563eb'], ['.45', '#6fa0ff'], ['.75', '#f6c9a2'], ['1', '#ff9f7a']].forEach(([o, c]) => gr.appendChild(el('stop', { offset: o, 'stop-color': c })));
    defs.appendChild(gr); svg.appendChild(defs);
    fios = [];
    fontes.forEach((bt) => {
      const r = $('img', bt).getBoundingClientRect(), b = bt.dataset.b;
      // a ponta do feixe: à esquerda do logo (computador) ou embaixo do nome (celular)
      const x0 = deitado ? r.left + r.width / 2 - C.left : bt.getBoundingClientRect().left - C.left - 6;
      const y0 = deitado ? bt.getBoundingClientRect().bottom - C.top + 6 : r.top + r.height / 2 - C.top;
      for (let k = 0; k < POR_BANCO; k++) {
        const o = (k - (POR_BANCO - 1) / 2) * (deitado ? 3.2 : 4.2);
        let d;
        if (deitado) { const ex = nx + o * .5, ey = ny - meiaNo * .55, m = (ey - y0) * .5; d = `M${x0 + o} ${y0} C${x0 + o} ${y0 + m} ${ex + o * 2} ${ey - m} ${ex} ${ey}`; }
        else { const ex = nx + meiaNo * .7, ey = ny + o * .6, m = (x0 - ex) * .48; d = `M${x0} ${y0 + o} C${x0 - m} ${y0 + o} ${ex + m} ${ey + o * 2.4} ${ex} ${ey}`; }
        const p = el('path', { d, 'data-b': b }); svg.appendChild(p);
        fios.push({ p, b, len: p.getTotalLength() });
      }
    });
        cabo = null;
    if (primeira && !reduz) { // os fios se desenham na primeira vez, um feixe depois do outro
      fios.map((f) => f.p).forEach((p, i) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.transition = 'none';
        requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transition = `stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1) ${400 + (i % POR_BANCO) * 40 + Math.floor(i / POR_BANCO) * 110}ms, stroke .35s, opacity .35s`; p.style.strokeDashoffset = 0; })); });
      setTimeout(() => fios.map((f) => f.p).forEach((p) => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.style.transition = ''; }), 3600);
    }
    primeira = false;
    marcar();
  }

  function marcar() { caixa.classList.toggle('as-mirando', !!mirado); fios.forEach((f) => f.p.classList.toggle('as-sob', f.b === mirado)); fontes.forEach((x) => x.classList.toggle('as-sob', x.dataset.b === mirado)); }
  caixa.addEventListener('pointerover', (e) => { const b = e.target.closest('.as-fonte'); const novo = b ? b.dataset.b : null; if (novo !== mirado) { mirado = novo; marcar(); } });
  caixa.addEventListener('pointerleave', () => { mirado = null; marcar(); });
  fontes.forEach((b) => { b.addEventListener('focus', () => { mirado = b.dataset.b; marcar(); }); b.addEventListener('blur', () => { mirado = null; marcar(); }); });

  // as luzes: pontinhos que correm do banco até a bandeira; ao chegar, a bandeira bate
  function luz(caminho, cor, dura, noCabo) {
    const g = el('g', {}); g.appendChild(el('circle', { r: 9, fill: cor, opacity: .2 })); g.appendChild(el('circle', { r: 3.2, fill: cor }));
    svg.appendChild(g); luzes.push({ g, caminho, L: caminho.getTotalLength(), ini: performance.now(), dura, noCabo });
  }
  let proxima = 0;
  function andar() {
    if (reduz || !vivo || !fios.length || document.hidden) return;
    const agora = performance.now();
    if (agora > proxima && luzes.length < 8 && agora > 1800) {
      const lista = mirado ? fios.filter((f) => f.b === mirado) : fios;
      const f = lista[Math.floor(Math.random() * lista.length)];
      luz(f.p, Math.random() < .5 ? '#2563eb' : '#ff9f7a', 2200 + Math.random() * 900);
      proxima = agora + (mirado ? 180 : 420) + Math.random() * 300;
    }
    luzes = luzes.filter((l) => {
      const t = Math.min(1, (agora - l.ini) / l.dura), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = l.caminho.getPointAtLength(e * l.L); l.g.setAttribute('transform', `translate(${pt.x} ${pt.y})`); l.g.style.opacity = Math.min(1, t * 6, (1 - t) * 6);
      if (t >= 1) { l.g.remove(); if (!l.noCabo) { no.classList.remove('as-bate'); void no.offsetWidth; no.classList.add('as-bate'); } return false; }
      return true;
    });
  }
  window.Aportou.aCada(andar);
  new IntersectionObserver((es) => { vivo = es[0].isIntersecting; }).observe(caixa);
  new ResizeObserver(() => montar()).observe(caixa);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(montar);
  montar();
})();
