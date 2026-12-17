// /assinar: os bancos em órbita e o quiz. Três perguntas, a conta (antes do resultado), o resultado com o
// retrato de exemplo, os dados do titular e a primeira conexão. Nada sai da página: o código de exemplo
// é qualquer sequência de seis números (000000 mostra o erro), e Google e Apple entram sozinhos.
(() => {
  const { $, $$, reduz } = window.Aportou;
  const F = window.Funil;
  const q = new URLSearchParams(location.search);

  // ——— os bancos em órbita, no escuro ———
  const astros = $('#as-astros'), orb = $('#as-orbita'), ceu = $('#as-ceu-orbita');
  astros.innerHTML = F.BANCOS.map((b, i) => `<li><button type="button" class="as-astro" data-a="${(i / F.BANCOS.length).toFixed(3)}" data-abrir-quiz="banco-${b.slug}" aria-label="${b.nome}: começar por ele"><img src="${F.logo(b.slug)}" alt=""><span>${b.nome}</span></button></li>`).join('');
  const bts = $$('.as-astro', astros); let giro = 0, parado = false, vivo = true;
  function orbitar(s) {
    if (!vivo && s) return;
    if (!parado) giro = s * .012;
    const o = orb.getBoundingClientRect(), c = ceu.getBoundingClientRect(), cx = o.left + o.width / 2 - c.left, cy = o.top + o.height / 2 - c.top, rx = orb.offsetWidth / 2, ry = orb.offsetHeight / 2, g = -7 * Math.PI / 180;
    bts.forEach((e) => { const a = (+e.dataset.a + giro) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, w = 17;
      e.style.transform = `translate(${cx + x * Math.cos(g) - y * Math.sin(g) - w}px, ${cy + x * Math.sin(g) + y * Math.cos(g) - w - 4}px)`;
      e.style.zIndex = Math.sin(a) > 0 ? 2 : 1; });
  }
  window.Aportou.aCada(orbitar); orbitar(0);
  new IntersectionObserver((es) => { vivo = es[0].isIntersecting; }).observe(ceu);
  ceu.addEventListener('pointerover', (e) => { const b = e.target.closest('.as-astro'); ceu.classList.toggle('as-mirando', !!b); bts.forEach((x) => x.classList.toggle('as-sob', x === b)); parado = !!b; });
  ceu.addEventListener('pointerleave', () => { ceu.classList.remove('as-mirando'); parado = false; });
  addEventListener('resize', () => orbitar(0));

  // voltou do pagamento sem concluir (?cancelado=1): uma nota gentil, sem falar de valor
  if (q.get('cancelado') === '1') $('#as-cancelado').hidden = false;

  // ——— o quiz ———
  const PERGUNTAS = {
    bancos: { titulo: 'Onde estão os seus investimentos?', sub: 'Marque todos. A Aportou junta numa tela só.' },
    ver: { titulo: 'O que você quer ver primeiro?', sub: 'O resultado começa por aqui.', opcoes: [
      ['proventos', 'Quanto a carteira me paga', 'Os proventos de cada mês e os próximos', 'moeda'],
      ['indo', 'Se estou indo bem', 'A carteira e a bolsa, lado a lado', 'linhas'],
      ['risco', 'O risco de uma queda forte', '2.000 cenários dos próximos 5 anos', 'leque'],
      ['somado', 'Tudo somado num lugar só', 'Todos os bancos, uma carteira', 'pecas'] ] },
    chamar: { titulo: 'Quando a Aportou deve te chamar?', sub: 'O resultado mostra como o aviso chega.', opcoes: [
      ['atencao', 'Só quando algo pede atenção', 'Um aviso, com o porquê', 'sino'],
      ['diario', 'Um resumo em todo dia útil', 'Às 7h30, antes do pregão', 'sol'] ] },
  };
  const ICONES = {
    moeda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2c1.6.3 2.7.9 2.7 2.1s-1.2 1.9-2.7 1.9c-1.2 0-2.2-.5-2.7-1.3M12 6.5v1.5M12 16v1.5',
    linhas: 'M3 17l5-5 4 3 9-9M3 20h18', leque: 'M3 12h3M6 12c4-1 8-5 15-7M6 12c5 0 10 0 15-1M6 12c4 1 8 4 15 7',
    pecas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', sino: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 21h4',
    sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  };
  const icone = (k) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONES[k] || ''}"/></svg>`;
  const VISTO = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const TITULO_CONTA = { risco: 'Crie a conta para ver os 2.000 cenários', proventos: 'Crie a conta para ver quanto a carteira paga', indo: 'Crie a conta para ver se está indo bem', somado: 'Crie a conta para ver tudo somado' };
  const TITULO_RES = { proventos: 'Os proventos, de todos os bancos', indo: 'A sua carteira e a bolsa, lado a lado', risco: 'Uma queda forte, antes de ela vir', somado: 'Tudo o que você tem, numa conta só' };

  const qz = $('#qz'), palco = $('#qz-palco'), leitor = $('#qz-leitor');
  const st = { i: 0, r: { bancos: [], ver: null, chamar: null }, conta: false, etapa: 'contato', email: '', de: 'link', cpf: '', cel: '', aceite: false, sentido: 'frente' };
  const passos = () => ['bancos', 'ver', 'chamar', ...(st.contaNoQuiz ? ['conta'] : []), 'resultado', 'dados', 'pronto'];
  const passo = () => passos()[st.i];
  const retrato = () => st.r.ver || 'somado';
  const marcados = () => st.r.bancos.filter((b) => b !== 'outro');
  let atraso = null, codigo = null, relogio = null;

  function abrir(de) {
    st.de = de || 'link'; st.i = 0; st.sentido = 'frente'; st.contaNoQuiz = !st.conta;
    // quem toca num banco da órbita já chega com ele marcado
    st.r = { bancos: de && de.startsWith('banco-') ? [de.slice(6)] : [], ver: null, chamar: null };
    qz.hidden = false; qz.classList.remove('qz-entra'); void qz.offsetWidth; qz.classList.add('qz-entra'); document.body.classList.add('qz-aberto');
    desenhar();
  }
  function fechar() { qz.hidden = true; document.body.classList.remove('qz-aberto'); clearInterval(relogio); }
  $$('[data-abrir-quiz]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.abrirQuiz)));
  $('#qz-sair').addEventListener('click', fechar);
  addEventListener('keydown', (e) => {
    if (qz.hidden) return;
    if (e.key === 'Escape') return fechar();
    if (e.key === 'Enter' && passo() === 'bancos' && marcados().length + (st.r.bancos.includes('outro') ? 1 : 0) && !e.target.closest('input')) { e.preventDefault(); avancar(); }
    // o Tab fica preso no quiz
    if (e.key === 'Tab') { const f = $$('button:not([disabled]), a[href], input:not([disabled])', qz).filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  function ir(i) { if (i < 0 || i >= passos().length) return; st.sentido = i > st.i ? 'frente' : 'tras'; st.i = i; desenhar(); }
  function avancar() { let i = st.i + 1; while (passos()[i] === 'conta' && st.conta) i++; ir(i); }
  function voltar() { let i = st.i - 1; while (i > 0 && passos()[i] === 'conta' && st.conta) i--; ir(i); }

  function andamento() {
    const p = passo(), n = ['bancos', 'ver', 'chamar'].indexOf(p), and = $('#qz-andamento');
    and.classList.toggle('qz-some', n < 0); $('#qz-n').textContent = `Pergunta ${n + 1} de 3`;
    $$('.qz-segs i', and).forEach((s, k) => { s.className = k < n ? 'qz-feito' : k === n ? 'qz-agora' : ''; });
  }

  function desenhar() {
    clearTimeout(atraso); andamento();
    const p = passo(), largo = p === 'resultado';
    palco.classList.toggle('qz-largo', largo);
    palco.innerHTML = `<section class="qz-passo${st.sentido === 'tras' ? ' qz-volta' : ''}">${TELAS[p]()}</section>`;
    qz.scrollTo({ top: 0 });
    LIGAR[p] && LIGAR[p]();
    const t = $('.qz-titulo', palco) || $('h1', palco); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); leitor.textContent = t.textContent; }
    if (largo) window.Aportou.medir();
  }
  const voltarBt = () => `<div class="qz-voltar"><button type="button" class="fn-link fn-link--voltar" data-voltar>Voltar</button></div>`;

  const TELAS = {
    bancos: () => {
      const P = PERGUNTAS.bancos, n = st.r.bancos.length;
      return `<div class="qz-centro"><h1 class="ad-serifa qz-titulo" id="qz-titulo">${P.titulo}</h1><p class="qz-sub">${P.sub}</p></div>
      <div class="qz-bancos">${F.BANCOS.map((b) => `<button type="button" class="qz-banco" data-banco="${b.slug}" aria-pressed="${st.r.bancos.includes(b.slug)}"><img src="${F.logo(b.slug)}" alt=""><span>${b.nome}</span><i class="qz-visto">${VISTO}</i></button>`).join('')}
        <button type="button" class="qz-banco" data-banco="outro" aria-pressed="${st.r.bancos.includes('outro')}"><i class="qz-banco-mais" aria-hidden="true">+</i><span>Outro banco</span><i class="qz-visto">${VISTO}</i></button></div>
      <p class="qz-seguro">${F.CADEADO}<span>Só leitura, pelo Open Finance. A Aportou não mexe no seu dinheiro.</span></p>
      <div class="qz-acoes"><button type="button" class="ad-bt ad-bt--tinta ad-bt--larga" id="qz-seguir" ${n ? '' : 'disabled'}>${rotuloBancos()}</button><p class="qz-nota">Três perguntas rápidas.</p></div>`;
    },
    ver: () => lista('ver'), chamar: () => lista('chamar'),
    conta: () => {
      const o = PERGUNTAS.ver.opcoes.find((x) => x[0] === retrato());
      if (st.etapa === 'codigo') return `<div class="qz-estreito qz-centro">
        <h1 class="ad-serifa qz-titulo" id="qz-titulo">Confira o seu e-mail</h1>
        <p class="qz-sub">Mandamos 6 números para <b>${F.esc(st.email)}</b>. Eles valem 10 minutos.</p>
        <div class="fn-codigo" id="qz-casas" style="margin-top:30px"></div>
        <p class="qz-codigo-nota" id="qz-codigo-nota" aria-live="polite">Com o sexto número, a conta é criada. Não precisa apertar nada.</p>
        <div class="qz-links"><button type="button" class="fn-link" id="qz-reenviar" disabled>Reenviar em 30 s</button><button type="button" class="fn-link fn-link--voltar" id="qz-trocar">Trocar o e-mail</button></div></div>`;
      return `<div class="qz-estreito qz-centro">${voltarBt()}
        <h1 class="ad-serifa qz-titulo" id="qz-titulo">${TITULO_CONTA[retrato()]}</h1>
        <p class="qz-sub">Ela guarda os bancos que você marcou.</p>
        ${o ? `<div class="qz-prox"><span class="qz-opcao-ic">${icone(o[3])}</span><span><small>Logo depois da conta</small><b>${o[1]}</b></span>${F.CADEADO}</div>` : ''}
        <div class="fn-social"><button type="button" data-social="google">${F.GOOGLE}Continuar com o Google</button><button type="button" data-social="apple">${F.APPLE}Continuar com a Apple</button></div>
        <p class="fn-ou">ou com o e-mail</p>
        <form id="qz-form-email" novalidate><div class="fn-campo"><label for="qz-email">E-mail</label><input id="qz-email" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com" value="${F.esc(st.email)}"></div>
        <div id="qz-erro-email"></div>
        <button type="submit" class="ad-bt ad-bt--tinta ad-bt--larga" style="margin-top:16px" id="qz-pedir" ${F.emailValido(st.email) ? '' : 'disabled'}>Receber o código no e-mail</button></form>
        <p class="qz-miudo">Ao continuar, você cria a conta e aceita os <a href="#">Termos</a> e a <a href="#">Privacidade</a>.</p></div>`;
    },
    resultado: () => {
      const r = retrato(), nomes = marcados().map((s) => F.banco(s).nome);
      const linha = !nomes.length ? 'Todos os seus bancos juntos' : nomes.length === 1 ? `${nomes[0]} numa tela só` : nomes.length > 3 ? `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3} juntos` : `${F.lista(nomes)} juntos`;
      const aviso = st.r.chamar === 'diario'
        ? { r: 'Resumo do dia', q: '7h30', t: 'Ontem a sua carteira subiu 0,4%; a bolsa, 0,3%. Hoje não há provento para cair.' }
        : { r: 'Aviso', q: 'agora', t: 'O BOVA11 e a sua VALE3 somam 12% da carteira na Vale. Passou da linha de 10%.' };
      return `<div class="qz-res"><canvas class="ad-faixas" data-escala="2.2" aria-hidden="true"></canvas><span class="ad-grao"></span>
        <div class="qz-res-esq"><span class="ad-mono">O seu resultado</span><h1 class="ad-serifa qz-titulo" id="qz-titulo">${TITULO_RES[r]}</h1><p class="qz-res-bancos">${F.esc(linha)}</p>
          <figure class="qz-retrato">${RETRATO[r]()}<figcaption class="ad-mono qz-ilus">Ilustração · carteira fictícia, números de exemplo</figcaption></figure></div>
        <div class="qz-res-dir">
          <div class="qz-res-avisa"><span class="ad-mono">Como a Aportou vai te chamar</span><div class="qz-aviso"><span class="ad-emb ad-emb--azul">${F.BAND}</span><div><div class="qz-aviso-t"><b>Aportou · ${aviso.r}</b><span>${aviso.q}</span></div><p>${aviso.t}</p><p class="qz-aviso-pe">Exemplo. Uma conta, não uma recomendação.</p></div></div></div>
          <div class="qz-res-fim"><p class="qz-pedido">Agora é só conectar os seus bancos</p>
          <div class="qz-res-acoes"><button type="button" class="ad-bt ad-bt--claro ad-bt--larga" id="qz-continuar">Continuar</button><button type="button" class="fn-link" id="qz-agora-nao">Agora não</button></div></div>
        </div></div>
        <div class="qz-res-pe"><span>Mudar as respostas: <button type="button" class="fn-link" id="qz-mudar">voltar à pergunta 3</button></span><span>A Aportou não é corretora e não recomenda compra ou venda.</span></div>`;
    },
    dados: () => `<div class="qz-estreito qz-centro">${voltarBt()}
      <h1 class="ad-serifa qz-titulo" id="qz-titulo">Confirme os seus dados</h1>
      <p class="qz-sub">A conta é de <b>${F.esc(st.email || 'voce@email.com')}</b>. Faltam dois.</p>
      <form id="qz-form-dados" novalidate style="margin-top:30px">
        <div class="fn-campo"><label for="qz-cpf">CPF</label><input id="qz-cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" value="${st.cpf}" aria-describedby="qz-cpf-porque"><span class="fn-porque" id="qz-cpf-porque">O banco confere pelo CPF que a carteira é sua.</span></div>
        <div class="fn-campo"><label for="qz-cel">Celular</label><input id="qz-cel" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(11) 98765-4321" value="${st.cel}" aria-describedby="qz-cel-porque"><span class="fn-porque" id="qz-cel-porque">Para a ajuda no WhatsApp, se o banco não conectar.</span></div>
        <label class="fn-aceite" id="qz-aceite-caixa"><input type="checkbox" id="qz-aceite" ${st.aceite ? 'checked' : ''}><span>Quero receber a Aportou no WhatsApp. Para parar, é só responder SAIR.</span></label>
        <div id="qz-erro-dados"></div>
        <button type="submit" class="ad-bt ad-bt--tinta ad-bt--larga" style="margin-top:22px" id="qz-enviar-dados">Continuar</button>
      </form></div>`,
    pronto: () => {
      const b = marcados()[0];
      return `<div class="qz-estreito qz-centro"><span class="ad-rio" aria-hidden="true" style="width:72px;margin-bottom:28px"></span>
      <h1 class="ad-serifa qz-titulo" id="qz-titulo">${b ? `Tudo pronto. Agora, conecte ${F.comArtigo(b)}` : 'Tudo pronto. Agora, o seu primeiro banco'}</h1>
      <p class="qz-sub">Leva um minuto, e a Aportou só lê: não movimenta nada.</p>
      <a class="ad-bt ad-bt--tinta ad-bt--larga" style="margin-top:32px" href="../conectar/?de=assinar${b ? '&banco=' + b : ''}">Conectar minha carteira</a>
      ${marcados().length > 1 ? `<p class="qz-nota">${marcados().length === 2 ? 'O outro banco fica' : `Os outros ${marcados().length - 1} bancos ficam`} para depois, um por vez.</p>` : ''}</div>`;
    },
  };
  function rotuloBancos() { const n = st.r.bancos.length; return n ? `Continuar com ${n} ${n === 1 ? 'banco' : 'bancos'}` : 'Continuar'; }
  function lista(id) {
    const P = PERGUNTAS[id]; let ops = P.opcoes;
    const pelosCenarios = /cenarios|preco-teto/.test(st.de) || q.get('de') === 'cenarios';
    if (id === 'ver' && pelosCenarios) ops = [ops[2], ...ops.filter((o) => o[0] !== 'risco')];
    return `<div class="qz-centro">${voltarBt()}<h1 class="ad-serifa qz-titulo" id="qz-titulo">${P.titulo}</h1><p class="qz-sub">${P.sub}</p></div>
      <div class="qz-lista">${ops.map((o) => `<button type="button" class="qz-opcao" data-op="${o[0]}" aria-pressed="${st.r[id] === o[0]}"><span class="qz-opcao-ic">${icone(o[3])}</span><span>${pelosCenarios && o[0] === 'risco' ? '<em class="ad-mono">Você veio por aqui</em>' : ''}<b>${o[1]}</b><small>${o[2]}</small></span><span class="qz-opcao-seta" aria-hidden="true">→</span></button>`).join('')}</div>
      <p class="qz-nota">Toque numa opção para seguir.</p>`;
  }

  // ——— os retratos: parados, de exemplo, um por resposta ———
  const RETRATO = {
    proventos: () => { const H = [96, 7, 7, 12, 22, 10, 17, 15, 44, 8, 15, 13], M = ['dez', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'];
      return `<div class="qz-num"><small>Proventos em 12 meses</small><b>R$ 20.061,88</b><span>Média de R$ 1.671,82 por mês.</span></div>
      <div class="qz-graf"><ul class="qz-barras">${H.map((h, i) => `<li><i style="--h:${h * .86};--i:${i}"></i><small>${M[i]}</small></li>`).join('')}</ul></div>`; },
    indo: () => { const C = [50, 52, 49, 55, 58, 56, 61, 64, 62, 67, 70, 73], B = [50, 51, 47, 50, 53, 50, 54, 56, 53, 57, 58, 61];
      const d = (p) => p.map((v, i) => `${i ? 'L' : 'M'}${(i * 600 / 11).toFixed(1)} ${(200 - (v - 44) * 6.4).toFixed(1)}`).join(' ');
      return `<div class="qz-num"><small>A carteira em 12 meses</small><b>+14,2%</b><span>A bolsa, no mesmo período: +9,8%.</span></div>
      <div class="qz-graf"><svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path d="${d(B)}" class="qz-traco" pathLength="1" stroke="rgba(255,255,255,.5)" stroke-dasharray="1" vector-effect="non-scaling-stroke" style="stroke-width:1.4"/><path d="${d(C)}" class="qz-traco" pathLength="1" stroke="#fff" vector-effect="non-scaling-stroke" style="stroke-width:2.2"/></svg></div>
      <p class="qz-leg"><span><i></i>Sua carteira</span><span><i class="qz-bolsa"></i>Ibovespa</span></p>`; },
    risco: () => { const R = F.semente('leque-2000'), n = 90, caminhos = [];
      for (let k = 0; k < n; k++) { let v = 0; const tend = .9 + (R() - .5) * 1.2; let p = 'M0 150'; for (let i = 1; i <= 24; i++) { v += tend + (R() - .5) * 7; p += ` L${(i * 25).toFixed(0)} ${(150 - v * 2.2 * (i / 24 * .6 + .4)).toFixed(1)}`; } caminhos.push(p); }
      return `<div class="qz-num"><small>Em 5 anos, no cenário do meio</small><b>R$ 248.300</b><span>Pessimista R$ 171.900 · otimista R$ 352.600.</span></div>
      <div class="qz-graf"><svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">${caminhos.map((c, k) => `<path d="${c}" class="qz-traco" pathLength="1" stroke="rgba(255,255,255,.22)" vector-effect="non-scaling-stroke" style="stroke-width:1;animation-delay:${(k % 30) * 20}ms"/>`).join('')}<circle cx="0" cy="150" r="5" fill="#fff3e2"/></svg></div>
      <p class="qz-leg"><span>hoje</span><span style="margin-left:auto">daqui a 5 anos</span></p>`; },
    somado: () => { const sl = marcados().length ? marcados().slice(0, 3) : ['xp', 'itau', 'nubank'];
      const V = sl.length === 1 ? [163480.52] : sl.length === 2 ? [121610.40, 41870.12] : [98210.40, 41870.12, 23400.00], tot = 163480.52;
      return `<div class="qz-num"><small>Somado de todos os bancos</small><b>R$ 163.480,52</b><span>Ações 46% · renda fixa 27% · fundos imobiliários 22% · caixa 5%.</span></div>
      <ul class="qz-regua" style="--n:${sl.length}">${sl.map((s, i) => `<li><u style="--p:${(V[i] / tot * 100).toFixed(0)}%"></u><img src="${F.logo(s)}" alt=""><span>${F.banco(s).nome}</span><b>${F.brl(V[i])}</b></li>`).join('')}</ul>`; },
  };

  // ——— o que cada tela faz ———
  const LIGAR = {
    bancos: () => {
      $$('.qz-banco', palco).forEach((b) => b.addEventListener('click', () => { const id = b.dataset.banco, tem = st.r.bancos.includes(id);
        st.r.bancos = tem ? st.r.bancos.filter((x) => x !== id) : [...st.r.bancos, id]; b.setAttribute('aria-pressed', !tem);
        const s = $('#qz-seguir'); s.disabled = !st.r.bancos.length; s.textContent = rotuloBancos(); }));
      $('#qz-seguir').addEventListener('click', avancar);
    },
    ver: () => ligarLista('ver'), chamar: () => ligarLista('chamar'),
    conta: () => {
      $('[data-voltar]', palco)?.addEventListener('click', voltar);
      if (st.etapa === 'codigo') return ligarCodigo();
      const inp = $('#qz-email'), bt = $('#qz-pedir'), err = $('#qz-erro-email');
      inp.addEventListener('input', () => { st.email = inp.value; bt.disabled = !inp.value.trim(); inp.removeAttribute('aria-invalid'); err.innerHTML = ''; });
      bt.disabled = !inp.value.trim();
      $('#qz-form-email').addEventListener('submit', async (e) => { e.preventDefault();
        if (!F.emailValido(inp.value)) { inp.setAttribute('aria-invalid', 'true'); err.innerHTML = '<p class="fn-erro" role="alert">Confira o e-mail: ele parece incompleto.</p>'; inp.focus(); return; }
        st.email = inp.value.trim(); F.ocupar(bt, 'Enviando o código'); await F.espera(900); st.etapa = 'codigo'; desenhar(); });
      $$('[data-social]', palco).forEach((b) => b.addEventListener('click', async () => { const quem = b.dataset.social;
        $$('[data-social]', palco).forEach((x) => { x.disabled = true; }); F.ocupar(b, quem === 'google' ? 'Entrando com o Google' : 'Entrando com a Apple');
        await F.espera(1100); st.email = quem === 'google' ? 'marina.souza@gmail.com' : 'marina@icloud.com'; contaFeita(); }));
    },
    resultado: () => {
      $$('.ad-faixas', palco).forEach((c) => window.Aportou.ligarFaixas(c));
      $('#qz-continuar').addEventListener('click', avancar);
      $('#qz-agora-nao').addEventListener('click', fechar);
      $('#qz-mudar').addEventListener('click', () => ir(2));
    },
    dados: () => {
      $('[data-voltar]', palco).addEventListener('click', voltar);
      const cpf = $('#qz-cpf'), cel = $('#qz-cel'), ac = $('#qz-aceite'), err = $('#qz-erro-dados'), caixa = $('#qz-aceite-caixa');
      cpf.addEventListener('input', () => { cpf.value = F.formatarCpf(cpf.value); st.cpf = cpf.value; cpf.removeAttribute('aria-invalid'); err.innerHTML = ''; });
      cel.addEventListener('input', () => { cel.value = F.formatarCelular(cel.value); st.cel = cel.value; cel.removeAttribute('aria-invalid'); err.innerHTML = ''; });
      ac.addEventListener('change', () => { st.aceite = ac.checked; caixa.classList.remove('fn-falta'); if (ac.checked) err.innerHTML = ''; });
      $('#qz-form-dados').addEventListener('submit', async (e) => { e.preventDefault();
        const diz = (t, alvo) => { err.innerHTML = `<p class="fn-erro" role="alert">${t}</p>`; if (alvo) { alvo.setAttribute('aria-invalid', 'true'); alvo.focus(); } };
        if (!F.cpfValido(cpf.value)) return diz('Confira o CPF: os números não batem.', cpf);
        if (cel.value.replace(/\D/g, '').length < 10) return diz('Confira o celular, com o DDD: (11) 98765-4321.', cel);
        if (!ac.checked) { caixa.classList.add('fn-falta'); return diz('Marque para receber a Aportou no WhatsApp.', ac); }
        const bt = $('#qz-enviar-dados'); F.ocupar(bt, 'Guardando'); await F.espera(900); avancar(); });
    },
  };
  function ligarLista(id) {
    $('[data-voltar]', palco)?.addEventListener('click', voltar);
    $$('.qz-opcao', palco).forEach((b) => b.addEventListener('click', () => { st.r[id] = b.dataset.op; $$('.qz-opcao', palco).forEach((x) => x.setAttribute('aria-pressed', x === b)); clearTimeout(atraso); atraso = setTimeout(avancar, reduz ? 0 : 260); }));
  }
  function ligarCodigo() {
    const nota = $('#qz-codigo-nota'), re = $('#qz-reenviar');
    codigo = F.casas($('#qz-casas'), async (v) => {
      codigo.conferindo(true); nota.textContent = 'Confirmando'; await F.espera(800); codigo.conferindo(false);
      if (v === '000000') { codigo.errado(); nota.innerHTML = '<span class="fn-erro" role="alert" style="justify-content:center;margin:0">Esse código não confere. Confira o e-mail e digite de novo.</span>'; codigo.limpar(); return; }
      contaFeita();
    });
    setTimeout(() => codigo.focar(), 60);
    let falta = 30; clearInterval(relogio);
    relogio = setInterval(() => { falta--; if (falta <= 0) { clearInterval(relogio); re.disabled = false; re.textContent = 'Reenviar o código'; } else re.textContent = `Reenviar em ${falta} s`; }, 1000);
    re.addEventListener('click', () => { if (re.disabled) return; nota.textContent = 'Mandamos um código novo.'; ligarRelogio(re); });
    $('#qz-trocar').addEventListener('click', () => { st.etapa = 'contato'; clearInterval(relogio); desenhar(); });
  }
  function ligarRelogio(re) { let falta = 30; re.disabled = true; re.textContent = `Reenviar em ${falta} s`; clearInterval(relogio); relogio = setInterval(() => { falta--; if (falta <= 0) { clearInterval(relogio); re.disabled = false; re.textContent = 'Reenviar o código'; } else re.textContent = `Reenviar em ${falta} s`; }, 1000); }
  function contaFeita() { st.conta = true; st.etapa = 'contato'; clearInterval(relogio); avancar(); }

  // os links de fora: ?quiz=1 abre o quiz (origem em ?de=)
  if (q.get('quiz') === '1') abrir(q.get('de') || 'link');
})();
