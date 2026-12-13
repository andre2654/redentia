// ——— a base das páginas: céu, faixas, serra, leque dos 2.000, listas, botões. Copiada da calculadora de
// preço teto da identidade (assets/calculadora), juntando os blocos e deixando a serra genérica ———
const AD = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (p) => 1 - Math.pow(1 - p, 3);

  // ——— números no formato brasileiro ———
  const nf = (v, min = 0, max = min) => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { minimumFractionDigits: min, maximumFractionDigits: max });
  const reais = (v) => 'R$\u00a0' + nf(Math.round(v));
  const centavos = (v) => 'R$\u00a0' + nf(Math.round(v * 100) / 100, 2);
  const pct = (fr, c = 2) => nf(fr * 100, c) + '%';
  const curto = (v) => { const a = Math.abs(v); if (a >= 1e6) return 'R$\u00a0' + nf(v / 1e6, 0, 2) + '\u00a0mi'; if (a >= 1e4) return 'R$\u00a0' + nf(v / 1e3, 0, 1) + '\u00a0mil'; return reais(v); };
  // "13,65" ou "13.65" ou "10.000" (milhar) → número; vazio ou lixo → NaN
  const ler = (texto, milhar = false) => { let s = String(texto ?? '').trim().replace(/\s|R\$|%/g, ''); if (!s) return NaN; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (milhar) s = s.replace(/\./g, ''); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };

  // ——— o número grande gira até o novo valor ———
  const giros = new WeakMap();
  function girar(el, alvo, fmt) {
    const antes = giros.get(el); if (antes) cancelAnimationFrame(antes.raf);
    const de = antes ? antes.v : NaN, t0 = performance.now();
    if (reduz || !Number.isFinite(de) || !Number.isFinite(alvo)) { el.textContent = fmt(alvo); giros.set(el, { v: alvo, raf: 0 }); return; }
    const st = { v: de, raf: 0 }; giros.set(el, st);
    const passo = (agora) => { const p = trava((agora - t0) / 450); st.v = de + (alvo - de) * suave(p); el.textContent = fmt(st.v); if (p < 1) st.raf = requestAnimationFrame(passo); else { st.v = alvo; el.textContent = fmt(alvo); } };
    st.raf = requestAnimationFrame(passo);
  }

  // ——— a serra: a conta da página vira o contorno no horizonte, na frente do sol; o fio de luz é a referência.
  // cfg = { pts: [valores], fio: número (fio reto) ou [valores] (fio que anda), etqA: texto (na ponta da serra),
  //         etqB: texto (na ponta do fio), aria, marco: índice do ponto de luz (padrão: o último) } ———
  const serra = { tela: null, g: null, W: 0, H: 0, cfg: null, p: 1, t0: 0 };
  function medirSerra() { const t = serra.tela; if (!t) return; const d = Math.min(2, devicePixelRatio || 1); serra.W = t.offsetWidth; serra.H = t.offsetHeight; t.width = serra.W * d; t.height = serra.H * d; serra.g.setTransform(d, 0, 0, d, 0, 0); }
  // a abertura própria de cada página: recebe a mesma conta que a serra recebia e desenha a sua cena
  let gancho = null, ultimo = null
  const abertura = (fn) => { gancho = fn }
  function desenharSerra(cfg, entrada) {
    if (gancho) { if (cfg) ultimo = cfg; if (ultimo) gancho(ultimo, !!(cfg && entrada)); return }
    if (!serra.tela) { serra.tela = $('#pt-linha'); if (!serra.tela) return; serra.g = serra.tela.getContext('2d'); }
    if (cfg) { serra.cfg = cfg; if (entrada) { serra.p = reduz ? 1 : 0; serra.t0 = performance.now(); } }
    const c = serra.cfg; if (!c) return;
    if (!serra.W) medirSerra(); const { W, H, g } = serra; if (!W) return;
    const pts = c.pts, n = pts.length - 1, fio = Array.isArray(c.fio) ? c.fio : c.fio != null ? pts.map(() => c.fio) : null;
    const estreito = serra.tela.offsetWidth < 620, tA = (estreito && c.etqAc) || c.etqA || '', tB = (estreito && c.etqBc) || c.etqB || '';
    const ea0 = $('#pt-etq-a'), eb0 = $('#pt-etq-b'); if (ea0) ea0.textContent = tA; if (eb0) eb0.textContent = tB;
    const larg = Math.max(ea0?.offsetWidth || 0, eb0?.offsetWidth || 0);
    const fino = W < 620, xEt0 = W - 12 - larg, xf = fino ? xEt0 - 22 : Math.min(W * .8, W - larg - 34), topo = H * .5, pe = H * (fino ? .3 : .26), chao = H * (fino ? .86 : .9);
    let lo = Math.min(...pts), hi = Math.max(...pts); if (fio) { lo = Math.min(lo, ...fio); hi = Math.max(hi, ...fio); }
    if (c.zero) lo = Math.min(lo, 0);
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const X = (i) => i / n * xf, Y = (v) => topo + (1 - (v - lo) / (hi - lo)) * (H - topo - pe);
    const ate = Math.max(1, Math.round(suave(serra.p) * n)), marco = Math.min(ate, c.marco ?? n);
    g.clearRect(0, 0, W, H);
    // o fio de luz pontilhado: reto atravessa a tela; o que anda vai até a ponta da serra
    if (fio) {
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath();
      if (!Array.isArray(c.fio)) { g.moveTo(0, Y(c.fio)); g.lineTo(W, Y(c.fio)); }
      else { g.moveTo(X(0), Y(fio[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(fio[i])); }
      g.stroke(); g.setLineDash([]);
    }
    // a serra: o contorno é a conta; o corpo é sombra azul que se desfaz na água
    const contorno = () => { g.beginPath(); g.moveTo(X(0), Y(pts[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(pts[i])); };
    contorno(); g.lineTo(X(ate), chao); g.lineTo(0, chao); g.closePath();
    const corpo = g.createLinearGradient(0, topo, 0, chao); corpo.addColorStop(0, 'rgba(9,16,58,.82)'); corpo.addColorStop(.45, 'rgba(9,16,58,.5)'); corpo.addColorStop(1, 'rgba(9,16,58,0)'); g.fillStyle = corpo; g.fill();
    // o corpo se desfaz antes da ponta, para não acabar num corte reto
    g.save(); g.globalCompositeOperation = 'destination-out'; const some = g.createLinearGradient(X(ate) - W * .16, 0, X(ate), 0); some.addColorStop(0, 'rgba(0,0,0,0)'); some.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = some; g.fillRect(X(ate) - W * .16, 0, W * .16 + 2, H); g.restore();
    contorno(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
    const xm = X(marco), ym = Y(pts[marco]);
    // a distância entre a serra e o fio, na ponta: é o que a conta responde
    if (fio && ate === n) { const yf = Y(fio[marco]); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xm, ym); g.lineTo(xm, yf); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xm, yf, 3, 0, 6.3); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(xm, ym, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xm, ym, 3.5, 0, 6.3); g.fill();
    // as etiquetas, em HTML para a letra sair nítida; se encostarem, afastam
    const ea = $('#pt-etq-a'), eb = $('#pt-etq-b');
    let ya = ym, yb = fio ? Y(fio[marco]) : -99;
    if (fio && tB && Math.abs(ya - yb) < 26) { const meio = (ya + yb) / 2, s = ya <= yb ? -1 : 1; ya = meio + s * 13; yb = meio - s * 13; }
    const xEt = fino ? xEt0 : Math.min(xm + 14, xEt0);
    if (ea) { ea.hidden = !tA; ea.textContent = tA; ea.style.top = `${ya}px`; ea.style.left = `${xEt}px`; }
    if (eb) { eb.hidden = !(fio && tB); eb.textContent = tB; eb.style.top = `${yb}px`; eb.style.left = `${xEt}px`; }
    const graf = $('#pt-graf'); if (graf && c.aria) graf.setAttribute('aria-label', c.aria);
    if (serra.p < 1) setTimeout(() => { serra.p = trava((performance.now() - serra.t0) / 1100); desenharSerra(); }, 16);
  }

  // ——— o céu (o sombreador da página de referência) ———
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
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = { tela, gl, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm'), hora: +tela.dataset.hora, vivo: false };
    c.mede = () => { const b = tela.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); tela.width = Math.max(2, b.width * d); tela.height = Math.max(2, b.height * d); gl.viewport(0, 0, tela.width, tela.height); };
    c.pinta = (s) => { gl.uniform2f(c.r, tela.width, tela.height); gl.uniform1f(c.t, s); gl.uniform1f(c.m, c.hora); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    c.mede(); c.pinta(8); ceus.push(c);
    new IntersectionObserver((es) => { c.vivo = es[0].isIntersecting; }).observe(tela);
  }

  // ——— a bandeira de faixas atrás do cartão (da página de referência) ———
  const BAND = (() => {
    const c = document.createElement('canvas').getContext('2d'), forma = new Path2D('M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'), N = 200, topo = new Float32Array(N + 1), base = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { const x = 408.2 + i / N * 65.4; let a = -1, b = -1; for (let y = -8; y <= 44; y += .2) if (c.isPointInPath(forma, x, y)) { if (a < 0) a = y; b = y; } topo[i] = a < 0 ? 2 : (a + 8) / 52; base[i] = a < 0 ? 2 : (b + 8) / 52; }
    return { N, topo, base };
  })();
  let faixas = [];
  function medirFaixas() { for (const f of faixas) { const d = Math.min(2, devicePixelRatio || 1); f.W = f.tela.offsetWidth; f.H = f.tela.offsetHeight; f.tela.width = f.W * d; f.tela.height = f.H * d; f.g.setTransform(d, 0, 0, d, 0, 0); } }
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
  function pintarFaixas(s, forcar) { for (const f of faixas) { if (!f.vivo && !forcar) continue; f.g.clearRect(0, 0, f.W, f.H); camada(f, s, { larg: .9, alt: 1.05, px: -.9, py: 1.9, passo: 11, barra: 3, forca: .45, atraso: .45 }); camada(f, s, { larg: 1.04, alt: 1.12, px: .5, py: .3, passo: 17, barra: 5, forca: 1, atraso: 0 }); } }

  // ——— os 2.000: o leque que se abre de um ponto de luz, ao chegar ———
  function leque(lq, parado) {
    const d = Math.min(2, devicePixelRatio || 1), W = lq.offsetWidth, H = lq.offsetHeight; if (!W) return;
    lq.width = W * d; lq.height = H * d; const c = lq.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    let s = 20261211; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const fino = W < 700, x0 = fino ? 22 : W * .44, y0 = fino ? 110 : H * .44, alt = fino ? 190 : H, n = 64, larg = W - x0, caminhos = [];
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

  // ——— a serrinha: a curva de uma conta em miniatura (SVG 132×30), com o fio opcional ———
  function serrinha(vals, fio) {
    const NS = 'http://www.w3.org/2000/svg';
    if (!document.getElementById('ad-serrinha-g')) { const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute'; defs.setAttribute('aria-hidden', 'true'); defs.innerHTML = '<defs><linearGradient id="ad-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs); }
    const todos = fio ? vals.concat(fio) : vals, lo = Math.min(...todos), hi = Math.max(...todos), n = vals.length - 1;
    const p = (arr) => 'M' + arr.map((v, i) => `${(i / n * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join(' L');
    const d = p(vals), svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ad-serrinha'); svg.setAttribute('viewBox', '0 0 132 30'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path d="${d} L132 30 L0 30 Z"/><path d="${d}"/>${fio ? `<path class="ad-serrinha-fio" d="${p(fio)}"/>` : ''}`;
    return svg;
  }

  // ——— listas grandes: oito à vista e o "ver todas" (sem script, tudo aparece) ———
  function verMais() {
    $$('.ad-ver[data-lista]').forEach((b) => { const l = document.getElementById(b.dataset.lista); if (!l) return; l.classList.add('ad-curta'); b.hidden = false; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => { const curta = l.classList.toggle('ad-curta'); b.textContent = curta ? b.dataset.mais : b.dataset.menos; b.setAttribute('aria-expanded', String(!curta)); }); });
  }

  // ——— o brilho que segue o mouse dentro dos botões ———
  function brilho() { document.addEventListener('pointermove', (e) => { const b = e.target.closest && e.target.closest('.ad-bt'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`); }, { passive: true }); }

  // ——— a escolha da pílula: botões com aria-pressed num grupo ———
  function grupo(sel, aoEscolher) {
    const bs = $$(sel); bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aoEscolher(b.dataset.v, b); }));
    return (v) => bs.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === String(v))));
  }

  function iniciar() {
    $$('.ad-ceu').forEach(ligarCeu);
    faixas = $$('.ad-faixas').map((tela) => ({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6 }));
    faixas.forEach((f) => new IntersectionObserver((es) => { f.vivo = es[0].isIntersecting; }).observe(f.tela));
    medirFaixas(); pintarFaixas(4, true);
    const lq = $('#cen-leque'), L = { feito: false };
    if (lq) new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !L.feito) { L.feito = true; o.disconnect(); leque(lq); } }, { threshold: .3 }).observe(lq);
    verMais(); brilho();
    // o que se mexe: as faixas e o céu, só enquanto estão na tela; pelo relógio, para não parar em segundo plano
    const t0 = performance.now();
    const quadro = () => { const s = (performance.now() - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); };
    if (!reduz) { const laco = () => { quadro(); setTimeout(laco, 33); }; laco(); }
    let espera = 0;
    addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medirFaixas(); pintarFaixas((performance.now() - t0) / 1000, true); ceus.forEach((c) => { c.mede(); c.pinta(8); }); medirSerra(); desenharSerra(); if (L.feito) leque(lq, true); }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { medirSerra(); desenharSerra(); });
  }

  return { $, $$, trava, reduz, suave, abertura, nf, reais, centavos, pct, curto, ler, girar, desenharSerra, medirSerra, serrinha, grupo, iniciar };
})();
