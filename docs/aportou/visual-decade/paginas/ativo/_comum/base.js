// A família das páginas de um ativo: o céu, a bandeira de faixas, o leque dos 2.000 e a serra do
// ativo com o fio de luz do mouse. O céu, as faixas e o leque são os da calculadora de preço teto
// da skill (assets/calculadora); a serra ganhou as gotas dos proventos e a encosta do título.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (p) => 1 - Math.pow(1 - p, 3);
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DIA = 864e5;
  const AV = window.AV = {
    $, $$, trava, reduz, suave,
    reais: (v) => moeda.format(Number.isFinite(v) ? v : 0),
    semRS: (v) => moeda.format(Number.isFinite(v) ? v : 0).replace(/^R\$\s*/, ''),
    num: (v, c = 2) => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }),
    pct: (v, c = 2) => `${AV.num(v * 100, c)}%`,
    data: (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`; },
    mes: (t) => { const d = new Date(t); return `${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`; },
    // "21 ago 2026" ou "21/08/2026" → tempo em UTC
    lerData: (s) => { s = String(s).trim(); let m = s.match(/^(\d{1,2}) (\w{3}) (\d{4})/); if (m) return Date.UTC(+m[3], MESES.indexOf(m[2].toLowerCase()), +m[1]); m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : NaN; },
    lerReais: (s) => { const t = String(s).replace(/[^\d.,-]/g, ''); const n = parseFloat(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(n) ? n : 0; },
    DIA,
  };

  // ——— a série de exemplo: pontes de semente fixa entre âncoras (o mesmo código dá sempre a mesma serra) ———
  AV.ponte = (semente, ancoras, vol = .018) => {
    let s = semente >>> 0; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const out = [];
    for (let a = 0; a < ancoras.length - 1; a++) {
      const [i0, v0] = ancoras[a], [i1, v1] = ancoras[a + 1], L = i1 - i0, w = [0];
      for (let k = 1; k <= L; k++) w.push(w[k - 1] + normal() * vol);
      for (let k = a ? 1 : 0; k <= L; k++) out.push(Math.exp(Math.log(v0) + (k / L) * (Math.log(v1) - Math.log(v0)) + w[k] - (k / L) * w[L]));
    }
    return out;
  };

  // ——— a paisagem: a serra do preço (ou a encosta do título), as gotas de luz dos proventos e o fio do mouse ———
  AV.paisagem = (graf, op) => {
    const tela = $('canvas', graf), g = tela.getContext('2d');
    const fio = document.createElement('div'); fio.className = 'av-fio'; fio.setAttribute('aria-hidden', 'true'); fio.innerHTML = '<i></i><div><b></b><span class="ad-mono"></span></div>'; graf.appendChild(fio);
    const etqs = []; let G = { W: 0, H: 0 }, traco = { p: 1, t0: 0 }, geo = null;
    function medir() { const d = Math.min(2, devicePixelRatio || 1); G.W = tela.offsetWidth; G.H = tela.offsetHeight; tela.width = Math.max(2, G.W * d); tela.height = Math.max(2, G.H * d); g.setTransform(d, 0, 0, d, 0, 0); }
    function desenhar() {
      if (!G.W) medir(); if (!G.W) return;
      const { W, H } = G, pts = op.pontos, n = pts.length - 1, fino = W < 620;
      // as etiquetas cabem à direita da ponta: a serra encolhe se for preciso
      const lista = op.etiquetas ? op.etiquetas() : [];
      while (etqs.length < lista.length) { const s = document.createElement('span'); s.className = 'av-etq ad-mono'; s.setAttribute('aria-hidden', 'true'); graf.appendChild(s); etqs.push(s); }
      etqs.forEach((s, k) => { if (lista[k]) s.textContent = lista[k].txt; });
      const largEtq = Math.max(0, ...etqs.filter((s, k) => lista[k]).map((s) => s.offsetWidth));
      const xf = Math.min(W * (fino ? .62 : .8), W - largEtq - 34), topo = H * (fino ? .46 : .5), pe = H * (fino ? .34 : .26), chao = H * (fino ? .8 : .9);
      const t0 = pts[0].t, t1 = pts[n].t;
      let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
      for (const e of (op.etiquetas ? op.etiquetas() : [])) { lo = Math.min(lo, e.v); hi = Math.max(hi, e.v); }
      if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
      const X = (t) => (t - t0) / (t1 - t0 || 1) * xf, Y = (v) => topo + (1 - (v - lo) / (hi - lo)) * (H - topo - pe);
      const valorEm = (t) => { let i = Math.max(0, pts.findIndex((p) => p.t >= t)); if (i === 0) return pts[0].v; const a = pts[i - 1], b = pts[i]; return a.v + (b.v - a.v) * ((t - a.t) / (b.t - a.t || 1)); };
      geo = { X, Y, xf, chao, valorEm, t0, t1 };
      const ate = Math.max(1, Math.round(suave(traco.p) * n));
      g.clearRect(0, 0, W, H);
      // o corpo: sombra azul que se desfaz na água; o contorno é o preço
      const serra = () => { g.beginPath(); g.moveTo(X(pts[0].t), Y(pts[0].v)); for (let i = 1; i <= ate; i++) g.lineTo(X(pts[i].t), Y(pts[i].v)); };
      serra(); g.lineTo(X(pts[ate].t), chao); g.lineTo(0, chao); g.closePath();
      const corpo = g.createLinearGradient(0, topo, 0, chao); corpo.addColorStop(0, 'rgba(9,16,58,.82)'); corpo.addColorStop(.45, 'rgba(9,16,58,.5)'); corpo.addColorStop(1, 'rgba(9,16,58,0)'); g.fillStyle = corpo; g.fill();
      g.save(); g.globalCompositeOperation = 'destination-out'; const xa = X(pts[ate].t), some = g.createLinearGradient(xa - W * .16, 0, xa, 0); some.addColorStop(0, 'rgba(0,0,0,0)'); some.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = some; g.fillRect(xa - W * .16, 0, W * .16 + 2, H); g.restore();
      serra(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
      // as faixas do imposto (Tesouro): fios pontilhados na água, onde a alíquota muda
      for (const f of (op.marcos || [])) {
        if (f.t <= t0 || f.t >= t1) continue; const x = X(f.t), y = Y(valorEm(f.t));
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, chao); g.stroke(); g.setLineDash([]);
        if (x > xf - 44) continue; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `400 ${fino ? 9 : 10}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillText(f.rotulo, x, Math.min(chao - 8, y + 28));
      }
      // as gotas: cada provento é uma luz que cai do contorno na água, do tamanho do que pagou
      const gotas = (op.gotas || []).filter((q) => q.t >= t0 && q.t <= t1), maior = Math.max(...gotas.map((q) => q.v), 1e-9), feitas = [];
      for (const q of gotas) {
        if (q.t > pts[ate].t) continue;
        const x = X(q.t), y = Y(valorEm(q.t)), comp = 14 + (q.v / maior) * H * (fino ? .1 : .15);
        const luz = g.createLinearGradient(0, y, 0, y + comp); luz.addColorStop(0, 'rgba(255,255,255,.95)'); luz.addColorStop(.35, 'rgba(255,210,168,.75)'); luz.addColorStop(1, 'rgba(255,210,168,0)');
        g.fillStyle = luz; g.fillRect(x - 1, y, 2, comp);
        const halo = g.createRadialGradient(x, y + comp * .9, 0, x, y + comp * .9, 9); halo.addColorStop(0, 'rgba(255,210,168,.45)'); halo.addColorStop(1, 'rgba(255,210,168,0)'); g.fillStyle = halo; g.fillRect(x - 10, y + comp * .9 - 10, 20, 20);
        g.beginPath(); g.arc(x, y, q.vem ? 3.6 : 3, 0, 6.3); if (q.vem) { g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); } else { g.fillStyle = '#fff'; g.fill(); }
        feitas.push({ q, x, y });
      }
      geo.gotas = feitas;
      // a ponta: hoje (ou o vencimento), com halo; e as distâncias marcadas por fio
      const xh = X(pts[ate].t), yh = Y(pts[ate].v);
      if (ate === n) for (const d of (op.distancias ? op.distancias() : [])) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xh, Y(d.de)); g.lineTo(xh, Y(d.ate)); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, Y(d.ate), 3, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(xh, yh, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, yh, 3.5, 0, 6.3); g.fill();
      // as etiquetas em HTML, à direita da ponta; se encostarem, afastam
      const ys = lista.map((e) => Y(e.v)).map((y) => y);
      for (let k = 1; k < ys.length; k++) for (let j = 0; j < k; j++) if (Math.abs(ys[k] - ys[j]) < 24) { const meio = (ys[k] + ys[j]) / 2, s = ys[k] >= ys[j] ? 1 : -1; ys[k] = meio + s * 12; ys[j] = meio - s * 12; }
      etqs.forEach((s, k) => { const e = lista[k]; s.hidden = !e || ate < n; if (!e) return; s.textContent = e.txt; s.classList.toggle('av-etq--clara', !!e.clara); s.style.top = `${ys[k]}px`; s.style.left = `${xh + 14}px`; });
      if (traco.p < 1) { const p = trava((performance.now() - traco.t0) / 1100); traco.p = p; setTimeout(desenhar, 16); }
    }
    function mirar(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return; if (!geo) return;
      const r = graf.getBoundingClientRect(), x = e.clientX - r.left;
      let alvo = null;
      for (const q of geo.gotas || []) if (Math.abs(q.x - x) < 12 && (!alvo || Math.abs(q.x - x) < Math.abs(alvo.x - x))) alvo = q;
      let rotulo;
      if (alvo) rotulo = { x: alvo.x, y: alvo.y, ...op.gotaFmt(alvo.q) };
      else if (x >= 0 && x <= geo.xf + 6) { const t = geo.t0 + trava(x / geo.xf) * (geo.t1 - geo.t0), v = geo.valorEm(t); rotulo = { x: trava(x, 0, geo.xf), y: geo.Y(v), ...op.pontoFmt(t, v) }; }
      if (!rotulo) return soltar();
      fio.style.setProperty('--x', `${rotulo.x}px`); fio.style.setProperty('--y', `${rotulo.y}px`); fio.style.setProperty('--chao', `${geo.chao}px`);
      $('b', fio).textContent = rotulo.b; $('span', fio).textContent = rotulo.s;
      fio.classList.toggle('av-esq', rotulo.x > G.W * .55); fio.classList.add('av-on'); graf.classList.add('av-mirando');
    }
    function soltar() { fio.classList.remove('av-on'); graf.classList.remove('av-mirando'); }
    const zona = op.zona || graf;
    zona.addEventListener('pointermove', (e) => { if (e.target.closest('.av-vidro, .av-texto a, .av-texto button')) return soltar(); mirar(e); });
    zona.addEventListener('pointerleave', soltar);
    addEventListener('resize', () => { medir(); desenhar(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { medir(); desenhar(); });
    const api = {
      redesenhar: (entrada) => { if (entrada && !reduz) { traco.p = 0; traco.t0 = performance.now(); } else traco.p = 1; desenhar(); setTimeout(() => { traco.p = 1; desenhar(); }, 1250); },
      op,
    };
    medir(); api.redesenhar(true);
    return api;
  };

  // ——— o número grande que corre até o valor novo ———
  AV.numero = (el, alvo, fmt) => {
    const de = +el.dataset.mostrado || 0; el.dataset.mostrado = alvo;
    if (reduz || !de) { el.textContent = fmt(alvo); return; }
    const t0 = performance.now(); clearTimeout(el._giro);
    const passo = () => { const p = trava((performance.now() - t0) / 450); el.textContent = fmt(de + (alvo - de) * suave(p)); if (p < 1) el._giro = setTimeout(passo, 16); else el.textContent = fmt(alvo); };
    passo();
  };

  // ——— o céu (copiado da página de referência) ———
  const FRAG = `precision highp float; uniform vec2 r; uniform float t; uniform float m;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*ru(p); p = p*2.03 + 11.7; a *= .5; } return s; }
  void main(){ vec2 uv = gl_FragCoord.xy / r; float asp = r.x / r.y; float hz = .43; vec2 sol = vec2(.5, hz + .03);
    vec3 alto = mix(vec3(.035,.075,.27), vec3(.07,.05,.19), m), meio = mix(vec3(.16,.33,.80), vec3(.46,.24,.44), m), luz = mix(vec3(1.,.80,.62), vec3(1.,.60,.40), m);
    vec3 c;
    if(uv.y > hz){ float y = (uv.y - hz) / (1. - hz);
      c = mix(luz, meio, smoothstep(0., .34, y)); c = mix(c, alto, smoothstep(.26, 1., y));
      float nu = fbm(vec2(uv.x * asp * 1.6 + t * .012, y * 5. + 3.)); c += luz * .22 * smoothstep(.5, .85, nu) * (1. - y) * (1. - y);
      float d = distance(vec2(uv.x * asp, uv.y), vec2(sol.x * asp, sol.y)); c += luz * exp(-d * 7.) * .75; c = mix(c, vec3(1., .97, .92), smoothstep(.02, .014, d));
    } else { float y = (hz - uv.y) / hz; float fundo = 1. / (y + .035);
      float on = fbm(vec2((uv.x - .5) * asp * fundo * .9, fundo * 1.6 + t * .22));
      c = mix(luz * .82, meio * .62, smoothstep(0., .42, y)); c = mix(c, alto * .7, smoothstep(.3, 1., y));
      float dx = (uv.x - sol.x) * asp + (on - .5) * .09 * (y + .08); float rastro = exp(-dx * dx / (.0006 + y * y * .05));
      c += luz * rastro * (.25 + .75 * smoothstep(.42, .78, on)) * (1. - y * .55); c += (on - .5) * .05 * (1. - y);
      c = mix(c, luz, smoothstep(.012, 0., y) * .5);
    }
    vec2 q = uv - .5; c *= 1. - dot(q, q) * .55; gl_FragColor = vec4(c, 1.); }`;
  const ceus = [];
  function ligarCeu(tela) {
    const gl = tela.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { tela.style.display = 'none'; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = { tela, gl, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm'), hora: +tela.dataset.hora, vivo: false };
    c.mede = () => { const b = tela.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); tela.width = Math.max(2, b.width * d); tela.height = Math.max(2, b.height * d); gl.viewport(0, 0, tela.width, tela.height); };
    c.pinta = (s) => { gl.uniform2f(c.r, tela.width, tela.height); gl.uniform1f(c.t, s); gl.uniform1f(c.m, c.hora); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    c.mede(); c.pinta(8); ceus.push(c);
    new IntersectionObserver((es) => { c.vivo = es[0].isIntersecting; }).observe(tela);
  }

  // ——— a bandeira de faixas atrás do cartão (copiada da página de referência) ———
  const BAND = (() => {
    const c = document.createElement('canvas').getContext('2d'), forma = new Path2D('M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'), N = 200, topo = new Float32Array(N + 1), base = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { const x = 408.2 + i / N * 65.4; let a = -1, b = -1; for (let y = -8; y <= 44; y += .2) if (c.isPointInPath(forma, x, y)) { if (a < 0) a = y; b = y; } topo[i] = a < 0 ? 2 : (a + 8) / 52; base[i] = a < 0 ? 2 : (b + 8) / 52; }
    return { N, topo, base };
  })();
  let faixas = [];
  function medirFaixas() { for (const f of faixas) { const d = Math.min(2, devicePixelRatio || 1); f.W = f.tela.offsetWidth; f.H = f.tela.offsetHeight; f.tela.width = Math.max(2, f.W * d); f.tela.height = Math.max(2, f.H * d); f.g.setTransform(d, 0, 0, d, 0, 0); } }
  function camada(f, s, o) {
    const { g, W, H } = f, fw = W * o.larg, fh = H * o.alt, fx = (W - fw) * o.px, fy = (H - fh) * o.py, luz = ((s * .09 + o.atraso) % 1.5) - .25;
    for (let x = (fx % o.passo + o.passo) % o.passo - o.passo; x < W; x += o.passo) {
      const u = (x - fx) / fw; if (u < 0 || u > 1) continue; const i = Math.round(u * BAND.N), t = BAND.topo[i]; if (t > 1) continue;
      const onda = (Math.sin(u * 5.2 - s * 1.1 + f.fase + o.atraso * 6) * .05 + Math.sin(u * 11 - s * 2 + f.fase) * .016) * H * (.1 + u * 1.2);
      const y1 = fy + t * fh + onda, y2 = fy + BAND.base[i] * fh + onda * 1.2, brilho = Math.exp(-Math.pow(u - luz, 2) / .008);
      const cor = g.createLinearGradient(0, y1, 0, y2); cor.addColorStop(0, `rgba(${14 + 23 * brilho | 0},${13 + 86 * brilho | 0},${11 + 224 * brilho | 0},${(.13 + .34 * brilho) * o.forca})`); cor.addColorStop(1, `rgba(14,13,11,${.035 * o.forca})`);
      g.fillStyle = cor; g.fillRect(x, y1, o.barra, Math.max(0, y2 - y1));
    }
  }
  function pintarFaixas(s) { for (const f of faixas) { if (!f.vivo && s) continue; f.g.clearRect(0, 0, f.W, f.H); camada(f, s, { larg: .9, alt: 1.05, px: -.9, py: 1.9, passo: 11, barra: 3, forca: .45, atraso: .45 }); camada(f, s, { larg: 1.04, alt: 1.12, px: .5, py: .3, passo: 17, barra: 5, forca: 1, atraso: 0 }); } }

  // ——— os 2.000: o leque que se abre de um ponto de luz, ao chegar (copiado da calculadora) ———
  function ligarLeque(lq) {
    const L = { feito: false };
    function leque(parado) {
      const d = Math.min(2, devicePixelRatio || 1), W = lq.offsetWidth, H = lq.offsetHeight; if (!W) return;
      lq.width = W * d; lq.height = H * d; const c = lq.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      let s = 20261211; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
      const fino = W < 700, x0 = fino ? 22 : W * .44, y0 = fino ? 104 : H * .44, alt = fino ? 190 : H, n = 64, larg = W - x0, caminhos = [];
      for (let k = 0; k < 420; k++) { const ys = new Float32Array(n + 1); let y = y0; ys[0] = y0; for (let i = 1; i <= n; i++) { y += normal() * alt * .024 - alt * .0018; ys[i] = y; } ys.f = .55 + acaso() * .45; caminhos.push(ys); }
      const x = (i) => x0 + i / n * larg, t0 = performance.now();
      const pintar = (p) => {
        c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.lineWidth = .8;
        for (const ys of caminhos) { const ate = Math.round(trava(p / ys.f) * n); if (!ate) continue; c.strokeStyle = 'rgba(120,165,255,.085)'; c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i <= ate; i++) c.lineTo(x(i), ys[i]); c.stroke(); }
        c.globalCompositeOperation = 'source-over'; const ate = Math.round(trava(p / .8) * n);
        c.shadowColor = 'rgba(160,195,255,.95)'; c.shadowBlur = 14; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0);
        for (let i = 1; i <= ate; i++) c.lineTo(x(i), y0 - i * alt * .0018 + Math.sin(i * .2) * 3); c.stroke(); c.shadowBlur = 0;
        const luz = c.createRadialGradient(x0, y0, 0, x0, y0, 70); luz.addColorStop(0, 'rgba(255,255,255,.95)'); luz.addColorStop(.12, 'rgba(160,195,255,.5)'); luz.addColorStop(1, 'rgba(60,110,255,0)'); c.fillStyle = luz; c.beginPath(); c.arc(x0, y0, 70, 0, 6.3); c.fill();
      };
      if (reduz || parado) return pintar(1);
      const passo = () => { const p = trava((performance.now() - t0) / 2200); pintar(suave(p)); if (p < 1) setTimeout(passo, 16); };
      passo();
    }
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !L.feito) { L.feito = true; o.disconnect(); leque(); } }, { threshold: .3 }).observe(lq);
    addEventListener('resize', () => { if (L.feito) leque(true); });
  }

  // ——— a serrinha de cada empresa numa lista: o mesmo passeio, em miniatura ———
  function serrinhas() {
    const itens = $$('[data-serrinha]'); if (!itens.length) return;
    const NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute';
    defs.innerHTML = '<defs><linearGradient id="ad-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs);
    for (const el of itens) {
      const t = el.dataset.serrinha; let s = [...t].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7); const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
      const n = 60, w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * .024 + .0008));
      const lo = Math.min(...w), hi = Math.max(...w), d = 'M' + w.map((v, i) => `${(i / n * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join(' L');
      el.outerHTML = `<svg class="ad-serrinha" viewBox="0 0 132 30" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L132 30 L0 30 Z"/><path d="${d}"/></svg>`;
    }
  }

  // ——— ligar tudo ———
  function iniciar() {
    $$('.ad-ceu').forEach(ligarCeu);
    faixas = $$('.ad-faixas').map((tela) => ({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6 }));
    faixas.forEach((f) => new IntersectionObserver((es) => { f.vivo = es[0].isIntersecting; }).observe(f.tela));
    medirFaixas(); pintarFaixas(0);
    $$('.ad-cen-leque').forEach(ligarLeque);
    serrinhas();
    // listas grandes: oito à vista e o "ver todas" (sem script, tudo aparece)
    $$('.ad-ver[data-lista]').forEach((b) => { const l = document.getElementById(b.dataset.lista); if (!l) return; l.classList.add('ad-curta'); b.hidden = false; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => { const curta = l.classList.toggle('ad-curta'); b.textContent = curta ? b.dataset.mais : b.dataset.menos; b.setAttribute('aria-expanded', String(!curta)); }); });
    // as barras sobem quando chegam
    $$('.av-barras').forEach((b) => { if (reduz) return; b.classList.add('av-espera'); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); requestAnimationFrame(() => b.classList.remove('av-espera')); } }, { threshold: .3 }).observe(b); setTimeout(() => b.classList.remove('av-espera'), 6000); });
    // o brilho dos botões segue o mouse
    $$('.ad-bt').forEach((b) => b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`); }));
    // o que se mexe: as faixas e o céu, só enquanto estão na tela (pelo relógio, para não parar em segundo plano)
    const t0 = performance.now();
    const quadro = () => { const s = (performance.now() - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); if (!reduz) setTimeout(quadro, 33); };
    quadro();
    let espera = 0;
    addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medirFaixas(); ceus.forEach((c) => c.mede()); }, 120); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
