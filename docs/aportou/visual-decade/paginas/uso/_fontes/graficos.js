  // ——— os gráficos: os números de exemplo vêm do montador (o mesmo dado do HTML e do JSON-LD) ———
  const GR = /*GR*/;
  const CDI = GR.cdi.taxa, num2 = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // copiar o código de incorporar
  $$('[data-copiar]').forEach((b) => b.addEventListener('click', async () => { const txt = $('#' + b.dataset.copiar).textContent;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Copiado'; } catch { const r = document.createRange(); r.selectNodeContents($('#' + b.dataset.copiar)); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selecionado'; }
    setTimeout(() => { b.textContent = 'Copiar código'; }, 2200); }));

  // baixar o PNG: no protótipo, desenhado aqui mesmo, no tamanho do site (1200 de largura)
  $$('[data-png]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const g = GR[a.dataset.png], W = 1200, PAD = 56, ROW = 72, H = 250 + g.barras.length * ROW;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#f7f5f1'; x.fillRect(0, 0, W, H); x.fillStyle = '#0e0d0b'; x.font = '300 44px Newsreader, Georgia, serif'; x.fillText(g.titulo, PAD, PAD + 40);
    x.fillStyle = '#63615c'; x.font = '400 20px Figtree, sans-serif'; x.fillText(g.linha, PAD, PAD + 80);
    g.barras.forEach(([r, f, v], i) => { const y = 190 + i * ROW; x.fillStyle = '#0e0d0b'; x.font = '500 22px Figtree, sans-serif'; x.fillText(r, PAD, y + 8);
      x.fillStyle = 'rgba(14,13,11,.08)'; x.fillRect(340, y - 11, 640, 22); x.fillStyle = '#2563eb'; x.fillRect(340, y - 11, 640 * f, 22); x.fillStyle = '#0e0d0b'; x.textAlign = 'right'; x.fillText(v, W - PAD, y + 8); x.textAlign = 'left'; });
    x.fillStyle = '#63615c'; x.font = '400 16px Figtree, sans-serif'; x.fillText(`${g.fonte} ${g.data} · aportou.com.br · Não é recomendação.`, PAD, H - 40);
    c.toBlob((b) => { const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = a.dataset.png + '.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }); }));

  // ——— a conversa ao lado: responde sobre o que está na tela; tocar numa barra pergunta sobre ela ———
  const lat = lateral();
  const anoLiq = (bruto, aliq) => bruto * (1 - aliq);
  const P = {
    'O que dá para citar daqui?': ['Os três gráficos, inteiros ou em parte, com crédito à Aportou e o link para esta página. Cada um tem o PNG para baixar e o código para incorporar.', '.gr-indice'],
    'De onde vêm os números?': ['O CDI vem do Banco Central (a série 4389 do SGS). Os proventos e os fundos imobiliários, dos avisos de proventos da B3. Todos se atualizam uma vez por dia.' + NOTA('Neste protótipo, os números são de exemplo.')],
    'Quanto rendem R$ 10.000,00 em um ano no CDI?': () => { const b = 10000 * CDI / 100, l = anoLiq(b, .175);
      return [`Com o CDI a ${pct(CDI, 2)} ao ano, R$ 10.000,00 rendem <b>R$ ${num2(b)}</b> antes do imposto. Em um ano, a alíquota é a de 361 a 720 dias, 17,5%: sobram <b>R$ ${num2(l)}</b>.` + BARRA(100 * (1 - .175), 100, `líquido: R$ ${num2(l)}`, `bruto: R$ ${num2(b)}`) + NOTA('É uma conta com o CDI de exemplo, não uma recomendação.'), '#cdi [data-i="2"]']; },
    'Por que o imposto cai com o tempo?': ['É a tabela regressiva da renda fixa: quanto mais tempo o dinheiro fica, menor a alíquota. Vai de 22,5% até 180 dias a 15% depois de 720 dias. Por isso a última barra é a mais longa.', '#cdi .gr-barras'],
    'Quanto o meu CDB rende líquido?': () => { const bruto = CDI * 1.2, liq = bruto * .85, v = 19617.66;
      return [`O seu CDB do Inter paga 120% do CDI: <b>${pct(bruto, 2)}</b> ao ano antes do imposto. Com mais de 720 dias, fica em <b>${pct(liq, 2)}</b> líquido. Nos R$ 19.617,66 de hoje, isso dá perto de <b>R$ ${num2(v * liq / 100)}</b> em um ano.` + NOTA('É uma conta com o CDI de exemplo, não uma recomendação.'), '#cdi [data-i="3"]']; },
    'Algum desses cai na minha carteira?': ['Dois. No dia 12, <b>R$ 86,40</b> do Itaú; no dia 13, <b>R$ 96,80</b> da CSHG Logística. O da Kinea Renda Imobiliária cai no dia 15, já na semana que vem.' + FIOS([['12 dez · Itaú Unibanco', 'R$ 86,40', .892], ['13 dez · CSHG Logística', 'R$ 96,80', 1]]), '#proventos [data-i="5"], #proventos [data-i="6"]'],
    'Por que contar pela data de pagamento?': ['Porque é o dia em que o dinheiro cai na conta. A agenda da B3 traz a data com e a data de pagamento, mas não a data do anúncio. Amortização fica de fora: ela devolve capital, não é renda.'],
    'Os meus FIIs estão na lista?': ['Os dois. A Kinea Renda Imobiliária com <b>9,62%</b> e a CSHG Logística com <b>8,91%</b> de DY em 12 meses. Nos valores que você tem, esses DY dariam perto de <b>R$ 959,34</b> e <b>R$ 1.077,89</b> em um ano.' + NOTA('O DY olha para trás: é uma conta, não uma promessa nem uma recomendação.'), '#fiis [data-i="6"], #fiis [data-i="7"]'],
    'DY alto é sempre bom sinal?': ['Nem sempre. O DY divide o que o fundo pagou em 12 meses pelo preço de hoje: se o preço caiu muito, o DY sobe sem o fundo pagar mais. Vale olhar a razão da queda antes de olhar o número.'],
  };
  const TELAS = { topo: ['O que dá para citar daqui?', 'De onde vêm os números?', 'Quanto rendem R$ 10.000,00 em um ano no CDI?'], cdi: ['Quanto rendem R$ 10.000,00 em um ano no CDI?', 'Por que o imposto cai com o tempo?', 'Quanto o meu CDB rende líquido?'], proventos: ['Algum desses cai na minha carteira?', 'Por que contar pela data de pagamento?', 'De onde vêm os números?'], fiis: ['Os meus FIIs estão na lista?', 'DY alto é sempre bom sinal?', 'O que dá para citar daqui?'] };
  const ROT = { topo: 'Pergunte sobre estes números', cdi: 'Pergunte sobre o CDI', proventos: 'Pergunte sobre os proventos', fiis: 'Pergunte sobre os FIIs' };
  let tela = 'topo';
  const api = conversa({ corpo: $('#us-chat-corpo'), sug: $('#us-sug'), form: $('#us-form'), P, lat, ver: 'Ver no gráfico',
    abre: 'Números para citar, e para entender.<em>Toque numa barra e eu faço a conta com ela. Se a sua carteira estiver conectada, eu mostro onde ela entra.</em>',
    sugestoes: () => TELAS[tela], campo: () => ROT[tela] });
  focoSecoes(['topo', 'cdi', 'proventos', 'fiis'], (id) => { tela = id; api.sugerir(true); });

  // tocar numa barra: a pergunta daquela barra, respondida com o número dela
  const DIAS_MEUS = { '12 dez': ['Itaú Unibanco', 'R$ 86,40'], '13 dez': ['CSHG Logística', 'R$ 96,80'] };
  $$('.gr-l').forEach((b) => b.addEventListener('click', () => { const id = b.closest('[data-grafico]').id, [r, f, v, x] = GR[id].barras[+b.dataset.i]; let q, resp;
    if (id === 'cdi') { const bruto = 10000 * CDI / 100; q = `Quanto R$ 10.000,00 rendem em um ano, na faixa “${r}”?`; resp = `Com o CDI a ${pct(CDI, 2)} ao ano, R$ 10.000,00 rendem R$ ${num2(bruto)} antes do imposto. Na faixa “${r.toLowerCase()}”, a alíquota é ${pct(x * 100, 1)}: o líquido seria <b>R$ ${num2(anoLiq(bruto, x))}</b>, ou <b>${v}</b> ao ano.` + NOTA('É uma conta com o CDI de exemplo, não uma recomendação.'); }
    else if (id === 'proventos') { const meu = DIAS_MEUS[r]; q = `O que cai no dia ${r}?`; resp = `<b>${v} pagamentos</b> de renda com data de pagamento em ${r}, pela agenda da B3.` + (meu ? ` Um deles está na sua carteira: <b>${meu[1]}</b> de ${meu[0]}.` : ' Nenhum deles é da sua carteira.'); }
    else { const ano = 10000 * x; q = `Quanto R$ 10.000,00 em ${r} pagaram em 12 meses?`; resp = `Pelo DY de ${v}, R$ 10.000,00 em ${r} teriam recebido perto de <b>R$ ${num2(ano)}</b> nos últimos 12 meses, uns <b>R$ ${num2(ano / 12)}</b> por mês.` + NOTA('O DY olha para trás: é uma conta, não uma promessa nem uma recomendação.'); }
    P[q] = [resp]; api.perguntar(q); lat.abrir();
    $$('.gr-l.gr-on').forEach((x) => x.classList.remove('gr-on')); b.classList.add('gr-on'); }));
