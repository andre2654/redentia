// ——— a família de leitura: o céu, a paisagem de cada página, o sumário que acompanha, as listas
// longas, o brilho dos botões. Copiado da página de referência da identidade e repartido em peças
// que cada página chama. Tudo que se mexe avança pelo relógio e só enquanto está na tela. ———
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (p) => 1 - Math.pow(1 - p, 3);
  const AD = (window.AD = { $, $$, trava, reduz, suave, aoMedir: [], aoQuadro: [] });

  // ——— o céu (o mesmo sombreador da home: amanhecer em data-hora="0", entardecer em "1") ———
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
    const gl = tela.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { tela.style.display = 'none'; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = { tela, gl, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm'), hora: +tela.dataset.hora || 0, vivo: false };
    c.mede = () => { const b = tela.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); tela.width = Math.max(2, b.width * d); tela.height = Math.max(2, b.height * d); gl.viewport(0, 0, tela.width, tela.height); };
    c.pinta = (s) => { gl.uniform2f(c.r, tela.width, tela.height); gl.uniform1f(c.t, s); gl.uniform1f(c.m, c.hora); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    c.mede(); c.pinta(8); ceus.push(c);
    new IntersectionObserver((es) => { c.vivo = es[0].isIntersecting; }).observe(tela);
  }
  $$('.ad-ceu').forEach(ligarCeu);

  // ——— uma tela de desenho do tamanho do pai, com densidade limitada a 2 ———
  AD.tela = (canvas) => {
    const g = canvas.getContext('2d'), T = { canvas, g, W: 0, H: 0 };
    T.mede = () => { const d = Math.min(2, devicePixelRatio || 1); T.W = canvas.offsetWidth; T.H = canvas.offsetHeight; canvas.width = Math.max(1, T.W * d); canvas.height = Math.max(1, T.H * d); g.setTransform(d, 0, 0, d, 0, 0); };
    T.mede(); return T;
  };

  // ——— a serra: o contorno é a série, o corpo é sombra azul que se desfaz na água ———
  // pts: valores; X(i), Y(v): posições; ate: até onde desenhar
  AD.serra = (g, pts, X, Y, chao, opc = {}) => {
    const ate = opc.ate ?? pts.length - 1, W = opc.W;
    const linha = () => { g.beginPath(); g.moveTo(X(0), Y(pts[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(pts[i])); };
    if (opc.corpo !== false) {
      linha(); g.lineTo(X(ate), chao); g.lineTo(X(0), chao); g.closePath();
      const topo = Math.min(...pts.slice(0, ate + 1).map(Y)), corpo = g.createLinearGradient(0, topo, 0, chao);
      corpo.addColorStop(0, `rgba(9,16,58,${opc.forca ?? .8})`); corpo.addColorStop(.45, `rgba(9,16,58,${(opc.forca ?? .8) * .6})`); corpo.addColorStop(1, 'rgba(9,16,58,0)'); g.fillStyle = corpo; g.fill();
      if (W) { g.save(); g.globalCompositeOperation = 'destination-out'; const x1 = X(ate), x0 = x1 - W * .16, some = g.createLinearGradient(x0, 0, x1 + 1, 0); some.addColorStop(0, 'rgba(0,0,0,0)'); some.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = some; g.fillRect(x0, 0, W * .16 + 2, chao + 2); g.restore(); }
    }
    linha(); g.strokeStyle = opc.cor || 'rgba(255,255,255,.72)'; g.lineWidth = opc.larg || 1.2; g.lineJoin = 'round'; g.stroke();
    if (opc.ponto !== false) { const xh = X(ate), yh = Y(pts[ate]); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(xh, yh, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, yh, 3.5, 0, 6.3); g.fill(); }
  };
  // o passeio de semente fixa (o mesmo código dá sempre a mesma serra)
  AD.passeio = (semente, n = 120, vol = .017, tend = .0006) => {
    let s = [...String(semente)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * vol + tend)); return w;
  };

  // ——— a serrinha: a serra em miniatura, ao lado de cada linha de lista (data-serie="1,2,3" ou data-semente) ———
  (() => {
    const alvos = $$('[data-serrinha]'); if (!alvos.length) return;
    const NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute';
    defs.innerHTML = '<defs><linearGradient id="ad-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs);
    for (const el of alvos) {
      const w = el.dataset.serie ? el.dataset.serie.split(',').map(Number) : AD.passeio(el.dataset.semente || 'x', 60, .024, .0008);
      const n = w.length - 1, lo = Math.min(...w), hi = Math.max(...w), pt = w.map((v, i) => `${(i / n * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`), d = 'M' + pt.join(' L');
      el.innerHTML = `<svg class="ad-serrinha" viewBox="0 0 132 30" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L132 30 L0 30 Z"/><path d="${d}"/></svg>`;
    }
  })();

  // ——— o sumário que acompanha: a seção que cruza o terço de cima da tela ganha a bandeira-rio ———
  (() => {
    const links = $$('.ad-sumario a[href^="#"]'); if (!links.length) return;
    const alvos = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
    let atual = null;
    const marcar = () => {
      const linha = innerHeight * .32; let ach = null;
      for (const el of alvos) if (el.getBoundingClientRect().top <= linha) ach = el;
      if (ach === atual) return; atual = ach;
      links.forEach((a) => a.setAttribute('aria-current', String(!!ach && a.hash === '#' + ach.id)));
    };
    addEventListener('scroll', marcar, { passive: true }); AD.aoMedir.push(marcar); marcar();
  })();

  // ——— listas longas: umas oito à vista e o "ver todos" (sem script, tudo aparece) ———
  AD.ligarVer = (b) => {
    const l = document.getElementById(b.dataset.lista); if (!l) return; l.classList.add('ad-curta'); b.hidden = false; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { const curta = l.classList.toggle('ad-curta'); b.textContent = curta ? b.dataset.mais : b.dataset.menos; b.setAttribute('aria-expanded', String(!curta)); });
  };
  $$('.ad-ver[data-lista]').forEach(AD.ligarVer);

  // ——— uma pergunta aberta de cada vez na sanfona ———
  $$('.ad-faq').forEach((f) => f.addEventListener('toggle', (e) => { if (e.target.open) $$('details', f).forEach((d) => { if (d !== e.target) d.open = false; }); }, true));

  // ——— os botões: um brilho azul e quente segue o mouse por dentro ———
  document.addEventListener('pointermove', (e) => {
    const b = e.target.closest && e.target.closest('.ad-bt, .ad-ver'); if (!b || e.pointerType !== 'mouse') return;
    const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // ——— a busca da pílula: o "×" limpa ———
  $$('.ad-busca').forEach((caixa) => { const i = $('input', caixa), x = $('.ad-busca-limpa', caixa); if (!i || !x) return;
    const ver = () => { x.hidden = !i.value; }; i.addEventListener('input', ver); x.addEventListener('click', () => { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); }); ver(); });

  // ——— o que se mexe: o céu e o que cada página pendurou, só enquanto está na tela ———
  const t0 = performance.now();
  function quadro() { const s = (performance.now() - t0) / 1000; for (const c of ceus) if (c.vivo) c.pinta(s); for (const f of AD.aoQuadro) f(s); }
  // pelo relógio, num laço com setTimeout: requestAnimationFrame para quando a aba não está à vista, e o setTimeout não
  if (!reduz) (function laco() { quadro(); setTimeout(laco, 16); })(); else { quadro(); addEventListener('load', quadro); if (document.fonts) document.fonts.ready.then(quadro) }
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { ceus.forEach((c) => c.mede()); AD.aoMedir.forEach((f) => f()); quadro(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => AD.aoMedir.forEach((f) => f()));
})();
