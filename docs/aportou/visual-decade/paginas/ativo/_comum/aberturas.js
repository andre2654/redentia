// As aberturas da família (segunda rodada, 12/12): cinco cenas, uma por página, todas tiradas do assunto.
// Os desenhos avançam pelo relógio (setTimeout + performance.now), só enquanto estão na tela, e quem pede
// menos movimento vê o estado final. Usa AV (base.js).
(() => {
  const { $, $$, trava, reduz, suave } = AV;
  const MONO = '"JetBrains Mono", ui-monospace, monospace', FIG = 'Figtree, system-ui, sans-serif', SER = 'Newsreader, Georgia, serif';

  // um canvas medido na densidade da tela
  function prancha(tela) {
    const P = { tela, g: tela.getContext('2d'), W: 0, H: 0 };
    P.medir = () => { const d = Math.min(2, devicePixelRatio || 1); P.W = tela.offsetWidth; P.H = tela.offsetHeight; tela.width = Math.max(2, P.W * d); tela.height = Math.max(2, P.H * d); P.g.setTransform(d, 0, 0, d, 0, 0); };
    P.medir();
    return P;
  }
  // um laço pelo relógio, que só pinta enquanto a peça está à vista (e sempre enquanto a entrada corre)
  function laco(el, pintar, { sempre = false } = {}) {
    const L = { vivo: true, ate: 0 };
    new IntersectionObserver((es) => { L.vivo = es[0].isIntersecting; }).observe(el);
    const t0 = performance.now();
    const passo = () => { const agora = performance.now(); if (L.vivo || agora < L.ate) pintar((agora - t0) / 1000, agora); if (!reduz || agora < L.ate) setTimeout(passo, 33); else if (sempre) setTimeout(passo, 500); };
    passo();
    L.acordar = (ms) => { const era = performance.now() >= L.ate; L.ate = performance.now() + ms; if (reduz && era) passo(); };
    return L;
  }
  // o rótulo do mouse (um ponto, o valor em serifa, a data em mono)
  function fioDoMouse(graf) {
    const f = document.createElement('div'); f.className = 'ab-fio'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = '<div><b></b><span class="ad-mono"></span></div>'; graf.appendChild(f);
    return {
      mostrar(x, y, b, s, W) { f.style.setProperty('--x', `${x}px`); f.style.setProperty('--y', `${y}px`); $('b', f).textContent = b; $('span', f).textContent = s; f.classList.toggle('ab-esq', x > W * .55); f.classList.add('ab-on'); },
      esconder() { f.classList.remove('ab-on'); },
    };
  }
  const soMouse = (e) => !e.pointerType || e.pointerType === 'mouse';

  // ═══ 1. ativo: papel e número. A linha do preço em tinta, ao lado do número ═══
  AV.linhaPreco = (graf, op) => {
    const P = prancha($('canvas', graf)), fio = fioDoMouse(graf);
    let traco = { p: 1, t0: 0 }, geo = null;
    function desenhar() {
      const { g, W, H } = P; if (!W) return;
      const pts = op.pontos, n = pts.length - 1, fino = W < 560;
      g.font = `500 12px ${MONO}`;
      const etq = op.hoje(), largEtq = g.measureText(etq.txt).width + 22;
      const xi = 6, xf = W - largEtq - 26, topo = 28, chao = H - 34;
      const t0 = pts[0].t, t1 = pts[n].t;
      let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v)); const folga = (hi - lo) * .12 || 1; lo -= folga; hi += folga;
      const X = (t) => xi + (t - t0) / (t1 - t0 || 1) * (xf - xi), Y = (v) => topo + (1 - (v - lo) / (hi - lo)) * (chao - topo - 18);
      const valorEm = (t) => { let i = Math.max(0, pts.findIndex((p) => p.t >= t)); if (i === 0) return pts[0].v; const a = pts[i - 1], b = pts[i]; return a.v + (b.v - a.v) * ((t - a.t) / (b.t - a.t || 1)); };
      geo = { X, Y, xi, xf, chao, t0, t1, valorEm };
      const ate = Math.max(1, Math.round(suave(traco.p) * n));
      g.clearRect(0, 0, W, H);
      // as duas linhas de referência de 52 semanas, quando cabem no período
      g.font = `400 ${fino ? 10 : 11}px ${MONO}`; g.textAlign = 'left';
      for (const m of op.marcas || []) {
        if (m.v < lo || m.v > hi) continue; const y = Y(m.v);
        g.strokeStyle = 'rgba(14,13,11,.16)'; g.lineWidth = 1; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(xi, y); g.lineTo(xf, y); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(14,13,11,.55)'; g.fillText(m.txt.toUpperCase(), xi + 2, y + (m.baixo ? 15 : -7));
      }
      // o corpo: um véu azul que esquenta e se desfaz no papel
      const linha = () => { g.beginPath(); g.moveTo(X(pts[0].t), Y(pts[0].v)); for (let i = 1; i <= ate; i++) g.lineTo(X(pts[i].t), Y(pts[i].v)); };
      linha(); g.lineTo(X(pts[ate].t), chao); g.lineTo(X(pts[0].t), chao); g.closePath();
      const veu = g.createLinearGradient(0, topo, 0, chao); veu.addColorStop(0, 'rgba(37,99,235,.13)'); veu.addColorStop(.55, 'rgba(246,201,162,.12)'); veu.addColorStop(1, 'rgba(246,201,162,0)'); g.fillStyle = veu; g.fill();
      linha(); g.strokeStyle = 'rgba(14,13,11,.88)'; g.lineWidth = fino ? 1.4 : 1.6; g.lineJoin = 'round'; g.stroke();
      // o chão e as datas
      g.strokeStyle = 'rgba(14,13,11,.12)'; g.beginPath(); g.moveTo(xi, chao + .5); g.lineTo(W - 6, chao + .5); g.stroke();
      g.fillStyle = 'rgba(14,13,11,.58)'; g.font = `400 ${fino ? 10 : 11}px ${MONO}`;
      const marcasT = fino ? [0, 1] : [0, .5, 1];
      marcasT.forEach((k) => { const t = t0 + (t1 - t0) * k; g.textAlign = k === 0 ? 'left' : k === 1 ? 'right' : 'center'; g.fillText(op.dataFmt(t).toUpperCase(), k === 1 ? xf : X(t), chao + 20); });
      // a ponta: hoje, com halo, e a etiqueta em tinta
      const xh = X(pts[ate].t), yh = Y(pts[ate].v);
      g.fillStyle = 'rgba(37,99,235,.16)'; g.beginPath(); g.arc(xh, yh, 10, 0, 6.3); g.fill(); g.fillStyle = '#0e0d0b'; g.beginPath(); g.arc(xh, yh, 4, 0, 6.3); g.fill();
      if (ate === n) {
        g.font = `500 12px ${MONO}`; const ew = largEtq, eh = 26, ex = xh + 14, ey = yh - eh / 2;
        g.fillStyle = '#0e0d0b'; g.beginPath(); g.roundRect ? g.roundRect(ex, ey, ew, eh, 6) : g.rect(ex, ey, ew, eh); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(etq.txt, ex + 11, ey + 17);
      }
      if (traco.p < 1) { traco.p = trava((performance.now() - traco.t0) / 1100); setTimeout(desenhar, 16); }
    }
    function mirar(e) {
      if (!soMouse(e) || !geo) return; const r = graf.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < geo.xi || x > geo.xf + 8) return fio.esconder();
      const t = geo.t0 + trava((x - geo.xi) / (geo.xf - geo.xi)) * (geo.t1 - geo.t0), v = geo.valorEm(t), f = op.pontoFmt(t, v);
      fio.mostrar(trava(x, geo.xi, geo.xf), geo.Y(v), f.b, f.s, P.W); graf.style.setProperty('--chao', `${geo.chao}px`);
    }
    graf.addEventListener('pointermove', mirar); graf.addEventListener('pointerleave', fio.esconder);
    const refazer = () => { P.medir(); desenhar(); };
    addEventListener('resize', refazer); if (document.fonts) document.fonts.ready.then(refazer);
    const api = { op, redesenhar(entrada) { if (entrada && !reduz) { traco = { p: 0, t0: performance.now() }; } else traco.p = 1; desenhar(); } };
    api.redesenhar(true);
    return api;
  };

  // ═══ 2. dividendos: a linha do tempo. Cada data com é uma luz do tamanho do que pagou; o arco desce até o pagamento ═══
  AV.reguaProventos = (graf, op) => {
    const P = prancha($('canvas', graf)), fio = fioDoMouse(graf);
    let entrada = { t0: performance.now() }, foco = -1, geo = null;
    function desenhar(s = 0) {
      const { g, W, H } = P; if (!W) return;
      const fino = W < 620, gotas = op.gotas(), [t0, t1] = op.janela(), px = fino ? 14 : 28;
      const X = (t) => px + (t - t0) / (t1 - t0) * (W - 2 * px);
      const y0 = Math.round(H * (fino ? .6 : .62)), alto = 40, maxH = y0 - alto - 26, fundo = H - 26;
      const maior = Math.max(...gotas.map((q) => q.v), 1e-9), passou = reduz ? 99 : (performance.now() - entrada.t0) / 1000;
      g.clearRect(0, 0, W, H);
      // hoje: um fio pontilhado de cima a baixo
      const xh = X(op.hoje);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(xh, 20); g.lineTo(xh, fundo - 6); g.stroke(); g.setLineDash([]);
      g.font = `400 ${fino ? 10 : 11}px ${MONO}`; g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'center'; g.fillText('HOJE', xh, 12);
      // a régua, com um pulso de luz que corre por ela
      const reg = g.createLinearGradient(px, 0, W - px, 0), luz = reduz ? -1 : ((s * .07) % 1.4) - .2;
      reg.addColorStop(0, 'rgba(255,255,255,.12)'); reg.addColorStop(trava(luz - .08), 'rgba(255,255,255,.28)'); reg.addColorStop(trava(luz), 'rgba(255,230,205,.9)'); reg.addColorStop(trava(luz + .08), 'rgba(255,255,255,.28)'); reg.addColorStop(1, 'rgba(255,255,255,.35)');
      g.strokeStyle = reg; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, y0 + .5); g.lineTo(W - px, y0 + .5); g.stroke();
      // as marcas do tempo: meses (12 meses) ou anos (5 anos)
      g.fillStyle = 'rgba(255,255,255,.62)'; g.font = `400 ${fino ? 9.5 : 11}px ${MONO}`;
      for (const m of op.marcasTempo(fino)) { const x = X(m.t); if (x < px - 1 || x > W - px + 1) continue; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, y0 - 3, 1, 7); g.fillStyle = 'rgba(255,255,255,.62)'; g.textAlign = 'center'; g.fillText(m.txt.toUpperCase(), x, H - 8); }
      // as luzes e os arcos
      const feitas = [], rotulos = [];
      gotas.forEach((q, k) => {
        const x = X(q.t), cresce = suave(trava((passou - .15 - k * (gotas.length > 8 ? .05 : .14)) / .8)); if (cresce <= 0) return;
        const h = (14 + (q.v / maior) * maxH) * cresce, yt = y0 - h, apagado = foco >= 0 && foco !== k, aceso = foco === k;
        const a = apagado ? .28 : 1;
        // os arcos até cada pagamento, embaixo da régua
        for (const pg of q.pags) {
          const xp = X(pg); if (xp < px - 2 || xp > W - px + 2) continue; const prof = Math.min(fundo - y0 - 26, 12 + Math.abs(xp - x) * .32) * cresce, futuro = pg > op.hoje;
          g.strokeStyle = `rgba(255,210,168,${(aceso ? .95 : .5) * a})`; g.lineWidth = aceso ? 1.4 : 1; g.setLineDash(futuro ? [3, 4] : []);
          g.beginPath(); g.moveTo(x, y0 + 2); g.quadraticCurveTo((x + xp) / 2, y0 + prof * 1.6, xp, y0 + 2); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.arc(xp, y0 + .5, futuro ? 2.4 : 2.6, 0, 6.3); if (futuro) { g.strokeStyle = `rgba(255,210,168,${.95 * a})`; g.lineWidth = 1.3; g.stroke(); } else { g.fillStyle = `rgba(255,210,168,${.95 * a})`; g.fill(); }
        }
        // a luz: um fio que desce até a régua e um ponto aceso em cima
        const fioLuz = g.createLinearGradient(0, yt, 0, y0); fioLuz.addColorStop(0, `rgba(255,255,255,${.95 * a})`); fioLuz.addColorStop(.5, `rgba(255,210,168,${.7 * a})`); fioLuz.addColorStop(1, `rgba(255,210,168,${.15 * a})`);
        g.fillStyle = fioLuz; g.fillRect(x - (aceso ? 1.5 : 1), yt, aceso ? 3 : 2, h);
        const halo = g.createRadialGradient(x, yt, 0, x, yt, aceso ? 22 : 14); halo.addColorStop(0, `rgba(255,220,190,${.55 * a})`); halo.addColorStop(1, 'rgba(255,210,168,0)'); g.fillStyle = halo; g.beginPath(); g.arc(x, yt, aceso ? 22 : 14, 0, 6.3); g.fill();
        g.beginPath(); g.arc(x, yt, aceso ? 5 : 3.6, 0, 6.3); g.fillStyle = `rgba(255,255,255,${a})`; g.fill();
        feitas.push({ k, x, y: yt, q });
        if (op.rotular(gotas.length) && cresce > .9) rotulos.push({ x, y: yt, txt: op.valorCurto(q.v), a });
      });
      // os valores em cima de cada luz; se encostam, o de depois sobe
      g.font = `400 ${fino ? 12 : 14}px ${FIG}`; g.textAlign = 'center';
      let direita = -1e9, nivel = 0;
      for (const r of rotulos) { const w = g.measureText(r.txt).width; nivel = r.x - w / 2 < direita + 6 ? nivel + 1 : 0; direita = r.x + w / 2; g.fillStyle = `rgba(255,255,255,${.92 * r.a})`; g.fillText(r.txt, trava(r.x, w / 2 + 2, W - w / 2 - 2), r.y - 12 - nivel * 17); }
      geo = { feitas };
    }
    function mirar(e) {
      if (!soMouse(e) || !geo) return; const r = graf.getBoundingClientRect(), x = e.clientX - r.left;
      let alvo = null; for (const f of geo.feitas) if (Math.abs(f.x - x) < 18 && (!alvo || Math.abs(f.x - x) < Math.abs(alvo.x - x))) alvo = f;
      if (!alvo) { if (foco !== -1) { foco = -1; desenhar(); } return fio.esconder(); }
      if (foco !== alvo.k) { foco = alvo.k; desenhar(); }
      const t = op.dica(alvo.q); fio.mostrar(alvo.x, alvo.y, t.b, t.s, P.W);
    }
    graf.addEventListener('pointermove', mirar); graf.addEventListener('pointerleave', () => { foco = -1; fio.esconder(); desenhar(); });
    const L = laco(graf, (s) => desenhar(s));
    const refazer = () => { P.medir(); desenhar(); };
    addEventListener('resize', refazer); if (document.fonts) document.fonts.ready.then(refazer);
    return { redesenhar() { entrada = { t0: performance.now() }; foco = -1; fio.esconder(); L.acordar(2400); desenhar(); } };
  };

  // ═══ 4. imposto de renda: a matriz. 2026 dia a dia, uma linha por mês ═══
  AV.matrizAno = (cal, op) => {
    const ANO = op.ano, MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const porDia = new Map(op.pagos.map((q) => [q.t, q])), maior = Math.max(...op.pagos.map((q) => q.v));
    const fino = () => innerWidth <= 860;
    let html = '', k = 0;
    for (let m = 0; m < 12; m++) {
      const dias = new Date(Date.UTC(ANO, m + 1, 0)).getUTCDate();
      html += `<div class="ab-mes" data-m="${m}"><span class="ad-mono">${MES[m]}</span>`;
      for (let d = 1; d <= 31; d++) {
        if (d > dias) { html += '<i class="ab-dia" style="visibility:hidden"></i>'; continue; }
        const t = Date.UTC(ANO, m, d), q = porDia.get(t), cls = ['ab-dia'];
        if (t > op.hoje) cls.push('ab-fut'); if (t === op.hoje) cls.push('ab-hoje');
        if (q) cls.push('ab-pg');
        html += `<i class="${cls.join(' ')}" data-t="${t}"${q ? ` style="--r: ${Math.sqrt(q.v / maior).toFixed(3)}; --k: ${k++}"` : ''}></i>`;
      }
      html += '<b></b></div>';
    }
    cal.innerHTML = html + '<div class="ab-cal-dica" aria-hidden="true"><b></b><span class="ad-mono"></span></div>';
    cal.setAttribute('role', 'img');
    const dica = $('.ab-cal-dica', cal), meses = $$('.ab-mes', cal);
    const tamanho = () => { const f = fino(); $$('.ab-pg', cal).forEach((i) => i.style.setProperty('--s', ((f ? 7 : 10) + +i.style.getPropertyValue('--r') * (f ? 9 : 18)).toFixed(1))); };
    tamanho(); addEventListener('resize', tamanho);
    const api = {
      somar(qtd) {
        meses.forEach((el, m) => { const soma = op.pagos.filter((q) => new Date(q.t).getUTCMonth() === m).reduce((a, q) => a + q.v, 0), b = $('b', el); b.textContent = soma ? AV.reais(soma * qtd) : '—'; b.classList.toggle('ab-zero', !soma); });
        cal.setAttribute('aria-label', op.rotulo(qtd));
        api.qtd = qtd;
      },
    };
    cal.addEventListener('pointermove', (e) => {
      if (!soMouse(e)) return; const dia = e.target.closest('.ab-dia[data-t]'), linha = e.target.closest('.ab-mes');
      meses.forEach((el) => el.classList.toggle('ab-sob', el === linha)); cal.classList.toggle('ab-mirando', !!linha);
      $$('.ab-foco', cal).forEach((x) => x !== dia && x.classList.remove('ab-foco'));
      if (!dia) return dica.classList.remove('ab-on');
      const t = +dia.dataset.t, q = porDia.get(t), r = cal.getBoundingClientRect(), b = dia.getBoundingClientRect();
      const fmt = op.dica(t, q, api.qtd); $('b', dica).textContent = fmt.b; $('span', dica).textContent = fmt.s;
      dica.style.setProperty('--x', `${trava(b.left + b.width / 2 - r.left, 90, r.width - 90)}px`); dica.style.setProperty('--y', `${b.top - r.top + b.height / 2 - (q ? 8 : 2)}px`);
      dica.classList.add('ab-on'); if (q) dia.classList.add('ab-foco');
    });
    cal.addEventListener('pointerleave', () => { meses.forEach((el) => el.classList.remove('ab-sob')); cal.classList.remove('ab-mirando'); dica.classList.remove('ab-on'); $$('.ab-foco', cal).forEach((x) => x.classList.remove('ab-foco')); });
    return api;
  };

  // ═══ 5. Tesouro: a noite em faixas. As barras grossas da bandeira são a conta até o vencimento ═══
  AV.faixasConta = (q, op) => {
    const tela = $('#av-barras', q), P = prancha(tela), dica = $('#ab-dica', q), eixo = $('#ab-eixo', q);
    let entrada = { t0: performance.now() }, foco = -1, geo = null;
    function medirGeo() {
      const { W } = P, fino = W < 700, passo = fino ? 13 : 20, larg = fino ? 6 : 10, px = fino ? 14 : 30;
      const n = Math.max(12, Math.floor((W - 2 * px) / passo)), x0 = (W - (n - 1) * passo - larg) / 2;
      const r = q.getBoundingClientRect(), txt = $('.ab-txt', q).getBoundingClientRect(), ilus = $('.ab-ilus', q).getBoundingClientRect();
      const base = ilus.top - r.top - (fino ? 40 : 46), alto = Math.min(base - 120, txt.bottom - r.top + (fino ? 70 : 64));
      return { n, passo, larg, x0, base, alto, fino };
    }
    function desenhar(s = 0) {
      const { g, W, H } = P; if (!W) return;
      const G = geo = medirGeo(), f = op.fim(), lo = op.valor() - (f.b - op.valor()) * .45, hi = f.b;
      const Y = (v) => G.base - (v - lo) / (hi - lo) * (G.base - G.alto);
      const passou = reduz ? 99 : (performance.now() - entrada.t0) / 1000, luz = reduz ? -1 : ((s * .08) % 1.6) - .3;
      g.clearRect(0, 0, W, H);
      const dias = (i) => Math.round(i / (G.n - 1) * op.DIAS);
      // as fronteiras do IR: fios pontilhados e a alíquota de cada trecho, em cima das barras
      g.font = `400 ${G.fino ? 9.5 : 11}px ${MONO}`; g.textAlign = 'center';
      const trechos = op.trechos(); let ini = 0;
      trechos.forEach((tr, k) => {
        const iA = Math.ceil(ini / op.DIAS * (G.n - 1)), iB = Math.min(G.n - 1, Math.floor(tr.ate / op.DIAS * (G.n - 1)));
        const xa = G.x0 + iA * G.passo, xb = G.x0 + iB * G.passo + G.larg, yTopo = Y(op.conta(op.valor(), Math.min(tr.ate, op.DIAS)));
        if (k) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(xa - (G.passo - G.larg) / 2, yTopo - 30); g.lineTo(xa - (G.passo - G.larg) / 2, G.base + 4); g.stroke(); g.setLineDash([]); }
        if (xb - xa > 46) { g.fillStyle = `rgba(255,210,168,${trava(passou - 1)})`; g.fillText(`IR ${tr.rot}`, (xa + xb) / 2, yTopo - 16); }
        ini = tr.ate + 1;
      });
      for (let i = 0; i < G.n; i++) {
        const u = i / (G.n - 1), d = dias(i), v = op.conta(op.valor(), d), ir = (v - op.valor()) * op.aliq(d), cresce = suave(trava((passou - u * .7) / .9));
        if (cresce <= 0) continue;
        const x = G.x0 + i * G.passo, yv = G.base - (G.base - Y(v)) * cresce, yl = G.base - (G.base - Y(v - ir)) * cresce, ultima = i === G.n - 1, aceso = foco === i, apagado = foco >= 0 && !aceso;
        const brilho = Math.exp(-Math.pow(u - luz, 2) / .006);
        const cor = g.createLinearGradient(0, yl, 0, G.base);
        if (ultima || aceso) { cor.addColorStop(0, 'rgba(255,255,255,.95)'); cor.addColorStop(1, 'rgba(255,255,255,.04)'); }
        else { const a = (apagado ? .1 : .3) + brilho * .45; cor.addColorStop(0, `rgba(${150 + 105 * brilho | 0},${180 + 75 * brilho | 0},255,${a})`); cor.addColorStop(1, 'rgba(120,160,255,0)'); }
        g.fillStyle = cor; g.fillRect(x, yl, G.larg, G.base - yl);
        // a ponta quente: o imposto daquele dia
        g.fillStyle = apagado ? 'rgba(255,214,178,.25)' : ultima || aceso ? '#ffe2c6' : 'rgba(255,214,178,.88)'; g.fillRect(x, yv, G.larg, Math.max(1, yl - yv - 1));
      }
      // o eixo: hoje, os anos e o vencimento
      if (eixo) { eixo.style.top = `${G.base + 12}px`; for (const sp of eixo.children) { const i = Math.round(+sp.dataset.d / op.DIAS * (G.n - 1)); sp.style.left = `${G.x0 + i * G.passo + G.larg / 2}px`; } }
    }
    function mirar(e) {
      if (!soMouse(e) || !geo) return; if (e.target.closest('.ab-txt, .ab-troca')) return soltar();
      const r = tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, G = geo;
      const i = Math.round((x - G.x0 - G.larg / 2) / G.passo); if (i < 0 || i >= G.n || y < G.alto - 50 || y > G.base + 30) return soltar();
      foco = i; const d = Math.round(i / (G.n - 1) * op.DIAS), t = op.dica(d), f = op.fim(), lo = op.valor() - (f.b - op.valor()) * .45, v = op.conta(op.valor(), d);
      $('b', dica).textContent = t.b; $('span', dica).textContent = t.s;
      dica.style.left = `${trava(G.x0 + i * G.passo + G.larg / 2, 120, P.W - 120)}px`; dica.style.top = `${G.base - (v - lo) / (f.b - lo) * (G.base - G.alto)}px`; dica.classList.add('ab-on'); desenhar();
    }
    function soltar() { if (foco === -1) return; foco = -1; dica.classList.remove('ab-on'); desenhar(); }
    q.addEventListener('pointermove', mirar); q.addEventListener('pointerleave', soltar);
    const L = laco(tela, (s) => desenhar(s));
    const refazer = () => { P.medir(); desenhar(); };
    addEventListener('resize', refazer); if (document.fonts) document.fonts.ready.then(refazer);
    return { redesenhar(entra) { if (entra) entrada = { t0: performance.now() - 300 }; L.acordar(2200); desenhar(); } };
  };
})();
