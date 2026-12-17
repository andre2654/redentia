(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ——— a atmosfera: o céu e a água parada, desenhados na placa de vídeo (copiado da home aprovada) ———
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
  $$('.ad-ceu').forEach(ligarCeu);

  // os bancos em órbita lenta em volta da frase
  const orbita = $('#ad-orbita'), astros = $$('.ad-astro'), quadro = $('.ad-abre .ad-quadro');
  // o título é sagrado: o banco que passa por trás dele some e volta do outro lado
  const tituloAbre = $('.ad-abre-titulo');
  function orbitar(s) {
    const o = orbita.getBoundingClientRect(), q = quadro.getBoundingClientRect(), t = tituloAbre.getBoundingClientRect();
    const tl = t.left - q.left, tr = t.right - q.left, tt = t.top - q.top, tb = t.bottom - q.top;
    const cx = o.left + o.width / 2 - q.left, cy = o.top + o.height / 2 - q.top, rx = orbita.offsetWidth / 2, ry = orbita.offsetHeight / 2, giro = -9 * Math.PI / 180;
    astros.forEach((e) => { const a = (+e.dataset.a + s * .008) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      const px = cx + x * Math.cos(giro) - y * Math.sin(giro), py = cy + x * Math.sin(giro) + y * Math.cos(giro) - 8;
      e.style.transform = `translate(${px}px, ${py}px)`;
      const w = e._w || (e._w = e.offsetWidth), dx = Math.max(0, tl - (px + w), (px - 13) - tr), dy = Math.max(0, tt - (py + 13), (py - 13) - tb), longe = trava(Math.hypot(dx, dy) / 40);
      e.style.opacity = (.8 + .2 * (Math.sin(a) * .5 + .5)) * longe; });
  }
  // o relógio da página: um laço por setTimeout medido em performance.now(), para não parar com a aba em segundo plano
  const t0 = performance.now();
  function quadroAQuadro() { const s = (performance.now() - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); if (astros.length) orbitar(s); }
  if (reduz) requestAnimationFrame(quadroAQuadro);
  else { const laco = () => { quadroAQuadro(); setTimeout(() => requestAnimationFrame(laco), document.hidden ? 200 : 0); }; requestAnimationFrame(laco); }

  // ——— a frase que acende com a rolagem e os três aros ———
  const frase = $('#ad-frase'); frase.innerHTML = frase.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
  const palavras = $$('span', frase), diz = $('#ad-diz'), aros = $$('.ad-aro');
  function rolar() {
    const r = diz.getBoundingClientRect(), p = trava(-r.top / (r.height - innerHeight));
    const ate = reduz ? palavras.length : Math.round(trava((p - .02) / .5) * palavras.length);
    palavras.forEach((w, i) => w.classList.toggle('ad-on', i < ate));
    aros.forEach((a, i) => a.style.setProperty('--o', reduz ? 1 : trava((p - .5 - i * .12) / .14)));
  }
  addEventListener('scroll', rolar, { passive: true }); rolar();

  // ——— a bandeira de faixas atrás dos painéis claros (copiada da home aprovada) ———
  const BAND = (() => {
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
      const onda = (Math.sin(u * 5.2 - s * 1.1 + f.fase + o.atraso * 6) * .05 + Math.sin(u * 11 - s * 2 + f.fase) * .016) * H * (.1 + u * 1.2);
      const y1 = fy + t * fh + onda, y2 = fy + BAND.base[i] * fh + onda * 1.2, brilho = Math.exp(-Math.pow(u - luz, 2) / .008);
      const cor = g.createLinearGradient(0, y1, 0, y2); cor.addColorStop(0, `rgba(${14 + 23 * brilho | 0},${13 + 86 * brilho | 0},${11 + 224 * brilho | 0},${(.13 + .34 * brilho) * o.forca})`); cor.addColorStop(1, `rgba(14,13,11,${.035 * o.forca})`);
      g.fillStyle = cor; g.fillRect(x, y1, o.barra, Math.max(0, y2 - y1));
    }
  }
  function pintarFaixas(s) { for (const f of faixas) { if (!f.vivo && s) continue; f.g.clearRect(0, 0, f.W, f.H); camada(f, s, { larg: .9, alt: 1.05, px: -.9, py: 1.9, passo: 11, barra: 3, forca: .45, atraso: .45 }); camada(f, s, { larg: 1.04, alt: 1.12, px: .5, py: .3, passo: 17, barra: 5, forca: 1, atraso: 0 }); } }
  faixas.forEach((f) => new IntersectionObserver((es) => { f.vivo = es[0].isIntersecting; }).observe(f.tela));

  // ——— a conversa no celular: cada mensagem entra na sua vez. Cada toque leva uma senha (tok): uma pergunta
  // nova interrompe a anterior sem deixar mensagem pela metade ———
  const espera = (ms) => new Promise((r) => setTimeout(r, reduz ? 0 : ms));
  async function tocarFone(fone) {
    const tok = (fone._tok = (fone._tok || 0) + 1), vale = () => fone._tok === tok;
    fone.style.setProperty('--v', 1); const corpo = $('.ad-fone-corpo', fone), campo = $('[data-campo]', fone), dica = fone._dica || (fone._dica = campo.textContent);
    $$('.ad-msg', corpo).forEach((m) => m.classList.remove('ad-on', 'ad-fora')); $$('.ad-digita', corpo).forEach((p) => p.remove()); campo.classList.remove('ad-escrevendo'); campo.textContent = dica;
    await espera(500); if (!vale()) return;
    for (const m of $$('.ad-msg', corpo)) {
      const tipo = m.dataset.m;
      if (tipo === 'eu' && !reduz) {
        const txt = m.textContent; campo.classList.add('ad-escrevendo'); campo.textContent = '';
        for (let i = 1; i <= txt.length; i++) { campo.textContent = txt.slice(0, i); await espera(34); if (!vale()) return; }
        await espera(260); if (!vale()) return; campo.classList.remove('ad-escrevendo'); campo.textContent = dica;
      } else if (tipo === 'ela' && !reduz) {
        const pts = document.createElement('div'); pts.className = 'ad-digita'; pts.innerHTML = '<i></i><i></i><i></i>'; corpo.insertBefore(pts, m); await espera(950); pts.remove(); if (!vale()) return;
      }
      m.classList.add('ad-on');
      // como num mensageiro: o que não cabe mais sobe e sai pelo topo
      // (com o corpo alinhado embaixo, o que transborda sai por cima e não conta no scrollHeight: mede-se pelo topo)
      for (;;) { const v = $$('.ad-msg.ad-on:not(.ad-fora)', corpo)[0]; if (!v || v === m || v.getBoundingClientRect().top >= corpo.getBoundingClientRect().top + 6) break; v.classList.add('ad-fora'); }
      await espera(tipo === 'dia' ? 380 : tipo === 'ela' ? 1300 : 420); if (!vale()) return;
    }
  }

  // ——— a pergunta: as linhas ao lado do celular fazem a pergunta de verdade ———
  const CONVERSAS = JSON.parse($('#ad-conversas').textContent);
  const fonePerg = $('[data-sob-demanda]');
  function montarConversa(chave) {
    const corpo = $('.ad-fone-corpo', fonePerg);
    corpo.innerHTML = CONVERSAS[chave].map((m) => m.m === 'eu' ? `<p class="ad-msg ad-msg--eu" data-m="eu">${m.t}</p>`
      : `<div class="ad-msg ad-msg--ela" data-m="ela"><small>Aportou</small>${m.h}${m.barra ? `<div class="ad-msg-barra"><i style="--w: ${m.barra.w}%"></i><u style="--x: ${m.barra.x}%"></u></div><div class="ad-msg-leg"><span>${m.barra.e}</span><span>${m.barra.d}</span></div>` : ''}${m.ir ? `<a class="ad-msg-ir" href="${m.ir.href}">${m.ir.txt}</a>` : ''}</div>`).join('');
  }
  $$('[data-conversa]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-conversa]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    montarConversa(b.dataset.conversa); tocarFone(fonePerg);
  }));

  // ——— cada peça toca ao chegar ———
  const brl = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function tocar(sec) {
    sec.style.setProperty('--v', 1); $$('.ad-cartao, .ad-mapa i', sec).forEach((e) => e.style.setProperty('--v', 1));
    const fone = $('[data-fone]', sec); if (fone) tocarFone(fone);
    const conta = $('[data-conta]', sec);
    if (conta && !reduz) { const fim = +conta.dataset.conta, ini = performance.now(); const anda = () => { const k = trava((performance.now() - ini) / 1400), e = 1 - Math.pow(1 - k, 3); conta.textContent = brl(fim * e); if (k < 1) setTimeout(anda, 16); }; anda(); }
  }
  const visto = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { visto.unobserve(e.target); tocar(e.target); } }), { threshold: 0.3 });
  $$('[data-peca]').forEach((s) => visto.observe(s));

  // ——— a rolagem em passos (só no computador, sem movimento reduzido) ———
  const paradasEl = $$('[data-peca], [data-parada]'), antes = $('.ad-clareza'), depois = $('.ad-comece'), c2k = $('#ad-c2k');
  const topoDe = (e) => Math.round(e.getBoundingClientRect().top + scrollY);
  function paradas() { const a = []; for (const e of paradasEl) { if (e === c2k) { const t = topoDe(e), curso = e.offsetHeight - innerHeight; a.push({ y: t, tipo: 'ini' }, { y: t + curso * .34, tipo: 'a', cena: true }, { y: t + curso * .67, cena: true }, { y: t + curso, cena: true }); } else a.push({ y: topoDe(e) }); } return a; }
  let trocando = -1e9, viagem = 0, ultimaRoda = 0;
  const QUADROS = [[0, 0], [200, 0], [1150, .05, 'entra'], [1250, .05], [2950, .34]];
  function filme() { cancelAnimationFrame(viagem); const t0 = topoDe(c2k), curso = c2k.offsetHeight - innerHeight, ini = performance.now(), total = QUADROS[QUADROS.length - 1][0]; trocando = ini + total;
    const anda = (agora) => { const t = Math.min(total, agora - ini); let k = 1; while (k < QUADROS.length - 1 && QUADROS[k][0] < t) k++; const [ta, pa] = QUADROS[k - 1], [tb, pb, jeito] = QUADROS[k], u = trava((t - ta) / Math.max(1, tb - ta)), e = jeito === 'entra' ? u * u * u : 1 - Math.pow(1 - u, 2.2);
      scrollTo(0, t0 + curso * (pa + (pb - pa) * e)); if (t < total) viagem = requestAnimationFrame(anda); };
    viagem = requestAnimationFrame(anda); }
  let depoisDe = null;
  function viajar(y, dura, entao, solto) { cancelAnimationFrame(viagem); depoisDe = entao || null; const de = scrollY, ini = performance.now(); trocando = ini + dura + (entao ? 3200 : 0);
    const anda = (agora) => { const t = trava((agora - ini) / dura), e = solto ? 1 - Math.pow(1 - t, 2.4) : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo(0, de + (y - de) * e); if (t < 1) viagem = requestAnimationFrame(anda); else if (depoisDe) { const f = depoisDe; depoisDe = null; f(); } };
    viagem = requestAnimationFrame(anda); }
  function gesto(sentido) {
    const ps = paradas(), y = scrollY, H = innerHeight; let i = -1, perto = H * .3;
    ps.forEach((q, k) => { const d = Math.abs(q.y - y); if (d < perto) { perto = d; i = k; } });
    if (i < 0) { const a = ps[0], z = ps[ps.length - 1];
      if (sentido > 0 && a.y > y && a.y - y < H * .75) { viajar(a.y, 800); return true; }
      if (sentido < 0 && y > z.y && y - z.y < H * 1.25) { viajar(z.y, 800); return true; }
      return false; }
    if (ps[i].tipo === 'ini' && sentido > 0) { filme(); return true; }
    const alvo = ps[i].tipo === 'a' && sentido < 0 ? ps[i - 2] : ps[i + sentido];
    if (alvo) { if (alvo.tipo === 'ini' && sentido > 0) viajar(alvo.y, 750, filme); else viajar(alvo.y, alvo.cena && ps[i].cena ? 1250 : 850, null, alvo.cena && ps[i].cena); return true; }
    if (sentido > 0) viajar(topoDe(depois), 850); else viajar(topoDe(antes) + antes.offsetHeight / 2 - H / 2, 850);
    return true;
  }
  if (!reduz && matchMedia('(min-width: 861px)').matches) {
    addEventListener('wheel', (e) => { if (e.ctrlKey || Math.abs(e.deltaY) < 4) return; const agora = performance.now(); ultimaRoda = agora;
      if (agora < trocando + 120) { e.preventDefault(); return; } if (gesto(Math.sign(e.deltaY))) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', (e) => { const s = ({ ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 })[e.key]; if (!s || e.target.closest('input, textarea, summary, a, button')) return; if (performance.now() < trocando + 120 || gesto(s)) e.preventDefault(); });
  }

  // ——— a cena dos 2.000 (copiada da home aprovada; com menos movimento, fica no último tempo, o do H2) ———
  const LQ = { pronto: null, e: 0, vivo: false, girando: false };
  function prepararLeque() {
    const telasC = ['#ad-leque', '#ad-faiscas', '#ad-meio'].map((q) => $(q)), r = telasC[0].getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return null;
    const larguraReal = telasC[0].offsetWidth, alturaReal = telasC[0].offsetHeight;
    for (const c of telasC) { c.width = larguraReal * d; c.height = alturaReal * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
    let s = 20261211; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const W = larguraReal, Hc = alturaReal, x0 = Math.max(20, Math.min(80, W * .05)), y0 = Hc * .46, n = 72, larg = W - x0, caminhos = [];
    for (let k = 0; k < 2000; k++) { const ys = new Float32Array(n + 1); let y = y0; ys[0] = y0; for (let i = 1; i <= n; i++) { y += normal() * Hc * .026 - Hc * .002; ys[i] = y; } ys.f = .5 + acaso() * .5; ys.feito = 0; caminhos.push(ys); }
    const grupos = [[], [], []]; for (const ys of caminhos) grupos[ys[n] < y0 - Hc * .12 ? 0 : ys[n] > y0 + Hc * .1 ? 2 : 1].push(ys);
    const L = (LQ.pronto = { g: telasC[0].getContext('2d'), f: telasC[1].getContext('2d'), m: telasC[2].getContext('2d'), W, H: Hc, x0, y0, n, larg, caminhos, grupos, x: (i) => x0 + i / n * larg });
    const m = L.m; m.shadowColor = 'rgba(160,195,255,.95)'; m.shadowBlur = 16; m.strokeStyle = '#fff'; m.lineWidth = 1.8; m.beginPath(); m.moveTo(x0, y0); let fim = y0;
    for (let i = 1; i <= n; i++) { fim = y0 - i * Hc * .002 + Math.sin(i * .2) * 3; m.lineTo(L.x(i), fim); } m.stroke(); m.fillStyle = '#fff'; m.beginPath(); m.arc(L.x(n) - 6, fim, 4, 0, 6.3); m.fill();
    LQ.e = 0; return L;
  }
  const TONS = ['rgba(255,206,160,.06)', 'rgba(190,212,255,.05)', 'rgba(96,146,255,.065)'];
  function desenharAte(e) {
    const L = LQ.pronto; if (!L) return; const g = L.g;
    if (e < LQ.e) { g.clearRect(0, 0, L.W, L.H); for (const ys of L.caminhos) ys.feito = 0; }
    LQ.e = e; if (e <= 0) return;
    g.lineWidth = 1; g.globalCompositeOperation = 'lighter';
    L.grupos.forEach((grupo, t) => { g.strokeStyle = TONS[t]; for (const ys of grupo) { const a = ys.feito, b = Math.min(L.n, Math.round(e * L.n / ys.f)); if (b <= a) continue; g.beginPath(); g.moveTo(L.x(a), ys[a]); for (let i = a + 1; i <= b; i++) g.lineTo(L.x(i), ys[i]); g.stroke(); ys.feito = b; } });
    g.globalCompositeOperation = 'source-over';
  }
  function faiscar() {
    const L = LQ.pronto; if (!L || !LQ.vivo || reduz || LQ.e < .98) { LQ.girando = false; if (L) L.f.clearRect(0, 0, L.W, L.H); return; } LQ.girando = true;
    const f = L.f; f.globalCompositeOperation = 'destination-out'; f.fillStyle = 'rgba(0,0,0,.06)'; f.fillRect(0, 0, L.W, L.H); f.globalCompositeOperation = 'lighter'; f.lineWidth = 1.6; f.lineCap = 'round';
    const em = (q, p) => { const i = Math.min(L.n - 1, p | 0), k = p - i; return q.c[i] + (q.c[i + 1] - q.c[i]) * k; };
    for (const q of LQ.faiscas) { const de = q.p; q.p += q.v; if (q.p >= L.n) { q.p = 0; q.c = L.caminhos[(Math.random() * 2000) | 0]; q.v = .1 + Math.random() * .16; continue; } f.strokeStyle = q.quente ? 'rgba(255,214,170,.85)' : 'rgba(200,222,255,.85)'; f.beginPath(); f.moveTo(L.x(de), em(q, de)); f.lineTo(L.x(q.p), em(q, q.p)); f.stroke(); }
    setTimeout(() => requestAnimationFrame(faiscar), 0);
  }
  const milhar = (v) => v.toLocaleString('pt-BR'), falas2k = $$('.ad-c2k-fala'), contaEl = $('#ad-conta2000'), janelaPt = $('#ad-janela-pt');
  const fx = (p, a, b) => { const t = trava((p - a) / (b - a)); return t * t * (3 - 2 * t); };
  const iris = $('#ad-iris'), janelaEl = $('.ad-janela');
  function cena2000() {
    const L = LQ.pronto || prepararLeque(); if (!L) return;
    const r = c2k.getBoundingClientRect(), curso = r.height - innerHeight, p = reduz ? 1 : trava(-r.top / Math.max(1, curso)), st = c2k.style;
    const carga = trava(p / .05), solta = fx(p, .05, .16), nasce = trava((p - .05) / .27), e = 1 - Math.pow(1 - nasce, 2.2), janela = fx(p, .40, .60), abre = fx(p, .70, .97), fecha = fx(p, .86, 1);
    desenharAte(e); contaEl.textContent = milhar(Math.round(e * 2000));
    const mergulho = Math.pow(carga, 2) * (1 - solta);
    st.setProperty('--zoom', 1.2 + 2.6 * mergulho - .2 * nasce + .05 * fecha); st.setProperty('--cx', (24 * mergulho).toFixed(2) + '%');
    st.setProperty('--flash', Math.min(1, Math.pow(carga, 3) * 1.05) * (1 - fx(p, .05, .12))); st.setProperty('--onda', .06 + fx(p, .05, .24) * 5.6); st.setProperty('--onda-o', p > .05 ? (1 - fx(p, .06, .24)) * .9 : 0); st.setProperty('--luz', .25 + .5 * carga + .25 * fx(p, .05, .2)); st.setProperty('--luz-o', .55 + .45 * fx(p, 0, .08) - .35 * janela + .25 * fecha); st.setProperty('--risco', fx(p, .05, .2));
    st.setProperty('--janela', janela * (1 - fx(p, .93, .99))); st.setProperty('--abre', 1 + Math.pow(abre, 2.6) * (LQ.irisMax || 80)); janelaEl.style.visibility = janela > .001 && p < .99 ? 'visible' : 'hidden';
    st.setProperty('--leque', 1 - .5 * fecha); st.setProperty('--meio', fx(p, .22, .33)); st.setProperty('--ponto', 1 - janela * (1 - fx(p, .9, .98)));
    const quem = [1 - fx(p, .015, .045), fx(p, .14, .24) * (1 - fx(p, .38, .46)), fx(p, .56, .64) * (1 - fx(p, .7, .76)), fx(p, .9, .98)];
    falas2k.forEach((f, i) => { f.style.opacity = quem[i]; f.style.transform = `translateY(${(1 - quem[i]) * 18}px)`; f.style.pointerEvents = quem[i] > .6 ? 'auto' : 'none'; f.style.visibility = quem[i] < .02 ? 'hidden' : 'visible'; });
    if (!LQ.faiscas) LQ.faiscas = Array.from({ length: 22 }, (_, k) => ({ p: Math.random() * L.n, v: .1 + Math.random() * .16, c: L.caminhos[(Math.random() * 2000) | 0], quente: k % 3 === 0 }));
    if (LQ.vivo && e >= .98 && !LQ.girando) faiscar();
  }
  function ancorarJanela() { const a = janelaEl.getBoundingClientRect(), b = janelaPt.getBoundingClientRect(); iris.style.width = iris.style.height = b.width + 'px'; iris.style.left = (b.left + b.width / 2 - a.left) + 'px'; iris.style.top = (b.top + b.height / 2 - a.top) + 'px'; LQ.irisMax = 2.2 * Math.hypot(a.width, a.height) / Math.max(1, b.width); }
  function leque() { prepararLeque(); ancorarJanela(); cena2000(); }
  new IntersectionObserver((es) => { LQ.vivo = es[0].isIntersecting; if (LQ.vivo) cena2000(); }).observe(c2k);
  addEventListener('scroll', cena2000, { passive: true });

  // ——— o passar do mouse: o brilho dos botões segue o mouse por dentro ———
  if (mouse) $$('.ad-bt').forEach((b) => b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));

  // a sanfona "mais" abre sozinha quando o endereço aponta para ela (#mais)
  const mais = $('#ad-mais'), abrirMais = () => { if (location.hash === '#mais') mais.open = true; };
  addEventListener('hashchange', abrirMais); abrirMais();

  function medir() { medirFaixas(); pintarFaixas(0); ceus.forEach((c) => { c.mede(); c.pinta((performance.now() - t0) / 1000); }); leque(); orbitar(0); rolar(); }
  addEventListener('resize', medir); (document.fonts ? document.fonts.ready : Promise.resolve()).then(medir); medir();
})();
