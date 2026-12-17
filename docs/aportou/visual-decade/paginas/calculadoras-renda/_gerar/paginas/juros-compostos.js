(() => {
  const { $, $$, nf, reais, centavos, pct, curto, ler } = AD;

  // ——— a abertura: a noite em faixas. Uma faixa por ano (por mês, até 24 meses): embaixo o bolso, em cima os juros ———
  AD.abertura((cfg, entrou) => {
    const n = cfg.pts.length - 1, porMes = n <= 24, idx = []
    if (porMes) for (let k = 1; k <= n; k++) idx.push(k); else { for (let k = 12; k <= n; k += 12) idx.push(k); if (idx[idx.length - 1] !== n) idx.push(n) }
    const caixa = $('#jc-barras'), max = Math.max(...idx.map((k) => cfg.pts[k]), 1)
    if (caixa.children.length !== idx.length) caixa.innerHTML = idx.map((_, j) => `<div class="jc-barra" style="--k:${j}"><i class="jc-j"></i><i class="jc-b"></i></div>`).join('')
    const barras = [...caixa.children]
    idx.forEach((k, j) => { const saldo = cfg.pts[k], bolso = Math.min(saldo, cfg.fio[k]), b = barras[j]
      b.children[0].style.height = `${Math.max(0, saldo - bolso) / max * 100}%`; b.children[1].style.height = `${bolso / max * 100}%`
      b.dataset.t = porMes ? `${k}º mês` : (k % 12 === 0 ? `${k / 12}º ano` : `${k} meses`); b.dataset.s = AD.reais(saldo); b.dataset.j = AD.reais(saldo - bolso) })
    if (entrou && !AD.reduz) { caixa.classList.remove('jc-entra'); void caixa.offsetWidth; caixa.classList.add('jc-entra') }
    const ult = idx[idx.length - 1], meio = idx[Math.floor((idx.length - 1) / 2)], rot = (k) => porMes ? `${k}º mês` : (k % 12 === 0 ? `${k / 12}º ano` : `${k} meses`)
    $('#jc-eixo').innerHTML = `<span>${rot(idx[0])}</span><span>${rot(meio)}</span><span>${rot(ult)}</span>`
    $('#jc-cada').textContent = porMes ? 'Cada faixa é um mês' : 'Cada faixa é um ano'
    $('#jc-faixas').setAttribute('aria-label', cfg.aria)
  })
  // o mouse numa faixa: o ano, o saldo e os juros daquele ponto
  { const dica = $('#jc-dica'), fig = $('#jc-faixas')
    fig.addEventListener('pointerover', (ev) => { const b = ev.target.closest('.jc-barra'); if (!b) return; const r = b.getBoundingClientRect(), f = fig.getBoundingClientRect()
      dica.innerHTML = `${b.dataset.t} · <b>${b.dataset.s}</b> · ${b.dataset.j} de juros`; const top = b.children[0].getBoundingClientRect().top
      dica.style.left = `${Math.min(f.width - dica.offsetWidth / 2, Math.max(dica.offsetWidth / 2, r.left + r.width / 2 - f.left))}px`; dica.style.top = `${top - f.top}px`; dica.style.opacity = 1 })
    fig.addEventListener('pointerleave', () => { dica.style.opacity = 0 }) }

  // ——— a conta: app/utils/juros-compostos.ts do site, só sem os tipos ———
  function mensalDeAnual(pctAno) { return Math.pow(1 + pctAno / 100, 1 / 12) - 1 }
  function anualDeMensal(pctMes) { return Math.pow(1 + pctMes / 100, 12) - 1 }
  function mesesDoPrazo(prazo, unidade = 'anos') { const n = unidade === 'meses' ? prazo : prazo * 12; return Math.max(0, Math.round(n)) }
  function simularJuros(e) {
    const unidadeTaxa = e.unidadeTaxa ?? 'ano'
    const i = unidadeTaxa === 'mes' ? e.taxa / 100 : mensalDeAnual(e.taxa)
    const taxaAnual = Math.pow(1 + i, 12) - 1
    const n = mesesDoPrazo(e.prazo, e.unidadePrazo ?? 'anos')
    const infl = Math.max(0, e.inflacao ?? 0) / 100
    const inflMes = Math.pow(1 + infl, 1 / 12) - 1
    const porMes = [], porAno = []
    let saldo = e.inicial, investido = e.inicial, aporteAno = 0, jurosAno = 0
    for (let k = 1; k <= n; k++) {
      const jurosMes = saldo * i
      const aporte = e.corrigirAporte ? e.mensal * Math.pow(1 + infl, Math.floor((k - 1) / 12)) : e.mensal
      saldo += jurosMes + aporte; investido += aporte; aporteAno += aporte; jurosAno += jurosMes
      const linha = { mes: k, aportePeriodo: aporte, jurosPeriodo: jurosMes, investido, juros: saldo - investido, saldo, saldoHoje: saldo / Math.pow(1 + inflMes, k) }
      porMes.push(linha)
      if (k % 12 === 0 || k === n) { porAno.push({ ...linha, aportePeriodo: aporteAno, jurosPeriodo: jurosAno }); aporteAno = 0; jurosAno = 0 }
    }
    return { meses: n, taxaMensal: i, taxaAnual, total: saldo, investido, juros: saldo - investido, totalHoje: saldo / Math.pow(1 + inflMes, n), porMes, porAno }
  }
  const jcPct = (fr, casas = 2) => (fr * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + '%'
  // useJurosCompostos: o padrão e os limites
  const PADRAO = { inicial: 1000, mensal: 500, taxa: 11, unidadeTaxa: 'ano', prazo: 20, unidadePrazo: 'anos', inflacao: 3, corrigirAporte: false }
  const PRAZO_MAX_ANOS = 40, PRAZO_MAX_MESES = 480
  const arred = (v, c) => Number(v.toFixed(c))

  const e = { ...PADRAO }
  // os links de sempre: ?initial=&monthly=&rate=&years= (e months, rateMonthly, inflation, correct)
  const q = new URLSearchParams(location.search), num = (k) => { const v = q.get(k); if (v == null || v.trim() === '') return undefined; const n = Number(v.replace(',', '.')); return Number.isFinite(n) ? n : undefined }
  if (num('initial') !== undefined) e.inicial = Math.max(0, num('initial'))
  if (num('monthly') !== undefined) e.mensal = Math.max(0, num('monthly'))
  if (num('rate') !== undefined) { e.taxa = Math.max(0, num('rate')); e.unidadeTaxa = q.get('rateMonthly') === '1' || q.get('rateUnit') === 'mes' ? 'mes' : 'ano' }
  if (num('months') !== undefined && num('years') === undefined) { e.unidadePrazo = 'meses'; e.prazo = Math.max(1, Math.min(PRAZO_MAX_MESES, Math.round(num('months')))) }
  else if (num('years') !== undefined) { e.prazo = Math.max(1, Math.min(PRAZO_MAX_ANOS, Math.round(num('years')))) }
  if (num('inflation') !== undefined) e.inflacao = Math.max(0, num('inflation'))
  if (q.get('correct') === '1' || q.get('correct') === 'true') e.corrigirAporte = true

  const F = { inicial: $('#f-inicial'), mensal: $('#f-mensal'), taxa: $('#f-taxa'), prazo: $('#f-prazo'), inflacao: $('#f-inflacao') }
  const prazoTxt = () => e.unidadePrazo === 'meses' ? `${e.prazo} ${e.prazo === 1 ? 'mês' : 'meses'}` : `${e.prazo} ${e.prazo === 1 ? 'ano' : 'anos'}`
  const escrever = () => { F.inicial.value = nf(e.inicial, 0, 2); F.mensal.value = nf(e.mensal, 0, 2); F.taxa.value = nf(e.taxa, 0, 2); F.prazo.value = String(e.prazo); F.inflacao.value = nf(e.inflacao, 0, 2); $('#f-corrige').checked = e.corrigirAporte;
    $$('[data-ut]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ut === e.unidadeTaxa))); $$('[data-up]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.up === e.unidadePrazo))) }

  function marcarPilula() {
    $$('[data-g="mensal"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.mensal)))
    $$('[data-g="prazo"]').forEach((b) => b.setAttribute('aria-pressed', String(e.unidadePrazo === 'anos' && +b.dataset.v === e.prazo)))
  }

  function render(entrada) {
    const r = simularJuros(e)
    AD.girar($('#pt-valor'), r.total, (v) => nf(Math.round(v)))
    $('#pt-prazo').textContent = `Daqui a ${prazoTxt()}`
    $('#pt-investe').textContent = reais(r.investido); $('#pt-juros').textContent = reais(r.juros)
    $('#c-total').textContent = reais(r.total); $('#c-investido').textContent = reais(r.investido); $('#c-juros').textContent = reais(r.juros)
    $('#c-hoje').textContent = e.inflacao > 0 ? reais(r.totalHoje) : 'Sem inflação'
    const bolso = r.total > 0 ? r.investido / r.total : 1
    $('#r-bolso').style.width = `${bolso * 100}%`; $('#r-juros').style.width = `${(1 - bolso) * 100}%`
    $('#r-bolso-t').textContent = `Do seu bolso, ${Math.round(bolso * 100)}%`; $('#r-juros-t').textContent = `Juros, ${Math.round((1 - bolso) * 100)}%`
    const eq = e.unidadeTaxa === 'mes' ? `${nf(e.taxa, 0, 2)}% ao mês equivale a ${jcPct(r.taxaAnual)} ao ano` : `${nf(e.taxa, 0, 2)}% ao ano equivale a ${jcPct(r.taxaMensal)} ao mês`
    $('#c-nota').textContent = `Juros compostos todo mês; o aporte entra no fim de cada mês. ${eq}.${e.corrigirAporte ? ' O aporte sobe pela inflação uma vez por ano.' : ''}`
    $('#f-taxa-eq').textContent = `${eq}.`
    // a tabela: ano a ano; mês a mês até 24 meses
    const curta = r.meses <= 24, linhas = curta ? r.porMes : r.porAno
    $('#tab-c1').textContent = curta ? 'Mês' : 'Ano'
    $('#tab-l').innerHTML = linhas.map((l, k) => `<tr><th>${curta ? `${l.mes}º mês` : (l.mes % 12 === 0 ? `${l.mes / 12}º ano` : `${l.mes} meses`)}</th><td class="num so-largo">${reais(l.investido)}</td><td class="num">${reais(l.juros)}</td><td class="num forte">${reais(l.saldo)}</td><td class="num">${reais(l.saldoHoje)}</td></tr>`).join('')
    const ver = $('[data-lista="jc-tab"]'); ver.dataset.mais = `Ver os ${linhas.length} períodos`; if ($('#jc-tab').classList.contains('ad-curta')) ver.textContent = ver.dataset.mais; ver.hidden = linhas.length <= 8
    const comeco = e.inicial > 0 ? `Começando com ${reais(e.inicial)} e guardando` : 'Guardando'
    $('#tab-d').textContent = `${comeco} ${reais(e.mensal)} por mês a ${nf(e.taxa, 0, 2)}% ao ${e.unidadeTaxa === 'mes' ? 'mês' : 'ano'}, com o aporte no fim de cada mês. ${e.inflacao > 0 ? `A última coluna desconta a inflação de ${nf(e.inflacao, 0, 2)}% ao ano. ` : ''}Mude a conta acima e a tabela acompanha.`
    // a fórmula viva
    const f = Math.pow(1 + r.taxaMensal, r.meses), parteC = e.inicial * f, parteP = r.taxaMensal !== 0 ? e.mensal * (f - 1) / r.taxaMensal : e.mensal * r.meses
    $('#v-c').textContent = reais(e.inicial); $('#v-p').textContent = reais(e.mensal); $('#v-i').textContent = jcPct(r.taxaMensal); $('#v-n').textContent = nf(r.meses)
    $('#v-a').textContent = reais(parteC); $('#v-b').textContent = e.corrigirAporte ? 'mês a mês' : reais(parteP); $('#v-m').textContent = reais(r.total)
    $('#v-pe').textContent = e.corrigirAporte ? 'Com o aporte corrigido, a conta é feita mês a mês' : 'Com os números da conta de cima'
    // a serra: o saldo mês a mês; o fio, o que saiu do bolso
    const pts = [e.inicial, ...r.porMes.map((l) => l.saldo)], fio = [e.inicial, ...r.porMes.map((l) => l.investido)]
    AD.desenharSerra({ pts, fio, zero: true, etqA: reais(r.total), etqB: `Investido ${reais(r.investido)}`, aria: `Em ${prazoTxt()}, ${reais(r.total)}, dos quais ${reais(r.investido)} investidos e ${reais(r.juros)} de juros.` }, entrada)
    marcarPilula()
  }

  // a pílula: só escolher; os números próprios ficam no cartão
  $$('[data-g]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.g === 'mensal') e.mensal = +b.dataset.v
    else { e.unidadePrazo = 'anos'; e.prazo = +b.dataset.v }
    escrever(); render(true)
  }))
  const lerCampo = (k, el) => { const v = ler(el.value, k !== 'taxa' && k !== 'inflacao'); const ok = Number.isFinite(v) && v >= 0; el.setAttribute('aria-invalid', String(!ok)); return ok ? v : null }
  for (const k in F) {
    F[k].addEventListener('input', () => {
      let v = lerCampo(k, F[k]); if (v == null) return
      if (k === 'prazo') { v = Math.round(v); const max = e.unidadePrazo === 'meses' ? PRAZO_MAX_MESES : PRAZO_MAX_ANOS; if (v < 1 || v > max) { F[k].setAttribute('aria-invalid', 'true'); return } }
      e[k] = v; render(false)
    })
    F[k].addEventListener('change', escrever)
    F[k].addEventListener('focus', () => F[k].select())
  }
  // trocar a unidade da taxa leva o valor para a taxa equivalente; a do prazo mantém o tempo
  $$('[data-ut]').forEach((b) => b.addEventListener('click', () => { const u = b.dataset.ut; if (u === e.unidadeTaxa) return; e.taxa = u === 'mes' ? arred(mensalDeAnual(e.taxa) * 100, 2) : arred(anualDeMensal(e.taxa) * 100, 2); e.unidadeTaxa = u; escrever(); render(false) }))
  $$('[data-up]').forEach((b) => b.addEventListener('click', () => { const u = b.dataset.up; if (u === e.unidadePrazo) return; e.prazo = u === 'meses' ? Math.min(PRAZO_MAX_MESES, e.prazo * 12) : Math.max(1, Math.min(PRAZO_MAX_ANOS, Math.round(e.prazo / 12))); e.unidadePrazo = u; escrever(); render(true) }))
  $('#f-corrige').addEventListener('change', (ev) => { e.corrigirAporte = ev.target.checked; render(false) })
  // o link da conta, no mesmo vocabulário de sempre
  $('#c-link').addEventListener('click', async () => {
    const p = { initial: e.inicial, monthly: e.mensal, rate: e.taxa }; if (e.unidadeTaxa === 'mes') p.rateMonthly = 1; if (e.unidadePrazo === 'meses') p.months = e.prazo; else p.years = e.prazo; if (e.inflacao !== 3) p.inflation = e.inflacao; if (e.corrigirAporte) p.correct = 1
    const url = `${location.origin}/calculadora/juros-compostos?${new URLSearchParams(p)}`, b = $('#c-link')
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copiado' } catch { b.textContent = 'Não deu para copiar' }
    setTimeout(() => { b.textContent = 'Copiar o link desta conta' }, 2200)
  })

  // a serrinha de cada cenário popular: a curva daquela conta, em miniatura (os cenários sem número no link usam o que o título diz)
  const CEN = { '500-reais-por-mes': { initial: 0, monthly: 500, rate: 10, years: 30 }, '1000-reais-por-mes': { initial: 0, monthly: 1000, rate: 10, years: 30 }, 'aposentar-com-1-milhao': { initial: 0, monthly: 1100, rate: 10, years: 25 }, '100-mil-em-5-anos': { initial: 0, monthly: 1300, rate: 10, years: 5 }, 'dobrar-dinheiro-regra-72': { initial: 10000, monthly: 0, rate: 10, years: 8 } }
  const lista = $('#cap-cenarios .ad-fios')
  if (lista) {
    lista.classList.add('ad-fios--serra', 'ad-lista'); lista.id = 'lista-cenarios'
    for (const a of $$('li a', lista)) {
      const u = new URL(a.getAttribute('href'), location.origin), slug = u.pathname.split('/').pop(), p = CEN[slug] || Object.fromEntries(u.searchParams)
      const x = simularJuros({ inicial: +p.initial || 0, mensal: +p.monthly || 0, taxa: +p.rate || 10, unidadeTaxa: p.rateMonthly === '1' ? 'mes' : 'ano', prazo: +(p.months || p.years || 10), unidadePrazo: p.months ? 'meses' : 'anos' })
      const passo = Math.max(1, Math.round(x.porMes.length / 60)), pick = (f) => x.porMes.filter((_, k) => k % passo === 0 || k === x.porMes.length - 1).map(f)
      a.insertBefore(AD.serrinha(pick((l) => l.saldo), pick((l) => l.investido)), a.querySelector('.ad-seta'))
    }
  }

  AD.iniciar(); escrever(); render(true)
})();
