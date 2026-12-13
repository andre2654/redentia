  // ——— a busca: um campo só para buscar e perguntar ———
  const SITE = 'https://aportou.com.br';
  const MEUS = Object.fromEntries(CART.ativos.map((a) => [a[1], a]));
  // o índice local dos ativos (nomes e códigos da B3; no site ele baixa do servidor)
  const ATIVOS = [
    ['PETR4', 'Petrobras PN', 'Ações'], ['PETR3', 'Petrobras ON', 'Ações'], ['VALE3', 'Vale', 'Ações'], ['ITUB4', 'Itaú Unibanco', 'Ações'], ['BBDC4', 'Bradesco', 'Ações'],
    ['BBAS3', 'Banco do Brasil', 'Ações'], ['ABEV3', 'Ambev', 'Ações'], ['WEGE3', 'WEG', 'Ações'], ['B3SA3', 'B3', 'Ações'], ['ITSA4', 'Itaúsa', 'Ações'],
    ['BBSE3', 'BB Seguridade', 'Ações'], ['SUZB3', 'Suzano', 'Ações'], ['RENT3', 'Localiza', 'Ações'], ['EGIE3', 'Engie Brasil', 'Ações'], ['TAEE11', 'Taesa', 'Ações'],
    ['CMIG4', 'Cemig', 'Ações'], ['PRIO3', 'PRIO', 'Ações'], ['RADL3', 'Raia Drogasil', 'Ações'], ['LREN3', 'Lojas Renner', 'Ações'], ['VIVT3', 'Telefônica Brasil', 'Ações'],
    ['SANB11', 'Santander Brasil', 'Ações'], ['HGLG11', 'CSHG Logística', 'FIIs'], ['KNRI11', 'Kinea Renda Imobiliária', 'FIIs'], ['MXRF11', 'Maxi Renda', 'FIIs'], ['XPML11', 'XP Malls', 'FIIs'],
    ['VISC11', 'Vinci Shopping Centers', 'FIIs'], ['KNCR11', 'Kinea Rendimentos Imobiliários', 'FIIs'], ['BOVA11', 'iShares Ibovespa', 'ETFs'], ['IVVB11', 'iShares S&P 500', 'ETFs'], ['SMAL11', 'iShares Small Cap', 'ETFs'],
    ['AAPL34', 'Apple', 'BDRs'], ['NVDC34', 'NVIDIA', 'BDRs'], ['MSFT34', 'Microsoft', 'BDRs'],
  ];
  const TODOS = [...ATIVOS, ['TESOURO', 'Tesouro Selic 2029', 'Tesouro Direto'], ['IPCA35', 'Tesouro IPCA+ 2035', 'Tesouro Direto'], ['PRE29', 'Tesouro Prefixado 2029', 'Tesouro Direto']];
  // as calculadoras e páginas: o índice do site (utils/buscaPaginas.ts), copiado como está
  const PAGINAS = [
    ['calc', 'Preço teto', 'Quanto pagar por uma ação', '/calculadora/preco-teto', 'preco justo bazin graham valuation barata'],
    ['calc', 'Juros compostos', 'Quanto um aporte mensal vira', '/calculadora/juros-compostos', 'rendimento aporte'],
    ['calc', 'Simulador de ações', 'Quanto um papel rendeu', '/calculadora/acoes', 'dividendos reinvestidos historico'],
    ['calc', 'Dividend yield', 'Quanto um papel paga por ano', '/calculadora/dividend-yield', 'dy proventos dividendos'],
    ['calc', 'Preço teto de FIIs', 'Quanto pagar por uma cota', '/calculadora/preco-teto/fii', 'fii fundos imobiliarios bazin'],
    ['calc', 'Aposentadoria', 'Quanto investir para se aposentar', '/calculadora/aposentadoria', 'inss renda passiva'],
    ['calc', 'Quanto investir', 'O aporte mensal para chegar a uma meta', '/calculadora/quanto-investir', 'meta aporte milhao'],
    ['calc', 'Imposto de renda', 'O imposto sobre ações e FIIs', '/calculadora/imposto-renda', 'ir darf'],
    ['calc', 'CDB, LCI e LCA', 'Quanto rende a renda fixa do banco, líquido', '/calculadora/cdb', 'renda fixa cdi rendimento poupanca isento'],
    ['calc', 'CDI', 'Quanto rende um % do CDI com aporte mensal', '/calculadora/cdi', 'cdi rendimento aporte mensal renda fixa 100% do cdi selic'],
    ['calc', 'Selic', 'Quanto rende o Tesouro Selic com aporte mensal', '/calculadora/selic', 'selic tesouro selic rendimento aporte mensal custodia poupanca'],
    ['calc', 'IR de dividendos e JCP', 'O imposto sobre proventos', '/calculadora/ir-dividendos-jcp', 'imposto juros sobre capital proprio'],
    ['pag', 'Agenda de dividendos', 'Quem paga proventos no mês, dia a dia', '/dividendos/agenda', 'proventos datas pagamento jcp'],
    ['pag', 'Teses', 'As teses vivas da Aportou, com convicção e catalisadores', '/teses', ''],
    ['pag', 'Tesouro Direto', 'Os títulos públicos e as taxas de hoje', '/tesouro', 'selic ipca prefixado renda fixa'],
    ['pag', 'JCP', 'Juros sobre capital próprio, como funciona', '/jcp', 'juros sobre capital proprio proventos'],
    ['pag', 'Ações que pagam dividendos todo mês', 'Quem paga provento mensal na B3', '/acoes-que-pagam-dividendos-mensais', 'mensais proventos renda'],
    ['pag', 'Planilha de preço teto', 'A conta do preço teto numa planilha', '/planilha/preco-teto', 'excel bazin graham'],
    ['pag', 'Gráficos de CDI, proventos e FIIs', 'Números para citar, uso livre com crédito', '../graficos/', 'cdi proventos fii dy grafico'],
    ['pag', 'Metodologia', 'De onde vêm os números da Aportou', '/metodologia', 'fontes dados'],
  ];
  const href = (h) => (h.startsWith('/') ? SITE + h : h);
  const doAtivo = (t, c) => c === 'Tesouro Direto' ? SITE + '/tesouro' : c === 'Renda fixa' ? SITE + '/carteira' : SITE + (c === 'FIIs' ? '/fiis/' : c === 'ETFs' ? '/etfs/' : c === 'BDRs' ? '/bdrs/' : '/acoes/') + t.toLowerCase();

  const campo = $('#bu-q'), grade = $('#bu-grade'), quadro = $('.bu-topo');
  const ehPergunta = (s) => /\?\s*$/.test(s) || /^(por que|porque|quanto|quantos|quanta|qual|quais|como|quando|onde|o que|vale a pena|devo|posso|estou|vou|e se)\b/i.test(nrm(s).trim());
  const casa = (txt, s) => { const ws = nrm(txt).split(/\s+/).filter(Boolean); const alvo = nrm(s); return ws.length && ws.every((w) => alvo.includes(w)); };

  // ——— as linhas ———
  const SETA = '<span class="bu-seta" aria-hidden="true">→</span>';
  const SERRA = (t) => `<svg class="us-serrinha" data-serra="${t}" viewBox="0 0 132 30" preserveAspectRatio="none" aria-hidden="true"></svg>`;
  function linhaAtivo([t, nome, classe], sub) { const m = MEUS[t];
    return `<a class="bu-l bu-at${m ? ' bu-meu' : ''}" href="${doAtivo(t, classe)}" data-ativo="${t}"><span class="bu-tk ad-mono">${classe === 'Tesouro Direto' ? 'TESOURO' : t === 'CDB' ? 'CDB' : t}</span><span class="bu-n"><b>${nome}</b><small>${sub || (m ? `${classe} · na sua carteira, ${brl(m[3])}` : classe)}</small></span>${m ? SERRA(t) : '<i class="bu-sem"></i>'}${SETA}</a>`; }
  const linhaPag = ([k, t, s, h]) => `<a class="bu-l" href="${href(h)}"><span class="bu-n"><b>${t}</b><small>${s}</small></span>${SETA}</a>`;
  const linhaPerg = (q, sub) => `<button type="button" class="bu-l bu-perg" data-pergunta="${q.replace(/"/g, '&quot;')}"><span class="ad-rio" aria-hidden="true"></span><span class="bu-n"><b>${sub ? 'Perguntar à Aportou' : q}</b><small>${sub ? '“' + q.replace(/</g, '&lt;') + '”' : 'Pergunta pronta, com os seus números'}</small></span>${SETA}</button>`;
  const grupo = (titulo, html, extra = '') => html ? `<div class="bu-g ${extra}"><p class="ad-mono bu-gt">${titulo}</p>${html}</div>` : '';

  // ——— a prévia: o ativo marcado, ao lado da lista ———
  function previa(t) { const a = TODOS.find((x) => x[0] === t); if (!a) return '';
    const [tk, nome, classe] = a, m = MEUS[tk];
    const meu = m ? `<p class="bu-pv-v"><b>${brl(m[3])}</b> na sua carteira · ${pct(m[4])}</p>${SERRA(tk)}<p class="bu-pv-dia">${sinal(m[5], (v) => pct(v, 2))} hoje</p>`
      : `<p class="bu-pv-v">Fora da sua carteira.</p><p class="bu-pv-conta">Com um aporte de R$ 5.000,00, ${nome} seria <b>${pct(5000 / (CART.total + 5000) * 100, 2)}</b> da carteira.</p>`;
    return `<aside class="bu-pv" aria-label="Prévia de ${nome}"><p class="ad-mono bu-pv-tk">${classe === 'Tesouro Direto' ? 'Tesouro' : tk} · ${classe}</p><h2 class="ad-serifa">${nome}</h2>${meu}
      <p class="bu-pv-links"><a href="${doAtivo(tk, classe)}">Abrir a página</a>${classe === 'Ações' ? `<a href="${SITE}/calculadora/preco-teto?ticker=${tk}">Preço teto</a>` : ''}<button type="button" data-assunto="${tk}">Perguntar sobre ${nome}</button></p></aside>`; }

  // ——— a matriz da abertura: o índice inteiro em ladrilhos. Os da carteira levam o ponto azul ———
  const NA_MATRIZ = ['Agenda de dividendos', 'Teses', 'Tesouro Direto', 'JCP', 'Gráficos de CDI, proventos e FIIs', 'Metodologia'];
  const CURTO = { 'Gráficos de CDI, proventos e FIIs': 'Gráficos', 'IR de dividendos e JCP': 'IR de proventos', 'Preço teto de FIIs': 'Teto de FIIs', 'Simulador de ações': 'Simulador' };
  const ITENS = [...TODOS.map(([t, n, c]) => ({ k: 'at', rot: c === 'Tesouro Direto' ? n.replace('Tesouro ', '') : t, nome: n, sub: c, h: doAtivo(t, c), busca: t + ' ' + n, meu: !!MEUS[t] || (t === 'TESOURO' && !!MEUS.TESOURO) })),
    ...PAGINAS.filter((p) => p[0] === 'calc' || NA_MATRIZ.includes(p[1])).map(([k, t, sub, h, extra]) => ({ k, rot: CURTO[t] || t, nome: t, sub: k === 'calc' ? 'Calculadora' : 'Página', h: href(h), busca: t + ' ' + sub + ' ' + extra, meu: false }))];
  const matriz = $('#bu-matriz'), legenda = $('#bu-legenda');
  matriz.innerHTML = ITENS.map((it, i) => `<a class="bu-m ${it.k === 'at' ? 'bu-tk-m' : 'bu-pg'}" href="${it.h}" data-m="${i}">${it.meu ? '<i class="bu-meu-p" aria-hidden="true"></i>' : ''}${it.rot}</a>`).join('');
  const LEG = `<span>${ITENS.length} lugares no índice</span><i aria-hidden="true"></i><span>na sua carteira</span>`;
  const ladrilhos = $$('.bu-m', matriz);
  // parada: cabe o que a altura deixa (os da carteira e as calculadoras primeiro); o resto fica para a busca
  const PRIOR = ITENS.map((it, i) => [it.meu ? 0 : it.k === 'calc' ? 1 : it.k === 'pag' ? 3 : 2, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, i]) => i);
  function arrumar(casam) { const cols = getComputedStyle(matriz).gridTemplateColumns.split(' ').length;
    if (casam) { const n = new Set(casam.slice(0, cols)); ladrilhos.forEach((l, i) => { l.hidden = !n.has(i); l.classList.toggle('bu-on', n.has(i)); l.style.order = n.has(i) ? casam.indexOf(i) : ''; });
      matriz.classList.toggle('bu-vazia', !casam.length); legenda.innerHTML = casam.length ? `<span>${casam.length} de ${ITENS.length} no índice</span>` : `<span>Nada no índice com isso</span>`; return; }
    const linhas = Math.max(2, Math.min(6, Math.floor((innerHeight * .92 - (innerWidth < 760 ? 330 : 390)) / 48))), cabe = new Set(PRIOR.slice(0, linhas * cols));
    ladrilhos.forEach((l, i) => { l.hidden = !cabe.has(i); l.classList.remove('bu-on'); l.style.order = ''; });
    matriz.style.setProperty('--alt', linhas * 48 + 1 + 'px'); matriz.classList.remove('bu-vazia'); legenda.innerHTML = LEG; }
  let casamAgora = null;
  addEventListener('resize', () => arrumar(casamAgora));
  if (temMouse) { matriz.addEventListener('pointerover', (e) => { const l = e.target.closest('.bu-m'); if (!l) return; const it = ITENS[+l.dataset.m], m = MEUS[it.busca.split(' ')[0]];
      legenda.innerHTML = `<span>${it.nome} · ${it.sub}${m ? ' · na sua carteira, ' + brl(m[3]) : ''}</span>`; });
    matriz.addEventListener('pointerleave', () => arrumar(casamAgora)); }

  // ——— o que a busca mostra em cada momento ———
  const RECENTES = [linhaAtivo(ATIVOS[2], 'Aberta ontem'), linhaPerg('Quanto rende o CDB do Inter?').replace('Pergunta pronta, com os seus números', 'Pergunta feita ontem'), linhaPag(PAGINAS[0]).replace('Quanto pagar por uma ação', 'Aberta na terça')];
  const PRONTAS = ['Quanto eu ganhei este mês?', 'Estou concentrado demais?', 'Quanto vou receber de proventos em dezembro?'];
  let modo = 'vazio', marcado = -1;
  function desenhar() {
    const txt = campo.value.trim(); let esq = '', dir = '', alvo = null;
    if (!txt) { modo = 'vazio';
      esq = grupo('Buscas recentes', RECENTES.join('')) + grupo('Na sua carteira', CART.ativos.map((a) => linhaAtivo(TODOS.find((x) => x[0] === a[1]) || [a[1], a[0], a[2]], `${a[2]} · ${brl(a[3])} · ${pct(a[4])}`)).join(''));
      dir = grupo('Calculadoras', PAGINAS.slice(0, 4).map(linhaPag).join('')) + grupo('Perguntas prontas', PRONTAS.map((q) => linhaPerg(q)).join(''));
    } else {
      const q = nrm(txt).replace(/\s+/g, ''), pergunta = ehPergunta(txt);
      const todos = TODOS;
      const comeca = todos.filter(([t, n]) => t.toLowerCase().startsWith(q) || nrm(n).replace(/\s+/g, '').startsWith(q));
      const contem = todos.filter(([t, n]) => !comeca.includes(todos.find((x) => x[0] === t)) && q.length > 2 && (nrm(n).replace(/\s+/g, '').includes(q)));
      const citados = pergunta ? todos.filter(([t, n]) => new RegExp(`\\b(${t.toLowerCase()}|${nrm(n).split(' ')[0]})\\b`).test(nrm(txt))) : [];
      const ativos = (pergunta ? citados : [...comeca, ...contem]).slice(0, 5);
      const pags = PAGINAS.filter((p) => casa(txt, p[1] + ' ' + p[2] + ' ' + p[4]) || (pergunta && palavras(txt).some((w) => w.length > 2 && nrm(p[1] + ' ' + p[2] + ' ' + p[4]).includes(w.slice(0, 5)))));
      const calc = pags.filter((p) => p[0] === 'calc').slice(0, 3), outras = pags.filter((p) => p[0] !== 'calc').slice(0, 4);
      alvo = ativos[0] ? ativos[0][0] : null;
      if (pergunta) { modo = 'pergunta';
        esq = grupo('A sua pergunta', linhaPerg(txt, true)) + grupo('Ativos na pergunta', ativos.map((a) => linhaAtivo(a)).join('')) + grupo('Também sobre o assunto', [...calc, ...outras].slice(0, 5).map(linhaPag).join('')) + grupo('Perguntas prontas', PRONTAS.map((q) => linhaPerg(q)).join(''));
      } else if (ativos.length || calc.length || outras.length) { modo = 'resultados';
        esq = grupo('Ativos', ativos.map((a) => linhaAtivo(a)).join('')) + grupo('Calculadoras', calc.map(linhaPag).join('')) + grupo('Rankings e páginas', outras.map(linhaPag).join('')) + grupo('Ou pergunte', linhaPerg(txt, true));
      } else { modo = 'nada';
        const par = todos.filter(([t]) => t[0].toLowerCase() === q[0]).slice(0, 4);
        esq = `<div class="bu-g"><p class="bu-nada ad-serifa">Nada com “${txt.replace(/</g, '&lt;')}”.</p></div>` + grupo('Parecidos', par.map((a) => linhaAtivo(a)).join('')) + grupo('Ou pergunte', linhaPerg(txt, true));
      }
      dir = alvo ? previa(alvo) : '';
    }
    grade.className = 'bu-grade bu-grade--' + modo + (dir ? '' : ' bu-grade--so');
    grade.innerHTML = `<div class="bu-col">${esq}</div>${dir ? `<div class="bu-col bu-col--dir">${dir}</div>` : ''}`;
    $$('[data-serra]', grade).forEach(serrinha);
    quadro.classList.toggle('bu-digitando', !!txt);
    if (txt) { const q2 = nrm(txt).replace(/\s+/g, ''); casamAgora = ITENS.map((it, i) => [i, it]).filter(([, it]) => nrm(it.busca).replace(/\s+/g, '').includes(q2) || (q2.length > 2 && casa(txt, it.busca + ' ' + it.sub))).sort((a, b) => (nrm(b[1].busca).startsWith(nrm(txt)) - nrm(a[1].busca).startsWith(nrm(txt)))).map(([i]) => i); } else casamAgora = null;
    arrumar(casamAgora);
    $('#bu-enter').textContent = modo === 'pergunta' || modo === 'nada' ? 'pergunta' : 'abre';
    marcado = txt ? 0 : -1; marcar();
    sugerirDoAtivo(alvo);
    const u = new URL(location); if (txt) u.searchParams.set('q', txt); else u.searchParams.delete('q'); history.replaceState(null, '', u);
  }
  const linhas = () => $$('.bu-col:first-child .bu-l', grade);
  function marcar() { linhas().forEach((l, i) => l.classList.toggle('bu-marcado', i === marcado));
    const l = linhas()[marcado]; if (l && l.dataset.ativo) { const dir = $('.bu-col--dir', grade); if (dir && !dir.querySelector(`[data-assunto="${l.dataset.ativo}"]`)) { dir.innerHTML = previa(l.dataset.ativo); $$('[data-serra]', dir).forEach(serrinha); } } }
  campo.addEventListener('input', desenhar);
  campo.addEventListener('keydown', (e) => { const n = linhas().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!n) return; marcado = (marcado + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; marcar(); linhas()[marcado].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Escape') { if (campo.value) { e.stopPropagation(); campo.value = ''; desenhar(); } } });
  $('#bu-form').addEventListener('submit', (e) => { e.preventDefault(); const l = linhas()[Math.max(0, marcado)]; if (l) l.click(); });
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.focus(); campo.select(); }
    else if (e.key === '/' && document.activeElement !== campo && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); campo.focus(); } });
  if (temMouse) grade.addEventListener('pointerover', (e) => { const l = e.target.closest('.bu-col:first-child .bu-l'); if (!l) return; const i = linhas().indexOf(l); if (i !== marcado) { marcado = i; marcar(); } });

  // ——— a conversa ao lado: a pergunta do campo vai para ela; um ativo marcado vira o assunto ———
  const lat = lateral();
  const P = { ...PC,
    'Quanto rende o CDB do Inter?': ['O CDB do Inter paga <b>120% do CDI</b>. Hoje ele vale <b>R$ 19.617,66</b>, ou 12% da carteira. No último mês rendeu <b>R$ 271,40</b>, antes do imposto.' + NOTA('É uma conta com o que o banco informou, não uma recomendação.')] };
  const api = conversa({ corpo: $('#us-chat-corpo'), sug: $('#us-sug'), form: $('#us-form'), P, lat,
    abre: 'O que você procura?<em>Busque um ativo ou uma calculadora no campo. Se for uma pergunta, ela vem para cá e eu respondo com os números da sua carteira.</em>',
    sugestoes: () => PRONTAS, campo: () => 'Pergunte sobre a sua carteira' });
  function sugerirDoAtivo(t) { const a = t && TODOS.find((x) => x[0] === t); const antes = api.assunto && api.assunto.t;
    if (!a) { if (antes) { api.assunto = null; api.sugerir(true); } return; } if (antes === t) return;
    const [tk, nome] = a, m = MEUS[tk], P2 = {};
    if (m) { P2[`Quanto ${nome} pesa na carteira?`] = [`${nome} é <b>${pct(m[4])} da carteira</b>: ${brl(m[3])}.` + BARRA(Math.min(100, m[4] * 10), 100, `${nome}: ${pct(m[4])}`, 'linha: 10%')];
      P2[`Como ${nome} foi hoje?`] = [`${nome} variou <b>${sinal(m[5], (v) => pct(v, 2))}</b> hoje. Na sua carteira, isso deu <b>${sinal(m[3] * m[5] / 100, (v) => brl(v))}</b>.` + NOTA('É uma leitura dos números do dia, não uma recomendação.')]; }
    else { const v = 5000, p = v / (CART.total + v) * 100; P2[`Quanto ${nome} pesaria com R$ 5.000,00?`] = [`Com um aporte de <b>R$ 5.000,00</b>, ${nome} seria <b>${pct(p, 2)}</b> da carteira, que passaria a <b>${brl(CART.total + v)}</b>.` + BARRA(p * 10, 100, `${nome}: ${pct(p, 2)}`, 'linha: 10%') + NOTA('É uma conta de proporção, não uma recomendação.')];
      P2[`Tenho algo parecido com ${nome}?`] = [tk.endsWith('11') && !['BOVA11', 'IVVB11', 'SMAL11'].includes(tk) ? `Tem: dois fundos imobiliários, CSHG Logística e Kinea Renda Imobiliária, que somam <b>R$ 22.069,87</b>, ou 13,5% da carteira.` : `Em ações, você tem <b>R$ 75.201,04</b>, ou 46% da carteira, em BOVA11, Vale, Itaú e WEG, além de outros papéis menores.`]; }
    api.assunto = { t, P: P2, campo: `Pergunte sobre ${nome}` }; api.sugerir(true); }
  grade.addEventListener('click', (e) => { const b = e.target.closest('[data-pergunta]'); if (b) { e.preventDefault(); api.perguntar(b.dataset.pergunta); lat.abrir(); campo.value = ''; desenhar(); return; }
    const s = e.target.closest('[data-assunto]'); if (s) { lat.abrir(); $('#us-chat input').focus({ preventScroll: true }); } });

  const pedida = new URLSearchParams(location.search).get('q'); if (pedida) campo.value = pedida;
  desenhar(); setTimeout(() => campo.focus({ preventScroll: true }), 300);
