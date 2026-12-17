(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const suave = (k) => 1 - Math.pow(1 - k, 3);

  // ——— o céu (copiado da página de referência) ———
/*CEU*/
/*FAIXAS*/
/*FONE*/

  // um passeio de semente fixa: o mesmo nome dá sempre a mesma serra
  function passeio(nome, n, vol, tend) {
    let s = [...nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * vol + tend)); return w;
  }

  // ——— os rios do topo: cada banco é um rio da largura do que tem lá; os quatro descem da esquerda,
  // se juntam embaixo do total e seguem juntos para a direita, subindo de leve. Por dentro, a cor da
  // bandeira-rio corre devagar ———
  const tela = $('#ct-rios'), g = tela.getContext('2d'), RIOS = [61240.18, 47905.30, 38114.92, 16220.12], TOTAL = RIOS.reduce((a, b) => a + b, 0);
  const R = { W: 0, H: 0, p: reduz ? 1 : 0, t0: performance.now(), vivo: true, foco: -1, caminhos: [] };
  const PALETA = ['#1039bd', '#2563eb', '#6fa0ff', '#f6c9a2', '#ff9f7a', '#f6c9a2', '#6fa0ff', '#2563eb', '#1039bd'];
  function medirSerra() { const d = Math.min(2, devicePixelRatio || 1); R.W = tela.offsetWidth; R.H = tela.offsetHeight; tela.width = R.W * d; tela.height = R.H * d; g.setTransform(d, 0, 0, d, 0, 0); posicionarFontes(); }
  // os rios ocupam o topo inteiro: nascem na borda esquerda, de cima a baixo, ficam largos, se juntam
  // atrás do total e saem juntos pela direita. Eles balançam devagar, como água
  function geometria(t = 0) {
    const { W, H } = R, fino = W < 700, T = H * (fino ? .5 : .62), cx = W * (fino ? .62 : .56), cy = H * (fino ? .56 : .5), saida = H * (fino ? .04 : .1);
    const ys = [.06, .36, .66, .96], onda = (k) => Math.sin(t * .45 + k * 1.7) * H * .02;
    let acc = -T / 2;
    return RIOS.map((v, k) => { const w = v / TOTAL * T, y0 = H * ys[k] + onda(k), ym = cy + acc + w / 2 + onda(k + 4) * .4; acc += w; return { k, w, x0: -30, y0, cx, ym, x1: W + 30, y1: ym - saida + onda(k + 8) * .6 }; });
  }
  function caminho(r, lado) {
    const meia = r.w / 2 * lado, c1 = (r.cx - r.x0) * .5, c2 = (r.x1 - r.cx) * .5;
    return [[r.x0, r.y0 + meia * 1.15], [r.x0 + c1, r.y0 + meia * 1.15], [r.cx - c1 * .75, r.ym + meia], [r.cx, r.ym + meia], [r.cx + c2 * .8, r.ym + meia], [r.x1 - c2, r.y1 + meia * 1.1], [r.x1, r.y1 + meia * 1.1]];
  }
  // os rios em linha: cada rio é um feixe de fios finos (um fio a cada ~R$ 1.500), como cabos. Juntos,
  // depois da foz, viram um cabo só. Um pulso de luz percorre os fios da esquerda para a direita.
  // Moderno, simples e firme: sem cor de enfeite, só a luz e a quantidade de fios
  function desenharSerra() {
    const { W, H } = R; if (!W) return;
    const s = (performance.now() - R.t0) / 1000, ate = suave(R.p); g.clearRect(0, 0, W, H); R.caminhos = [];
    g.save(); g.beginPath(); g.rect(0, 0, W * ate + 2, H); g.clip();
    const geo = geometria(reduz ? 0 : s * .6), pulso = reduz ? .62 : ((s * .07) % 1.4) - .2;
    g.lineCap = 'round';
    for (const r of geo) {
      // a área do rio, para o mouse
      const cima = caminho(r, -1), baixo = caminho(r, 1).reverse(), forma = new Path2D();
      forma.moveTo(...cima[0]); forma.bezierCurveTo(...cima[1], ...cima[2], ...cima[3]); forma.bezierCurveTo(...cima[4], ...cima[5], ...cima[6]);
      forma.lineTo(...baixo[0]); forma.bezierCurveTo(...baixo[1], ...baixo[2], ...baixo[3]); forma.bezierCurveTo(...baixo[4], ...baixo[5], ...baixo[6]); forma.closePath();
      R.caminhos.push(forma);
      const aceso = R.foco === r.k, apagado = R.foco >= 0 && !aceso;
      // a luz ao longo do rio: fios a meia-luz, com um pulso branco que passa
      const cor = g.createLinearGradient(0, 0, W, 0), base = apagado ? .07 : aceso ? .62 : .34, pico = apagado ? .14 : aceso ? 1 : .95, azul = aceso ? '120,165,255' : '255,255,255';
      cor.addColorStop(0, `rgba(${azul},0)`); cor.addColorStop(.12, `rgba(${azul},${base})`);
      const pc = Math.min(.97, Math.max(.15, pulso));
      cor.addColorStop(Math.max(.13, pc - .18), `rgba(${azul},${base})`); cor.addColorStop(pc, `rgba(255,255,255,${pico})`); cor.addColorStop(Math.min(.99, pc + .18), `rgba(${azul},${base})`);
      cor.addColorStop(1, `rgba(${azul},${base * .8})`);
      g.strokeStyle = cor; g.lineWidth = aceso ? 1.3 : 1;
      const fios = Math.max(3, Math.round(RIOS[r.k] / 1500));
      for (let n = 0; n < fios; n++) {
        const f = fios === 1 ? 0 : -1 + 2 * n / (fios - 1), c = caminho(r, f);
        g.beginPath(); g.moveTo(...c[0]); g.bezierCurveTo(...c[1], ...c[2], ...c[3]); g.bezierCurveTo(...c[4], ...c[5], ...c[6]); g.stroke();
      }
    }
    g.restore();
  }
  function posicionarFontes() { if (!R.W) return; const geo = geometria(0); $$('#ct-fontes li').forEach((li, k) => { const y = geo[k].y0 + (geo[k].ym - geo[k].y0) * .06; li.style.top = Math.min(R.H - 74, Math.max(96, y)) + 'px'; li.style.left = '28px'; }); }
  new IntersectionObserver((es) => { R.vivo = es[0].isIntersecting; }).observe(tela);
  (function correr() { const agora = performance.now(); R.ini = R.ini || agora; if (R.p < 1) R.p = reduz ? 1 : trava((agora - R.ini) / 1800); if (R.vivo || R.p < 1) desenharSerra(); setTimeout(() => requestAnimationFrame(correr), reduz && R.p >= 1 ? 1000 : 40); })();
  // passar o mouse num rio, ou no nome do banco, acende aquele banco e recua os outros
  const fontes = $$('#ct-fontes li');
  const focar = (k) => { if (k === R.foco) return; R.foco = k; fontes.forEach((li, n) => li.classList.toggle('ct-sob', n === k)); $('#ct-fontes').classList.toggle('ct-mirando', k >= 0); desenharSerra(); };
  fontes.forEach((li, k) => { li.addEventListener('pointerenter', () => focar(k)); li.addEventListener('pointerleave', () => focar(-1)); });
  tela.parentElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('#ct-fontes, .ct-calma, .ct-topo-txt')) return;
    const r = tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let k = -1;
    R.caminhos.forEach((f, n) => { if (g.isPointInPath(f, x * (tela.width / R.W), y * (tela.height / R.H))) k = n; });
    focar(k);
  });
  tela.parentElement.addEventListener('pointerleave', () => focar(-1));

  const brl0 = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // ——— o gráfico do topo: barras grossas, como as faixas da conversa, cada uma um ponto do patrimônio nos
  // últimos 12 meses. Crescem do pé ao abrir, ondulam de leve e uma luz azul passa por elas. A última,
  // branca, é hoje. Passar o mouse mostra o valor daquela semana ———
  const BR = { tela: $('#ct-barras'), p: reduz ? 1 : 0, ini: 0, foco: -1, W: 0, H: 0 };
  BR.g = BR.tela.getContext('2d');
  BR.serie = (() => { const w = passeio('CARTEIRA-12M', 400, .006, .00022), a = w[0], b = w[w.length - 1], ini = 150540.52, fim = 163480.52; return w.map((v, i) => { const k = i / (w.length - 1); return v * ((ini / a) * (1 - k) + (fim / b) * k); }); })();
  function medirBarras() { const d = Math.min(2, devicePixelRatio || 1); BR.W = BR.tela.offsetWidth; BR.H = BR.tela.offsetHeight; BR.tela.width = BR.W * d; BR.tela.height = BR.H * d; BR.g.setTransform(d, 0, 0, d, 0, 0); }
  function barrasGeo() { const { W, H } = BR, fino = W < 700, passo = fino ? 14 : 22, larg = fino ? 6 : 10, n = Math.floor((W - 24) / passo), x0 = (W - (n - 1) * passo - larg) / 2;
    const lo = Math.min(...BR.serie), hi = Math.max(...BR.serie), q = BR.tela.getBoundingClientRect(), contas = $('.ct-contas').getBoundingClientRect(), texto = $('.ct-calma-linha').getBoundingClientRect();
    const base = contas.top - q.top - (fino ? 34 : 40), alto = texto.bottom - q.top + (fino ? 40 : 56), baixo = alto + (base - alto) * .5;
    const eixo = $('.ct-barras-eixo'); if (eixo) eixo.style.top = (base + 8) + 'px';
    return { n, passo, larg, x0, base, v: (i) => BR.serie[Math.round(i / (n - 1) * (BR.serie.length - 1))], y: (v) => baixo - (v - lo) / (hi - lo) * (baixo - alto) }; }
  function desenharBarras() {
    const { W, H, g } = BR; if (!W) return; const geo = barrasGeo(), s = (performance.now() - BR.t0) / 1000, cresce = suave(BR.p), luz = reduz ? -1 : ((s * .08) % 1.6) - .3;
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < geo.n; i++) {
      const x = geo.x0 + i * geo.passo, u = i / (geo.n - 1), atraso = trava(cresce * 1.6 - u * .6), onda = reduz ? 0 : Math.sin(s * 1.1 - u * 9) * 3 * (.3 + u);
      const topo = geo.base - (geo.base - geo.y(geo.v(i)) + onda) * atraso, hoje = i === geo.n - 1, foco = BR.foco === i;
      const brilho = Math.exp(-Math.pow(u - luz, 2) / .006), apagado = BR.foco >= 0 && !foco;
      const cor = g.createLinearGradient(0, topo, 0, geo.base + 30);
      if (hoje || foco) { cor.addColorStop(0, 'rgba(255,255,255,.95)'); cor.addColorStop(1, 'rgba(255,255,255,.05)'); }
      else { const a = (apagado ? .1 : .3) + brilho * .45; cor.addColorStop(0, `rgba(${150 + 105 * brilho | 0},${180 + 75 * brilho | 0},255,${a})`); cor.addColorStop(1, 'rgba(120,160,255,0)'); }
      g.fillStyle = cor; g.fillRect(x, topo, geo.larg, geo.base + 30 - topo);
    }
    // a linha de hoje: um fio fino da última barra até a borda
    const xh = geo.x0 + (geo.n - 1) * geo.passo + geo.larg / 2, yh = geo.base - (geo.base - geo.y(geo.v(geo.n - 1))) * trava(cresce * 1.6 - .6);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(xh, yh - 8, 3.5, 0, 6.3); g.fill();
  }
  BR.t0 = performance.now();
  new IntersectionObserver((es) => { BR.vivo = es[0].isIntersecting; }).observe(BR.tela);
  (function anda() { const agora = performance.now(); BR.ini = BR.ini || agora; if (BR.p < 1) BR.p = reduz ? 1 : trava((agora - BR.ini) / 1600); if (BR.vivo !== false || BR.p < 1) desenharBarras(); setTimeout(() => requestAnimationFrame(anda), reduz && BR.p >= 1 ? 1000 : 40); })();
  // o mouse sobre as barras: a barra apontada acende e o valor daquela semana aparece em cima dela
  const dica = $('#ct-barras-dica'), NOMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  BR.tela.parentElement.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('.ct-contas, .ct-topo-txt, .ct-calma-linha')) { return; } const r = BR.tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, geo = barrasGeo();
    const i = Math.round((x - geo.x0 - geo.larg / 2) / geo.passo); if (i < 0 || i >= geo.n || y < geo.y(geo.v(i)) - 60 || y > geo.base + 30) { BR.foco = -1; dica.classList.remove('ct-on'); return; }
    BR.foco = i; const v = geo.v(i), semanas = Math.round((1 - i / (geo.n - 1)) * 52), m = Math.round(semanas / 4.33);
    $('b', dica).textContent = brl0(v); $('span', dica).textContent = semanas === 0 ? 'hoje' : `${NOMES[(11 - m + 12) % 12]} · há ${semanas} ${semanas > 1 ? 'semanas' : 'semana'}`;
    dica.style.left = (geo.x0 + i * geo.passo + geo.larg / 2) + 'px'; dica.style.top = geo.y(v) + 'px'; dica.classList.add('ct-on'); });
  BR.tela.parentElement.addEventListener('pointerleave', () => { BR.foco = -1; dica.classList.remove('ct-on'); });

  // o total conta até o valor ao abrir
  (() => { const el = $('#ct-total'), fim = +el.dataset.total, ini = performance.now(); if (reduz) return;
    const fmt = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const anda = (a) => { const k = trava((a - ini) / 1500); el.textContent = fmt(fim * (.9 + .1 * suave(k))); if (k < 1) requestAnimationFrame(anda); }; requestAnimationFrame(anda); })();

  // ——— a serrinha de cada ativo ———
  (() => { const NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute';
    defs.innerHTML = '<defs><linearGradient id="ct-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs);
    for (const svg of $$('[data-serra]')) { const fixa = /TESOURO|CDB/.test(svg.dataset.serra), w = passeio(svg.dataset.serra, 60, fixa ? .0015 : .024, fixa ? .0022 : .0008), lo = Math.min(...w), hi = Math.max(...w);
      const d = 'M' + w.map((v, i) => `${(i / 60 * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join(' L'); svg.innerHTML = `<path d="${d} L132 30 L0 30 Z"/><path d="${d}"/>`; } })();

  // ——— os proventos mês a mês: doze barras; dezembro, que ainda vai cair, fica vazado ———
  (() => { const el = $('#ct-prov-barras'); if (!el) return; const M = [['jan', 212], ['fev', 198], ['mar', 305], ['abr', 240], ['mai', 268], ['jun', 331], ['jul', 226], ['ago', 259], ['set', 342], ['out', 247], ['nov', 290], ['dez', 254.7]], teto = 342;
    el.innerHTML = M.map(([m, v], i) => `<li data-mes="${m}"${i === 11 ? ' class="ct-prov-vem"' : ''} style="--h: ${(v / teto * 100).toFixed(1)}%; --d: ${i * 45}ms"><span>R$ ${v.toFixed(2).replace('.', ',')}</span><i></i><small class="ad-mono">${m}</small></li>`).join(''); })();

  // ——— a correlação: uma meia matriz de pontos. Quanto maior e mais azul, mais os dois andam juntos ———
  (() => { const el = $('#ct-corr'); if (!el) return; const A = ['BOVA11', 'VALE3', 'ITUB4', 'WEGE3', 'HGLG11', 'KNRI11', 'TESOURO'], N = { BOVA11: 'BOVA11', VALE3: 'Vale', ITUB4: 'Itaú', WEGE3: 'WEG', HGLG11: 'HGLG11', KNRI11: 'KNRI11', TESOURO: 'Tesouro Selic' };
    const C = { 'BOVA11-VALE3': .71, 'BOVA11-ITUB4': .82, 'BOVA11-WEGE3': .58, 'BOVA11-HGLG11': .31, 'BOVA11-KNRI11': .28, 'BOVA11-TESOURO': -.04, 'VALE3-ITUB4': .38, 'VALE3-WEGE3': .22, 'VALE3-HGLG11': .12, 'VALE3-KNRI11': .10, 'VALE3-TESOURO': -.06, 'ITUB4-WEGE3': .41, 'ITUB4-HGLG11': .29, 'ITUB4-KNRI11': .27, 'ITUB4-TESOURO': .02, 'WEGE3-HGLG11': .18, 'WEGE3-KNRI11': .16, 'WEGE3-TESOURO': -.03, 'HGLG11-KNRI11': .64, 'HGLG11-TESOURO': .08, 'KNRI11-TESOURO': .07 };
    const fala = $('#ct-corr-fala'), padrao = fala.innerHTML, num = (v) => v.toFixed(2).replace('.', ',').replace('-', '−');
    const ler = (v) => v >= .6 ? 'andam juntos' : v >= .3 ? 'andam um pouco juntos' : v > -.1 ? 'quase não se acompanham' : 'andam em sentidos opostos';
    let h = ''; for (let l = 1; l < A.length; l++) { h += `<span class="ct-corr-n" data-ativo="${A[l]}">${N[A[l]]}</span>`; for (let c = 0; c < A.length - 1; c++) { if (c >= l) { h += '<span></span>'; continue; } const par = `${A[c]}-${A[l]}`, v = C[par];
        h += `<button type="button" class="ct-corr-c" data-par="${par}" data-v="${num(v)}" data-fala="<b>${N[A[c]]} e ${N[A[l]]}</b> ${ler(v)} (${num(v)})" style="--t: ${(.2 + Math.abs(v) * .8).toFixed(2)}; --o: ${(.16 + Math.abs(v) * .84).toFixed(2)}; --d: ${(l + c) * 40}ms"${v < 0 ? ' data-neg' : ''} aria-label="${N[A[c]]} e ${N[A[l]]}: ${num(v)}"><i></i></button>`; } }
    h += '<span></span>' + A.slice(0, -1).map((a) => `<span class="ct-corr-n ct-corr-n--pe" data-ativo="${a}">${N[a]}</span>`).join(''); el.innerHTML = h;
    el.addEventListener('pointerover', (e) => { const c = e.target.closest('.ct-corr-c'); if (c) fala.innerHTML = c.dataset.fala; }); el.addEventListener('pointerleave', () => { fala.innerHTML = padrao; }); el.addEventListener('focusin', (e) => { const c = e.target.closest('.ct-corr-c'); if (c) fala.innerHTML = c.dataset.fala; }); })();

  // ——— o leque do futuro: os caminhos saem do valor de hoje e abrem até daqui a cinco anos ———
  const lq = $('#ct-leque'), gl2 = lq.getContext('2d'), L = { W: 0, H: 0, p: reduz ? 1 : 0, t0: 0, vivo: false, caminhos: null };
  const FIM = { oti: 318, meio: 236, pes: 171, hoje: 163.48 };
  function prepararLeque() {
    const d = Math.min(2, devicePixelRatio || 1); L.W = lq.offsetWidth; L.H = lq.offsetHeight; if (!L.W) return; lq.width = L.W * d; lq.height = L.H * d; gl2.setTransform(d, 0, 0, d, 0, 0);
    let s = 20261211; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const n = 64, fino = L.W < 620; L.n = n; L.x0 = fino ? 20 : Math.min(L.W * .08, 110); L.x1 = L.W * (fino ? .48 : .74); L.yTopo = L.H * (fino ? .44 : .2); L.yBase = L.H * (fino ? .9 : .86);
    // a escala vertical: do pessimista folgado ao otimista folgado
    const lo = 140, hi = 350; L.Y = (v) => L.yBase - (v - lo) / (hi - lo) * (L.yBase - L.yTopo); L.X = (i) => L.x0 + i / n * (L.x1 - L.x0);
    L.caminhos = Array.from({ length: 420 }, () => { const alvo = Math.exp(Math.log(FIM.meio) + normal() * .2), ys = [FIM.hoje]; let ruido = 0; for (let i = 1; i <= n; i++) { const k = i / n; ruido = ruido * .9 + normal() * 3.2; ys.push(FIM.hoje + (alvo - FIM.hoje) * Math.pow(k, 1.15) + ruido * Math.sin(k * Math.PI) * 1.4); } return { ys, alvo }; });
    L.guias = ['oti', 'meio', 'pes'].map((q) => ({ q, ys: Array.from({ length: n + 1 }, (_, i) => FIM.hoje + (FIM[q] - FIM.hoje) * Math.pow(i / n, 1.15)) }));
    $$('.ct-tres li').forEach((li, i) => { li.style.top = `${L.Y(FIM[['oti', 'meio', 'pes'][i]])}px`; });
  }
  function desenharLeque() {
    if (!L.caminhos) return; const { W, H, n } = L, ate = Math.max(1, Math.round(suave(L.p) * n)); gl2.clearRect(0, 0, W, H);
    gl2.globalCompositeOperation = 'lighter'; gl2.lineWidth = .7;
    for (const c of L.caminhos) { const frio = c.alvo < FIM.meio; gl2.strokeStyle = frio ? 'rgba(120,160,255,.07)' : 'rgba(190,210,255,.075)'; gl2.beginPath(); gl2.moveTo(L.X(0), L.Y(c.ys[0])); for (let i = 1; i <= ate; i++) gl2.lineTo(L.X(i), L.Y(c.ys[i])); gl2.stroke(); }
    gl2.globalCompositeOperation = 'source-over';
    for (const gu of L.guias) { const forte = L.realce ? gu.q === L.realce : gu.q === 'meio'; gl2.strokeStyle = forte ? (L.realce && L.realce !== 'meio' ? '#ffd2a8' : 'rgba(255,255,255,.95)') : (L.realce ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.4)'); gl2.lineWidth = forte ? 1.8 : 1; gl2.setLineDash(gu.q === 'meio' ? [] : [3, 5]); gl2.beginPath(); gl2.moveTo(L.X(0), L.Y(gu.ys[0])); for (let i = 1; i <= ate; i++) gl2.lineTo(L.X(i), L.Y(gu.ys[i])); gl2.stroke(); }
    gl2.setLineDash([]);
    const x0 = L.X(0), y0 = L.Y(FIM.hoje), luz = gl2.createRadialGradient(x0, y0, 0, x0, y0, 90); luz.addColorStop(0, 'rgba(200,220,255,.75)'); luz.addColorStop(.25, 'rgba(120,160,255,.28)'); luz.addColorStop(1, 'rgba(120,160,255,0)'); gl2.fillStyle = luz; gl2.fillRect(x0 - 90, y0 - 90, 180, 180);
    gl2.fillStyle = '#fff'; gl2.beginPath(); gl2.arc(x0, y0, 3.5, 0, 6.3); gl2.fill();
    if (L.vivo && L.p < 1) requestAnimationFrame((agora) => { L.t0 = L.t0 || agora; L.p = trava((agora - L.t0) / 2200); desenharLeque(); });
  }

  // ——— a conversa da lateral: integrada à página. As perguntas sugeridas mudam conforme a tela que
  // está à vista, e a resposta acende na página o pedaço de que ela fala ———
  (() => { const corpo = $('#ct-chat-corpo'), sug = $('#ct-chat-sug'), form = $('#ct-chat-form'), sobre = $('#ct-chat-sobre'); if (!corpo) return;
    const BARRA = (w, x, a, b) => `<div class="ad-msg-barra"><i style="--w: ${w}%"></i><u style="--x: ${x}%"></u></div><div class="ad-msg-leg"><span>${a}</span><span>${b}</span></div>`;
    const P = { // pergunta: [resposta, o que acende na página]
      'Quanto eu ganhei este mês?': ['Em dezembro, até hoje, a carteira rendeu <b>R$ 1.184,20</b>, ou <b>0,73%</b>. O CDI do período ficou em 0,41%.' + BARRA(100, 56.2, 'Carteira: 0,73%', 'CDI: 0,41%')],
      'Como foi o último ano?': ['A carteira saiu de R$ 150.540,52 para <b>R$ 163.480,52</b>: são <b>+R$ 12.940,00</b> em 12 meses, somando o que você aportou e o que rendeu.'],
      'Estou concentrado demais?': ['A Vale soma <b>12% da carteira</b>: 10,6% em VALE3 e mais 1,4% dentro do BOVA11. Passa da linha de 10% que a Aportou acompanha.' + BARRA(100, 83.3, 'Vale: 12%', 'linha: 10%'), '[data-cod="VALE3"], [data-cod="BOVA11"]'],
      'Quanto tenho em renda fixa?': ['<b>R$ 44.139,74</b>, ou 27% da carteira. O Tesouro Selic 2029 e o CDB do Inter são as duas maiores posições.', '.ct-m--rf'],
      'O que mais pesou no mês?': ['A Vale. Ela subiu 6,2% em dezembro e é 10,6% da sua carteira. É uma leitura dos números, não uma recomendação.', '[data-cod="VALE3"]'],
      'Qual ativo mais rendeu hoje?': ['A Vale, com <b>+1,12%</b>. Depois vem a WEG, com +0,84%.', '[data-cod="VALE3"], [data-cod="WEGE3"]'],
      'Quanto cai na conta em dezembro?': ['<b>R$ 254,70</b>, em três datas: Itaú no dia 12, CSHG Logística no dia 13 e Kinea Renda no dia 15.', '.ct-fios'],
      'Quanto recebi de proventos no ano?': ['<b>R$ 3.172,70</b> em 2026, contando os R$ 254,70 já anunciados para dezembro. Dá uma média de R$ 264,39 por mês.', '.ct-prov-total'],
      'Qual foi o melhor mês?': ['Setembro, com <b>R$ 342,00</b>. Foi quando Itaú e Vale pagaram no mesmo mês.', '[data-mes="set"]'],
      'O que anda mais junto na carteira?': ['O BOVA11 e o Itaú: correlação de <b>0,82</b>. Quando um sobe ou cai, o outro costuma ir junto. Os dois fundos imobiliários também andam próximos (0,64).', '[data-par="BOVA11-ITUB4"], [data-par="HGLG11-KNRI11"]'],
      'O que me protege numa queda?': ['O Tesouro Selic. A correlação dele com as suas ações fica perto de zero, então ele não acompanha a bolsa quando ela cai. É uma leitura do histórico, não uma garantia.', '[data-par$="-TESOURO"]'],
      'Vou pagar imposto este mês?': ['Não. Você vendeu R$ 8.200,00 em ações em dezembro, abaixo dos R$ 20 mil que ficam isentos no mês.', '.ct-imposto'],
      'E se a bolsa cair 20%?': ['Com 46% em ações, uma queda de 20% na bolsa tiraria perto de <b>R$ 15 mil</b> da carteira, uns 9%. É uma conta de proporção, não uma previsão.', '.ct-m--acoes'],
      'De onde vêm os 2.000 futuros?': ['Do histórico de cada ativo da sua carteira. A Aportou sorteia 2.000 combinações possíveis para os próximos cinco anos e mostra o caminho do meio e os extremos. É uma ilustração do método, não uma promessa.'],
    };
    const TELAS = { topo: ['Quanto eu ganhei este mês?', 'Como foi o último ano?'], onde: ['Estou concentrado demais?', 'Quanto tenho em renda fixa?', 'E se a bolsa cair 20%?'], ativos: ['O que mais pesou no mês?', 'Qual ativo mais rendeu hoje?', 'Estou concentrado demais?'], renda: ['Quanto recebi de proventos no ano?', 'Quanto cai na conta em dezembro?', 'Qual foi o melhor mês?', 'Vou pagar imposto este mês?'], correlacao: ['O que anda mais junto na carteira?', 'O que me protege numa queda?', 'Estou concentrado demais?'], futuro: ['De onde vêm os 2.000 futuros?', 'E se a bolsa cair 20%?'] };
    const ROTULO = { topo: 'A carteira hoje', onde: 'Onde está o seu dinheiro', ativos: 'Os seus ativos', renda: 'Os seus proventos', correlacao: 'O que anda junto', futuro: 'Os 2.000 futuros' };
    const ctx = $('#ct-chat-ctx'), ctxR = $('#ct-chat-ctx-r'), ctxX = $('#ct-chat-ctx-x'), campo = $('input', form); let ativo = null;
    // a mesma marca "na conversa" ao lado do título de cada parte da página
    // a marca de que a conversa está olhando para cá: a própria bandeirinha da Aportou, a mesma do avatar
    // da conversa, aparece ao lado do título da parte em foco e some das outras. Sem texto: o símbolo basta.
    const BAND = $('#ct-doca .ad-emb svg').outerHTML, MARCA = '<span class="ct-aqui ad-rio" aria-hidden="true"></span>';
    ['onde', 'ativos', 'renda', 'correlacao'].forEach((id) => $('#' + id + ' .ct-cab h2').insertAdjacentHTML('afterbegin', MARCA)); $('#futuro .ct-futuro-txt h2').insertAdjacentHTML('afterbegin', MARCA);
    // em tela estreita a conversa mora numa doca no pé e abre por cima da página
    const doca = $('#ct-doca'), docaSobre = $('#ct-doca-sobre'), docaR = $('#ct-doca-r'), estreita = matchMedia('(max-width: 1099px)');
    const abrir = () => { if (estreita.matches) { document.body.classList.add('ct-aberta'); setTimeout(fim, 60); } }, fechar = () => document.body.classList.remove('ct-aberta');
    doca.addEventListener('click', abrir); $('#ct-chat-fechar').addEventListener('click', fechar); $('#ct-veu').addEventListener('click', fechar); addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); }); estreita.addEventListener('change', fechar);
    const piscar = () => { for (const e of [ctx, doca]) { e.classList.remove('ct-pisca'); void e.offsetWidth; e.classList.add('ct-pisca'); } };
    // um ativo clicado vira o assunto: as perguntas e as respostas passam a ser sobre ele
    const lerLinha = (li) => ({ li, cod: li.dataset.cod, nome: $('.ct-at-n b', li).textContent, pct: $('.ct-at-p', li).textContent, valor: $('.ct-at-v b', li).textContent, dia: $('.ct-at-v small', li).textContent.replace(' hoje', '') });
    const doAtivo = (a) => ({ [`Quanto ${a.nome} pesa na carteira?`]: [`${a.nome} é <b>${a.pct} da carteira</b>: ${a.valor}.`, `[data-cod="${a.cod}"]`], [`Como ${a.nome} foi hoje?`]: [`${a.nome} variou <b>${a.dia}</b> hoje. Na carteira, ela vale ${a.valor}.`, `[data-cod="${a.cod}"]`] });
    $$('.ct-ativos li').forEach((li) => { $('.ct-at-n', li).insertAdjacentHTML('beforeend', '<em>Perguntar sobre este ativo →</em>'); li.addEventListener('click', () => { ativo = ativo && ativo.li === li ? null : lerLinha(li); sugerir(true); if (ativo) abrir(); }); });
    ctxX.addEventListener('click', () => { ativo = null; sugerir(true); });
    const feitas = new Set(); let tela = 'topo', ocupada = false;
    const fim = () => corpo.scrollTo({ top: corpo.scrollHeight, behavior: reduz ? 'auto' : 'smooth' });
    function sugerir(mudou) { const qs = (ativo ? Object.keys(doAtivo(ativo)) : TELAS[tela]).filter((q) => !feitas.has(q));
      sobre.textContent = ativo ? `${ativo.nome} · ${ativo.cod}` : ROTULO[tela]; ctxR.textContent = docaR.textContent = ativo ? 'A conversa está falando de' : 'A conversa está vendo'; docaSobre.textContent = sobre.textContent; ctxX.hidden = !ativo;
      campo.placeholder = ativo ? `Pergunte sobre ${ativo.nome}` : 'Pergunte sobre ' + ROTULO[tela][0].toLowerCase() + ROTULO[tela].slice(1); docaSobre.textContent = campo.placeholder;
      $$('.ct-foco').forEach((e) => e.classList.remove('ct-foco')); if (!ativo) $('#' + tela).classList.add('ct-foco');
      $$('.ct-na-conversa').forEach((e) => e.classList.remove('ct-na-conversa')); if (ativo) ativo.li.classList.add('ct-na-conversa');
      if (mudou) piscar();
      sug.innerHTML = ''; for (const q of qs) { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; sug.appendChild(b); } }
    function acender(sel) { const alvos = $$(sel); if (!alvos.length) return; const tinha = document.body.classList.contains('ct-aberta'); if (tinha) { fechar(); } alvos[0].scrollIntoView({ block: 'center', behavior: reduz ? 'auto' : 'smooth' }); setTimeout(() => alvos.forEach((a) => { a.classList.remove('ct-luz'); void a.offsetWidth; a.classList.add('ct-luz'); }), reduz ? 0 : 450); }
    const pôr = (classe, conteudo, texto) => { const m = document.createElement('div'); m.className = `ad-msg ${classe} ad-on`; if (texto) m.textContent = conteudo; else m.innerHTML = conteudo; corpo.appendChild(m); fim(); return m; };
    async function perguntar(q) { q = q.trim(); if (!q || ocupada) return; ocupada = true; feitas.add(q); sugerir(); pôr('ad-msg--eu', q, true);
      const pts = document.createElement('div'); pts.className = 'ad-digita'; pts.innerHTML = '<i></i><i></i><i></i>'; corpo.appendChild(pts); fim(); await espera(900); pts.remove();
      const r = P[q] || (ativo && doAtivo(ativo)[q]); const m = pôr('ad-msg--ela', r ? r[0] : 'Neste protótipo eu só tenho resposta para as perguntas sugeridas. No site, a resposta sai dos seus números.');
      if (r && r[1]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ct-chat-ver'; b.textContent = 'Ver na carteira →'; b.addEventListener('click', () => acender(r[1])); m.appendChild(b); if (!estreita.matches) acender(r[1]); fim(); }
      ocupada = false; }
    sug.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) perguntar(b.textContent); });
    form.addEventListener('submit', (e) => { e.preventDefault(); const i = $('input', form), q = i.value; i.value = ''; perguntar(q); });
    // a tela que ocupa o meio da janela decide as sugestões
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && TELAS[e.target.id] && e.target.id !== tela) { tela = e.target.id; if (!ativo) sugerir(true); } }), { rootMargin: '-45% 0px -45% 0px' }).observe($('#topo'));
    const olho = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.target.id !== tela) { tela = e.target.id; if (!ativo || tela !== 'ativos') { ativo = null; sugerir(true); } } }), { rootMargin: '-45% 0px -45% 0px' });
    ['onde', 'ativos', 'renda', 'correlacao', 'futuro'].forEach((id) => olho.observe($('#' + id)));
    setTimeout(() => { pôr('ad-msg--ela ad-msg--abre', 'Bom dia. Nada pediu a sua atenção hoje.<em>A carteira está em <b>R$ 163.480,52</b>, com <b>+R$ 412,30</b> no dia. Conferi os quatro bancos às 9h12.</em>'); sugerir(); }, reduz ? 0 : 700);
  })();

  // ——— o passar do mouse: cada coisa responde, e o que responde usa os motivos da marca ———
  const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const MESES = ['dez', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  if (temMouse) {
    // 2. o leque do futuro: um fio vertical marca o ano, e os três valores daquele ponto aparecem nele
    const fq = $('.ct-futuro-q'), fiof = document.createElement('div'); fiof.className = 'ct-fio ct-fio--futuro'; fiof.innerHTML = '<i></i><span class="ad-mono"></span><ol><li></li><li></li><li></li></ol>'; fq.appendChild(fiof);
    fq.addEventListener('pointermove', (e) => { if (!L.caminhos || L.p < 1) return; const r = fq.getBoundingClientRect(), x = e.clientX - r.left; if (x < L.X(0) || x > L.X(L.n)) { fiof.classList.remove('ct-on'); return; }
      const i = Math.round((x - L.X(0)) / (L.X(L.n) - L.X(0)) * L.n), anos = i / L.n * 5; fiof.style.setProperty('--x', L.X(i) + 'px'); $('span', fiof).textContent = anos < .25 ? 'hoje' : `daqui a ${anos.toFixed(1).replace('.0', '').replace('.', ',')} ${anos >= 1.95 ? 'anos' : 'ano'}`;
      $$('li', fiof).forEach((li, k) => { const v = L.guias[k].ys[i]; li.style.top = L.Y(v) + 'px'; li.textContent = `R$ ${Math.round(v)} mil`; }); fiof.classList.add('ct-on'); });
    fq.addEventListener('pointerleave', () => fiof.classList.remove('ct-on'));
    // os três rótulos: passar num deles acende a sua linha no leque
    $$('.ct-tres li').forEach((li, k) => { li.addEventListener('pointerenter', () => { L.realce = ['oti', 'meio', 'pes'][k]; desenharLeque(); }); li.addEventListener('pointerleave', () => { L.realce = null; desenharLeque(); }); });

    // 3. a correlação: o ponto acende a sua linha e a sua coluna, e os nomes dos dois ativos
    const corr = $('#ct-corr');
    corr.addEventListener('pointerover', (e) => { const c = e.target.closest('.ct-corr-c'); $$('.ct-cruz', corr).forEach((x) => x.classList.remove('ct-cruz')); if (!c) return; corr.classList.add('ct-mirando'); const [a, b] = c.dataset.par.split('-'); $$('.ct-corr-c', corr).forEach((x) => { const [p, q] = x.dataset.par.split('-'); if (p === a || q === b) x.classList.add('ct-cruz'); }); $$('[data-ativo]', corr).forEach((n) => { if (n.dataset.ativo === a || n.dataset.ativo === b) n.classList.add('ct-cruz'); }); });
    corr.addEventListener('pointerleave', () => { corr.classList.remove('ct-mirando'); $$('.ct-cruz', corr).forEach((x) => x.classList.remove('ct-cruz')); });

    // 4. o mapa das classes: a fatia apontada cresce um pouco e as outras recuam
    const mapa = $('.ct-mapa'); mapa.addEventListener('pointerover', (e) => { const m = e.target.closest('.ct-m'); mapa.classList.toggle('ct-mirando', !!m); $$('.ct-m', mapa).forEach((x) => x.classList.toggle('ct-sob', x === m)); }); mapa.addEventListener('pointerleave', () => { mapa.classList.remove('ct-mirando'); $$('.ct-sob', mapa).forEach((x) => x.classList.remove('ct-sob')); });

    // 5. os botões principais: a luz segue o mouse por dentro
    $$('.ad-bt, .ct-chat-campo button, .ct-doca-ir').forEach((b) => b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
  }

  // ——— cada tela toca ao chegar ———
  const visto = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; visto.unobserve(e.target); const sec = e.target; sec.classList.add('ct-chegou'); sec.style.setProperty('--v', 1);
    if (sec.id === 'futuro') { L.vivo = true; desenharLeque(); }
    const fone = $('[data-fone]', sec); if (fone) tocarFone(fone); }), { threshold: 0.25 });
  $$('[data-chega]').forEach((s) => visto.observe(s));

  // ——— o relógio da página ———
  const t0 = performance.now();
  function quadroAQuadro(agora) { const s = (agora - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); if (!reduz) requestAnimationFrame(quadroAQuadro); }
  requestAnimationFrame(quadroAQuadro);
  function medir() { medirBarras(); medirFaixas(); pintarFaixas(0); ceus.forEach((c) => { c.mede(); c.pinta((performance.now() - t0) / 1000); }); medirSerra(); desenharSerra(); prepararLeque(); desenharLeque(); }
  addEventListener('resize', medir); (document.fonts ? document.fonts.ready : Promise.resolve()).then(medir); medir();
})();
