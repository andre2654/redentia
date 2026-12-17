// /quanto-rende/tesouro/tesouro-prefixado-2029: a noite em faixas. As barras grossas da bandeira são a
// própria conta: cada barra é um dia entre hoje e o vencimento, da altura do valor bruto pela taxa de hoje;
// a ponta quente de cada barra é o IR daquele dia, e ela encolhe em degraus quando a alíquota cai.
// A última barra, branca, é o vencimento.
(() => {
  const { $, $$ } = AV;
  const TAXA = 0.1386, DIAS = 752, VENC = Date.UTC(2029, 0, 1), HOJE = VENC - DIAS * AV.DIA;
  const aliq = (d) => (d <= 180 ? .225 : d <= 360 ? .2 : d <= 720 ? .175 : .15);
  const pctIR = (d) => `${AV.num(aliq(d) * 100, aliq(d) * 100 % 1 ? 1 : 0)}%`;
  let valor = 1000;
  const conta = (v, d) => v * Math.pow(1 + TAXA, d / 365);
  const fim = () => { const b = conta(valor, DIAS), g = b - valor, ir = g * aliq(DIAS); return { b, g, ir, l: b - ir }; };
  const q = $('.ab-td .ab-q');
  // o eixo: hoje, a virada de cada ano e o vencimento, cada um no lugar da sua barra
  const eixo = $('#ab-eixo');
  eixo.innerHTML = [[0, 'hoje'], [Math.round((Date.UTC(2028, 0, 1) - HOJE) / AV.DIA), '2028'], [DIAS, '01/01/2029']].map(([d, x]) => `<span data-d="${d}">${x}</span>`).join('');
  const faixas = AV.faixasConta(q, {
    DIAS, aliq, conta, valor: () => valor, fim,
    trechos: () => [{ ate: 180, rot: '22,5%' }, { ate: 360, rot: '20%' }, { ate: 720, rot: '17,5%' }, { ate: DIAS, rot: '15%' }],
    dica: (d) => { const t = HOJE + d * AV.DIA, b = conta(valor, d), ir = (b - valor) * aliq(d); return { b: `${AV.reais(b)} brutos`, s: `${AV.data(t)} · ${d} dias · IR ${pctIR(d)} · líquido ${AV.reais(b - ir)}` }; },
  });
  const campo = $('#av-campo');
  function aplicar(v, origem) {
    valor = Math.max(0, v); const f = fim();
    AV.numero($('#av-valor'), f.l, AV.semRS);
    $('#av-l-bruto').textContent = AV.reais(f.b);
    $('#av-frase').textContent = `${AV.reais(valor)} no Tesouro Prefixado 2029. Líquido de IR:`;
    const r = $$('[data-res]'); r[1].textContent = AV.reais(f.b); r[2].textContent = AV.reais(f.g); r[3].textContent = AV.reais(f.ir); r[4].textContent = AV.reais(f.l);
    if (origem !== 'campo') campo.value = AV.num(valor, 2);
    const marca = (x) => +(x.dataset.valor || x.dataset.escolha) === valor;
    $$('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(marca(x))));
    $$('[data-valor]').forEach((x) => x.setAttribute('aria-checked', String(marca(x))));
    faixas.redesenhar(origem === 'topo');
  }
  $$('[data-escolha]').forEach((b) => b.addEventListener('click', () => aplicar(+b.dataset.escolha, 'topo')));
  $$('[data-valor]').forEach((b) => b.addEventListener('click', () => aplicar(+b.dataset.valor)));
  campo.addEventListener('input', () => aplicar(AV.lerReais(campo.value), 'campo'));
  campo.addEventListener('change', () => { campo.value = AV.num(valor, 2); });
  campo.addEventListener('focus', () => campo.select());
  $('#av-valor').dataset.mostrado = 1260.60;
})();
