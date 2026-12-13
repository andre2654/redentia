(() => {
  const { $, $$, nf, reais, ler, curto } = AD

  // ——— a abertura: a conversa. A pergunta é a mensagem da pessoa; a resposta traz o número ———
  let pensando = 0, primeira = true
  AD.abertura((cfg, entrou) => {
    $('#ap-idade').textContent = e.age; $('#ap-guardo').textContent = reais(e.monthly)
    $('#ap-veredito').textContent = cfg.ap.viable ? `Sobram ${reais(cfg.ap.sobra)} além do que precisa` : `Faltam ${reais(-cfg.ap.sobra)} para chegar lá`
    $('#ap-pe').textContent = `É uma conta, com ${nf(e.rate, 0, 2)}% ao ano e inflação de ${nf(e.inflation, 0, 2)}%, não uma recomendação`
    if (entrou && !primeira && !AD.reduz) { const ela = $('#ap-ela'); clearTimeout(pensando); ela.setAttribute('data-pensa', ''); pensando = setTimeout(() => ela.removeAttribute('data-pensa'), 650) }
    primeira = false
  })
  // ——— a conta: CalcRetirementSection.vue do site (porte do Retirement.vue antigo) e utils/aposentadoria.ts ———
  function patrimonioParaRenda(rendaMensal, taxaAnualPct) { if (!(taxaAnualPct > 0)) return Infinity; return (rendaMensal * 12) / (taxaAnualPct / 100) }
  const e = { age: 35, retire: 60, life: 85, income: 5000, wealth: 50000, monthly: 2000, rate: 10, withdrawal: 6, inflation: 4, inss: 0 }
  // os links de sempre: ?age=&retire=&income=&monthly=… (os mesmos nomes da conta)
  const q = new URLSearchParams(location.search)
  for (const k in e) { const v = q.get(k); if (v != null && v.trim() !== '' && Number.isFinite(Number(v))) e[k] = Number(v) }

  function calculateScenario(years, contribution) { const monthlyReturn = e.rate / 100 / 12, months = years * 12, pmt = contribution || e.monthly; let w = e.wealth; for (let m = 0; m < months; m++) w = w * (1 + monthlyReturn) + pmt; return w }
  function results() {
    if (e.retire <= e.age) return null
    const yearsToRetirement = e.retire - e.age, monthsToRetirement = yearsToRetirement * 12, monthlyReturn = e.rate / 100 / 12, monthlyInflation = e.inflation / 100 / 12
    let wealth = e.wealth, totalInvested = e.wealth; const series = [wealth], mensal = [wealth]
    for (let month = 0; month < monthsToRetirement; month++) { wealth = wealth * (1 + monthlyReturn) + e.monthly; totalInvested += e.monthly; mensal.push(wealth); if ((month + 1) % 12 === 0) series.push(wealth) }
    const adjustedIncome = e.income * Math.pow(1 + monthlyInflation, monthsToRetirement), netIncome = adjustedIncome - e.inss
    const requiredWealth = patrimonioParaRenda(netIncome, e.withdrawal), viable = wealth >= requiredWealth, gap = requiredWealth - wealth, gapPercent = (gap / requiredWealth) * 100
    const fmt = (v) => reais(v)
    const message = viable ? `Seu patrimônio projetado supera o necessário em ${fmt(wealth - requiredWealth)}` : gapPercent <= 20 ? `Falta ${fmt(gap)} (${gapPercent.toFixed(1)}%). Pequenos ajustes podem viabilizar.` : `Gap significativo de ${fmt(gap)} (${gapPercent.toFixed(1)}%). Considere aumentar aportes ou estender prazo.`
    const monthlyWithdrawal = adjustedIncome - e.inss
    const fruitionMonths = wealth > 0 && monthlyWithdrawal > 0 ? Math.floor(Math.log(1 - (wealth * (e.withdrawal / 100 / 12)) / -monthlyWithdrawal) / Math.log(1 + e.withdrawal / 100 / 12)) : 0
    const wealthDuration = Math.min(Math.floor(fruitionMonths / 12), e.life - e.retire)
    return { viable, message, yearsToRetirement, projectedWealth: wealth, requiredWealth, totalInvested, adjustedIncome, wealthDuration, series, mensal,
      scenarios: { work3More: calculateScenario(e.retire + 3 - e.age, e.monthly), increase20Percent: calculateScenario(yearsToRetirement, e.monthly * 1.2), reduce20Percent: patrimonioParaRenda(e.income * 0.8, e.withdrawal) } }
  }

  function render(entrou) {
    const r = results()
    $$('[data-g="renda"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.income)))
    $$('[data-g="idade"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.retire)))
    // a peça viva do capítulo "viver de renda"
    $('#v-r').textContent = reais(e.income); $('#v-a').textContent = reais(e.income * 12); $('#v-6').textContent = reais(patrimonioParaRenda(e.income, 6)); $('#v-4').textContent = reais(patrimonioParaRenda(e.income, 4))
    if (!r) { $('#pt-valor').textContent = '—'; $('#c-explica').textContent = 'A idade de parar precisa ser maior que a idade de hoje.'; $('#ese').hidden = true; return }
    $('#ese').hidden = false
    const sobra = r.projectedWealth - r.requiredWealth
    AD.girar($('#pt-valor'), r.requiredWealth, (v) => nf(Math.round(v)))
    $('#pt-l1').textContent = `Para tirar ${reais(r.adjustedIncome)} por mês aos ${e.retire}`
    $('#pt-l2').innerHTML = `Guardando ${reais(e.monthly)}, você terá <b>${reais(r.projectedWealth)}</b>`
    $('#c-prec').textContent = reais(r.requiredWealth); $('#c-terah').textContent = `Aos ${e.retire} anos, você terá`; $('#c-tera').textContent = reais(r.projectedWealth)
    $('#c-sobrat').textContent = r.viable ? 'Acima do que precisa' : 'Falta'; $('#c-sobra').textContent = reais(Math.abs(sobra)); $('#c-inv').textContent = reais(r.totalInvested)
    const hoje = reais(e.income)
    const explica = e.inss > 0 ? `Para completar os ${reais(r.adjustedIncome)} por mês (os ${hoje} de hoje, corrigidos pela inflação) com o INSS de ${reais(e.inss)}, você precisa de ${reais(r.requiredWealth)}.` : `Para tirar ${reais(r.adjustedIncome)} por mês (os ${hoje} de hoje, corrigidos pela inflação), você precisa de ${reais(r.requiredWealth)}.`
    $('#c-explica').textContent = `${explica} ${r.message}. ${r.wealthDuration > 0 ? `Sacando a renda corrigida, o patrimônio dura ${r.wealthDuration} ${r.wealthDuration === 1 ? 'ano' : 'anos'} dentro da sua vida até os ${e.life}.` : ''}`.replace('..', '.')
    $('#e1-t').textContent = `Parar aos ${e.retire + 3}`; $('#e1').textContent = curto(r.scenarios.work3More)
    $('#e2-t').textContent = `Guardar ${reais(e.monthly * 1.2)} por mês`; $('#e2').textContent = curto(r.scenarios.increase20Percent)
    $('#e3-t').textContent = `Viver com ${reais(e.income * .8)} por mês`; $('#e3').textContent = curto(r.scenarios.reduce20Percent)
    $('#e4').textContent = reais(r.projectedWealth * .04 / 12)
    // a serra: o patrimônio mês a mês até parar; o fio de luz é o que precisa ter
    const passo = Math.max(1, Math.round(r.mensal.length / 300)), pts = r.mensal.filter((_, k) => k % passo === 0 || k === r.mensal.length - 1)
    AD.desenharSerra({ ap: { sobra, viable: r.viable }, pts, fio: r.requiredWealth, zero: true, etqAc: curto(r.projectedWealth), etqA: `Aos ${e.retire} ${curto(r.projectedWealth)}`, etqB: `Precisa ${curto(r.requiredWealth)}`, aria: `Aos ${e.retire}, ${reais(r.projectedWealth)}; o necessário é ${reais(r.requiredWealth)}.` }, entrou)
  }

  const F = { age: $('#f-age'), retire: $('#f-retire'), income: $('#f-income'), monthly: $('#f-monthly'), wealth: $('#f-wealth'), rate: $('#f-rate'), withdrawal: $('#f-withdrawal'), inflation: $('#f-inflation'), inss: $('#f-inss'), life: $('#f-life') }
  const INTEIRO = ['age', 'retire', 'life'], MILHAR = ['income', 'monthly', 'wealth', 'inss']
  const escrever = () => { for (const k in F) F[k].value = INTEIRO.includes(k) ? String(e[k]) : nf(e[k], 0, 2) }
  $$('[data-g]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.g === 'renda') e.income = +b.dataset.v; else e.retire = +b.dataset.v; escrever(); render(true) }))
  for (const k in F) {
    F[k].addEventListener('input', () => { let v = ler(F[k].value, MILHAR.includes(k)); let ok = Number.isFinite(v) && v >= 0; if (ok && INTEIRO.includes(k)) { v = Math.round(v); ok = v >= 1 && v <= 110 } if (ok && k === 'withdrawal') ok = v > 0
      F[k].setAttribute('aria-invalid', String(!ok)); if (!ok) return; e[k] = v; render(k === 'age' || k === 'retire') })
    F[k].addEventListener('change', escrever); F[k].addEventListener('focus', () => F[k].select())
  }
  $('#c-link').addEventListener('click', async () => {
    const url = `${location.origin}/calculadora/aposentadoria?${new URLSearchParams(e)}`, b = $('#c-link')
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copiado' } catch { b.textContent = 'Não deu para copiar' }
    setTimeout(() => { b.textContent = 'Copiar o link desta conta' }, 2200)
  })

  // a serrinha de cada cenário popular: a acumulação daquela conta, com o fio do que ela precisa
  const lista = $('#cap-cenarios .ad-fios')
  if (lista) {
    lista.classList.add('ad-fios--serra')
    for (const a of $$('li a', lista)) {
      const u = new URL(a.getAttribute('href'), location.origin), p = Object.fromEntries(u.searchParams), slug = u.pathname.split('/').pop()
      const m = /(\d+)/.exec(slug), base = { ...e, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, +v])) }
      if (!Object.keys(p).length && m) { const n = +m[1]; if (n >= 40 && n <= 70) base.retire = n; else if (n >= 1000) base.income = n }
      const months = Math.max(12, (base.retire - base.age) * 12), i = base.rate / 100 / 12, vals = []; let w = base.wealth
      for (let k = 0; k <= months; k++) { if (k % Math.max(1, Math.round(months / 50)) === 0) vals.push(w); w = w * (1 + i) + base.monthly }
      const prec = patrimonioParaRenda(base.income * Math.pow(1 + base.inflation / 100 / 12, months) - base.inss, base.withdrawal)
      a.insertBefore(AD.serrinha(vals, vals.map(() => prec)), a.querySelector('.ad-seta'))
    }
  }

  AD.iniciar(); escrever(); render(true)
})();
