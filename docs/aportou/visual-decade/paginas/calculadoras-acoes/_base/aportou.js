// Base da família de calculadoras de ações e imposto. O céu, a bandeira de faixas, o leque dos 2.000 e o "ver todas"
// foram copiados por script da página aprovada do preço teto (skill aportou-identidade, assets/calculadora).
// A serra (a paisagem que é a conta) foi generalizada a partir da mesma página. Cada página chama AD.* no fim.
window.AD = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (p) => 1 - Math.pow(1 - p, 3);
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const brl = (v) => moeda.format(Number.isFinite(v) ? v : 0).replace(/ /g, ' ');
  const brl0 = (v) => brl(v).replace(/,00$/, '');
  const curto = (v) => { const a = Math.abs(v); return a >= 1e6 ? `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi` : a >= 1e3 ? `R$ ${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : brl0(v); };
  const pct = (v, c = 2) => `${(Number.isFinite(v) ? v : 0).toFixed(c).replace('.', ',')}%`;
  const ler = (txt) => { const s = String(txt).trim().replace(/[^\d.,-]/g, ''); const n = parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return Number.isFinite(n) ? n : 0; };
  const semente = (txt) => [...String(txt)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const passeio = (txt, n = 120, vol = .017, deriva = .0006) => { let s = semente(txt); const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2; const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * vol + deriva)); return w; };

  // ——— o céu do fecho (copiado da página de referência) ———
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
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('céu: ' + gl.getProgramInfoLog(pr)); tela.style.display = 'none'; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const c = { tela, gl, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm'), hora: +tela.dataset.hora, vivo: false };
    c.mede = () => { const b = tela.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); tela.width = Math.max(2, b.width * d); tela.height = Math.max(2, b.height * d); gl.viewport(0, 0, tela.width, tela.height); };
    c.pinta = (s) => { gl.uniform2f(c.r, tela.width, tela.height); gl.uniform1f(c.t, s); gl.uniform1f(c.m, c.hora); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    c.mede(); c.pinta(8); ceus.push(c);
    new IntersectionObserver((es) => { c.vivo = es[0].isIntersecting; }).observe(tela);
  }
  $$('.ad-ceu').forEach(ligarCeu);

  // ——— a bandeira de faixas atrás do cartão (copiada da página de referência) ———
  const BAND = (() => { // o contorno da bandeira, lido uma vez: para cada coluna, onde ela começa e acaba
    const c = document.createElement('canvas').getContext('2d'), forma = new Path2D('M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'), N = 200, topo = new Float32Array(N + 1), base = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { const x = 408.2 + i / N * 65.4; let a = -1, b = -1; for (let y = -8; y <= 44; y += .2) if (c.isPointInPath(forma, x, y)) { if (a < 0) a = y; b = y; } topo[i] = a < 0 ? 2 : (a + 8) / 52; base[i] = a < 0 ? 2 : (b + 8) / 52; }
    return { N, topo, base };
  })();
  const faixas = $$('.ad-faixas').map((tela) => ({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6 }));
  function medirFaixas() { for (const f of faixas) { const d = Math.min(2, devicePixelRatio || 1); f.W = f.tela.offsetWidth; f.H = f.tela.offsetHeight; f.tela.width = f.W * d; f.tela.height = f.H * d; f.g.setTransform(d, 0, 0, d, 0, 0); } }
  function camada(f, s, o) {
    const { g, W, H } = f, fw = W * o.larg, fh = H * o.alt, fx = (W - fw) * o.px, fy = (H - fh) * o.py, luz = ((s * .09 + o.atraso) % 1.5) - .25;
    for (let x = (fx % o.passo + o.passo) % o.passo - o.passo; x < W; x += o.passo) {
      const u = (x - fx) / fw; if (u < 0 || u > 1) continue; const i = Math.round(u * BAND.N), t = BAND.topo[i]; if (t > 1) continue;
      // a onda cresce do mastro para a ponta; duas ondas somadas dão o tremular
      const onda = (Math.sin(u * 5.2 - s * 1.1 + f.fase + o.atraso * 6) * .05 + Math.sin(u * 11 - s * 2 + f.fase) * .016) * H * (.1 + u * 1.2);
      const y1 = fy + t * fh + onda, y2 = fy + BAND.base[i] * fh + onda * 1.2, brilho = Math.exp(-Math.pow(u - luz, 2) / .008);
      const cor = g.createLinearGradient(0, y1, 0, y2); cor.addColorStop(0, `rgba(${14 + 23 * brilho | 0},${13 + 86 * brilho | 0},${11 + 224 * brilho | 0},${(.13 + .34 * brilho) * o.forca})`); cor.addColorStop(1, `rgba(14,13,11,${.035 * o.forca})`);
      g.fillStyle = cor; g.fillRect(x, y1, o.barra, Math.max(0, y2 - y1));
    }
  }
  function pintarFaixas(s) { for (const f of faixas) { if (!f.vivo && s) continue; f.g.clearRect(0, 0, f.W, f.H); camada(f, s, { larg: .9, alt: 1.05, px: -.9, py: 1.9, passo: 11, barra: 3, forca: .45, atraso: .45 }); camada(f, s, { larg: 1.04, alt: 1.12, px: .5, py: .3, passo: 17, barra: 5, forca: 1, atraso: 0 }); } }
  faixas.forEach((f) => new IntersectionObserver((es) => { f.vivo = es[0].isIntersecting; }).observe(f.tela));

  // ——— os 2.000: o leque que se abre de um ponto de luz, ao chegar ———
  const lq = $('#cen-leque'), L = { feito: false }; if (lq) {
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
      c.shadowColor = 'rgba(160,195,255,.95)'; c.shadowBlur = 14; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); let fim = y0;
      for (let i = 1; i <= ate; i++) { fim = y0 - i * alt * .0018 + Math.sin(i * .2) * 3; c.lineTo(x(i), fim); } c.stroke(); c.shadowBlur = 0;
      const luz = c.createRadialGradient(x0, y0, 0, x0, y0, 70); luz.addColorStop(0, 'rgba(255,255,255,.95)'); luz.addColorStop(.12, 'rgba(160,195,255,.5)'); luz.addColorStop(1, 'rgba(60,110,255,0)'); c.fillStyle = luz; c.beginPath(); c.arc(x0, y0, 70, 0, 6.3); c.fill();
    };
    if (reduz || parado) return pintar(1);
    const passo = (agora) => { const p = trava((agora - t0) / 2200); pintar(suave(p)); if (p < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !L.feito) { L.feito = true; o.disconnect(); leque(); } }, { threshold: .3 }).observe(lq); }

  // ——— listas grandes: oito à vista e o "ver todas" (sem script, tudo aparece) ———
  $$('.ad-ver').forEach((b) => { const l = document.getElementById(b.dataset.lista); l.classList.add('ad-curta'); b.hidden = false; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { const curta = l.classList.toggle('ad-curta'); b.textContent = curta ? b.dataset.mais : b.dataset.menos; b.setAttribute('aria-expanded', String(!curta)); }); });

  // ——— a serra: a paisagem que é a conta. Um contorno branco na frente do sol, o corpo em sombra azul que se
  // desfaz na água, fios de luz pontilhados para as réguas e etiquetas em HTML. Generalizada da página do preço teto ———
  function Serra(graf) {
    const tela = $('canvas', graf), g = tela.getContext('2d'), G = { W: 0, H: 0 }, traco = { p: 1, t0: 0 }; let d = null;
    const etq = {}; const etiqueta = (k, luz) => etq[k] || (etq[k] = Object.assign(document.createElement('span'), { className: `ad-pt-etq ad-mono${luz ? ' ad-pt-etq--luz' : ''}`, ariaHidden: 'true' }), graf.appendChild(etq[k]), etq[k]);
    function medir() { const r = Math.min(2, devicePixelRatio || 1); G.W = tela.offsetWidth; G.H = tela.offsetHeight; tela.width = G.W * r; tela.height = G.H * r; g.setTransform(r, 0, 0, r, 0, 0); }
    function pintar() {
      if (!d) return; if (!G.W) medir(); if (!G.W) return;
      const { W, H } = G, pts = d.serie, n = pts.length - 1, fino = W < 520, xf = W * (fino ? (d.xfFino || .58) : (d.xf || .8)), x0 = W * (d.x0 || 0);
      const topo = H * (d.topo || .5), pe = H * (d.pe || (fino ? .3 : .26)), chao = H * (fino ? .86 : .9);
      let lo = Math.min(...pts), hi = Math.max(...pts); for (const l of d.linhas || []) { lo = Math.min(lo, l.v); hi = Math.max(hi, l.v); }
      if (d.zero) lo = Math.min(lo, 0); if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
      const X = (i) => x0 + i / n * (xf - x0), Y = (v) => topo + (1 - (v - lo) / (hi - lo)) * (H - topo - pe);
      const ate = Math.max(1, Math.round(suave(traco.p) * n));
      g.clearRect(0, 0, W, H);
      for (const l of d.linhas || []) { g.strokeStyle = l.forte ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(0, Y(l.v)); g.lineTo(W, Y(l.v)); g.stroke(); g.setLineDash([]); }
      const serra = () => { g.beginPath(); g.moveTo(X(0), Y(pts[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(pts[i])); };
      serra(); g.lineTo(X(ate), chao); g.lineTo(X(0), chao); g.closePath(); const corpo = g.createLinearGradient(0, topo, 0, chao); corpo.addColorStop(0, 'rgba(9,16,58,.82)'); corpo.addColorStop(.45, 'rgba(9,16,58,.5)'); corpo.addColorStop(1, 'rgba(9,16,58,0)'); g.fillStyle = corpo; g.fill();
      if (x0 > 0) { g.save(); g.globalCompositeOperation = 'destination-out'; const nasce = g.createLinearGradient(X(0), 0, X(0) + W * .12, 0); nasce.addColorStop(0, 'rgba(0,0,0,1)'); nasce.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = nasce; g.fillRect(X(0) - 2, 0, W * .12 + 2, H); g.restore(); }
      g.save(); g.globalCompositeOperation = 'destination-out'; const some = g.createLinearGradient(X(ate) - W * .16, 0, X(ate), 0); some.addColorStop(0, 'rgba(0,0,0,0)'); some.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = some; g.fillRect(X(ate) - W * .16, 0, W * .16 + 2, H); g.restore();
      serra(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
      // as marcas de luz que caem da serra na água (os proventos, quando a conta tem)
      for (const k of d.gotas || []) { if (k > ate) continue; const x = X(k), y = Y(pts[k]); const cai = H * .09, luz = g.createLinearGradient(0, y, 0, y + cai); luz.addColorStop(0, 'rgba(255,226,196,.85)'); luz.addColorStop(1, 'rgba(255,226,196,0)'); g.fillStyle = luz; g.fillRect(x - .75, y + 5, 1.5, cai); g.fillStyle = '#ffe2c4'; g.beginPath(); g.arc(x, y, 2.4, 0, 6.3); g.fill(); }
      const xh = X(ate), yh = Y(pts[ate]);
      const alvo = (d.linhas || []).find((l) => l.liga);
      if (alvo && ate === n) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xh, yh); g.lineTo(xh, Y(alvo.v)); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, Y(alvo.v), 3, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(xh, yh, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, yh, 3.5, 0, 6.3); g.fill();
      // as etiquetas: a de hoje no ponto final e uma por régua; se encostarem, afastam
      const lista = [{ k: 'hoje', y: yh, txt: d.hoje, luz: false }, ...(d.linhas || []).filter((l) => l.rotulo).map((l, i) => ({ k: 'l' + i, y: Y(l.v), txt: l.rotulo, luz: !!l.luz }))].filter((e) => e.txt);
      lista.sort((a, b) => a.y - b.y); for (let i = 1; i < lista.length; i++) if (lista[i].y - lista[i - 1].y < 24) lista[i].y = lista[i - 1].y + 24;
      for (const k in etq) etq[k].hidden = true;
      for (const e of lista) { const el = etiqueta(e.k, e.luz); el.hidden = false; el.textContent = e.txt; el.style.top = `${e.y}px`; el.style.left = `${Math.min(xh + 14, W - el.offsetWidth - 10)}px`; }
      if (traco.p < 1) requestAnimationFrame((agora) => { traco.p = trava((agora - traco.t0) / 1100); pintar(); });
    }
    return { medir, pintar, desenhar(novo, entrada) { d = novo; if (entrada) { traco.p = reduz ? 1 : 0; traco.t0 = performance.now(); } pintar(); } };
  }

  // ——— os campos da frase: a largura acompanha o número; ler e escrever em pt-BR ———
  // a largura de um select na frase: mede o texto da opção escolhida com a fonte dele
  const regua = document.createElement('canvas').getContext('2d');
  const larguraSelect = (sel) => { const c = getComputedStyle(sel); regua.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; sel.style.width = `${Math.ceil(regua.measureText(sel.selectedOptions[0]?.text || '').width) + 10}px`; };
  const ajustar = (inp) => { inp.style.width = `${Math.max(2, (inp.value || inp.placeholder || '').length) + .7}ch`; };
  function campo(inp, { casas = 2, aoMudar, moedaCampo = false } = {}) {
    const escrever = (v) => (moedaCampo ? v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) : v.toLocaleString('pt-BR', { maximumFractionDigits: casas }));
    const api = { get v() { return ler(inp.value); }, set v(n) { inp.value = escrever(n); ajustar(inp); } };
    inp.addEventListener('input', () => { ajustar(inp); aoMudar && aoMudar(); });
    inp.addEventListener('change', () => { inp.value = escrever(ler(inp.value)); ajustar(inp); });
    inp.addEventListener('focus', () => inp.select());
    ajustar(inp); return api;
  }

  // ——— o que se mexe: as faixas e o céu, só enquanto estão na tela; as serras se refazem no resize ———
  const serras = [];
  const t0 = performance.now();
  function quadroAQuadro(agora) { const s = (agora - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); if (!reduz) requestAnimationFrame(quadroAQuadro); }
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medirFaixas(); ceus.forEach((c) => c.mede()); serras.forEach((s) => { s.medir(); s.pintar(); }); if (typeof L !== 'undefined' && L.feito) leque(true); }, 120); });
  function comecar() { medirFaixas(); pintarFaixas(0); requestAnimationFrame(quadroAQuadro); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => serras.forEach((s) => { s.medir(); s.pintar(); })); }
  const serra = (graf) => { const s = Serra(graf); serras.push(s); return s; };

  // ——— a pílula e as abas: um grupo de botões em que um só fica apertado ———
  function grupo(raiz, aoEscolher) { const bs = $$('button', raiz); bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aoEscolher(b.dataset.v, b); })); return (v) => bs.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === String(v)))); }

  // o número grande corre do valor antigo ao novo
  function numero(el, fmt) { let mostrado = 0, giro = 0; return (alvo) => { cancelAnimationFrame(giro); const de = mostrado, t1 = performance.now(); if (reduz || !de || !Number.isFinite(alvo)) { el.textContent = fmt(alvo); mostrado = alvo; return; } const passo = (agora) => { const p = trava((agora - t1) / 450); mostrado = de + (alvo - de) * suave(p); el.textContent = fmt(mostrado); if (p < 1) giro = requestAnimationFrame(passo); else { mostrado = alvo; el.textContent = fmt(alvo); } }; giro = requestAnimationFrame(passo); }; }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => $$('.ad-campo select').forEach(larguraSelect));
  return { larguraSelect, $, $$, trava, reduz, suave, brl, brl0, curto, pct, ler, semente, passeio, serra, campo, ajustar, grupo, numero, comecar };
})();
