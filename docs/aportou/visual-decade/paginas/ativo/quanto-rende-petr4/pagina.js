// /quanto-rende/PETR4: a conversa. A pergunta da página é o balão; a Aportou responde com o que o valor
// teria recebido em proventos nos últimos 12 meses, no preço de hoje, e com uma luz por provento.
// "E se fossem…" troca o valor e a conversa responde de novo; o campo do cartão faz o mesmo, em silêncio.
(() => {
  const { $, $$, reduz } = AV;
  const PRECO = 39.84, PROV = AV_PETR4.ultimos12.map((r) => ({ t: AV.lerData(r.com), v: AV.lerReais(r.v), vem: r.vem }));
  const SOMA = PROV.reduce((a, q) => a + q.v, 0), MAIOR = Math.max(...PROV.map((q) => q.v));
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let valor = 1000;
  const curto = (v) => (v % 1 ? AV.reais(v) : `R$ ${v.toLocaleString('pt-BR')}`);
  const gotas = $('#ab-gotas'), resp = $('#ab-resposta'), eu = $('.ab-eu'), balao = $('#ab-pergunta');
  function luzes() {
    gotas.innerHTML = PROV.map((q) => { const d = new Date(q.t); return `<li aria-label="Data com ${AV.data(q.t)}: ${AV.reais(q.v * valor / PRECO)}${q.vem ? ', a receber' : ''}"><i class="${q.vem ? 'ab-vem' : ''}" style="--h: ${(q.v / MAIOR * 100).toFixed(1)}"></i><b>${AV.reais(q.v * valor / PRECO)}</b><span class="ad-mono">${d.getUTCDate()} ${MES[d.getUTCMonth()]}</span></li>`; }).join('');
  }
  const campo = $('#av-campo'), b3 = $('#av-b3'), b3Orig = b3.innerHTML;
  let espera = 0;
  function aplicar(v, origem) {
    valor = Math.max(0, v);
    const qtd = valor / PRECO, prov = qtd * SOMA, pct = SOMA / PRECO, inteiras = Math.floor(qtd);
    const responder = () => {
      AV.numero($('#av-valor'), prov, AV.semRS);
      $('#av-l-pct').textContent = AV.pct(pct); $('#av-l-qtd').textContent = AV.num(qtd, 4);
      luzes();
    };
    $('#av-frase').textContent = `${AV.reais(valor)} em PETR4 teriam recebido, em 12 meses,`;
    // a conversa: o balão troca, a Aportou pensa um instante e responde (só quando a pergunta vem da conversa)
    clearTimeout(espera);
    if (origem === 'conversa' && !reduz) {
      eu.classList.add('ab-trocando'); resp.classList.add('ab-pensando');
      espera = setTimeout(() => { balao.textContent = `Quanto ${curto(valor)} em PETR4 teriam recebido de proventos em 12 meses?`; eu.classList.remove('ab-trocando');
        espera = setTimeout(() => { resp.classList.remove('ab-pensando'); responder(); }, 520); }, 220);
    } else { balao.textContent = `Quanto ${curto(valor)} em PETR4 teriam recebido de proventos em 12 meses?`; resp.classList.remove('ab-pensando'); responder(); }
    const r = $$('[data-res]'); r[0].textContent = `${AV.num(qtd, 4)} ações`; r[1].textContent = AV.reais(prov); r[2].textContent = AV.pct(pct);
    b3.innerHTML = b3Orig.replace(/Cabem [\d.]+ ações \(R\$ [\d.,]+\), e sobram R\$ [\d.,]+\. Essas unidades teriam recebido R\$ [\d.,]+\./,
      `Cabem ${inteiras.toLocaleString('pt-BR')} ações (${AV.reais(inteiras * PRECO)}), e sobram ${AV.reais(valor - inteiras * PRECO)}. Essas unidades teriam recebido ${AV.reais(inteiras * SOMA)}.`);
    if (origem !== 'campo') campo.value = AV.num(valor, 2);
    const marca = (x) => +x.dataset.valor === valor || +x.dataset.escolha === valor;
    $$('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(marca(x))));
    $$('[data-valor]').forEach((x) => x.setAttribute('aria-checked', String(marca(x))));
  }
  $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => { if (+b.dataset.escolha !== valor) aplicar(+b.dataset.escolha, 'conversa'); }));
  $$('[data-valor]').forEach((b) => b.addEventListener('click', () => aplicar(+b.dataset.valor)));
  campo.addEventListener('input', () => aplicar(AV.lerReais(campo.value), 'campo'));
  campo.addEventListener('change', () => { campo.value = AV.num(valor, 2); });
  campo.addEventListener('focus', () => campo.select());
  $('#av-valor').dataset.mostrado = 122.13;
  luzes();
})();
