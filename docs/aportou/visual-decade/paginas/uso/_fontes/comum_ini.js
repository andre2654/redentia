  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const trava = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const suave = (k) => 1 - Math.pow(1 - k, 3);
  const espera = (ms) => new Promise((r) => setTimeout(r, reduz ? 0 : ms));
  const brl = (v, c = 2) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  const pct = (v, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }) + '%';
  const sinal = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v));
  const aoMedir = [], aoQuadro = [];

  // ——— o céu e a bandeira de faixas (copiados da página de referência pelo montador) ———
/*CEU*/
/*FAIXAS*/

  // um passeio de semente fixa: o mesmo nome dá sempre a mesma serra
  function passeio(nome, n, vol, tend) {
    let s = [...nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2;
    const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * vol + tend)); return w;
  }
  // a serrinha: o mesmo contorno da carteira, em miniatura, num svg de 132 × 30
  function serrinha(svg) { const nome = svg.dataset.serra, fixa = /TESOURO|CDB/.test(nome), w = passeio(nome, 60, fixa ? .0015 : .024, fixa ? .0022 : .0008), lo = Math.min(...w), hi = Math.max(...w);
    const d = 'M' + w.map((v, i) => `${(i / 60 * 132).toFixed(1)} ${(27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join(' L'); svg.innerHTML = `<path d="${d} L132 30 L0 30 Z"/><path d="${d}"/>`; }
  (() => { const NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute';
    defs.innerHTML = '<defs><linearGradient id="us-serrinha-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(14,13,11,.1)"/><stop offset="1" stop-color="rgba(14,13,11,0)"/></linearGradient></defs>'; document.body.appendChild(defs); })();

  // ——— as peças que a resposta pode trazer ———
  const BARRA = (w, x, a, b) => `<div class="ad-msg-barra"><i style="--w: ${w}%"></i><u style="--x: ${x}%"></u></div><div class="ad-msg-leg"><span>${a}</span><span>${b}</span></div>`;
  // fios: [rótulo, valor, fração 0–1 (negativa vai para o quente)]
  const FIOS = (linhas) => '<ul class="us-rfios">' + linhas.map(([r, v, f]) => `<li><span>${r}</span><b>${v}</b>${f == null ? '' : `<i style="--w: ${(Math.abs(f) * 100).toFixed(1)}%"${f < 0 ? ' data-neg' : ''}></i>`}</li>`).join('') + '</ul>';
  const NOTA = (t = 'É uma conta com os seus números, não uma recomendação.') => `<em class="us-nota">${t}</em>`;

  // ——— achar a pergunta conhecida mais perto do que a pessoa escreveu ———
  const nrm = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const PARADAS = new Set('que qual quais quanto quanta quantos como onde quando por para pra uma uns umas das dos nos nas meu minha meus minhas sua seu suas seus mais esta este isso essa esse tem ter sao foi vai com sem ate voce aqui hoje'.split(' '));
  const palavras = (s) => nrm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !PARADAS.has(w));
  function achar(txt, lista) { const a = palavras(txt); if (!a.length) return null; let melhor = null, nota = 0;
    for (const q of lista) { const b = palavras(q); if (!b.length) continue; const comum = b.filter((w) => a.some((x) => x.slice(0, 5) === w.slice(0, 5))).length, n = comum / b.length + comum / a.length * .3; if (n > nota) { nota = n; melhor = q; } }
    return nota >= .55 ? melhor : null; }

  // ——— a lateral: na tela larga ela mora à direita; abaixo de 1100 px vira a doca no pé, que abre por cima ———
  function lateral() {
    const doca = $('#us-doca'), estreita = matchMedia('(max-width: 1099px)'), L = { estreita, aoAbrir: null };
    L.abrir = () => { if (!estreita.matches) return; document.body.classList.add('us-aberta'); L.aoAbrir && setTimeout(L.aoAbrir, 60); setTimeout(() => $('#us-chat input')?.focus({ preventScroll: true }), 420); };
    L.fechar = () => document.body.classList.remove('us-aberta');
    if (doca) doca.addEventListener('click', L.abrir);
    $('#us-chat-fechar')?.addEventListener('click', L.fechar); $('#us-veu')?.addEventListener('click', L.fechar);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') L.fechar(); }); estreita.addEventListener('change', L.fechar);
    L.doca = (txt, pisca) => { const t = $('#us-doca-txt'); if (!t) return; t.textContent = txt; if (pisca) { doca.classList.remove('us-pisca'); void doca.offsetWidth; doca.classList.add('us-pisca'); } };
    return L;
  }

  // o trecho da página de que a resposta fala: rola até ele e o acende
  function acender(sel, lat) { const alvos = $$(sel); if (!alvos.length) return; if (lat && document.body.classList.contains('us-aberta')) lat.fechar();
    alvos[0].scrollIntoView({ block: 'center', behavior: reduz ? 'auto' : 'smooth' });
    setTimeout(() => alvos.forEach((a) => { a.classList.remove('us-luz'); void a.offsetWidth; a.classList.add('us-luz'); }), reduz ? 0 : 450); }

  // ——— a conversa: a Aportou fala em texto solto, a pessoa num balão. Responde de verdade às perguntas
  // sugeridas (o dicionário P de cada tela) e ao que for escrito perto delas ———
  function conversa(o) {
    const { corpo, sug, form } = o, campo = $('input', form), feitas = new Set(); let ocupada = false;
    const api = { feitas, assunto: null };
    const fim = () => corpo.scrollTo({ top: corpo.scrollHeight, behavior: reduz ? 'auto' : 'smooth' });
    api.por = (classe, conteudo, texto) => { const m = document.createElement('div'); m.className = 'us-msg ' + classe; if (texto) m.textContent = conteudo; else m.innerHTML = conteudo; corpo.appendChild(m); $$('[data-serra]', m).forEach(serrinha); fim(); return m; };
    api.limpar = () => { corpo.innerHTML = ''; feitas.clear(); };
    api.ocupada = () => ocupada;
    const dicionario = () => ({ ...o.P, ...(api.assunto ? api.assunto.P : {}) });
    function resolver(q) { let r = dicionario()[q]; if (typeof r === 'function') r = r(q); return typeof r === 'string' ? [r] : r; }
    api.sugerir = (pisca) => { const lista = (api.assunto ? Object.keys(api.assunto.P) : o.sugestoes()).filter((q) => !feitas.has(q)).slice(0, typeof o.max === 'function' ? o.max() : (o.max || 3));
      sug.innerHTML = ''; for (const q of lista) { const b = document.createElement('button'); b.type = 'button'; b.dataset.q = q; const ap = o.apoio && (typeof o.apoio === 'function' ? o.apoio(q) : o.apoio[q]); if (ap) b.innerHTML = `<span>${q}</span><small>${ap}</small>`; else b.textContent = q; sug.appendChild(b); }
      const dica = api.assunto ? api.assunto.campo : o.campo(); campo.placeholder = dica; campo.setAttribute('aria-label', dica); if (o.lat) o.lat.doca(dica, pisca); };
    api.perguntar = async (q) => { q = q.trim(); if (!q || ocupada) return; ocupada = true;
      const conhecida = dicionario()[q] ? q : achar(q, Object.keys(dicionario())); if (conhecida) feitas.add(conhecida); api.sugerir();
      api.por('us-msg--eu', q, true); o.aoPerguntar && o.aoPerguntar(q);
      const r = conhecida ? resolver(conhecida) : null;
      const pts = document.createElement('div'); pts.className = 'us-digita'; pts.innerHTML = '<i></i><i></i><i></i>'; pts.setAttribute('aria-label', 'A Aportou está escrevendo'); corpo.appendChild(pts); fim(); await espera(850); pts.remove();
      const m = api.por('', r ? r[0] : (o.semResposta || 'Neste protótipo eu respondo às perguntas sugeridas abaixo e ao que for parecido com elas. No site, a resposta sai dos seus números.'));
      if (r && r[1]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'us-ver'; b.textContent = (o.ver || 'Ver na tela') + ' →'; b.addEventListener('click', () => acender(r[1], o.lat)); m.appendChild(b); if (!(o.lat && o.lat.estreita.matches) && o.acenderSozinho !== false) acender(r[1], o.lat); fim(); }
      $$('[data-serra]', m).forEach(serrinha); o.depois && o.depois(conhecida, m);
      ocupada = false; };
    sug.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) api.perguntar(b.dataset.q); });
    form.addEventListener('submit', (e) => { e.preventDefault(); const q = campo.value; campo.value = ''; api.perguntar(q); });
    if (o.abre) setTimeout(() => { api.por('us-msg--abre', o.abre); api.sugerir(); }, reduz ? 0 : 500); else api.sugerir();
    return api;
  }

  // a seção que cruza o meio da janela é a que a conversa está vendo: ganha a bandeira-rio no título
  function focoSecoes(ids, aoMudar) {
    const MARCA = '<span class="us-aqui ad-rio" aria-hidden="true"></span>'; let atual = null;
    ids.forEach((id) => { const h = $('#' + id + ' [data-titulo]') || $('#' + id + ' .us-cab h2'); h && h.insertAdjacentHTML('afterbegin', MARCA); });
    const olho = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting || e.target.id === atual) return; atual = e.target.id; $$('.us-foco').forEach((x) => x.classList.remove('us-foco')); e.target.classList.add('us-foco'); aoMudar(atual); }), { rootMargin: '-45% 0px -45% 0px' });
    ids.forEach((id) => olho.observe($('#' + id)));
  }

  // os botões: a luz segue o mouse por dentro
  function luzNosBotoes() { if (!temMouse) return; document.addEventListener('pointermove', (e) => { const b = e.target.closest?.('.ad-bt, .us-campo button, .us-doca-ir, .us-luzb'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }); }
  luzNosBotoes();
  // links sem destino no protótipo não pulam para o topo
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href="#"]'); if (a) e.preventDefault(); });

  // ——— a carteira de exemplo da skill (R$ 163.480,52 em quatro bancos), a mesma em todas as telas ———
  const CART = {
    total: 163480.52, dia: 412.30, ano: 12940.00, inicioAno: 150540.52,
    bancos: [['nubank', 'Nubank', 61240.18], ['inter', 'Inter', 47905.30], ['btg', 'BTG', 38114.92], ['rico', 'Rico', 16220.12]],
    classes: [['Ações', 46, 75201.04], ['Renda fixa', 27, 44139.74], ['FIIs', 22, 35965.71], ['Caixa', 5, 8174.03]],
    // nome, código, classe, valor, % da carteira, variação do dia %, beta contra a bolsa (para a simulação)
    ativos: [
      ['Tesouro Selic 2029', 'TESOURO', 'Renda fixa', 24522.08, 15.0, 0.04, 0],
      ['iShares Ibovespa', 'BOVA11', 'Ações', 19617.66, 12.0, 0.31, 1],
      ['CDB Inter 120% do CDI', 'CDB', 'Renda fixa', 19617.66, 12.0, 0.05, 0],
      ['Vale', 'VALE3', 'Ações', 17328.94, 10.6, 1.12, 1.1],
      ['Itaú Unibanco', 'ITUB4', 'Ações', 15040.21, 9.2, -0.38, 0.9],
      ['CSHG Logística', 'HGLG11', 'FIIs', 12097.56, 7.4, 0.22, 0.35],
      ['Kinea Renda Imobiliária', 'KNRI11', 'FIIs', 9972.31, 6.1, -0.15, 0.35],
      ['WEG', 'WEGE3', 'Ações', 8664.47, 5.3, 0.84, 0.8],
    ],
  };
  // as respostas sobre a carteira que valem em qualquer tela (os números batem com a carteira da skill)
  const PC = {
    'Quanto eu ganhei este mês?': ['Em dezembro, até hoje, a carteira rendeu <b>R$ 1.184,20</b>, ou <b>0,73%</b>. O CDI do período ficou em 0,41%.' + BARRA(100, 56.2, 'Carteira: 0,73%', 'CDI: 0,41%')],
    'Como foi o último ano?': ['A carteira saiu de R$ 150.540,52 para <b>R$ 163.480,52</b>: são <b>+R$ 12.940,00</b> em 12 meses, somando o que você aportou e o que rendeu.<svg class="us-serrinha" data-serra="CARTEIRA-12M" viewBox="0 0 132 30" preserveAspectRatio="none" aria-hidden="true"></svg><div class="ad-msg-leg"><span>dez 2025</span><span>hoje</span></div>'],
    'Estou concentrado demais?': ['A Vale soma <b>12% da carteira</b>: 10,6% em VALE3 e mais 1,4% dentro do BOVA11. Passa da linha de 10% que a Aportou acompanha.' + BARRA(100, 83.3, 'Vale: 12%', 'linha: 10%')],
    'Quanto tenho em renda fixa?': ['<b>R$ 44.139,74</b>, ou 27% da carteira. O Tesouro Selic 2029 e o CDB do Inter são as duas maiores posições.' + FIOS([['Tesouro Selic 2029', 'R$ 24.522,08', .556], ['CDB Inter 120% do CDI', 'R$ 19.617,66', .444]])],
    'O que mais pesou no mês?': ['A Vale. Ela subiu 6,2% em dezembro e é 10,6% da sua carteira: respondeu por <b>R$ 1.011,67</b> dos R$ 1.184,20 do mês.' + NOTA('É uma leitura dos números, não uma recomendação.')],
    'Quanto vou receber de proventos em dezembro?': ['<b>R$ 254,70</b>, em três datas já anunciadas.' + FIOS([['12 dez · Itaú Unibanco', 'R$ 86,40', .892], ['13 dez · CSHG Logística', 'R$ 96,80', 1], ['15 dez · Kinea Renda Imobiliária', 'R$ 71,50', .739]])],
    'Quanto recebi de proventos no ano?': ['<b>R$ 3.172,70</b> em 2026, contando os R$ 254,70 já anunciados para dezembro. Dá uma média de R$ 264,39 por mês.'],
    'Qual foi o melhor mês?': ['Setembro, com <b>R$ 342,00</b>. Foi quando Itaú e Vale pagaram no mesmo mês.'],
    'E se a bolsa cair 20%?': ['Com 46% em ações, uma queda de 20% na bolsa tiraria perto de <b>R$ 15.040,21</b> da carteira, uns 9,2%. A renda fixa e o caixa, 32% do total, não se mexeriam.' + NOTA('É uma conta de proporção, não uma previsão.')],
    'E se a Vale cair 20%?': ['A Vale é 12% da carteira, contando a parte dentro do BOVA11. Uma queda de 20% nela tiraria <b>R$ 3.923,53</b>, ou 2,4% do total.' + NOTA('É uma conta de proporção, não uma previsão.')],
    'Vou pagar imposto este mês?': ['Não. Você vendeu <b>R$ 8.200,00</b> em ações em dezembro, abaixo dos R$ 20 mil que ficam isentos no mês.' + BARRA(41, 100, 'Vendido: R$ 8.200,00', 'isenção: R$ 20.000,00')],
  };
