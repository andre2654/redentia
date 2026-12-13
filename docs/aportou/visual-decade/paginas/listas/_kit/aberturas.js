// As aberturas da família de listas (12/12). O céu saiu do topo: cada página abre com uma cena tirada
// do próprio assunto. Todas falam a mesma língua da serra antiga (trocar(itens, linha), medir()), para a
// pílula de cada página continuar trocando a cena, o número e a lista juntos.
(() => {
  const { $, $$, trava, reduz, suave } = AD;
  const TINTA = '14,13,11', AZUL = '37,99,235', SOL = '255,210,168';
  const CENAS = {};
  const fmt = (n, c = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });

  // ——— a base de toda cena: a tela, a medida, o relógio, a etiqueta do mouse ———
  function base(wrap, o = {}) {
    const tela = document.createElement('canvas'); tela.setAttribute('aria-hidden', 'true'); wrap.prepend(tela);
    const etq = document.createElement('div'); etq.className = 'ab-etq'; etq.setAttribute('aria-hidden', 'true'); etq.innerHTML = '<span></span>'; wrap.append(etq);
    const palco = wrap.closest('.ad-pt-palco');
    const B = { wrap, tela, g: tela.getContext('2d'), palco, W: 0, H: 0, p: 1, t0: 0, t: 0, foco: null, vivo: false, ambiente: !!o.ambiente, desenhar() {}, achar: null, clicar: null };
    B.medir = () => { const d = Math.min(2, devicePixelRatio || 1); B.W = wrap.offsetWidth; B.H = wrap.offsetHeight; if (!B.W || !B.H) return; tela.width = B.W * d; tela.height = B.H * d; B.g.setTransform(d, 0, 0, d, 0, 0); B.desenhar(); };
    // a área livre: o que sobra da cena sem o texto do topo, a pílula e a legenda
    B.livre = (folga = 22) => {
      const r = wrap.getBoundingClientRect(); let y0 = 0, y1 = B.H;
      for (const el of [$('.ad-pt-texto', palco), $('.ad-pt-vidro', palco)]) {
        if (!el || wrap.contains(el)) continue; const q = el.getBoundingClientRect();
        if (q.right < r.left || q.left > r.right || q.bottom < r.top || q.top > r.bottom || !q.height) continue;
        if (q.top + q.height / 2 - r.top < B.H / 2) y0 = Math.max(y0, q.bottom - r.top + folga); else y1 = Math.min(y1, q.top - r.top - folga);
      }
      const leg = $('.ab-leg', wrap); if (leg && leg.offsetParent) y1 = Math.min(y1, leg.offsetTop - 12);
      return { x0: 0, y0, x1: B.W, y1, w: B.W, h: Math.max(0, y1 - y0) };
    };
    B.anima = (dur = 1100) => {
      B.p = reduz ? 1 : 0; B.t0 = performance.now();
      const passo = () => { B.p = trava((performance.now() - B.t0) / dur); if (!B.vivo || !B.ambiente) B.desenhar(); if (B.p < 1) (document.hidden ? setTimeout(passo, 60) : requestAnimationFrame(passo)); };
      passo();
    };
    B.mostrar = (x, y, html) => {
      etq.style.setProperty('--x', x + 'px'); etq.style.setProperty('--y', y + 'px');
      etq.style.setProperty('--tx', x < 110 ? '-14px' : x > B.W - 110 ? 'calc(-100% + 14px)' : '-50%');
      $('span', etq).innerHTML = html; etq.classList.add('ab-on');
    };
    B.esconder = () => { etq.classList.remove('ab-on'); if (B.foco !== null) { B.foco = null; B.desenhar(); } };
    const ponto = (e) => { const r = wrap.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const mover = (e) => { if (!B.achar) return; const [x, y] = ponto(e), h = B.achar(x, y); wrap.style.cursor = h && B.clicar ? 'pointer' : ''; if (!h) { B.esconder(); return; } const mudou = B.foco !== h.k; B.foco = h.k; B.mostrar(h.x, h.y, h.html); if (mudou) { B.desenhar(); B.aoFocar && B.aoFocar(h); } };
    wrap.addEventListener('pointermove', mover); wrap.addEventListener('pointerdown', mover);
    wrap.addEventListener('pointerleave', () => { B.esconder(); B.aoSair && B.aoSair(); });
    wrap.addEventListener('click', (e) => { if (!B.clicar || !B.achar) return; const [x, y] = ponto(e), h = B.achar(x, y); if (h) B.clicar(h); });
    // o relógio do que se mexe sempre (só enquanto a cena está na tela)
    const laco = () => { if (!B.vivo || reduz) return; B.t = performance.now() / 1000; B.desenhar(); if (document.hidden) setTimeout(laco, 120); else requestAnimationFrame(laco); };
    new IntersectionObserver((es) => { const antes = B.vivo; B.vivo = es[0].isIntersecting; if (B.vivo && !antes && B.ambiente) laco(); }).observe(wrap);
    new ResizeObserver(() => { if (wrap.offsetWidth !== B.W || wrap.offsetHeight !== B.H) B.medir(); }).observe(wrap);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => B.medir());
    B.t = performance.now() / 1000;
    return B;
  }
  const perto = (lista, x, y, raio = Infinity) => { let m = null, d = raio; for (const p of lista) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; m = p; } } return m; };
  const nome = (rot) => rot.replace(/^\d+º · /, '');
  const rotulo = (it) => `${nome(it.rot)}<b>${it.val}</b>`;
  // o 1º no meio, os outros saindo para os dois lados (a mesma ordem da serra de antes)
  const doMeio = (k, n, larg, meio) => { if (k === 0) return meio; const passo = larg / Math.max(1, n - (n % 2 ? 1 : 0)); return meio + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * passo; };

  // ═══ 1. A régua de 0 a 100 (rankings): papel e número, com a nota de cada uma das 50 num cartão ═══
  CENAS.regua = (wrap, o) => {
    const B = base(wrap); let itens = [], pts = [];
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(0), m = Math.max(22, W * .07), x0 = m, x1 = W - m, X = (v) => x0 + v / 100 * (x1 - x0), y = L.y0 + (L.y1 - L.y0) * .8;
      const cols = {}; pts = [];
      const r = Math.max(3.2, Math.min(6, (x1 - x0) / 120)), passo = r * 2 + 1.6;
      itens.forEach((it, k) => { const c = Math.round((X(it.n) - x0) / passo); const j = (cols[c] = (cols[c] || 0) + 1) - 1; pts.push({ x: x0 + c * passo, yf: y - 8 - r - j * passo, it, k }); });
      // a faixa vazia: de 51 a 100, ninguém
      const top = itens.length ? Math.max(...itens.map((i) => i.n)) : 100;
      if (top < 95) { const a = X(top + 1), b = X(100); g.fillStyle = `rgba(${TINTA},.035)`; g.fillRect(a, L.y0 + 6, b - a, y - L.y0 - 6);
        g.fillStyle = `rgba(${TINTA},.5)`; g.font = '400 13px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText(`de ${Math.ceil(top + 1)} a 100, nenhuma`, (a + b) / 2, L.y0 + (y - L.y0) * .46); }
      // a régua
      g.strokeStyle = `rgba(${TINTA},.55)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.font = '400 12px Figtree, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(14,13,11,.62)';
      for (let v = 0; v <= 100; v += 10) { const xx = X(v), alto = v % 50 === 0; g.strokeStyle = `rgba(${TINTA},${alto ? .55 : .25})`; g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + (alto ? 9 : 5)); g.stroke(); if (v % 25 === 0 || v === 50) g.fillText(String(v), xx, y + 26); }
      const pr = suave(B.p);
      for (const p of pts) {
        const atraso = trava(pr * 1.6 - p.k / itens.length * .6), yy = L.y0 + (p.yf - L.y0) * suave(atraso); p.y = yy;
        if (atraso <= 0) continue;
        const foco = B.foco === p.k, recua = B.foco !== null && !foco;
        g.globalAlpha = recua ? .28 : 1;
        if (p.k === 0) { g.fillStyle = `rgba(${AZUL},.16)`; g.beginPath(); g.arc(p.x, yy, r * 2.4, 0, 6.3); g.fill(); }
        g.fillStyle = p.k === 0 || foco ? `rgb(${AZUL})` : `rgb(${TINTA})`; g.beginPath(); g.arc(p.x, yy, foco ? r + 1.5 : r, 0, 6.3); g.fill();
        g.globalAlpha = 1;
      }
      const l = pts[0]; if (l && pr > .6) { g.globalAlpha = trava((pr - .6) * 3); g.strokeStyle = `rgba(${AZUL},.6)`; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(l.x, l.y - r * 2.6); g.lineTo(l.x, L.y0 + 30); g.stroke(); g.setLineDash([]);
        g.fillStyle = `rgb(${TINTA})`; g.font = '500 14px Figtree, sans-serif'; g.textAlign = l.x > W * .7 ? 'right' : 'center'; g.fillText(`${nome(l.it.rot)} · ${l.it.val}`, l.x, L.y0 + 22); g.globalAlpha = 1; }
    };
    B.achar = (x, y) => { const p = perto(pts, x, y, 16); return p && { k: p.k, x: p.x, y: p.y - 8, html: rotulo(p.it) }; };
    const api = { medir: B.medir, trocar(i) { itens = i; B.medir(); B.anima(1300); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 2. Gotas de luz (maiores DY): cada ativo é uma luz que cai na água, do tamanho do DY ═══
  CENAS.gotas = (wrap, o) => {
    const B = base(wrap, { ambiente: true }); let itens = [], linha = null, pts = [], queda = { k: -1, t0: 0 };
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(), n = itens.length, larg = W * (W < 700 ? .92 : .84), filas = W < 560 ? 5 : W < 900 ? 3 : 1, porFila = Math.ceil(n / filas), passo = larg / Math.max(1, porFila - 1);
      const max = Math.max(...itens.map((i) => i.n), 1), rMax = Math.max(4, Math.min(passo * .48, L.h * .12, 22)), rMin = Math.max(1.6, rMax * .28), vao = rMax * 2 + 10, agua = L.y1 - Math.min(64, L.h * .24) - (filas - 1) * vao;
      // a água: um fio de horizonte e um brilho que desce
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, agua, W, 1);
      pts = []; const pr = B.p, t = B.t;
      // de tempos em tempos, uma gota cai de novo (a página continua viva sem chamar atenção)
      if (!reduz && pr >= 1 && t - queda.t0 > 2.6) { queda = { k: Math.floor(Math.random() * n), t0: t }; }
      itens.forEach((it, k) => {
        const fila = Math.floor(k / porFila), x = doMeio(k % porFila, Math.min(porFila, n - fila * porFila), larg, W / 2), r = rMin + Math.sqrt(Math.max(0, it.n) / max) * (rMax - rMin), quente = linha && it.n > linha.n, cor = quente ? SOL : '190,212,255';
        let cai = trava(pr * 2.2 - (k / n) * 1.2); if (queda.k === k && pr >= 1) cai = trava((t - queda.t0) / .9);
        const yAlvo = fila ? agua + fila * vao - r : agua - r - 1, y = L.y0 + 6 + (yAlvo - L.y0 - 6) * cai * cai;
        pts.push({ x, y: yAlvo, r, it, k });
        if (cai <= 0) return;
        const foco = B.foco === k, recua = B.foco !== null && !foco, a = recua ? .3 : 1;
        if (cai < 1) { const rs = g.createLinearGradient(0, y - r * 6, 0, y); rs.addColorStop(0, `rgba(${cor},0)`); rs.addColorStop(1, `rgba(${cor},${.5 * a})`); g.fillStyle = rs; g.fillRect(x - .75, y - r * 6, 1.5, r * 6); }
        else { // o reflexo e a onda na água
          if (fila) { const h2 = g.createRadialGradient(x, yAlvo, 0, x, yAlvo, r * 2.4); h2.addColorStop(0, `rgba(${cor},${.18 * a})`); h2.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = h2; g.beginPath(); g.arc(x, yAlvo, r * 2.4, 0, 6.3); g.fill(); } else { const ref = g.createLinearGradient(0, agua, 0, agua + r * 3.2); ref.addColorStop(0, `rgba(${cor},${.38 * a})`); ref.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = ref; g.fillRect(x - r * .6 + Math.sin(t * 2 + k) * r * .1, agua + 2, r * 1.2, r * 3.2);
          const onda = (t * .4 + k * .137) % 1; g.strokeStyle = `rgba(${cor},${(1 - onda) * .25 * a})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, agua + 1, r * (1 + onda * 1.4), r * (.16 + onda * .3), 0, 0, 6.3); g.stroke(); } }
        const halo = g.createRadialGradient(x, y, r * .5, x, y, r * 2); halo.addColorStop(0, `rgba(${cor},${.32 * a})`); halo.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 2, 0, 6.3); g.fill();
        const corpo = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); corpo.addColorStop(0, `rgba(255,255,255,${a})`); corpo.addColorStop(1, `rgba(${cor},${.85 * a})`);
        g.fillStyle = corpo; g.beginPath(); g.arc(x, y, foco ? r * 1.15 : r, 0, 6.3); g.fill();
      });
      const l = pts[0]; if (l && pr > .7) { g.globalAlpha = trava((pr - .7) * 3.3) * (B.foco !== null && B.foco !== 0 ? .3 : 1); g.fillStyle = '#fff'; g.font = '500 14px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText(`${nome(l.it.rot)} · ${l.it.val}`, l.x, l.y - l.r - 14); g.globalAlpha = 1; }
    };
    B.achar = (x, y) => { let m = null, d = Infinity; for (const p of pts) { const q = Math.abs(p.x - x); if (q < d) { d = q; m = p; } } return m && d < Math.max(10, m.r + 4) && Math.abs(m.y - y) < m.r + 70 ? { k: m.k, x: m.x, y: m.y - m.r - 8, html: rotulo(m.it) } : null; };
    const api = { medir: B.medir, trocar(i, l) { itens = i; linha = l || null; B.esconder(); B.medir(); B.anima(1700); } };
    api.trocar(o.itens, o.linha); return api;
  };

  // ═══ 3. Fios (ações baratas): cada ação é um fio que sobe do preço de hoje até o preço justo ═══
  CENAS.fios = (wrap, o) => {
    const B = base(wrap, { ambiente: true }); let itens = [], pts = [];
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(26), n = itens.length, x0 = W * (W < 700 ? .05 : .08), x1 = W - x0, pe = L.y1 - 22, alto = pe - L.y0 - 40;
      const f = (v) => Math.log10(1 + Math.max(0, v) / 100), max = Math.max(...itens.map((i) => f(i.n)), .01);
      // o chão: o preço de hoje de todas
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 - 10, pe); g.lineTo(x1 + 10, pe); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '400 11px "JetBrains Mono", monospace'; g.textAlign = 'left'; g.fillText('PREÇO DE HOJE', x0 - 10, pe + 17);
      pts = []; const pr = B.p, t = B.t;
      itens.forEach((it, k) => {
        const x = n > 1 ? x0 + k / (n - 1) * (x1 - x0) : W / 2, cresce = suave(trava(pr * 1.8 - k / n * .8)), h = f(it.n) / max * alto * cresce, y = pe - h;
        pts.push({ x, y: pe - f(it.n) / max * alto, it, k });
        const foco = B.foco === k, recua = B.foco !== null && !foco, a = recua ? .3 : 1;
        const gr = g.createLinearGradient(0, y, 0, pe); gr.addColorStop(0, `rgba(255,255,255,${(k === 0 || foco ? .95 : .6) * a})`); gr.addColorStop(1, `rgba(255,255,255,${.06 * a})`);
        g.strokeStyle = gr; g.lineWidth = k === 0 || foco ? 1.6 : 1; g.beginPath(); g.moveTo(x, pe); g.lineTo(x, y); g.stroke();
        g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, k === 0 || foco ? 3.4 : 2, 0, 6.3); g.fill();
        // o pulso de luz que sobe pelo fio
        if (cresce >= 1 && !reduz) { const fase = (t * .32 + k * .061) % 1, py = pe - h * suave(fase); const pg = g.createRadialGradient(x, py, 0, x, py, 9); pg.addColorStop(0, `rgba(${SOL},${.85 * (1 - fase) * a})`); pg.addColorStop(1, `rgba(${SOL},0)`); g.fillStyle = pg; g.beginPath(); g.arc(x, py, 9, 0, 6.3); g.fill(); }
      });
      const l = pts[0]; if (l && pr > .5) { g.globalAlpha = trava((pr - .5) * 2.5) * (B.foco !== null && B.foco !== 0 ? .3 : 1); g.fillStyle = '#fff'; g.font = '500 14px Figtree, sans-serif'; g.textAlign = l.x < W * .2 ? 'left' : 'center'; g.fillText(`${nome(l.it.rot)} · ${l.it.val}`, l.x - (l.x < W * .2 ? 6 : 0), l.y - 14); g.globalAlpha = 1; }
    };
    B.achar = (x, y) => { let m = null, d = Infinity; for (const p of pts) { const q = Math.abs(p.x - x); if (q < d) { d = q; m = p; } } return m && d < 14 && y > m.y - 40 ? { k: m.k, x: m.x, y: m.y - 6, html: rotulo(m.it) } : null; };
    const api = { medir: B.medir, trocar(i) { itens = i; B.esconder(); B.medir(); B.anima(1500); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 4. A noite em faixas (rankings de FIIs): as barras da bandeira viram o ranking ═══
  CENAS.faixas = (wrap, o) => {
    const B = base(wrap, { ambiente: true }); let itens = [], pts = [], escala = o.escala || 'lin';
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(), n = itens.length, pe = L.y1 - 26, alto = pe - L.y0 - 30, passo = W / Math.max(n, 1), larg = Math.max(4, passo * .52);
      const f = escala === 'raiz' ? Math.sqrt : (v) => v, max = Math.max(...itens.map((i) => f(i.n)), 1e-9);
      pts = []; const pr = B.p, t = B.t;
      itens.forEach((it, k) => {
        const x = passo * (k + .5), cresce = suave(trava(pr * 1.7 - k / n * .7)), onda = reduz ? 0 : (Math.sin(t * 1.4 - k * .45) * .5 + Math.sin(t * 2.3 - k * .9) * .25) * Math.min(5, alto * .02), h = Math.max(3, f(it.n) / max * alto) * cresce, y = pe - h + onda * cresce;
        pts.push({ x, y, it, k });
        const foco = B.foco === k, recua = B.foco !== null && !foco, a = recua ? .28 : 1;
        const gr = g.createLinearGradient(0, y, 0, pe); gr.addColorStop(0, `rgba(246,201,162,${.95 * a})`); gr.addColorStop(.22, `rgba(111,160,255,${.9 * a})`); gr.addColorStop(.7, `rgba(37,99,235,${.55 * a})`); gr.addColorStop(1, `rgba(37,99,235,${.08 * a})`);
        g.fillStyle = gr; const rr = Math.min(larg / 2, 5); g.beginPath(); g.roundRect ? g.roundRect(x - larg / 2, y, larg, pe - y, [rr, rr, 0, 0]) : g.rect(x - larg / 2, y, larg, pe - y); g.fill();
        if (foco) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.stroke(); }
      });
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, pe + .5); g.lineTo(W, pe + .5); g.stroke();
      // a posição de cada um, miúda, no pé (só quando cabe)
      if (passo > 22) { g.fillStyle = 'rgba(255,255,255,.66)'; g.font = '400 11px "JetBrains Mono", monospace'; g.textAlign = 'center'; pts.forEach((p) => { if (p.k < 3 || p.k === n - 1 || B.foco === p.k) g.fillText(`${p.k + 1}º`, p.x, pe + 17); }); }
    };
    B.achar = (x) => { const p = pts.find((q) => Math.abs(q.x - x) < (B.W / Math.max(pts.length, 1)) / 2); return p && { k: p.k, x: p.x, y: p.y - 6, html: rotulo(p.it) }; };
    const api = { medir: B.medir, trocar(i) { itens = i; escala = Math.max(...i.map((x) => x.n)) > 1000 ? 'raiz' : 'lin'; B.esconder(); B.medir(); B.anima(1300); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 5. A palavra como janela (small caps): o número gigante, com um ponto por empresa dentro das letras ═══
  CENAS.janela = (wrap, o) => {
    const num = $('#pt-numero'), B = base(wrap); let itens = [], pts = [], total = +o.total || 0, prog = 1, pedido = 0, quadro = null;
    const fora = document.createElement('canvas');
    function acaso(s) { return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
    function pintar() {
      const txt = num.textContent.trim(), cs = getComputedStyle(num), d = Math.min(2, devicePixelRatio || 1);
      const rn = num.getBoundingClientRect(); if (!rn.width) return;
      const rg = document.createRange(); rg.selectNodeContents(num); const rt = rg.getBoundingClientRect();
      const W = Math.ceil(rn.width), H = Math.ceil(rn.height); fora.width = W * d; fora.height = H * d; const g = fora.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline = 'alphabetic'; const m = g.measureText(txt);
      const bx = rt.left - rn.left, by = rt.top - rn.top + (rt.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      g.fillStyle = '#000'; g.fillText(txt, bx, by);
      const dado = g.getImageData(0, 0, W * d, H * d).data, dentro = (x, y) => { const i = ((Math.round(y * d) * W * d) + Math.round(x * d)) * 4 + 3; return dado[i] > 200; };
      let area = 0; for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (dentro(x, y)) area += 9;
      const N = +txt.replace(/\D/g, '') || 0, r = Math.max(1.6, Math.min(9, Math.sqrt(area / Math.max(N, 1) / Math.PI) * .5)), sorte = acaso(N * 977 + 13);
      pts = []; let tent = 0; const sep = r * 2.3;
      while (pts.length < N && tent++ < 60000) { const x = sorte() * W, y = sorte() * H; if (!dentro(x, y) || !dentro(x + r * .8, y) || !dentro(x - r * .8, y) || !dentro(x, y + r * .8) || !dentro(x, y - r * .8)) continue; if (pts.some((p) => Math.abs(p.x - x) < sep && Math.hypot(p.x - x, p.y - y) < sep)) continue; pts.push({ x, y }); }
      pts.sort((a, b) => a.x - b.x);
      // quem tem nome: as menores da lista (de dentro do corte escolhido) vão para os pontos do meio
      const nomeados = itens.slice(0, pts.length), mistura = acaso(N * 31 + 7), ordem = pts.map((_, i) => [i, mistura()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
      ordem.forEach((i, j) => { pts[i].it = nomeados[j] || null; pts[i].j = j; });
      quadro = { W, H, r, g, d, bx, by, txt };
      desenhar();
    }
    function desenhar() {
      if (!quadro) return; const { W, H, r, g, d, bx, by, txt } = quadro;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(14,13,11,.055)'; g.fillRect(0, 0, W, H);
      const pr = suave(prog);
      pts.forEach((p, i) => { const vez = trava(pr * 1.5 - (p.j / pts.length) * .5); if (vez <= 0) return; const foco = B.foco === i;
        g.fillStyle = p.it ? (foco ? '#0e0d0b' : `rgba(${AZUL},${.9 * vez})`) : `rgba(${TINTA},${.55 * vez})`; g.beginPath(); g.arc(p.x, p.y, (foco ? r * 1.6 : r) * (.4 + .6 * vez), 0, 6.3); g.fill(); });
      num.style.setProperty('--ab-janela', `url(${fora.toDataURL()})`);
    }
    function animar() { prog = reduz ? 1 : 0; const t0 = performance.now(); const passo = () => { prog = trava((performance.now() - t0) / 1100); desenhar(); if (prog < 1) (document.hidden ? setTimeout(passo, 70) : setTimeout(passo, 50)); }; passo(); }
    function refazer() { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(() => { pintar(); animar(); }); }
    new MutationObserver(() => { if (!num.classList.contains('ad-saindo')) refazer(); }).observe(num, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    B.medir = () => { const dd = Math.min(2, devicePixelRatio || 1); B.W = wrap.offsetWidth; B.H = wrap.offsetHeight; B.tela.width = B.W * dd; B.tela.height = B.H * dd; pintar(); };
    B.achar = (x, y) => {
      const rw = wrap.getBoundingClientRect(), rn = num.getBoundingClientRect(), ox = rn.left - rw.left, oy = rn.top - rw.top;
      let m = -1, dd = 14; pts.forEach((p, i) => { if (!p.it) return; const q = Math.hypot(p.x + ox - x, p.y + oy - y); if (q < dd) { dd = q; m = i; } });
      if (m < 0) return null; const p = pts[m]; return { k: m, x: p.x + ox, y: p.y + oy - 10, html: rotulo(p.it) };
    };
    B.desenhar = desenhar;
    if (document.fonts) document.fonts.load(`300 100px Newsreader`).then(() => refazer());
    const api = { medir: B.medir, trocar(i) { itens = i; refazer(); } };
    itens = o.itens; refazer(); return api;
  };

  // ═══ 6. A matriz (segmentos): um ponto por ativo, juntos por segmento; o mouse acende um segmento ═══
  CENAS.matriz = (wrap, o) => {
    const B = base(wrap); let itens = [], pts = [], segs = [];
    const links = $$('.ad-pt-menu a', B.palco).map((a) => a.getAttribute('href'));
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(0), total = itens.reduce((s, i) => s + i.n, 0); if (!total) return;
      const asp = W / Math.max(1, L.h), cols = Math.max(8, Math.round(Math.sqrt(total * asp))), linhas = Math.ceil(total / cols), cel = Math.min(W / cols, L.h / linhas, 30), r = cel * .26;
      const ox = (W - cols * cel) / 2 + cel / 2, oy = L.y0 + (L.h - linhas * cel) / 2 + cel / 2;
      pts = []; segs = []; let i = 0; const pr = B.p;
      itens.forEach((it, k) => { const s = { k, it, ini: i, fim: i + it.n }; segs.push(s); for (let j = 0; j < it.n; j++, i++) pts.push({ x: ox + (i % cols) * cel, y: oy + Math.floor(i / cols) * cel, k, i }); });
      for (const p of pts) {
        const vez = trava(pr * 1.6 - (p.i / total) * .6); if (vez <= 0) continue;
        const foco = B.foco === p.k, recua = B.foco !== null && !foco;
        g.fillStyle = foco ? `rgb(${AZUL})` : `rgba(${TINTA},${(recua ? .12 : p.k % 2 ? .3 : .78) * vez})`;
        g.beginPath(); g.arc(p.x, p.y, r * (foco ? 1.12 : 1) * (.5 + .5 * vez), 0, 6.3); g.fill();
      }
    };
    B.achar = (x, y) => { const p = perto(pts, x, y, 14); if (!p) return null; const s = segs[p.k], meio = pts.filter((q) => q.k === p.k), topo = Math.min(...meio.map((q) => q.y)); const c = meio.find((q) => q.y === topo); return { k: p.k, x: c.x, y: topo - 10, html: `${s.it.rot}<b>${s.it.val}</b>` }; };
    B.clicar = (h) => { const u = links[h.k]; if (u) location.href = u; };
    const api = { medir: B.medir, trocar(i) { itens = i; B.medir(); B.anima(1200); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 7. A órbita (bancos): cada banco num anel; quanto mais longe do centro, maior o número ═══
  CENAS.orbita = (wrap, o) => {
    const B = base(wrap, { ambiente: true }); let pts = [], modo = 'dy', parado = 0;
    const bancos = $$('#lista li[data-dy]').map((li, i) => ({ i, dy: parseFloat(li.dataset.dy), cot: parseFloat(li.dataset.cot), nome: $('b', li).textContent.trim(), cod: $('.ad-mono', li).textContent.trim() }));
    const alfa = [...bancos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const ESC = { dy: { v: (b) => b.dy, aneis: [5, 10, 15, 20], txt: (v) => `${v}%`, val: (b) => `${fmt(b.dy, 2)}%` }, cot: { v: (b) => b.cot, aneis: [20, 40, 60], txt: (v) => `R$ ${v}`, val: (b) => `R$ ${fmt(b.cot, 2)}` } };
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(0), cx = W / 2, cy = L.y0 + L.h / 2, R = Math.min(W * (W < 600 ? .38 : .42), L.h * .44 / .5), inclina = .5, t = reduz ? 0 : B.t - parado, pr = suave(B.p);
      const e = ESC[modo], max = e ? Math.max(e.aneis[e.aneis.length - 1], ...bancos.map((b) => e.v(b) || 0)) : 1;
      // os anéis
      g.lineWidth = 1; g.font = '400 11px "JetBrains Mono", monospace'; g.textAlign = 'left';
      const aneis = e ? e.aneis.map((v) => ({ r: v / max, txt: e.txt(v) })) : [{ r: .78, txt: '' }];
      for (const a of aneis) { g.strokeStyle = `rgba(${TINTA},.13)`; g.beginPath(); g.ellipse(cx, cy, R * a.r, R * a.r * inclina, 0, 0, 6.3); g.stroke(); if (a.txt) { g.fillStyle = 'rgba(14,13,11,.6)'; g.fillText(a.txt, cx + R * a.r + 6, cy + 4); } }
      g.fillStyle = `rgb(${TINTA})`; g.beginPath(); g.arc(cx, cy, 2.5, 0, 6.3); g.fill();
      const lista = modo === 'nome' ? alfa : bancos, n = lista.length, topo = e ? lista.reduce((m, b) => (e.v(b) > e.v(m) ? b : m), lista[0]) : null, tres = new Set(e ? [...lista].sort((a, b) => e.v(b) - e.v(a)).slice(0, 3) : lista);
      pts = lista.map((b, j) => {
        const rr = e ? (e.v(b) || 0) / max : .78, ang = j / n * Math.PI * 2 - Math.PI / 2 + t * (.05 + (1 - rr) * .05) + (1 - pr) * -1.2;
        return { b, x: cx + Math.cos(ang) * R * rr * pr, y: cy + Math.sin(ang) * R * rr * inclina * pr, frente: Math.sin(ang) > 0 };
      });
      for (const p of [...pts].sort((a, b) => a.y - b.y)) {
        const foco = B.foco === p.b.i, recua = B.foco !== null && !foco, top = p.b === topo;
        g.globalAlpha = recua ? .3 : 1;
        if (top) { g.fillStyle = `rgba(${AZUL},.16)`; g.beginPath(); g.arc(p.x, p.y, 13, 0, 6.3); g.fill(); }
        g.fillStyle = top || foco ? `rgb(${AZUL})` : `rgb(${TINTA})`; g.beginPath(); g.arc(p.x, p.y, top || foco ? 5.5 : 4, 0, 6.3); g.fill();
        if (W > 340 && (tres.has(p.b) || foco)) { g.fillStyle = top || foco ? '#0e0d0b' : 'rgba(14,13,11,.62)'; g.font = `${top || foco ? 500 : 400} 11px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillText(p.b.cod, p.x, p.y - 11); }
        g.globalAlpha = 1;
      }
    };
    B.achar = (x, y) => { const p = perto(pts, x, y, 18); if (!p) return null; const e = ESC[modo]; return { k: p.b.i, x: p.x, y: p.y - 22, html: `${p.b.nome} · ${p.b.cod}<b>${e ? e.val(p.b) : `${fmt(p.b.dy, 2)}%`}</b>` }; };
    // segura a rotação enquanto se aponta
    let segura = null; const origDes = B.desenhar; B.desenhar = () => { if (B.foco !== null) { if (segura === null) segura = B.t; B.t = segura; } else if (segura !== null) { parado += performance.now() / 1000 - segura; segura = null; } origDes(); };
    const ler = () => { const b = $('#pt-troca [aria-pressed="true"]'); return b ? b.dataset.v : 'dy'; };
    $$('#pt-troca button').forEach((b) => b.addEventListener('click', () => { modo = b.dataset.v; B.esconder(); B.anima(900); }));
    const api = { medir: B.medir, trocar() { modo = ler(); B.medir(); B.anima(1200); } };
    api.trocar(); return api;
  };

  // ═══ 8. Texto puro (FIIs): a régua dos 95%, pintada com a bandeira-rio ═══
  CENAS.texto = (wrap) => {
    const barra = $('.ab-rio i', wrap); if (barra && !reduz) { barra.style.transform = 'scaleX(0)'; requestAnimationFrame(() => requestAnimationFrame(() => { barra.style.transform = ''; })); }
    return { medir() {}, trocar() {} };
  };

  // ═══ 9. O mapa (ações que pagam): um mosaico em que a área é o DY e o brilho, os meses com pagamento ═══
  CENAS.mapa = (wrap, o) => {
    const B = base(wrap); let itens = [], caixas = [];
    const meses = {}; $$('#lista li[data-pos]').forEach((li) => { meses[li.dataset.pos] = +li.dataset.meses || 0; });
    function squarify(vals, x, y, w, h) {
      const out = [], soma = vals.reduce((s, v) => s + v.a, 0); if (!soma) return out; const esc = (w * h) / soma; let fila = [], resto = vals.map((v) => ({ ...v, a: v.a * esc }));
      const pior = (f, lado) => { const s = f.reduce((q, v) => q + v.a, 0), mx = Math.max(...f.map((v) => v.a)), mn = Math.min(...f.map((v) => v.a)); return Math.max(lado * lado * mx / (s * s), (s * s) / (lado * lado * mn)); };
      const assenta = () => { const s = fila.reduce((q, v) => q + v.a, 0); if (w >= h) { const lw = s / h; let yy = y; for (const v of fila) { const hh = v.a / lw; out.push({ ...v, x, y: yy, w: lw, h: hh }); yy += hh; } x += lw; w -= lw; } else { const lh = s / w; let xx = x; for (const v of fila) { const ww = v.a / lh; out.push({ ...v, x: xx, y, w: ww, h: lh }); xx += ww; } y += lh; h -= lh; } fila = []; };
      while (resto.length) { const lado = Math.min(w, h), v = resto[0]; if (!fila.length || pior([...fila, v], lado) <= pior(fila, lado)) { fila.push(v); resto.shift(); } else assenta(); }
      if (fila.length) assenta(); return out;
    }
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(0), vals = itens.map((it, k) => ({ it, k, a: Math.max(.05, it.n), m: meses[(it.rot.match(/^(\d+)º/) || [])[1]] || 0 }));
      caixas = squarify(vals, 0, L.y0, W, L.h); const pr = B.p;
      for (const c of caixas) {
        const vez = suave(trava(pr * 1.7 - c.k / itens.length * .7)); if (vez <= 0) continue;
        const foco = B.foco === c.k, recua = B.foco !== null && !foco, gap = 1.5, s = .55 + .45 * vez;
        const w = Math.max(0, c.w - gap * 2) * s, h = Math.max(0, c.h - gap * 2) * s, x = c.x + c.w / 2 - w / 2, y = c.y + c.h / 2 - h / 2;
        const luz = .14 + Math.min(1, c.m / 12) * .62;
        const gr = g.createLinearGradient(x, y, x + w, y + h);
        if (c.k === 0 || foco) { gr.addColorStop(0, `rgba(111,160,255,${.95})`); gr.addColorStop(1, `rgba(246,201,162,${.9})`); }
        else { gr.addColorStop(0, `rgba(111,160,255,${luz * (recua ? .35 : 1)})`); gr.addColorStop(1, `rgba(37,99,235,${luz * .7 * (recua ? .35 : 1)})`); }
        g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, Math.min(4, w / 3, h / 3)) : g.rect(x, y, w, h); g.fill();
        if (w > 74 && h > 40 && vez >= 1) { g.fillStyle = c.k === 0 || foco ? '#0e0d0b' : `rgba(255,255,255,${recua ? .45 : .95})`; g.font = '500 13px Figtree, sans-serif'; g.textAlign = 'left'; const nm = nome(c.it.rot); let txt = nm; while (g.measureText(txt).width > w - 16 && txt.length > 3) txt = txt.slice(0, -2) + '…'; g.fillText(txt, x + 8, y + 20); g.font = '400 12px Figtree, sans-serif'; g.fillText(c.it.val, x + 8, y + 37); }
      }
    };
    B.achar = (x, y) => { const c = caixas.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); return c && { k: c.k, x: c.x + c.w / 2, y: c.y + 4, html: `${nome(c.it.rot)}<b>${c.it.val}</b>${c.m ? ` · ${c.m} ${c.m === 1 ? 'mês' : 'meses'}` : ''}` }; };
    const api = { medir: B.medir, trocar(i) { itens = i; B.esconder(); B.medir(); B.anima(1200); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 10. Os anéis do ano (dividendos mensais): cada ação é um anel; cada traço aceso, um mês com pagamento ═══
  CENAS.aneis = (wrap, o) => {
    const B = base(wrap, { ambiente: true }); let itens = [], aneis = [], cx = 0, cy = 0; const SLOTS = 13;
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(0), n = itens.length; cx = W / 2; cy = L.y0 + L.h / 2; const R = Math.min(W, L.h) / 2 - 8, r0 = R * .3, passo = (R - r0) / Math.max(1, n - 1);
      const pr = B.p, ponteiro = reduz ? -1 : ((B.t * .16) % 1);
      aneis = itens.map((it, k) => ({ it, k, r: r0 + (n - 1 - k) * passo, m: Math.floor(it.n) }));
      for (const a of aneis) {
        const foco = B.foco === a.k, recua = B.foco !== null && !foco, vez = suave(trava(pr * 1.6 - a.k / n * .6));
        const fatia = Math.PI * 2 / SLOTS, folga = Math.min(.12, 4 / a.r), grosso = Math.max(2, Math.min(passo * .3, 5));
        for (let j = 0; j < SLOTS; j++) {
          const ang = -Math.PI / 2 + j * fatia, aceso = j < a.m;
          let alfa = aceso ? (recua ? .18 : .88) : (recua ? .05 : .13);
          const fase = ((j + .5) / SLOTS - ponteiro + 1) % 1; if (aceso && ponteiro >= 0 && fase > .9) alfa = Math.min(1, alfa + (fase - .9) * 4);
          if (j / SLOTS > vez) alfa = 0;
          g.strokeStyle = aceso && (foco || a.k === 0) ? `rgba(${AZUL},${alfa})` : `rgba(${TINTA},${alfa})`; g.lineWidth = aceso ? grosso : 1.2; g.lineCap = 'butt';
          g.beginPath(); g.arc(cx, cy, a.r, ang + folga, ang + fatia - folga); g.stroke();
        }
      }
      // o ponteiro: um fio de luz que dá a volta do ano
      if (ponteiro >= 0) { const ang = -Math.PI / 2 + ponteiro * Math.PI * 2; const gr = g.createLinearGradient(cx, cy, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); gr.addColorStop(0, `rgba(${AZUL},0)`); gr.addColorStop(1, `rgba(${AZUL},.45)`); g.strokeStyle = gr; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0 * .6, cy + Math.sin(ang) * r0 * .6); g.lineTo(cx + Math.cos(ang) * (R + 8), cy + Math.sin(ang) * (R + 8)); g.stroke(); }
    };
    B.achar = (x, y) => { const d = Math.hypot(x - cx, y - cy); let m = null, q = Infinity; for (const a of aneis) { const e = Math.abs(a.r - d); if (e < q) { q = e; m = a; } } return m && q < 14 ? { k: m.k, x, y: y - 14, html: rotulo(m.it) } : null; };
    const api = { medir: B.medir, trocar(i) { itens = i; B.esconder(); B.medir(); B.anima(1300); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 11. A linha do tempo (agenda): seis meses numa régua, um traço por pagamento anunciado ═══
  CENAS.linha = (wrap, o) => {
    const B = base(wrap); let itens = [], blocos = [];
    const menu = $$('.ad-pt-menu a', B.palco), D = o.sets || {}, num = $('#pt-numero'), frase = $('#pt-frase'), ini = { n: num.innerHTML, f: frase.innerHTML };
    const hoje = o.hoje ? new Date(o.hoje + 'T12:00:00') : null;
    const ordem = menu.map((a) => a.firstChild.textContent.trim());
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(), n = itens.length, x0 = W * (W < 700 ? .04 : .07), x1 = W - x0, seg = (x1 - x0) / n, regua = L.y1 - 46, alto = regua - L.y0 - 14, pr = B.p;
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, regua); g.lineTo(x1, regua); g.stroke();
      blocos = [];
      const tw = 2, gx = seg < 90 ? 1.6 : 2.8, porLinha = Math.max(4, Math.floor((seg - 18) / (tw + gx))), maxLinhas = Math.ceil(Math.max(...itens.map((i) => i.n)) / porLinha), lh = Math.max(2.4, Math.min(24, alto * .92 / Math.max(1, maxLinhas))), th = Math.max(1.6, lh * .72);
      g.font = '400 11px "JetBrains Mono", monospace'; g.textAlign = 'left';
      itens.forEach((it, k) => {
        const sx = x0 + k * seg, foco = B.foco === k, recua = B.foco !== null && !foco, a = recua ? .3 : 1;
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(sx, regua - 5); g.lineTo(sx, regua + 5); g.stroke();
        const [mes, ano] = it.rot.split(' '); g.fillStyle = `rgba(255,255,255,${foco ? 1 : .78})`; g.fillText(mes.slice(0, 3).toUpperCase() + ((k === 0 || mes === 'Janeiro') && seg > 110 ? ' ' + ano : ''), sx + (seg > 70 ? 8 : 4), regua + 20);
        const linhas = Math.ceil(it.n / porLinha), topo = regua - 8 - linhas * lh;
        const mi = ordem.indexOf(it.rot); blocos.push({ k, it, x: sx, w: seg, topo, href: mi >= 0 ? menu[mi].getAttribute('href') : null });
        for (let i = 0; i < it.n; i++) {
          const vez = trava(pr * 1.8 - (k * .12 + i / Math.max(1, it.n) * .5)); if (vez <= 0) continue;
          const c = i % porLinha, l = Math.floor(i / porLinha), x = sx + 8 + c * (tw + gx), y = regua - 8 - (l + 1) * lh;
          g.fillStyle = foco ? `rgba(${SOL},${vez})` : `rgba(255,255,255,${(k === 0 ? .9 : .7) * vez * a})`; g.fillRect(x, y, tw, th);
        }
      });
      g.beginPath(); g.moveTo(x1, regua - 5); g.lineTo(x1, regua + 5); g.stroke();
      // hoje: um fio quente sobre a régua
      if (hoje && itens.length) { const [m0, a0] = itens[0].rot.split(' '), dias = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate(), x = x0 + (hoje.getDate() - .5) / dias * seg;
        const gr = g.createLinearGradient(0, L.y0, 0, regua); gr.addColorStop(0, `rgba(${SOL},0)`); gr.addColorStop(1, `rgba(${SOL},.95)`); g.strokeStyle = gr; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, regua - Math.min(alto, 140)); g.lineTo(x, regua + 5); g.stroke();
        g.fillStyle = `rgb(${SOL})`; g.beginPath(); g.arc(x, regua, 3.5, 0, 6.3); g.fill(); g.textAlign = 'center'; g.fillText(`HOJE, ${hoje.getDate()}`, x, regua + 36); }
    };
    B.achar = (x, y) => { const b = blocos.find((q) => x >= q.x && x < q.x + q.w); return b && y > b.topo - 50 ? { k: b.k, x: b.x + b.w / 2, y: Math.min(b.topo, B.H) - 6, html: rotulo(b.it) } : null; };
    B.aoFocar = (h) => { const b = blocos[h.k], s = b && D[b.href]; if (s) AD.numero(num, s.numero, frase, s.frase); };
    B.aoSair = () => { AD.numero(num, ini.n, frase, ini.f); };
    B.clicar = (h) => { const b = blocos[h.k]; if (b && b.href) location.href = b.href; };
    const api = { medir: B.medir, trocar(i) { itens = [...i].sort((a, b) => (ordem.indexOf(a.rot) + 99 * (ordem.indexOf(a.rot) < 0)) - (ordem.indexOf(b.rot) + 99 * (ordem.indexOf(b.rot) < 0))); B.medir(); B.anima(1400); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 12. A curva (Tesouro): cada título no seu vencimento, na altura da taxa de hoje ═══
  CENAS.curva = (wrap, o) => {
    const B = base(wrap); let marcados = null, pts = [];
    const NOMES = { pre: 'Prefixado', ipca: 'IPCA+', selic: 'Selic', igpm: 'IGP-M' };
    const titulos = $$('#lista li[data-venc]').map((li, i) => { const v = li.dataset.venc; return { i, taxa: +li.dataset.v, ano: +v.slice(0, 4) + (+v.slice(4, 6) - 1) / 12, venc: `${v.slice(6, 8)}/${v.slice(4, 6)}/${v.slice(0, 4)}`, idx: li.dataset.fIdx, nome: $('.ls-quem b', li).textContent.trim(), val: $('.ls-v', li).textContent.trim() }; }).filter((t) => Number.isFinite(t.taxa) && t.taxa > 0 || t.idx === 'selic' && Number.isFinite(t.taxa));
    const a0 = Math.floor(Math.min(...titulos.map((t) => t.ano))) - 1, a1 = Math.ceil(Math.max(...titulos.map((t) => t.ano))) + 1, tMax = Math.ceil(Math.max(...titulos.map((t) => t.taxa)) / 5) * 5;
    B.desenhar = () => {
      const { g, W, H } = B; if (!W) return; g.clearRect(0, 0, W, H);
      const L = B.livre(), esq = W < 700 ? 34 : 52, dir = W < 700 ? 64 : 96, x0 = esq, x1 = W - dir, y0 = L.y0 + 10, y1 = L.y1 - 26, X = (a) => x0 + (a - a0) / (a1 - a0) * (x1 - x0), Y = (t) => y1 - t / tMax * (y1 - y0);
      g.font = '400 11px "JetBrains Mono", monospace';
      for (let t = 0; t <= tMax; t += 5) { g.strokeStyle = `rgba(${TINTA},${t ? .08 : .4})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Y(t)); g.lineTo(x1, Y(t)); g.stroke(); g.fillStyle = 'rgba(14,13,11,.62)'; g.textAlign = 'right'; g.fillText(`${t}%`, x0 - 8, Y(t) + 4); }
      g.textAlign = 'center'; const passoAno = W < 700 ? 20 : 10; for (let a = Math.ceil(a0 / passoAno) * passoAno; a <= a1; a += passoAno) g.fillText(String(a), X(a), y1 + 20);
      const pr = suave(B.p), corte = a0 + (a1 - a0) * pr;
      pts = [];
      for (const idx of Object.keys(NOMES)) {
        const ts = titulos.filter((t) => t.idx === idx).sort((a, b) => a.ano - b.ano); if (!ts.length) continue;
        const aceso = !marcados || ts.some((t) => marcados.has(t.nome)), a = aceso ? 1 : .16, cor = marcados && aceso ? AZUL : TINTA;
        g.strokeStyle = `rgba(${cor},${.5 * a})`; g.lineWidth = 1.2; g.lineJoin = 'round'; g.beginPath(); let ini = false;
        for (const t of ts) { if (t.ano > corte) break; const x = X(t.ano), y = Y(t.taxa); if (!ini) { g.moveTo(x, y); ini = true; } else g.lineTo(x, y); } g.stroke();
        for (const t of ts) { const x = X(t.ano), y = Y(t.taxa); pts.push({ t, x, y }); if (t.ano > corte) continue; const foco = B.foco === t.i; g.fillStyle = foco ? `rgb(${AZUL})` : `rgba(${cor},${(marcados && marcados.has(t.nome) ? 1 : .85) * a})`; g.beginPath(); g.arc(x, y, foco ? 5 : 3, 0, 6.3); g.fill(); }
        const u = ts[ts.length - 1]; if (u.ano <= corte) { g.fillStyle = `rgba(${cor},${Math.max(a, .5)})`; g.font = '500 13px Figtree, sans-serif'; g.textAlign = 'left'; g.fillText(NOMES[idx], X(u.ano) + 8, Y(u.taxa) + (idx === 'igpm' ? -6 : 4)); g.font = '400 11px "JetBrains Mono", monospace'; }
      }
    };
    B.achar = (x, y) => { const p = perto(pts, x, y, 14); return p && { k: p.t.i, x: p.x, y: p.y - 8, html: `${p.t.nome}<b>${p.t.val}</b> · vence ${p.t.venc}` }; };
    const api = { medir: B.medir, trocar(i) { marcados = i.length >= titulos.length ? null : new Set(i.map((x) => x.rot)); B.esconder(); B.medir(); B.anima(1100); } };
    api.trocar(o.itens); return api;
  };

  // ═══ 13. A conversa (um título do Tesouro): a pergunta da página, respondida no celular ═══
  CENAS.conversa = (wrap, o) => {
    const eu = $('[data-c="eu"]', wrap), digita = $('[data-c="digita"]', wrap), ela = $('[data-c="ela"]', wrap), barra = $('.ab-msg-barra i', wrap);
    const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    let vez = 0;
    function perguntar(v, ja) {
      const meu = ++vez; eu.textContent = `Se eu puser ${brl(v)} no IPCA+ 2035, quanto vira até lá?`;
      barra.style.setProperty('--w', (100 / Math.pow(1 + o.taxa, o.anos)).toFixed(1) + '%');
      if (ja || reduz) { eu.classList.remove('ab-sai'); ela.classList.remove('ab-sai'); digita.hidden = true; return; }
      eu.classList.add('ab-sai'); ela.classList.add('ab-sai'); digita.hidden = true;
      requestAnimationFrame(() => { eu.classList.remove('ab-sai');
        setTimeout(() => { if (meu === vez) digita.hidden = false; }, 380);
        setTimeout(() => { if (meu !== vez) return; digita.hidden = true; ela.classList.remove('ab-sai'); }, 1250); });
    }
    $$('#pt-troca button').forEach((b) => b.addEventListener('click', () => perguntar(+b.dataset.v)));
    const b0 = $('#pt-troca [aria-pressed="true"]'); perguntar(b0 ? +b0.dataset.v : 1000, true);
    return { medir() {}, trocar() {} };
  };

  AD.Abertura = (wrap, o = {}) => { const api = CENAS[wrap.dataset.cena](wrap, o); AD.serras.push(api); return api; };
})();
