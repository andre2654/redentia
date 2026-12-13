  // ——— a conversa em tela cheia: abre com o dia da carteira, responde com os números dela e, depois de
  // cada resposta, sugere as perguntas que vêm em seguida ———
  const P = {
    ...PC,
    'Por que a minha carteira subiu hoje?': ['Subiu <b>+R$ 412,30</b>, ou <b>+0,25%</b>. Quem mais ajudou foi a Vale, com +1,12%: sozinha, ela respondeu por R$ 194,08.' +
      FIOS([['Vale · VALE3', '+R$ 194,08', .47], ['WEG · WEGE3', '+R$ 72,78', .18], ['iShares Ibovespa · BOVA11', '+R$ 60,81', .15], ['Itaú Unibanco · ITUB4', '−R$ 57,15', -.14], ['Os outros 19 ativos', '+R$ 141,78', .34]]) + NOTA('É uma leitura dos números do dia, não uma recomendação.')],
    'Quanto a Vale pesa na carteira?': ['<b>R$ 17.328,94</b> em VALE3, ou 10,6% da carteira. Com a parte da Vale dentro do BOVA11, chega a 12%.' + BARRA(88.3, 83.3, 'Vale: 10,6% direto', 'linha: 10%')],
  };
  const APOIO = { 'Por que a minha carteira subiu hoje?': '+R$ 412,30 hoje', 'Quanto eu ganhei este mês?': 'dezembro até hoje', 'Quanto vou receber de proventos em dezembro?': 'três pagamentos anunciados', 'Estou concentrado demais?': 'a linha de 10% por ativo' };
  const BASE = Object.keys(APOIO);
  const DEPOIS = {
    'Por que a minha carteira subiu hoje?': ['Quanto a Vale pesa na carteira?', 'Quanto eu ganhei este mês?', 'Como foi o último ano?'],
    'Quanto eu ganhei este mês?': ['O que mais pesou no mês?', 'Como foi o último ano?', 'Vou pagar imposto este mês?'],
    'O que mais pesou no mês?': ['Quanto a Vale pesa na carteira?', 'Estou concentrado demais?', 'E se a Vale cair 20%?'],
    'Como foi o último ano?': ['Quanto recebi de proventos no ano?', 'Quanto eu ganhei este mês?', 'E se a bolsa cair 20%?'],
    'Quanto vou receber de proventos em dezembro?': ['Quanto recebi de proventos no ano?', 'Qual foi o melhor mês?', 'Vou pagar imposto este mês?'],
    'Quanto recebi de proventos no ano?': ['Qual foi o melhor mês?', 'Quanto vou receber de proventos em dezembro?', 'Como foi o último ano?'],
    'Qual foi o melhor mês?': ['Quanto recebi de proventos no ano?', 'Quanto eu ganhei este mês?', 'Estou concentrado demais?'],
    'Estou concentrado demais?': ['E se a Vale cair 20%?', 'Quanto tenho em renda fixa?', 'E se a bolsa cair 20%?'],
    'Quanto a Vale pesa na carteira?': ['E se a Vale cair 20%?', 'Estou concentrado demais?', 'O que mais pesou no mês?'],
    'E se a Vale cair 20%?': ['E se a bolsa cair 20%?', 'Quanto tenho em renda fixa?', 'Estou concentrado demais?'],
    'E se a bolsa cair 20%?': ['Quanto tenho em renda fixa?', 'E se a Vale cair 20%?', 'Como foi o último ano?'],
    'Quanto tenho em renda fixa?': ['E se a bolsa cair 20%?', 'Quanto eu ganhei este mês?', 'Como foi o último ano?'],
    'Vou pagar imposto este mês?': ['Quanto eu ganhei este mês?', 'Quanto vou receber de proventos em dezembro?', 'Como foi o último ano?'],
  };
  const ABRE = 'Bom dia. Nada pediu a sua atenção hoje.<em>A carteira está em <b>R$ 163.480,52</b>, com <b>+R$ 412,30</b> no dia. Conferi os quatro bancos às 9h12. Pergunte o que quiser sobre o seu dinheiro.</em>';

  // as conversas de antes: abrir uma traz o fio dela de volta
  const HIST = [
    { titulo: 'Agora', quando: 'Hoje, 9h14', msgs: null },
    { titulo: 'Quanto rende o CDB do Inter?', quando: 'Ontem, 18h40', msgs: [['eu', 'Quanto rende o CDB do Inter?'], ['ela', 'O CDB do Inter paga <b>120% do CDI</b>. Hoje ele vale <b>R$ 19.617,66</b>, ou 12% da carteira. No último mês rendeu <b>R$ 271,40</b>, antes do imposto.' + NOTA('É uma conta com o que o banco informou, não uma recomendação.')], ['eu', 'E o imposto?'], ['ela', 'Ele segue a tabela regressiva: como o CDB tem mais de dois anos, a alíquota já é a menor, <b>15%</b> sobre o rendimento, descontada no resgate.']] },
    { titulo: 'Vale ou BOVA11: o que pesa mais?', quando: 'Terça, 10h02', msgs: [['eu', 'Vale ou BOVA11: o que pesa mais?'], ['ela', 'Direto na carteira, o BOVA11 pesa mais: <b>R$ 19.617,66</b> (12%) contra <b>R$ 17.328,94</b> da Vale (10,6%). Mas o BOVA11 tem Vale dentro: somando as duas partes, a Vale chega a 12% do total.' + FIOS([['iShares Ibovespa · BOVA11', '12,0%', 1], ['Vale · VALE3, somando o BOVA11', '12,0%', 1], ['Vale · VALE3 direto', '10,6%', .883]])]] },
    { titulo: 'Os proventos de novembro', quando: '2 dez, 8h31', msgs: [['eu', 'Quanto caiu de proventos em novembro?'], ['ela', '<b>R$ 290,00</b>, de seis pagadores. Os dois fundos imobiliários fizeram mais da metade.' + FIOS([['CSHG Logística · HGLG11', 'R$ 96,80', 1], ['Kinea Renda Imobiliária · KNRI11', 'R$ 71,50', .739], ['Itaú Unibanco · ITUB4', 'R$ 52,20', .539], ['Os outros três', 'R$ 69,50', .718]])]] },
  ];
  const lista = $('#cv-hist');
  lista.innerHTML = HIST.map((h, i) => `<li><button type="button" data-hist="${i}"${i === 0 ? ' aria-current="true"' : ''}><span class="ad-rio" aria-hidden="true"></span><b>${h.titulo}</b><small>${h.quando}</small></button></li>`).join('');

  let ultima = null;
  const api = conversa({ corpo: $('#cv-corpo'), sug: $('#cv-sug'), form: $('#cv-form'), P, apoio: (q) => (ultima ? null : APOIO[q]), max: () => (ultima ? 3 : 4), abre: ABRE,
    sugestoes: () => (ultima && DEPOIS[ultima]) || BASE, campo: () => 'Pergunte sobre o seu dinheiro',
    depois: (q) => { if (q) { ultima = q; api.sugerir(); } } });

  function abrirHist(i) { if (api.ocupada()) return; const h = HIST[i];
    $$('button', lista).forEach((b) => b.toggleAttribute('aria-current', +b.dataset.hist === i));
    api.limpar(); ultima = null;
    if (!h.msgs) { api.por('us-msg--abre', ABRE); }
    else { api.por('us-msg--abre', `${h.titulo}<em>${h.quando}</em>`); for (const [quem, t] of h.msgs) api.por(quem === 'eu' ? 'us-msg--eu' : '', t, quem === 'eu'); }
    api.sugerir(); document.body.classList.remove('cv-lado-aberto'); }
  lista.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) abrirHist(+b.dataset.hist); });
  $('#cv-nova').addEventListener('click', () => abrirHist(0));
  $('#cv-abre-lado').addEventListener('click', () => document.body.classList.add('cv-lado-aberto'));
  $('#cv-veu').addEventListener('click', () => document.body.classList.remove('cv-lado-aberto'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') document.body.classList.remove('cv-lado-aberto'); });
  // a pergunta pode chegar pelo endereço (?q=), como os atalhos da carteira e da busca
  const pedida = new URLSearchParams(location.search).get('q'); if (pedida) setTimeout(() => api.perguntar(pedida), reduz ? 0 : 900);
