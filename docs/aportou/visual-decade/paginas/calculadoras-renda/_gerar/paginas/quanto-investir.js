(() => {
  const { $, $$, nf, reais, ler } = AD

  // ——— a abertura: o copo da meta. Embaixo o bolso, em cima os juros, um risco por ano; o fio de luz é a meta ———
  AD.abertura((cfg) => {
    const topo = Math.max(cfg.meta, cfg.final) * 1.06, pc = (v) => `${Math.max(0, v) / topo * 100}%`, ate = cfg.estado === 'ok' ? cfg.meta : cfg.final
    const bolso = Math.min(cfg.bolso, ate), juros = Math.max(0, ate - bolso)
    $('#qi-b').style.height = pc(bolso); $('#qi-j').style.bottom = pc(bolso); $('#qi-j').style.height = pc(juros)
    $('#qi-fio').style.bottom = pc(cfg.meta); $('#qi-fio-t').textContent = `Meta ${AD.curto(cfg.meta)}`
    const anos = cfg.porAno.slice(1, -1)
    $('#qi-anos').innerHTML = anos.map((v) => `<i style="bottom:${pc(v)}"></i>`).join('')
    const meio = (a, b) => `${100 - (a + b) / 2 / topo * 100}%`
    const rj = $('#qi-rot-j'), rb = $('#qi-rot-b')
    rj.style.top = meio(bolso, ate); rb.style.top = meio(0, bolso)
    rj.querySelector('b').textContent = AD.curto(juros); rj.querySelector('span').textContent = cfg.estado === 'ok' ? 'os juros fazem' : 'de juros'
    rb.querySelector('b').textContent = AD.curto(bolso); rb.querySelector('span').textContent = cfg.estado === 'ok' ? 'do seu bolso' : 'o que você já tem'
    // rótulos encostados se afastam
    // em pixels: os dois rótulos não se encostam nem encostam no rótulo da meta
    const H = $('#qi-copo').offsetHeight, y = (v) => H * (1 - v / topo), yF = y(cfg.meta)
    let yj = y((bolso + ate) / 2), yb = y(bolso / 2)
    if (Math.abs(yj - yF) < 44) yj = yF + (yj >= yF ? 44 : -44)
    if (yb - yj < 52) { const m = (yb + yj) / 2; yj = m - 26; yb = m + 26 }
    rj.style.top = `${yj}px`; rb.style.top = `${yb}px`
    $('#qi-meta').setAttribute('aria-label', cfg.aria)
  })
  // ——— a conta: QuantoInvestirCalc.vue do site (porte do MonthlyInvestment.vue antigo), i = taxa anual ÷ 12 ———
  const e = { goal: 500000, years: 10, wealth: 50000, rate: 10 }
  // os links de sempre: ?goal=&years=&wealth=&rate=
  const q = new URLSearchParams(location.search), num = (k) => { const v = q.get(k); if (v == null || v.trim() === '') return undefined; const n = Number(v.replace(',', '.')); return Number.isFinite(n) ? n : undefined }
  if (num('goal') !== undefined) e.goal = num('goal'); if (num('years') !== undefined) e.years = Math.max(1, Math.min(50, Math.round(num('years')))); if (num('wealth') !== undefined) e.wealth = num('wealth'); if (num('rate') !== undefined) e.rate = num('rate')

  function pmtFor(goalV, yearsV, wealthV, rateV) { const months = yearsV * 12, monthlyRate = rateV / 100 / 12, futureValueCurrent = wealthV * Math.pow(1 + monthlyRate, months), remaining = goalV - futureValueCurrent; return remaining / ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) }
  function simulateWithContribution(pmt) { const months = e.years * 12, monthlyRate = e.rate / 100 / 12; return e.wealth * Math.pow(1 + monthlyRate, months) + pmt * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) }
  const invalid = () => !e.goal || !e.years || e.goal <= e.wealth
  function res() {
    const monthlyContribution = pmtFor(e.goal, e.years, e.wealth, e.rate), months = e.years * 12, totalInvested = e.wealth + monthlyContribution * months, totalInterest = e.goal - totalInvested
    const monthlyRate = e.rate / 100 / 12, series = [], investedSeries = []
    for (let k = 0; k <= e.years; k++) { const m = k * 12, f = Math.pow(1 + monthlyRate, m); series.push(e.wealth * f + monthlyContribution * ((f - 1) / monthlyRate)); investedSeries.push(e.wealth + monthlyContribution * m) }
    return { monthlyContribution, totalInvested, totalInterest, contributionPercent: (totalInvested / e.goal) * 100, interestPercent: (totalInterest / e.goal) * 100, scenarios: { increase20: simulateWithContribution(monthlyContribution * 1.2), reduce20: simulateWithContribution(monthlyContribution * 0.8), extend2Years: pmtFor(e.goal, e.years + 2, e.wealth, e.rate) }, series, investedSeries }
  }
  const anos = (n) => `${n} ${n === 1 ? 'ano' : 'anos'}`, pct = (v) => `${String(v).replace('.', ',')}%`

  function render(entrou) {
    const inv = invalid(), r = res(), semAporte = !inv && r.monthlyContribution <= 0
    const soOQueTem = e.wealth * Math.pow(1 + e.rate / 100 / 12, e.years * 12)
    const ese = $('#ese'); ese.hidden = inv || semAporte
    if (inv) {
      AD.girar($('#pt-valor'), e.wealth, (v) => nf(Math.round(v))); $('#pt-suf').hidden = true
      $('#pt-l1').textContent = 'Hoje você já tem isso'; $('#pt-l2').innerHTML = '<b>Já passa da meta</b>'
      $('#c-explica').textContent = `Os ${reais(e.wealth)} de hoje já cobrem os ${reais(e.goal)}. Aumente a meta para ver quanto guardar por mês.`
    } else if (semAporte) {
      AD.girar($('#pt-valor'), soOQueTem, (v) => nf(Math.round(v))); $('#pt-suf').hidden = true
      $('#pt-l1').textContent = `Daqui a ${anos(e.years)}, só o que você já tem vira isso`; $('#pt-l2').innerHTML = '<b>Chega lá sem guardar nada por mês</b>'
      $('#c-explica').textContent = `Os ${reais(e.wealth)} de hoje, rendendo ${pct(e.rate)} a.a., passam dos ${reais(e.goal)} da meta.`
    } else {
      AD.girar($('#pt-valor'), r.monthlyContribution, (v) => nf(Math.round(v))); $('#pt-suf').hidden = false
      $('#pt-l1').textContent = `Para juntar ${reais(e.goal)} em ${anos(e.years)}`; $('#pt-l2').innerHTML = `<b>${r.interestPercent.toFixed(0)}%</b> da meta vem dos juros`
      const deHoje = e.wealth > 0 ? `os ${reais(e.wealth)} de hoje e ${reais(r.monthlyContribution)} por mês` : `${reais(r.monthlyContribution)} por mês`
      $('#c-explica').textContent = `Em ${anos(e.years)}, você põe ${reais(r.totalInvested)} do seu bolso: ${deHoje}. Os juros compostos fazem os outros ${reais(r.totalInterest)}.`
    }
    const pmt = Math.max(0, r.monthlyContribution)
    $('#c-pmt').textContent = inv || semAporte ? 'R$ 0' : reais(pmt)
    $('#c-bolso').textContent = inv || semAporte ? reais(e.wealth) : reais(r.totalInvested)
    $('#c-juros').textContent = inv || semAporte ? reais(Math.max(0, soOQueTem - e.wealth)) : reais(r.totalInterest)
    $('#c-meta').textContent = reais(e.goal); $('#c-meta-d').textContent = `em ${anos(e.years)}, a ${pct(e.rate)} a.a.`
    const bolso = inv || semAporte ? 1 : Math.min(1, Math.max(0, r.contributionPercent / 100))
    $('#r-bolso').style.width = `${bolso * 100}%`; $('#r-juros').style.width = `${(1 - bolso) * 100}%`
    $('#r-bolso-t').textContent = `Do seu bolso, ${Math.round(bolso * 100)}%`; $('#r-juros-t').textContent = `Juros, ${Math.round((1 - bolso) * 100)}%`
    $('#e1').textContent = reais(r.scenarios.increase20); $('#e2').textContent = reais(r.scenarios.reduce20); $('#e3').textContent = reais(Math.max(0, r.scenarios.extend2Years))
    $('#e1-t').textContent = `Guardar ${reais(pmt * 1.2)} por mês`; $('#e2-t').textContent = `Guardar ${reais(pmt * .8)} por mês`; $('#e3-t').textContent = `Ter ${anos(e.years + 2)}`
    // a fórmula viva
    const i = e.rate / 100 / 12, n = e.years * 12
    $('#v-vf').textContent = reais(e.goal); $('#v-vp').textContent = reais(e.wealth); $('#v-i').textContent = `${nf(i * 100, 4, 4)}%`; $('#v-n').textContent = nf(n); $('#v-a').textContent = reais(soOQueTem); $('#v-m').textContent = reais(pmt)
    // a serra: o patrimônio ano a ano até a meta; o fio de luz é a meta
    const curva = inv || semAporte ? Array.from({ length: e.years + 1 }, (_, k) => e.wealth * Math.pow(1 + i, k * 12)) : r.series
    const passos = []; for (let k = 0; k < curva.length - 1; k++) for (let s = 0; s < 6; s++) { const m = (k + s / 6) * 12, f = Math.pow(1 + i, m); passos.push(inv || semAporte ? e.wealth * f : e.wealth * f + pmt * ((f - 1) / i)) } passos.push(curva[curva.length - 1])
    AD.desenharSerra({ meta: e.goal, final: curva[curva.length - 1], bolso: inv || semAporte ? e.wealth : r.totalInvested, anosN: e.years, porAno: curva, estado: inv ? 'passou' : semAporte ? 'sem' : 'ok', pts: passos, fio: e.goal, zero: true, etqA: inv || semAporte ? `Em ${anos(e.years)} ${AD.curto(curva[curva.length - 1])}` : `Meta ${AD.curto(e.goal)} em ${anos(e.years)}`, etqAc: inv || semAporte ? AD.curto(curva[curva.length - 1]) : `Meta ${AD.curto(e.goal)}`, etqB: inv || semAporte ? `Meta ${AD.curto(e.goal)}` : '', aria: inv ? `Você já passou da meta de ${reais(e.goal)}.` : `Guardando ${reais(pmt)} por mês, o patrimônio chega a ${reais(e.goal)} em ${anos(e.years)}.` }, entrou)
    $$('[data-g="meta"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.goal)))
    $$('[data-g="anos"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.years)))
  }

  const F = { goal: $('#f-goal'), years: $('#f-years'), wealth: $('#f-wealth'), rate: $('#f-rate') }
  const escrever = () => { F.goal.value = nf(e.goal, 0, 2); F.years.value = String(e.years); F.wealth.value = nf(e.wealth, 0, 2); F.rate.value = nf(e.rate, 0, 2) }
  $$('[data-g]').forEach((b) => b.addEventListener('click', () => { e[b.dataset.g === 'meta' ? 'goal' : 'years'] = +b.dataset.v; escrever(); render(true) }))
  for (const k in F) {
    F[k].addEventListener('input', () => { let v = ler(F[k].value, k === 'goal' || k === 'wealth'); let ok = Number.isFinite(v) && v >= 0
      if (ok && k === 'years') { v = Math.round(v); ok = v >= 1 && v <= 50 } if (ok && k === 'rate') ok = v > 0
      F[k].setAttribute('aria-invalid', String(!ok)); if (!ok) return; e[k] = v; render(k === 'years') })
    F[k].addEventListener('change', escrever); F[k].addEventListener('focus', () => F[k].select())
  }
  $('#c-link').addEventListener('click', async () => {
    const url = `${location.origin}/calculadora/quanto-investir?${new URLSearchParams({ goal: e.goal, years: e.years, wealth: e.wealth, rate: e.rate })}`, b = $('#c-link')
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copiado' } catch { b.textContent = 'Não deu para copiar' }
    setTimeout(() => { b.textContent = 'Copiar o link desta conta' }, 2200)
  })

  // a serrinha de cada meta popular: o caminho daquela meta, com o fio dela (os cenários sem número no link usam o que o título diz)
  const CEN = { 'juntar-1-milhao': { goal: 1000000, years: 20 }, 'juntar-100-mil': { goal: 100000, years: 5 }, 'entrada-imovel': { goal: 80000, years: 4 }, 'aposentadoria-2-milhoes': { goal: 2000000, years: 25 } }
  const lista = $('#cap-metas .ad-fios')
  if (lista) {
    lista.classList.add('ad-fios--serra')
    for (const a of $$('li a', lista)) {
      const u = new URL(a.getAttribute('href'), location.origin), p = CEN[u.pathname.split('/').pop()] || Object.fromEntries(u.searchParams)
      const goal = +p.goal || 500000, years = +p.years || 10, rate = +p.rate || 10, w = +p.wealth || 0, i = rate / 100 / 12, pm = pmtFor(goal, years, w, rate)
      const vals = Array.from({ length: 41 }, (_, k) => { const f = Math.pow(1 + i, k / 40 * years * 12); return w * f + pm * (f - 1) / i })
      a.insertBefore(AD.serrinha(vals, vals.map(() => goal)), a.querySelector('.ad-seta'))
    }
  }

  AD.iniciar(); escrever(); render(true)
})();
