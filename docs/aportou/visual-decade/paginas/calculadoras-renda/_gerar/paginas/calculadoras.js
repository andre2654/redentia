(() => {
  const { $, $$, reais } = AD
  // ——— as três contas da pílula, com as fórmulas e os números de exemplo de cada calculadora do site ———
  // juros compostos (utils/juros-compostos.ts): R$ 1.000 + R$ 500 por mês, 11% ao ano, 20 anos, aporte no fim do mês
  function juros(inicial, mensal, taxaAno, anos) { const i = Math.pow(1 + taxaAno / 100, 1 / 12) - 1, saldo = [inicial], inv = [inicial]; let s = inicial, v = inicial; for (let k = 1; k <= anos * 12; k++) { s = s * (1 + i) + mensal; v += mensal; saldo.push(s); inv.push(v) } return { saldo, inv } }
  // quanto investir (QuantoInvestirCalc.vue): meta R$ 500 mil em 10 anos, já tendo R$ 50 mil, a 10% a.a. (i = taxa ÷ 12)
  function aporte(goal, years, wealth, rate) { const i = rate / 100 / 12, n = years * 12, pmt = (goal - wealth * Math.pow(1 + i, n)) / ((Math.pow(1 + i, n) - 1) / i), path = []; for (let k = 0; k <= n; k++) { const f = Math.pow(1 + i, k); path.push(wealth * f + pmt * (f - 1) / i) } return { pmt, path } }
  // preço teto (utils/preco-teto.ts): o exemplo de ITUB4 da página, com a média dos quatro métodos
  const tetoItub = (Math.sqrt(22.5 * 3.5 * 18) + 1.8 / .06 + 3.5 * 10 + 18 * 1.5) / 4
  function passeio(cod, n, fim) { let s = [...cod].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const acaso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, normal = () => (acaso() + acaso() + acaso() + acaso() - 2) * 1.2; const w = [1]; for (let i = 1; i <= n; i++) w.push(w[i - 1] * (1 + normal() * .017 + .0006)); return w.map((v) => v / w[n] * fim) }

  const jc = juros(1000, 500, 11, 20), qi = aporte(500000, 10, 50000, 10), pt = passeio('ITUB4', 120, 28)
  const Q = {
    rende: { href: '/calculadora/juros-compostos', conta: `R$ 500 por mês viram <b>${reais(jc.saldo.at(-1))}</b> em 20 anos`, serra: { pts: jc.saldo, fio: jc.inv, zero: true, etqA: reais(jc.saldo.at(-1)), etqB: `Investido ${reais(jc.inv.at(-1))}`, aria: 'Ilustração: R$ 500 por mês a 11% ao ano por 20 anos.' }, ilus: 'Exemplo da calculadora, a 11% ao ano', acende: ['juros-compostos', 'cdb', 'cdi', 'selic'] },
    guardar: { href: '/calculadora/quanto-investir', conta: `Para juntar R$ 500 mil em 10 anos, <b>${reais(qi.pmt)} por mês</b>`, serra: { pts: qi.path, fio: 500000, zero: true, etqA: 'Meta R$ 500 mil em 10 anos', etqAc: 'Meta R$ 500 mil', aria: 'Ilustração: o caminho até R$ 500 mil em 10 anos.' }, ilus: 'Exemplo da calculadora, a 10% ao ano', acende: ['quanto-investir', 'aposentadoria', 'planejamento'] },
    pagar: { href: '/calculadora/preco-teto', conta: `Itaú a R$ 28,00: o preço teto médio é <b>R$ ${tetoItub.toFixed(2).replace('.', ',')}</b>`, serra: { pts: pt, fio: tetoItub, etqA: 'Hoje R$ 28,00', etqB: `Teto R$ ${tetoItub.toFixed(2).replace('.', ',')}`, aria: 'Ilustração: o preço de exemplo e o teto médio.' }, ilus: 'Exemplo da calculadora, não uma recomendação', acende: ['preco-teto', 'dividend-yield', 'acoes'] },
  }
  function escolher(v, entrou) { const q = Q[v]; $('#cx-conta').innerHTML = q.conta; $('#cx-ir').setAttribute('href', q.href); $('#pt-ilus').textContent = q.ilus; const m = $('#cx-matriz'); m.dataset.q = v; $$('.cx-lad').forEach((l) => { l.toggleAttribute('data-aceso', q.acende.includes(l.dataset.curva)); l.toggleAttribute('data-primeiro', l.dataset.curva === q.acende[0]) }); $$('[data-g="q"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))) }
  $$('[data-g="q"]').forEach((b) => b.addEventListener('click', () => escolher(b.dataset.v, true)))

  // a curva de cada calculadora, em miniatura (formas de ilustração, não dados)
  const lin = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n))
  const CURVAS = {
    'juros-compostos': () => [lin(40, (t) => Math.pow(1.11, t * 20) - 1 + t * 2), lin(40, (t) => t * 2)],
    aposentadoria: () => [lin(40, (t) => Math.pow(1.1, t * 25) * (1 + t)), lin(40, () => 14)],
    'quanto-investir': () => [lin(40, (t) => (Math.pow(1.1, t * 10) - 1) / 1.6 + .1), lin(40, () => 1)],
    planejamento: () => [lin(40, (t) => Math.pow(1.09, t * 15) + Math.sin(t * 9) * .08), null],
    acoes: () => [passeio('ACOES', 40, 1), null],
    'preco-teto': () => [passeio('ITUB4', 40, 28), lin(40, () => tetoItub)],
    'imposto-renda': () => [lin(40, (t) => Math.floor(t * 6) * .4 + Math.sin(t * 20) * .1), null],
    'ir-dividendos-jcp': () => [lin(40, (t) => 1 + (t > .5 ? .2 : 0) + Math.sin(t * 14) * .05), null],
    cdb: () => [lin(40, (t) => 1 + t * .27 + (t > .5 ? .02 : 0)), lin(40, (t) => 1 + t * .12)],
    cdi: () => [lin(40, (t) => 1 + t * 1.3 + t * t * .3), lin(40, (t) => 1 + t * 1.2)],
    selic: () => [lin(40, (t) => 1 + t * 1.3 + t * t * .28), lin(40, (t) => 1 + t * 1.25)],
    'dividend-yield': () => [passeio('DY', 40, 1), null],
  }
  for (const a of $$('.cx-lista a, .cx-lad')) { const c = CURVAS[a.dataset.curva]; if (!c) continue; const [v, f] = c(); a.classList.contains('cx-lad') ? a.appendChild(AD.serrinha(v, f)) : a.insertBefore(AD.serrinha(v, f), a.querySelector('.ad-seta')) }

  AD.iniciar(); escolher('rende', true)
})();
