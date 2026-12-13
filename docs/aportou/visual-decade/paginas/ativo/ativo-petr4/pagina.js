// /asset/PETR4: o preço é a serra no horizonte; a pílula troca o período; o mouse vira um fio de luz.
(() => {
  const { $, $$ } = AV;
  const ROT = { '1M': 'em 1 mês', '6M': 'em 6 meses', '12M': 'em 12 meses', '5A': 'em 5 anos' };
  let periodo = '12M';
  // papel e número: o preço em tinta e a linha do preço ao lado (a linha é uma ilustração presa às âncoras do site)
  const linha = AV.linhaPreco($('#av-graf'), {
    pontos: AV.seriePETR4(periodo),
    hoje: () => ({ txt: 'HOJE R$ 39,84' }),
    marcas: [{ v: 59.79, txt: 'Máxima de 52 semanas · R$ 59,79' }, { v: 29.53, txt: 'Mínima de 52 semanas · R$ 29,53', baixo: true }],
    dataFmt: (t) => (periodo === '1M' ? AV.data(t).replace(/ \d{4}$/, '') : AV.mes(t)),
    pontoFmt: (t, v) => ({ b: AV.reais(v), s: AV.data(t) }),
  });
  $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => {
    periodo = b.dataset.escolha;
    $$('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    linha.op.pontos = AV.seriePETR4(periodo); linha.redesenhar(true);
    $('#av-h2-serra').textContent = `PETR4 ${ROT[periodo]}`;
  }));

  // os proventos dos últimos 12 meses, pela data com, em gotinhas no cartão (a mesma luz das gotas da página de dividendos)
  const lista = $('#av-gotinhas');
  if (lista && window.AV_PETR4) {
    // a tabela "Os últimos 12 meses" da própria página
    const itens = AV_PETR4.ultimos12.map((r) => [AV.lerData(r.com), AV.lerReais(r.v)]), maior = Math.max(...itens.map((x) => x[1]));
    lista.innerHTML = itens.map(([t, v]) => `<li style="--h: ${(v / maior * 100).toFixed(1)}" aria-label="Data com ${AV.data(t)}: ${AV.reais(v)} por ação"><i></i><span class="ad-mono">${AV.data(t).replace(/ \d{4}$/, '')}</span><b>${AV.num(v, 4)}</b></li>`).join('');
  }
})();
