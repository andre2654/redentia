  // ——— a simulação: a frase escolhe o choque; 2.000 caminhos mês a mês por dez anos, com semente fixa
  // (o mesmo choque dá sempre o mesmo leque). Ilustração do método, com a carteira de exemplo ———
  const DOLAR_HOJE = 5.4, SELIC_HOJE = 15, ANO_HOJE = 2026, MESES = 120, PASSO = 2, N = 2000, DESENHA = 320;
  const LINHAS = [...CART.ativos, ['Os outros 15 ativos', 'OUTROS', 'Vários', 36619.63, 22.4, 0, 0.45]];
  const SENS_D = { VALE3: .35, WEGE3: .3, BOVA11: .05, ITUB4: -.05, HGLG11: -.04, KNRI11: -.04, OUTROS: .03 };
  const SENS_S = { HGLG11: -.025, KNRI11: -.025, ITUB4: .005, BOVA11: -.015, WEGE3: -.015, VALE3: -.01, OUTROS: -.008 };
  const frase = $('#sm-frase'), estado = () => { const f = new FormData(frase); return { ano: +f.get('ano'), dolar: +f.get('dolar'), selic: +f.get('selic'), bolsa: +f.get('bolsa') }; };
  const mil = (v) => 'R$ ' + Math.round(v / 1000).toLocaleString('pt-BR') + ' mil';
  const dolarTxt = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');

  // o choque em cada ativo: o quanto ele acompanha a bolsa (beta), o dólar e os juros
  function choques(e) { const d = e.dolar / DOLAR_HOJE - 1, s = e.selic - SELIC_HOJE, b = e.bolsa / 100;
    return LINHAS.map(([nome, cod, cls, valor, peso, , beta]) => { const x = beta * b + (SENS_D[cod] || 0) * d + (SENS_S[cod] || 0) * s; return { nome, cod, cls, valor, x, r: valor * x }; }); }

  // os 2.000 caminhos: guarda um ponto a cada dois meses; os percentis saem de todos, o desenho de uma parte
  function simular(e, comChoque = true) {
    let s = 20261211; const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const tot = choques(e).reduce((a, c) => a + c.r, 0) / CART.total, mChoque = (e.ano - ANO_HOJE - 1) * 12 + 6, dSelic = (e.selic - SELIC_HOJE) * .27 * .006 / 12;
    const mu = .055 / 12, sig = .105 / Math.sqrt(12), pts = MESES / PASSO, cam = [];
    for (let k = 0; k < N; k++) { let v = CART.total; const ys = new Float32Array(pts + 1); ys[0] = v;
      for (let m = 1; m <= MESES; m++) { const agitado = comChoque && m > mChoque && m <= mChoque + 12 ? 1.5 : 1;
        v *= 1 + mu + (comChoque ? dSelic : 0) + normal() * sig * agitado; if (comChoque && m === mChoque) v *= 1 + tot; if (m % PASSO === 0) ys[m / PASSO] = v; }
      cam.push(ys); }
    const q = (p) => Array.from({ length: pts + 1 }, (_, i) => { const col = cam.map((c) => c[i]).sort((a, b) => a - b); return col[Math.floor(p * (N - 1))]; });
    return { cam, pts, oti: q(.9), meio: q(.5), pes: q(.1), tot, mChoque };
  }

  // ——— o leque ———
  const tela = $('#sm-leque'), g = tela.getContext('2d'), L = { W: 0, H: 0, p: reduz ? 1 : 0, ini: 0, r: null, base: null };
  function medirLeque() { const d = Math.min(2, devicePixelRatio || 1); L.W = tela.offsetWidth; L.H = tela.offsetHeight; tela.width = L.W * d; tela.height = L.H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const fino = L.W < 640, frase = $('.sm-cab').getBoundingClientRect(), q = tela.getBoundingClientRect();
    L.x0 = fino ? 22 : Math.min(L.W * .07, 90); L.x1 = L.W * (fino ? .62 : .72); L.yTopo = Math.max(frase.bottom - q.top + (fino ? 70 : 80), L.H * .3); L.yBase = L.H - (innerWidth < 761 ? 190 : innerWidth < 1100 ? 150 : 96); posicionar(); }
  const X = (i) => L.x0 + i / L.r.pts * (L.x1 - L.x0);
  const Y = (v) => { const lo = 95000, hi = 520000; return L.yBase - (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) * (L.yBase - L.yTopo); };
  function desenhar() { if (!L.r || !L.W) return; const { W, H } = L, r = L.r, ate = Math.max(1, Math.round(suave(L.p) * r.pts)), conta = Math.round(suave(trava(L.p * 1.3)) * N);
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineWidth = .7;
    for (let k = 0; k < Math.min(DESENHA, Math.round(conta / N * DESENHA)); k++) { const c = r.cam[k * Math.floor(N / DESENHA)], frio = c[r.pts] < r.meio[r.pts];
      g.strokeStyle = frio ? 'rgba(120,160,255,.085)' : 'rgba(190,210,255,.09)'; g.beginPath(); g.moveTo(X(0), Y(c[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(c[i])); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
    // sem o choque: o caminho do meio, tracejado e apagado, para comparar
    if (L.base) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.setLineDash([2, 6]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), Y(L.base.meio[0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(L.base.meio[i])); g.stroke(); }
    for (const k of ['oti', 'meio', 'pes']) { const forte = L.realce ? k === L.realce : k === 'meio'; g.strokeStyle = forte ? (L.realce && k !== 'meio' ? '#ffd2a8' : 'rgba(255,255,255,.95)') : 'rgba(255,255,255,.4)'; g.lineWidth = forte ? 1.8 : 1; g.setLineDash(k === 'meio' ? [] : [3, 5]);
      g.beginPath(); g.moveTo(X(0), Y(r[k][0])); for (let i = 1; i <= ate; i++) g.lineTo(X(i), Y(r[k][i])); g.stroke(); }
    g.setLineDash([]);
    // o choque: um fio vertical no mês em que ele acontece
    const xc = X(r.mChoque / PASSO); if (ate >= r.mChoque / PASSO) { g.strokeStyle = 'rgba(255,210,168,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xc, L.yTopo - 10); g.lineTo(xc, L.yBase + 10); g.stroke(); }
    const x0 = X(0), y0 = Y(CART.total), luz = g.createRadialGradient(x0, y0, 0, x0, y0, 90); luz.addColorStop(0, 'rgba(200,220,255,.75)'); luz.addColorStop(.25, 'rgba(120,160,255,.28)'); luz.addColorStop(1, 'rgba(120,160,255,0)'); g.fillStyle = luz; g.fillRect(x0 - 90, y0 - 90, 180, 180);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x0, y0, 3.5, 0, 6.3); g.fill();
    $('#sm-conta').textContent = conta.toLocaleString('pt-BR') + ' caminhos';
    $$('#sm-tres li').forEach((li) => { const v = r[li.dataset.q][r.pts] * (.86 + .14 * suave(L.p)); $('b', li).textContent = mil(v); }); }
  function posicionar() { if (!L.r || !L.W) return; const r = L.r, ys = ['oti', 'meio', 'pes'].map((k) => Y(r[k][r.pts]));
    // os três rótulos não se encostam: no mínimo 46 px entre eles
    ys[0] = Math.min(ys[0], ys[1] - 46); ys[2] = Math.max(ys[2], ys[1] + 46);
    $$('#sm-tres li').forEach((li, i) => { li.style.top = ys[i] + 'px'; li.style.left = (L.x1 + 18) + 'px'; });
    const eixo = $('#sm-eixo'); eixo.style.top = (L.yBase + 22) + 'px'; eixo.style.left = L.x0 + 'px'; eixo.style.width = (L.x1 - L.x0) + 'px';
    eixo.innerHTML = `<span>hoje</span><span>${ANO_HOJE + 10}</span>`;
    const marca = $('#sm-marca'); marca.textContent = `o choque, ${estado().ano}`; marca.style.left = X(r.mChoque / PASSO) + 'px'; marca.style.top = (L.yTopo - 34) + 'px';
    $('#sm-luz').style.left = X(0) + 'px'; $('#sm-luz').style.top = Y(CART.total) + 'px'; }
  let rodando = false;
  function rodar(comFilme = true) { const e = estado(); L.r = simular(e); L.base = simular(e, false); medirLeque(); escreverChoque(e); escreverAtivos(e);
    if (reduz || !comFilme) { L.p = 1; desenhar(); return; }
    rodando = true; L.p = 0; L.ini = performance.now(); const luz = $('#sm-luz'); luz.classList.remove('sm-on'); void luz.offsetWidth; luz.classList.add('sm-on');
    (function anda() { L.p = trava((performance.now() - L.ini) / 2400); desenhar(); if (L.p < 1) setTimeout(() => requestAnimationFrame(anda), 16); else rodando = false; })(); }
  aoMedir.push(() => { if (L.r) { medirLeque(); desenhar(); } });

  // ——— o choque em palavras e ativo por ativo ———
  function escreverChoque(e) { const r = L.r, perda = r.tot * CART.total;
    $('#sm-choque').innerHTML = Math.abs(r.tot) < .0005 ? 'Sem choque: o caminho segue o histórico.' : `No choque, em ${e.ano}: <b>${sinal(perda, (v) => brl(v))}</b>, ou ${sinal(r.tot * 100, (v) => pct(v))}`; }
  function escreverAtivos(e) { const cs = choques(e), mx = Math.max(...cs.map((c) => Math.abs(c.r)), 1), tot = cs.reduce((a, c) => a + c.r, 0);
    $('#sm-total').innerHTML = `${tot < 0 ? 'A carteira perderia' : 'A carteira ganharia'} <b>${brl(Math.abs(tot))}</b> no choque de ${e.ano}, ou ${pct(Math.abs(tot) / CART.total * 100)}.`;
    $('#sm-lista').innerHTML = cs.sort((a, b) => a.r - b.r).map((c) => `<li data-cod="${c.cod}"><span class="sm-n"><b>${c.nome}</b><small class="ad-mono">${c.cod === 'OUTROS' ? 'vários' : c.cod === 'TESOURO' ? 'Tesouro' : c.cod} · ${brl(c.valor)}</small></span>
      <span class="sm-barra" aria-hidden="true"><i style="--w: ${(Math.abs(c.r) / mx * 50).toFixed(1)}%"${c.r < 0 ? ' data-neg' : ''}></i></span><span class="sm-v"><b>${Math.abs(c.r) < 1 ? 'parado' : sinal(c.r, (v) => brl(v))}</b><small>${Math.abs(c.x) < .0005 ? '0%' : sinal(c.x * 100, (v) => pct(v))}</small></span></li>`).join(''); }

  // cada escolha da frase fica do tamanho do que está escrito nela, como uma palavra
  const regua = document.createElement('span'); regua.className = 'sm-regua'; frase.appendChild(regua);
  function ajustar() { $$('select', frase).forEach((sel) => { regua.textContent = sel.options[sel.selectedIndex].text; sel.style.width = (regua.getBoundingClientRect().width + 4) + 'px'; }); }
  aoMedir.unshift(ajustar); ajustar();
  frase.addEventListener('change', () => { ajustar(); rodar(true); api.sugerir(); });
  $('#sm-rodar').addEventListener('click', () => { if (!rodando) rodar(true); });
  if (temMouse) { $$('#sm-tres li').forEach((li) => { li.addEventListener('pointerenter', () => { L.realce = li.dataset.q; desenhar(); }); li.addEventListener('pointerleave', () => { L.realce = null; desenhar(); }); }); }
  // a primeira rodada toca sozinha quando a tela chega
  rodar(true);

  // ——— a conversa ao lado: as respostas saem do cenário que está na frase ———
  const lat = lateral();
  const top = () => choques(estado()).sort((a, b) => a.r - b.r);
  const P = {
    'Quanto a carteira perde no choque?': () => { const e = estado(), t = top(), tot = t.reduce((a, c) => a + c.r, 0);
      return [`Em ${e.ano}, o choque ${tot < 0 ? 'tiraria' : 'somaria'} <b>${brl(Math.abs(tot))}</b> da carteira, ou <b>${pct(Math.abs(tot) / CART.total * 100)}</b>. Quem mais pesa:` + FIOS(t.slice(0, 3).map((c) => [c.nome, sinal(c.r, (v) => brl(v)), c.r / Math.abs(t[0].r || 1)])) + NOTA('É uma conta de proporção com os seus números, não uma previsão.'), '#sm-lista']; },
    'O que segura a carteira?': ['O Tesouro Selic e o CDB do Inter: <b>R$ 44.139,74</b>, 27% da carteira, não se mexem no choque. Com a Selic alta, eles ainda rendem mais nos anos seguintes.', '[data-cod="TESOURO"], [data-cod="CDB"]'],
    'Como fica daqui a 10 anos?': () => { const r = L.r, b = L.base;
      return [`No caminho do meio, <b>${mil(r.meio[r.pts])}</b> em ${ANO_HOJE + 10}, contra ${mil(b.meio[b.pts])} sem o choque. Nove em cada dez caminhos terminam acima de <b>${mil(r.pes[r.pts])}</b>.` + NOTA('Em reais de hoje. É uma ilustração do método, não uma promessa.'), '#sm-tres']; },
    'De onde vêm os 2.000 futuros?': ['Do histórico de cada ativo da sua carteira. A Aportou sorteia 2.000 caminhos possíveis, mês a mês, por dez anos, e aplica o choque no ano escolhido. O otimista e o pessimista deixam de fora o um décimo mais extremo de cada lado.', '#conta'],
    'E se a Selic for a 17%?': () => { frase.selic.value = '17'; frase.dispatchEvent(new Event('change')); const t = top(), fii = t.filter((c) => c.cls === 'FIIs').reduce((a, c) => a + c.r, 0);
      return [`Mudei a frase para a Selic a 17%. Os fundos imobiliários são os que mais sentem: juntos, ${sinal(fii, (v) => brl(v))} no choque. A renda fixa passa a render mais nos anos seguintes.`, '#sm-lista']; },
    'E se a bolsa só cair 10%?': () => { frase.bolsa.value = '-10'; frase.dispatchEvent(new Event('change')); const tot = top().reduce((a, c) => a + c.r, 0);
      return [`Mudei a frase para uma queda de 10%. O choque fica em <b>${sinal(tot, (v) => brl(v))}</b>, ou ${pct(Math.abs(tot) / CART.total * 100)} da carteira.`, '#topo']; },
  };
  const TELAS = { topo: ['Quanto a carteira perde no choque?', 'Como fica daqui a 10 anos?', 'E se a bolsa só cair 10%?'], ativos: ['O que segura a carteira?', 'Quanto a carteira perde no choque?', 'E se a Selic for a 17%?'], conta: ['De onde vêm os 2.000 futuros?', 'Como fica daqui a 10 anos?', 'O que segura a carteira?'] };
  let telaAtual = 'topo';
  const api = conversa({ corpo: $('#us-chat-corpo'), sug: $('#us-sug'), form: $('#us-form'), P, lat, ver: 'Ver na simulação',
    abre: 'E se o mundo mudar?<em>Escolha na frase o dólar, a Selic e a bolsa. Eu rodo 2.000 caminhos para a sua carteira de <b>R$ 163.480,52</b> e conto o que muda.</em>',
    sugestoes: () => TELAS[telaAtual], campo: () => 'Pergunte sobre este cenário' });
  focoSecoes(['topo', 'ativos', 'conta'], (id) => { telaAtual = id; api.sugerir(true); });
