// /imposto-de-renda/PETR4: a matriz do ano. 2026 dia a dia, uma linha por mês; os sete dias em que PETR4
// pagou acendem do tamanho do que pagaram, e cada linha termina na soma do mês para a quantidade escolhida.
// O número grande é a soma dos proventos pagos em 2026 para essa quantidade (o valor por ação vezes a quantidade).
(() => {
  const { $, $$ } = AV;
  const PAGOS = AV_PETR4.pagos2026.map(([pag, tipo, v]) => ({ t: AV.lerData(pag), tipo: tipo.trim(), v: AV.lerReais(v) }));
  const SOMA = PAGOS.reduce((a, q) => a + q.v, 0);
  const n = (x) => x.toLocaleString('pt-BR');
  const matriz = AV.matrizAno($('#av-graf'), {
    ano: 2026, hoje: AV.PETR4_HOJE, pagos: PAGOS,
    rotulo: (qtd) => `2026 dia a dia. PETR4 pagou em sete dias: ${PAGOS.slice().sort((a, b) => a.t - b.t).map((q) => `${AV.data(q.t)}, ${AV.reais(q.v * qtd)}`).join('; ')}. Para ${n(qtd)} ações.`,
    dica: (t, q, qtd) => (q ? { b: AV.reais(q.v * qtd), s: `pago em ${AV.data(t)} · ${q.tipo} · ${n(qtd)} ações` } : { b: AV.data(t), s: t > AV.PETR4_HOJE ? 'ainda vem' : 'sem pagamento de PETR4' }),
  });
  const linhas = $$('#av-pagos-t tbody tr'), cab = $('#av-pagos-t thead th:last-child'), total = $('#av-pagos-t tfoot td:last-child');
  function aplicar(qtd) {
    AV.numero($('#av-valor'), SOMA * qtd, AV.semRS);
    $('#av-l-qtd').textContent = n(qtd);
    cab.textContent = `Para ${n(qtd)} ações`;
    linhas.forEach((tr) => { const v = AV.lerReais(tr.children[2].textContent); tr.lastElementChild.textContent = AV.reais(v * qtd); });
    total.textContent = AV.reais(SOMA * qtd);
    $$('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.escolha === qtd)));
    matriz.somar(qtd);
  }
  $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => aplicar(+b.dataset.escolha)));
  $('#av-valor').dataset.mostrado = 298.14;
  aplicar(100);
})();
