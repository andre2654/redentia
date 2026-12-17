  // ——— os quatro avisos (os mesmos da tela atual, utils/avisosDaTela.ts) e o que cada um diz, com os
  // números da carteira de exemplo ———
  const AVISOS = [
    { id: 'bom-dia', nome: 'Bom dia', quando: 'Todo dia útil, às 8h', w: true, e: false,
      hora: 'Sexta, 8h', texto: 'Bom dia. A carteira abriu em <b>R$ 163.480,52</b>. Amanhã cai <b>R$ 86,40</b> de Itaú. No resto, nada pediu a sua atenção.' },
    { id: 'provento', nome: 'Provento na conta', quando: 'No dia em que cai, 19h30', w: true, e: true,
      hora: 'Dia 13, 19h30', texto: 'Caíram <b>R$ 96,80</b> de CSHG Logística na sua conta. Em 2026, já são <b>R$ 3.101,20</b> em proventos.' },
    { id: 'semana', nome: 'A semana', quando: 'Sábado, às 9h', w: false, e: true,
      hora: 'Sábado, 9h', texto: 'A sua semana: <b>+R$ 612,90</b>, ou +0,38%. Quem mais ajudou foi a Vale. Quem mais pesou, o Itaú.' },
    { id: 'mes', nome: 'O mês', quando: 'Proventos no dia 1, relatório no dia 2', w: true, e: true,
      hora: 'Dia 2, 8h', texto: 'Novembro fechou em <b>+R$ 1.912,35</b>, ou +1,19%. Caíram <b>R$ 290,00</b> em proventos. O relatório completo está no seu e-mail.' },
  ];
  const ICO = { whatsapp: 'WhatsApp', email: 'E-mail' };
  // ——— a linha do tempo: de hoje (sexta, 11 de dezembro) a 2 de janeiro, dia a dia. Em que dia cada aviso
  // chega: o bom dia nos dias úteis (sem 25/12 e 1/1), os proventos já anunciados (12, 13 e 15 de dezembro),
  // a semana aos sábados e o mês nos dias 1 e 2 ———
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DIAS = Array.from({ length: 23 }, (_, i) => new Date(2026, 11, 11 + i));
  const nomeDia = (d) => `${SEM[d.getDay()]}, ${d.getDate()} ${MES[d.getMonth()]}`;
  const ehDia = (d, m, dd) => d.getMonth() === m && d.getDate() === dd;
  const FERIADO = (d) => ehDia(d, 11, 25) || ehDia(d, 0, 1);
  const QUANDO = {
    'bom-dia': (d) => d.getDay() > 0 && d.getDay() < 6 && !FERIADO(d),
    provento: (d) => d.getMonth() === 11 && [12, 13, 15].includes(d.getDate()),
    semana: (d) => d.getDay() === 6,
    mes: (d) => d.getMonth() === 0 && [1, 2].includes(d.getDate()),
  };
  const HORA = { 'bom-dia': '8h', provento: '19h30', semana: '9h', mes: '8h' };
  const QUAL = { 'bom-dia': 'O bom dia', provento: 'O provento na conta', semana: 'A semana', mes: 'O mês' };
  const PROV = { 1: ['R$ 86,40', 'Itaú Unibanco'], 2: ['R$ 96,80', 'CSHG Logística'], 4: ['R$ 71,50', 'Kinea Renda Imobiliária'] };
  // o que o aviso daquele dia vai dizer: hoje, o texto que saiu; nos próximos, o que ele traz (sem inventar número)
  const DIZ = (id, i) => id === 'bom-dia' ? (i === 0 ? AVISOS[0].texto : 'Como a carteira abriu, o que cai na conta no dia e, se houver, o que pediu a sua atenção.')
    : id === 'provento' ? `Cai <b>${PROV[i][0]}</b> de ${PROV[i][1]} na sua conta. É um provento já anunciado.`
    : id === 'semana' ? 'O resultado da semana, quem mais ajudou e quem mais pesou.'
    : DIAS[i].getDate() === 1 ? 'Os proventos de dezembro, pagador por pagador.' : 'O relatório de dezembro: o resultado, quem mais ajudou e quem mais pesou.';
  const marcos = (i) => (i === 0 ? 'hoje' : DIAS[i].getDate() === 1 ? '1 jan' : DIAS[i].getDay() === 1 ? String(DIAS[i].getDate()) : '');
  const celulas = (id) => DIAS.map((d, i) => `<span class="av-d${QUANDO[id](d) ? ' av-tem' : ''}${i === 0 ? ' av-hoje' : ''}" data-dia="${i}"><i></i></span>`).join('');
  $('#av-cab-dias').innerHTML = DIAS.map((d, i) => `<span class="av-d" data-dia="${i}">${marcos(i) ? `<em>${marcos(i)}</em>` : ''}</span>`).join('');

  const lista = $('#av-lista');
  lista.innerHTML = AVISOS.map((a, i) => `<li data-aviso="${a.id}" tabindex="-1"><div class="av-txt"><b class="ad-serifa">${a.nome}</b><span>${a.quando}</span></div>
    <span class="av-trilha" role="img">${celulas(a.id)}</span>
    <div class="av-canais" role="group" aria-label="${a.nome}: por onde chega">${['whatsapp', 'email'].map((c) => `<button type="button" role="switch" class="av-chave" data-canal="${c}" aria-checked="${c === 'whatsapp' ? a.w : a.e}" aria-label="${a.nome} por ${ICO[c]}"><span class="av-chave-n">${ICO[c]}</span><i aria-hidden="true"></i></button>`).join('')}</div></li>`).join('');

  // cada ponto diz o canal; o total diz quantos dias o WhatsApp toca (no máximo um aviso por dia) e quantos e-mails chegam
  const ligado = (li, c) => li.querySelector(`[data-canal="${c}"]`).getAttribute('aria-checked') === 'true';
  function contar() { const zap = new Set(); let mail = 0;
    $$('li', lista).forEach((li) => { const w = ligado(li, 'whatsapp'), e = ligado(li, 'email'), id = li.dataset.aviso; let n = 0;
      li.classList.toggle('av-w', w); li.classList.toggle('av-e', e);
      DIAS.forEach((d, i) => { if (!QUANDO[id](d)) return; n++; if (w) zap.add(i); if (e) mail++; });
      $('.av-trilha', li).setAttribute('aria-label', `${QUAL[id]}: ${n} vezes até 2 de janeiro, ${w && e ? 'pelo WhatsApp e por e-mail' : w ? 'pelo WhatsApp' : e ? 'por e-mail' : 'desligado'}`); });
    $('#av-conta').innerHTML = `Até 2 de janeiro, o WhatsApp toca em <b>${zap.size} ${zap.size === 1 ? 'dia' : 'dias'}</b> e chegam <b>${mail} ${mail === 1 ? 'e-mail' : 'e-mails'}</b>.`; }
  contar();

  // apontar um dia acende a coluna inteira (a luz) e diz a data na régua
  const diaR = $('#av-regua-dia'), LEG = '<i class="av-leg av-leg--w"></i>WhatsApp <i class="av-leg av-leg--e"></i>e-mail';
  diaR.innerHTML = LEG;
  function acender(i) { $$('.av-d', $('#escolha')).forEach((c) => c.classList.toggle('av-luz', +c.dataset.dia === i)); $('#escolha').classList.toggle('av-olhando', i >= 0);
    diaR.innerHTML = i >= 0 ? (i === 0 ? 'hoje, ' : '') + nomeDia(DIAS[i]) : LEG; }

  // os últimos avisos que chegaram (sexta, 11 de dezembro de 2026, é o hoje da carteira de exemplo)
  const CHEGOU = [
    ['Hoje, 8h', 'bom-dia', 'Bom dia', AVISOS[0].texto],
    ['Sáb, 5 dez, 9h', 'semana', 'A semana', 'A sua semana: <b>+R$ 612,90</b>, ou +0,38%. Quem mais ajudou foi a Vale. Quem mais pesou, o Itaú.'],
    ['Qua, 2 dez, 8h', 'mes', 'O mês', AVISOS[3].texto],
    ['Ter, 1 dez, 8h', 'mes', 'O mês', 'Os proventos de novembro: <b>R$ 290,00</b>, de seis pagadores. Os dois fundos imobiliários fizeram mais da metade.'],
    ['Sex, 27 nov, 19h30', 'provento', 'Provento na conta', 'Caíram <b>R$ 52,20</b> de Itaú Unibanco na sua conta. Em 2026, já são <b>R$ 2.918,00</b> em proventos.'],
  ];
  $('#av-chegou').innerHTML = CHEGOU.map(([q, id, n, t], i) => `<li><button type="button" data-chegou="${i}"><span class="ad-mono">${q}</span><b>${n}</b><span class="av-chegou-t">${t.replace(/<[^>]+>/g, '')}</span><span class="av-chegou-ir" aria-hidden="true">→</span></button></li>`).join('');

  const lat = lateral();
  const P = {
    'Quando chega o bom dia?': ['Todo dia útil, às <b>8h</b>. É o primeiro aviso do dia no WhatsApp: o valor da carteira, o que cai na conta e, se houver, o que pediu a sua atenção.', '[data-aviso="bom-dia"]'],
    'Posso receber só por e-mail?': ['Pode. Desligue o WhatsApp de cada aviso e deixe o e-mail ligado. O e-mail traz o mesmo texto, com os mesmos números.', '#av-lista'],
    'Por que no máximo um por dia?': ['Para o WhatsApp não virar barulho: sai no máximo um aviso por dia, sempre entre 8h e 20h. O bom dia é o primeiro, às 8h.'],
    'Quando a Aportou avisa fora disso?': ['Quando algo muda de verdade na carteira, como um ativo passar da linha de 10%. Hoje a Vale soma <b>12%</b>, contando a parte dentro do BOVA11.' + BARRA(100, 83.3, 'Vale: 12%', 'linha: 10%')],
    'O que diz o aviso do mês?': ['No dia 1, os proventos do mês que fechou. No dia 2, o relatório: o resultado, quem mais ajudou e quem mais pesou. O de novembro foi assim:' + `<em class="us-nota">${AVISOS[3].texto.replace(/<\/?b>/g, '')}</em>`, '[data-aviso="mes"]'],
    'Quanto vou receber de proventos em dezembro?': PC['Quanto vou receber de proventos em dezembro?'],
  };
  const TELAS = { escolha: ['Quando chega o bom dia?', 'Posso receber só por e-mail?', 'Por que no máximo um por dia?'], chegou: ['O que diz o aviso do mês?', 'Quando a Aportou avisa fora disso?', 'Quanto vou receber de proventos em dezembro?'] };
  let tela = 'escolha';
  const api = conversa({ corpo: $('#us-chat-corpo'), sug: $('#us-sug'), form: $('#us-form'), P, lat, ver: 'Ver na tela',
    abre: 'Os avisos chegam onde você escolher.<em>Aponte um deles para ver como ele chega. No WhatsApp sai no máximo um por dia; o resto do tempo é silêncio.</em>',
    sugestoes: () => TELAS[tela], campo: () => (tela === 'escolha' ? 'Pergunte sobre os seus avisos' : 'Pergunte sobre o que chegou') });
  focoSecoes(['escolha', 'chegou'], (id) => { tela = id; api.sugerir(true); });

  // a prévia: o aviso chegando na conversa, com a hora e o canal. Uma prévia nova toma o lugar da anterior
  let previa = null, ultimaPrevia = '';
  function mostrar(hora, canal, html, chave) { if (chave === ultimaPrevia && previa && previa.isConnected) return; ultimaPrevia = chave;
    if (previa && previa.isConnected && previa === $('#us-chat-corpo').lastElementChild) previa.remove();
    previa = api.por('av-previa', `<span class="ad-mono">${hora} · ${canal}</span>${html}`); }
  const canalDe = (li) => { const on = $$('.av-chave', li).filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => ICO[b.dataset.canal]); return on.length ? on.join(' e ') : 'desligado'; };
  const previaDoAviso = (li) => { const a = AVISOS.find((x) => x.id === li.dataset.aviso); mostrar(a.hora, canalDe(li), a.texto, a.id + canalDe(li)); };
  let tPrevia; const adiar = (f) => { clearTimeout(tPrevia); tPrevia = setTimeout(f, 260); };
  if (temMouse) { lista.addEventListener('pointerover', (e) => { const c = e.target.closest('.av-trilha .av-d'); if (!c) return; const i = +c.dataset.dia; acender(i);
      const li = c.closest('li'); if (!c.classList.contains('av-tem')) return; const id = li.dataset.aviso;
      setTimeout(() => adiar(() => mostrar(`${i === 0 ? 'Hoje' : nomeDia(DIAS[i])}, ${HORA[id]}`, canalDe(li), DIZ(id, i), id + i + canalDe(li))), 0); });
    lista.addEventListener('pointerleave', () => acender(-1)); $('#av-cab-dias').addEventListener('pointerleave', () => acender(-1)); }
  $$('li', lista).forEach((li) => {
    if (temMouse) { li.addEventListener('pointerenter', () => adiar(() => previaDoAviso(li))); li.addEventListener('pointerleave', () => clearTimeout(tPrevia)); }
    li.addEventListener('focusin', () => previaDoAviso(li));
  });

  // os interruptores: o WhatsApp e o e-mail de cada aviso. Mudar algo acorda o Salvar
  const salvar = $('#av-salvar'), salvo = $('#av-salvo');
  lista.addEventListener('click', (e) => { const b = e.target.closest('.av-chave'); if (!b) return; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
    salvar.disabled = false; salvar.hidden = false; salvo.hidden = true; contar(); previaDoAviso(b.closest('li')); });
  salvar.addEventListener('click', async () => { salvar.textContent = 'Salvando…'; salvar.disabled = true; await espera(700); salvar.textContent = 'Salvar os avisos'; salvar.hidden = true; salvo.hidden = false;
    api.por('', 'Pronto, salvei. ' + AVISOS.map((a) => { const li = $(`[data-aviso="${a.id}"]`); return `<b>${a.nome}</b>: ${canalDe(li).toLowerCase().replace('whatsapp', 'WhatsApp')}`; }).join('; ') + '.'); });

  // o que chegou: tocar num aviso o reabre na conversa (na tela estreita, abre a conversa por cima)
  $('#av-chegou').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const [q, id, n, t] = CHEGOU[+b.dataset.chegou];
    $$('#av-chegou button').forEach((x) => x.toggleAttribute('aria-current', x === b)); mostrar(q, n, t, 'chegou' + b.dataset.chegou); lat.abrir(); });
