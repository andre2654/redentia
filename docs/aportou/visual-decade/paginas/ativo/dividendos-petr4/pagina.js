// /dividendos/PETR4: a linha do tempo na noite. Cada provento, pela data com, é uma luz do tamanho do que
// pagou; um arco desce da data com até cada dia de pagamento. A pílula troca 12 meses e 5 anos; o número
// grande é a soma por ação.
(() => {
  const { $, $$ } = AV;
  const HOJE = AV.PETR4_HOJE, DIA = AV.DIA, MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // os proventos do histórico da página, somados por data com (o mesmo corte da tabela do ativo), com os dias de pagamento
  const porCom = new Map();
  for (const r of AV_PETR4.historico) {
    const t = AV.lerData(r.com); if (!Number.isFinite(t)) continue;
    const g = porCom.get(t) || { t, v: 0, tipos: new Set(), pags: new Set(), vem: false };
    const pg = AV.lerData(r.pag);
    g.v += AV.lerReais(r.v); g.tipos.add(r.tipo); if (Number.isFinite(pg)) g.pags.add(pg); g.vem = g.vem || pg > HOJE; porCom.set(t, g);
  }
  // nos últimos 12 meses, o valor por data com é o da tabela do ativo (a soma do site, com o arredondamento dele)
  for (const r of AV_PETR4.ultimos12) { const g = porCom.get(AV.lerData(r.com)); if (g) g.v = AV.lerReais(r.v); }
  const gotas = [...porCom.values()].map((g) => ({ ...g, pags: [...g.pags].sort((a, b) => a - b) })).sort((a, b) => a.t - b.t);
  const janela = (anos) => gotas.filter((q) => q.t > HOJE - anos * 365 * DIA && q.t <= HOJE);
  const P = { '12M': { anos: 1, rotulo: 'por ação em 12 meses' }, '5A': { anos: 5, rotulo: 'por ação em 5 anos' } };
  let atual = '12M';
  const diaMes = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MES[d.getUTCMonth()]}`; };
  const pagos = (q) => {
    const ano = (t) => new Date(t).getUTCFullYear(), mesmoAno = q.pags.every((t) => ano(t) === ano(q.pags[0]));
    const datas = q.pags.map((t) => (mesmoAno ? diaMes(t) : AV.data(t)));
    const lista = datas.length > 1 ? `${datas.slice(0, -1).join(', ')} e ${datas[datas.length - 1]}` : datas[0];
    return `${q.vem ? 'paga' : 'pago'} em ${lista}${mesmoAno ? ` ${ano(q.pags[0])}` : ''}`;
  };
  const regua = AV.reguaProventos($('#av-graf'), {
    hoje: HOJE,
    gotas: () => janela(P[atual].anos),
    janela: () => { const g = janela(P[atual].anos), fim = Math.max(HOJE, ...g.flatMap((q) => q.pags)); return [HOJE - P[atual].anos * 365 * DIA, fim + (atual === '12M' ? 12 : 40) * DIA]; },
    marcasTempo: (fino) => {
      const out = [], ini = new Date(HOJE - P[atual].anos * 365 * DIA);
      if (atual === '12M') { for (let k = 1; k <= 13; k++) { const d = new Date(Date.UTC(ini.getUTCFullYear(), ini.getUTCMonth() + k, 1)); if (fino && k % 2) continue; out.push({ t: +d, txt: d.getUTCMonth() === 0 ? `jan ${String(d.getUTCFullYear()).slice(2)}` : MES[d.getUTCMonth()] }); } }
      else for (let a = ini.getUTCFullYear() + 1; a <= 2026; a++) out.push({ t: Date.UTC(a, 0, 1), txt: String(a) });
      return out;
    },
    rotular: (n) => n <= 8,
    valorCurto: (v) => `R$ ${AV.num(v, 4)}`,
    dica: (q) => ({ b: `R$ ${AV.num(q.v, 4)} por ação`, s: `com ${AV.data(q.t)} · ${pagos(q)}` }),
  });

  function escolher(p) {
    atual = p;
    const g = janela(P[p].anos), soma = g.reduce((a, q) => a + q.v, 0);
    regua.redesenhar();
    AV.numero($('#av-valor'), soma, AV.semRS);
    const spans = $$('#av-linha > span');
    spans[0].textContent = P[p].rotulo;
    spans[1].innerHTML = p === '12M' ? 'dividend yield <b>11,75%</b>' : `<b>${g.length}</b> datas com`;
  }
  $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); escolher(b.dataset.escolha);
  }));
  $('#av-valor').dataset.mostrado = 4.87;
})();
