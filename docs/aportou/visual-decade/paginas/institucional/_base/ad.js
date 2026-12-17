// A base viva das páginas institucionais: o céu na placa de vídeo, a bandeira de faixas, a luz dos
// botões e o aviso de cookies. Copiado da home de referência; o laço anda pelo relógio
// (performance.now() num setTimeout), não por requestAnimationFrame encadeado, para não parar com a
// aba em segundo plano. Cada página pendura o que é dela em AD.quadro(fn).
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = (p, a, b) => { const t = trava((p - a) / (b - a)); return t * t * (3 - 2 * t); };
  const AD = window.AD = { $, $$, trava, reduz, fx, passos: [], medidas: [] };
  AD.quadro = (fn) => AD.passos.push(fn);
  AD.aoMedir = (fn) => AD.medidas.push(fn);

  // ——— o céu e a água parada (m: 0 amanhecer, 1 entardecer) ———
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
  const ceus = AD.ceus = [];
  function ligarCeu(tela) {
    const gl = tela.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { tela.style.display = 'none'; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = { tela, gl, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm'), vivo: false };
    c.mede = () => { const b = tela.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); tela.width = Math.max(2, b.width * d); tela.height = Math.max(2, b.height * d); gl.viewport(0, 0, tela.width, tela.height); };
    c.pinta = (s) => { gl.uniform2f(c.r, tela.width, tela.height); gl.uniform1f(c.t, s); gl.uniform1f(c.m, +tela.dataset.hora || 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    c.mede(); c.pinta(8); ceus.push(c);
    new IntersectionObserver((es) => { c.vivo = es[0].isIntersecting; }).observe(tela);
  }
  $$('.ad-ceu').forEach(ligarCeu);

  // ——— a bandeira de faixas: barras verticais que desenham a bandeirinha e tremulam presas no mastro ———
  const BAND = (() => {
    const c = document.createElement('canvas').getContext('2d'), forma = new Path2D('M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'), N = 200, topo = new Float32Array(N + 1), base = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { const x = 408.2 + i / N * 65.4; let a = -1, b = -1; for (let y = -8; y <= 44; y += .2) if (c.isPointInPath(forma, x, y)) { if (a < 0) a = y; b = y; } topo[i] = a < 0 ? 2 : (a + 8) / 52; base[i] = a < 0 ? 2 : (b + 8) / 52; }
    return { N, topo, base };
  })();
  const faixas = $$('.ad-faixas').map((tela) => ({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6, claro: tela.dataset.tom === 'claro', escala: +tela.dataset.escala || 1 }));
  function medirFaixas() { for (const f of faixas) { const d = Math.min(2, devicePixelRatio || 1); f.W = f.tela.offsetWidth; f.H = f.tela.offsetHeight; f.tela.width = Math.max(2, f.W * d); f.tela.height = Math.max(2, f.H * d); f.g.setTransform(d, 0, 0, d, 0, 0); } }
  function camada(f, s, o) {
    const { g, W, H } = f, fw = W * o.larg, fh = H * o.alt, fx0 = (W - fw) * o.px, fy = (H - fh) * o.py, luz = ((s * .09 + o.atraso) % 1.5) - .25, passo = o.passo * f.escala, barra = o.barra * f.escala;
    for (let x = (fx0 % passo + passo) % passo - passo; x < W; x += passo) {
      const u = (x - fx0) / fw; if (u < 0 || u > 1) continue; const i = Math.round(u * BAND.N), t = BAND.topo[i]; if (t > 1) continue;
      const onda = (Math.sin(u * 5.2 - s * 1.1 + f.fase + o.atraso * 6) * .05 + Math.sin(u * 11 - s * 2 + f.fase) * .016) * H * (.1 + u * 1.2);
      const y1 = fy + t * fh + onda, y2 = fy + BAND.base[i] * fh + onda * 1.2, brilho = Math.exp(-Math.pow(u - luz, 2) / .008);
      const cor = g.createLinearGradient(0, y1, 0, y2);
      if (f.claro) { cor.addColorStop(0, `rgba(${200 + 55 * (1 - brilho) | 0},${220 + 35 * (1 - brilho) | 0},255,${(.1 + .28 * brilho) * o.forca})`); cor.addColorStop(1, `rgba(255,255,255,${.02 * o.forca})`); }
      else { cor.addColorStop(0, `rgba(${14 + 23 * brilho | 0},${13 + 86 * brilho | 0},${11 + 224 * brilho | 0},${(.13 + .34 * brilho) * o.forca})`); cor.addColorStop(1, `rgba(14,13,11,${.035 * o.forca})`); }
      g.fillStyle = cor; g.fillRect(x, y1, barra, Math.max(0, y2 - y1));
    }
  }
  function pintarFaixas(s, todas) { for (const f of faixas) { if (!f.vivo && !todas) continue; f.g.clearRect(0, 0, f.W, f.H); camada(f, s, { larg: .9, alt: 1.05, px: -.9, py: 1.9, passo: 11, barra: 3, forca: .45, atraso: .45 }); camada(f, s, { larg: 1.04, alt: 1.12, px: .5, py: .3, passo: 17, barra: 5, forca: 1, atraso: 0 }); } }
  faixas.forEach((f) => new IntersectionObserver((es) => { f.vivo = es[0].isIntersecting; }).observe(f.tela));

  // ——— o laço, pelo relógio ———
  const t0 = performance.now();
  function laco() {
    const s = (performance.now() - t0) / 1000;
    pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); for (const fn of AD.passos) fn(s);
    if (!reduz) setTimeout(laco, 16);
  }
  setTimeout(laco, 0);

  // ——— a luz dos botões segue o ponteiro ———
  addEventListener('pointermove', (e) => { const b = e.target.closest && e.target.closest('.ad-bt'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });

  // ——— o aviso de cookies: aparece para quem ainda não escolheu; "Preferências de cookies" reabre ———
  const aviso = $('#ad-consent');
  if (aviso) {
    const ler = () => { try { return localStorage.getItem('ad-consent'); } catch { return null; } };
    const estado = $('[data-consent-estado]', aviso);
    const mostrar = () => { const v = ler(); if (estado) estado.textContent = v === 'aceito' ? 'Hoje: você aceitou.' : v === 'recusado' ? 'Hoje: você recusou.' : ''; aviso.hidden = false; };
    $$('[data-consent]', aviso).forEach((b) => b.addEventListener('click', () => { try { localStorage.setItem('ad-consent', b.dataset.consent); } catch {} aviso.hidden = true; document.dispatchEvent(new CustomEvent('ad-consent')); }));
    $$('[data-reabrir-cookies]').forEach((b) => b.addEventListener('click', mostrar));
    AD.consent = ler;
  }

  function medir() { medirFaixas(); pintarFaixas((performance.now() - t0) / 1000, true); ceus.forEach((c) => { c.mede(); c.pinta((performance.now() - t0) / 1000); }); AD.medidas.forEach((fn) => fn()); }
  addEventListener('resize', medir); (document.fonts ? document.fonts.ready : Promise.resolve()).then(medir); medir();
  AD.medir = medir;
})();
