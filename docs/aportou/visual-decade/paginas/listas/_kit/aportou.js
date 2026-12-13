// Kit das páginas de lista da Aportou. O céu e a bandeira de faixas vêm copiados da calculadora
// de preço teto da skill; a serra da lista, a lista viva e a escolha da pílula são desta família.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (p) => 1 - Math.pow(1 - p, 3);
  window.AD = { $, $$, trava, reduz, suave };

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

  // ——— o que se mexe: as faixas e o céu, só enquanto estão na tela. O relógio avança com setTimeout
  // quando a aba não está à vista, para nada ficar parado esperando ———
  const t0 = performance.now();
  function quadro() { const s = (performance.now() - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); }
  function laco() { quadro(); if (reduz) return; if (document.hidden) setTimeout(laco, 120); else requestAnimationFrame(laco); }
  medirFaixas(); pintarFaixas(0); for (const c of ceus) c.pinta(8);
  if (!reduz) laco();
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medirFaixas(); pintarFaixas(0); ceus.forEach((c) => { c.mede(); c.pinta(8); }); AD.serras.forEach((s) => s.medir()); }, 120); });

  // ——— a serrinha de cada linha: o mesmo passeio de semente fixa da calculadora, em miniatura.
  // É ilustração (a página diz isso no pé da lista), não a série real do ativo ———
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute';
  defs.innerHTML = '<defs><linearGradient id="ad-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs);
  function passeio(semente, n = 60, vol = .024, deriva = .0008) {
    let s = [...semente].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7); const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * vol + deriva)); return w;
  }
  AD.passeio = passeio;
  AD.serrinhas = (raiz = document) => { for (const svg of $$('svg.ad-serrinha[data-s]', raiz)) {
    const w = passeio(svg.dataset.s), n = w.length - 1, lo = Math.min(...w), hi = Math.max(...w);
    const d = 'M' + w.map((v, i) => `${(i / n * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join(' L');
    svg.setAttribute('viewBox', '0 0 132 30'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path d="${d} L132 30 L0 30 Z"/><path d="${d}"/>`;
  } };
  AD.serrinhas();

  // ——— a serra do topo: a lista inteira no horizonte. O primeiro fica no cume, em frente ao sol, e os
  // outros descem para os dois lados, alternando. Cada fio é um item; o mouse vira um fio de luz ———
  AD.serras = [];
  AD.Serra = function (wrap, o) {
    const tela = $('canvas', wrap), g = tela.getContext('2d'), fio = $('.ls-fio', wrap), etq = $('.ls-linha-etq', wrap);
    const S = { itens: [], linha: null, escala: o.escala || 'lin', p: 1, t0: 0, W: 0, H: 0, pts: [] };
    function medir() { const d = Math.min(2, devicePixelRatio || 1); S.W = wrap.offsetWidth; S.H = wrap.offsetHeight; tela.width = S.W * d; tela.height = S.H * d; g.setTransform(d, 0, 0, d, 0, 0); desenhar(); }
    function alturas() {
      const f = S.escala === 'raiz' ? Math.sqrt : S.escala === 'log' ? (v) => Math.log10(1 + Math.max(0, v)) : (v) => v;
      const vs = S.itens.map((i) => f(Math.abs(i.n))), lo = Math.min(...vs, S.linha ? f(S.linha.n) : Infinity), hi = Math.max(...vs, S.linha ? f(S.linha.n) : -Infinity);
      const base = o.piso != null ? o.piso : (lo > 0 && S.escala !== 'lin' ? 0 : lo);
      const nr = (v) => (hi - base < 1e-9 ? 1 : (f(Math.abs(v)) - base) / (hi - base));
      return { nr };
    }
    function desenhar() {
      const { W, H } = S; if (!W || !S.itens.length) return;
      const fino = W < 700, n = S.itens.length, pe = H * (fino ? .70 : .72), cume = H * (fino ? .5 : .47), minimo = H * .015;
      const larg = W * (fino ? .92 : .86), passo = n > 1 ? larg / (n - (n % 2 ? 1 : 0)) : 0, meio = W * .5;
      const { nr } = alturas(), prog = suave(S.p);
      const emLinha = o.disposicao === 'linha', passoL = n > 1 ? larg / (n - 1) : 0;
      S.pts = S.itens.map((it, k) => { const lado = k % 2 ? 1 : -1, x = emLinha ? (W - larg) / 2 + k * passoL : meio + (k === 0 ? 0 : lado * Math.ceil(k / 2) * passo); const h = minimo + nr(it.n) * (pe - cume - minimo); return { x, y: pe - h * prog, it, k: emLinha ? n - 1 - k : k }; }).sort((a, b) => a.x - b.x);
      g.clearRect(0, 0, W, H);
      const pp = o.disposicao === 'linha' ? larg / Math.max(1, n - 1) : passo, xi = Math.max(0, S.pts[0].x - pp * 1.4), xf = Math.min(W, S.pts[S.pts.length - 1].x + pp * 1.4);
      const xff = o.disposicao === 'linha' ? S.pts[S.pts.length - 1].x : xf;
      const contorno = o.disposicao === 'linha' ? () => { g.beginPath(); g.moveTo(xi, pe); for (const p of S.pts) g.lineTo(p.x, p.y); g.lineTo(xff, pe); } : () => { g.beginPath(); g.moveTo(xi, pe); let a = { x: xi, y: pe }; for (const p of S.pts) { const mx = (a.x + p.x) / 2; g.quadraticCurveTo(a.x, a.y, mx, (a.y + p.y) / 2); a = p; } g.quadraticCurveTo(a.x, a.y, xf, pe); };
      // o corpo: sombra azul que se desfaz na água
      contorno(); g.lineTo(xff, H * .92); g.lineTo(xi, H * .92); g.closePath();
      const corpo = g.createLinearGradient(0, cume, 0, H * .92); corpo.addColorStop(0, 'rgba(9,16,58,.78)'); corpo.addColorStop(.45, 'rgba(9,16,58,.5)'); corpo.addColorStop(1, 'rgba(9,16,58,0)'); g.fillStyle = corpo; g.fill();
      // um fio por item, do pé ao topo: a contagem
      for (const p of S.pts) { const gr = g.createLinearGradient(0, p.y, 0, pe); gr.addColorStop(0, `rgba(255,255,255,${p.k === 0 ? .7 : .32})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = p.k === 0 ? 1.2 : .8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, pe); g.stroke(); }
      contorno(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
      const l = S.pts.find((p) => p.k === 0); if (l) { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(l.x, l.y, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(l.x, l.y, 3.5, 0, 6.3); g.fill(); }
      // as pontas se desfazem, para não acabar num corte reto
      g.save(); g.globalCompositeOperation = 'destination-out';
      for (const [a, b] of (o.disposicao === 'linha' ? [[xi, xi + W * .12]] : [[xi, xi + W * .12], [xf, xf - W * .12]])) { const gr = g.createLinearGradient(a, 0, b, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(a, b), 0, Math.abs(b - a), H); }
      g.restore();
      // a linha de corte (12% no DY, por exemplo): um fio de luz pontilhado
      if (S.linha) { const y = pe - (minimo + nr(S.linha.n) * (pe - cume - minimo)) * prog; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); if (etq) { etq.hidden = false; etq.style.top = y + 'px'; etq.textContent = S.linha.rotulo; } }
      else if (etq) etq.hidden = true;
      if (S.p < 1) requestAnimationFrame(() => { S.p = trava((performance.now() - S.t0) / 1100); desenhar(); });
    }
    function trocar(itens, linha) { S.itens = itens; S.linha = linha || null; S.p = reduz ? 1 : 0; S.t0 = performance.now(); if (!S.W) medir(); else desenhar(); esconder(); }
    function mostrar(px) {
      if (!S.pts.length) return; let m = S.pts[0]; for (const p of S.pts) if (Math.abs(p.x - px) < Math.abs(m.x - px)) m = p;
      fio.style.setProperty('--x', m.x + 'px'); fio.style.setProperty('--y', m.y + 'px');
      fio.style.setProperty('--tx', m.x < 120 ? '-12px' : m.x > S.W - 120 ? 'calc(-100% + 12px)' : '-50%');
      $('span', fio).innerHTML = `${m.it.rot}<b>${m.it.val}</b>`; fio.classList.add('ls-on'); fio.style.visibility = 'visible';
    }
    function esconder() { fio.classList.remove('ls-on'); fio.style.visibility = 'hidden'; }
    wrap.addEventListener('pointermove', (e) => { const r = wrap.getBoundingClientRect(); mostrar(e.clientX - r.left); });
    wrap.addEventListener('pointerdown', (e) => { const r = wrap.getBoundingClientRect(); mostrar(e.clientX - r.left); });
    wrap.addEventListener('pointerleave', esconder);
    const api = { trocar, medir }; AD.serras.push(api);
    new ResizeObserver(() => { if (wrap.offsetWidth !== S.W || wrap.offsetHeight !== S.H) medir(); }).observe(wrap);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    trocar(o.itens, o.linha); esconder();
    return api;
  };

  // ——— a lista viva: busca, filtros, ordem e "ver todas". A ordem muda só a posição na tela
  // (CSS order): o HTML, que o Google lê, continua na ordem do ranking ———
  AD.listas = {};
  function lista(raiz) {
    const ol = $('.ls-lista', raiz); let itens = $$(':scope > li', ol); const N = +raiz.dataset.visiveis || 10;
    const ver = $('[data-ver]', raiz), conta = $('[data-conta]', raiz), vazio = $('.ls-vazio', raiz), sel = $('select[data-ordem]', raiz), busca = $('input[data-busca]', raiz);
    const E = { busca: '', filtros: {}, chave: raiz.dataset.chave || 'pos', dir: raiz.dataset.dir || 'asc', aberta: false };
    $$('[data-filtro]', raiz).forEach((gr) => { if (gr.tagName === 'SELECT') { E.filtros[gr.dataset.filtro] = gr.value; return; } const on = $('[aria-pressed="true"]', gr); E.filtros[gr.dataset.filtro] = on ? on.dataset.v : 'todos'; });
    const ouvintes = [];
    const num = (li, k) => { const v = li.dataset[k]; if (v === undefined || v === '') return null; const n = +v; return Number.isNaN(n) ? v : n; };
    function aplicar(rolar) {
      const q = E.busca.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
      const passa = itens.filter((li) => {
        for (const [k, v] of Object.entries(E.filtros)) { if (v === 'todos') continue; const t = (li.dataset['f' + k[0].toUpperCase() + k.slice(1)] || '').split(' '); if (!t.includes(v)) return false; }
        return !q || (li.dataset.busca || '').includes(q);
      });
      const s = E.dir === 'desc' ? -1 : 1;
      passa.sort((a, b) => { const x = num(a, E.chave), y = num(b, E.chave); if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * s || (+a.dataset.pos - +b.dataset.pos); });
      const fora = new Set(itens); passa.forEach((li, i) => { fora.delete(li); li.hidden = false; li.style.order = i; li.classList.toggle('ls-fora', !E.aberta && i >= N); });
      fora.forEach((li) => { li.hidden = true; li.classList.remove('ls-fora'); });
      if (vazio) vazio.hidden = passa.length > 0;
      if (ver) { ver.hidden = passa.length <= N; ver.textContent = E.aberta ? 'Ver menos' : (raiz.dataset.verTodas || 'Ver todos os {n}').replace('{n}', passa.length); ver.setAttribute('aria-expanded', String(E.aberta)); }
      if (conta) conta.textContent = passa.length === itens.length ? (raiz.dataset.contaTodos || '{n} na lista').replace('{n}', itens.length) : `${passa.length} de ${itens.length} com esse filtro`;
      if (sel) sel.value = `${E.chave}:${E.dir}`;
      $$('[data-col]', raiz).forEach((b) => { if (b.dataset.col === E.chave) b.dataset.ativa = E.dir; else delete b.dataset.ativa; });
      ouvintes.forEach((f) => f(passa, E));
      if (rolar && raiz.getBoundingClientRect().top < 0) raiz.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    }
    $$('[data-filtro]', raiz).forEach((gr) => { if (gr.tagName === 'SELECT') gr.addEventListener('change', () => api.filtrar(gr.dataset.filtro, gr.value)); else $$('button', gr).forEach((b) => b.addEventListener('click', () => api.filtrar(gr.dataset.filtro, b.dataset.v))); });
    if (sel) sel.addEventListener('change', () => { const [k, d] = sel.value.split(':'); E.chave = k; E.dir = d; aplicar(); });
    $$('[data-col]', raiz).forEach((b) => b.addEventListener('click', () => { if (E.chave === b.dataset.col) E.dir = E.dir === 'asc' ? 'desc' : 'asc'; else { E.chave = b.dataset.col; E.dir = b.dataset.dir || 'desc'; } aplicar(); }));
    if (busca) busca.addEventListener('input', () => { E.busca = busca.value; aplicar(); });
    if (ver) ver.addEventListener('click', () => { E.aberta = !E.aberta; aplicar(!E.aberta); });
    $$('.ls-vazio button', raiz).forEach((b) => b.addEventListener('click', () => { E.busca = ''; if (busca) busca.value = ''; for (const k in E.filtros) api.filtrar(k, 'todos', true); aplicar(); }));
    const api = {
      raiz, get itens() { return itens; }, E, aplicar, ouvir: (f) => { ouvintes.push(f); },
      recarregar(html) { ol.innerHTML = html; itens = $$(':scope > li', ol); AD.serrinhas(ol); E.aberta = false; aplicar(); },
      filtrar(k, v, quieto) { E.filtros[k] = v; $$(`[data-filtro="${k}"] button`, raiz).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === v))); $$(`select[data-filtro="${k}"]`, raiz).forEach((x) => { x.value = v; }); if (!quieto) aplicar(); },
      ordenar(k, d) { E.chave = k; E.dir = d; aplicar(); },
    };
    AD.listas[raiz.id] = api;
    aplicar();
    return api;
  }
  $$('[data-lista-viva]').forEach(lista);

  // ——— listas grandes da biblioteca: oito à vista e o "ver todas" (sem script, tudo aparece) ———
  $$('.ad-ver[data-lista]').forEach((b) => { const l = document.getElementById(b.dataset.lista); if (!l) return; l.classList.add('ad-curta'); b.hidden = false; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { const curta = l.classList.toggle('ad-curta'); b.textContent = curta ? b.dataset.mais : b.dataset.menos; b.setAttribute('aria-expanded', String(!curta)); }); });

  // ——— a escolha da pílula que abre uma lista (rankings, segmentos, meses) ———
  $$('.ad-pt-esc').forEach((esc) => {
    const bt = $(':scope > button', esc), fechar = () => { delete esc.dataset.aberta; bt.setAttribute('aria-expanded', 'false'); };
    bt.addEventListener('click', (e) => { e.stopPropagation(); if (esc.dataset.aberta != null) fechar(); else { esc.dataset.aberta = ''; bt.setAttribute('aria-expanded', 'true'); } });
    document.addEventListener('click', (e) => { if (!esc.contains(e.target)) fechar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  });

  // ——— os botões: o brilho segue o mouse por dentro ———
  $$('.ad-bt, .ad-ver').forEach((b) => b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));

  // ——— o número gigante troca com um respiro ———
  AD.numero = (el, html, frase, fraseHtml) => {
    if (reduz) { el.innerHTML = html; if (frase) frase.innerHTML = fraseHtml; return; }
    el.classList.add('ad-saindo'); if (frase) frase.classList.add('ad-saindo');
    setTimeout(() => { el.innerHTML = html; if (frase) frase.innerHTML = fraseHtml; el.classList.remove('ad-saindo'); if (frase) frase.classList.remove('ad-saindo'); }, 220);
  };
})();
