(() => {
  const { $, $$, nf, ler } = AD
  const { simularCdi, evolucaoCdi, mesesPorExtensoCdi, MESES_MAX_CDI, diaDoAporteCdi, reaisRf, pctRf } = RF
  const NOME = { cdb: 'CDB', lci: 'LCI ou LCA' }

  // ——— a abertura: a palavra como janela. O número é desenhado por dentro com a conta: abaixo da curva do líquido,
  // o azul da bandeira-rio; acima, tinta; o fio branco é o investido ———
  let ultimaCfg = null, espera = 0
  function janela() {
    const el = $('#pt-valor'), cfg = ultimaCfg; if (!cfg) return
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return
    const d = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = w * d; cv.height = h * d
    const g = cv.getContext('2d'); g.scale(d, d)
    const pts = cfg.pts, fio = cfg.fio, n = pts.length - 1, hi = Math.max(...pts, ...fio), lo0 = Math.min(...pts, ...fio), lo = lo0 - (hi - lo0) * .12
    const X = (i) => i / n * w, Y = (v) => h * .9 - (v - lo) / (hi - lo || 1) * h * .78
    g.fillStyle = '#0e0d0b'; g.fillRect(0, 0, w, h)
    const agua = g.createLinearGradient(0, h * .12, 0, h); agua.addColorStop(0, '#ffd2a8'); agua.addColorStop(.35, '#7ea3fa'); agua.addColorStop(1, '#1d4ed8')
    g.beginPath(); g.moveTo(0, h); pts.forEach((v, i) => g.lineTo(X(i), Y(v))); g.lineTo(w, h); g.closePath(); g.fillStyle = agua; g.fill()
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(1.5, h * .012); g.setLineDash([h * .02, h * .03]); g.beginPath(); fio.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke()
    el.style.backgroundImage = `url(${cv.toDataURL()})`
  }
  AD.abertura((cfg) => { ultimaCfg = cfg; janela(); clearTimeout(espera); espera = setTimeout(janela, 520) })
  const e = { inicial: 10000, mensal: 500, prazo: 2, unidade: 'anos', pct: 100, titulo: 'cdb', cdi: 13.65 }
  // os links de sempre: ?valor=&aporte=&prazo=&unidade=&taxa=&titulo=
  const q = new URLSearchParams(location.search)
  { const v = ler(q.get('valor') || '', true); if (v >= 0) e.inicial = v; const a = ler(q.get('aporte') || '', true); if (a >= 0) e.mensal = a; const p = ler(q.get('prazo') || ''); if (p > 0) e.prazo = p
    const u = q.get('unidade'); if (u === 'meses' || u === 'anos') e.unidade = u; const t = ler(q.get('taxa') || ''); if (t >= 0) e.pct = t; const ti = q.get('titulo'); if (ti === 'cdb' || ti === 'lci') e.titulo = ti }
  const meses = () => Math.round(e.unidade === 'anos' ? e.prazo * 12 : e.prazo)
  const entrada = (o = {}) => ({ inicial: e.inicial, mensal: e.mensal, meses: meses(), percentual: e.pct, cdiAnual: e.cdi, isento: e.titulo === 'lci', ...o })
  const aplicado = () => [e.inicial > 0 ? AD.curto(e.inicial) : '', e.mensal > 0 ? `${AD.curto(e.mensal)} por mês` : ''].filter(Boolean).join(' e ')

  function render(entrou) {
    const c = simularCdi(entrada()), o = simularCdi(entrada({ isento: e.titulo !== 'lci' }))
    $('#q-t').textContent = `A conta de ${nf(e.pct, 0, 2)}% do CDI`
    $('#pt-perg').textContent = `${aplicado()} a`
    $$('[data-g="pct"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === e.pct)))
    if (!c) { $('#pt-valor').textContent = '—'; $('#c-equi').textContent = 'Sem conta ainda: confira os valores, o prazo e o percentual.'; return }
    AD.girar($('#pt-valor'), c.liquido, (v) => nf(Math.round(v)))
    $('#pt-l1').textContent = `${NOME[e.titulo]} a ${nf(e.pct, 0, 2)}% do CDI, líquido, em ${mesesPorExtensoCdi(c.meses)}`
    $('#pt-l2').innerHTML = `<b>${reaisRf(c.investido)}</b> investidos`
    $('#pt-l3').innerHTML = `<b>${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))}</b> de rendimento líquido`
    $('#c-inv').textContent = reaisRf(c.investido); $('#c-taxa').textContent = `${pctRf(c.taxaAnual, true)} ao ano, ${pctRf(c.taxaMensal, true, 3)} ao mês`
    $('#c-bruto').textContent = reaisRf(c.bruto)
    $('#c-ir').textContent = e.titulo === 'cdb' ? `− ${reaisRf(c.ir)}` : 'Isenta'
    $('#c-iof').textContent = c.iof > 0 ? `IOF dos aportes com menos de 30 dias: − ${reaisRf(c.iof)}` : e.titulo === 'cdb' ? `Alíquota média de ${pctRf(c.aliquotaMediaIr, false, 1)}` : 'Sem IR para pessoa física'
    $('#c-liq').textContent = reaisRf(c.liquido); $('#c-rend').textContent = `Rendimento líquido: ${reaisRf(c.rendimentoLiquido)}`
    $('#c-equi').innerHTML = o ? `${e.titulo === 'cdb' ? `Numa LCI ou LCA com a mesma taxa, isenta de IR, o líquido seria <b>${reaisRf(o.liquido)}</b>.` : `Num CDB com a mesma taxa, depois do IR, o líquido seria <b>${reaisRf(o.liquido)}</b>.`} A diferença é o imposto: ${reaisRf(Math.abs(o.liquido - c.liquido))}.` : ''
    // a evolução: cada linha é um resgate de verdade naquele mês
    const ev = evolucaoCdi(entrada())
    $('#ev-d').textContent = `O resgate em cada ${meses() <= 24 ? 'mês' : 'ano'}, com o IR de cada aplicação pela idade dela naquele dia.`
    $('#ev-c4').textContent = e.titulo === 'cdb' ? 'Imposto' : 'IR'
    $('#ev-l').innerHTML = ev.map((l) => `<tr><th>${mesesPorExtensoCdi(l.mes)}</th><td class="num so-largo">${reaisRf(l.investido)}</td><td class="num so-largo">${reaisRf(l.bruto)}</td><td class="num">${e.titulo === 'cdb' ? reaisRf(l.imposto) : 'Isenta'}</td><td class="num forte">${reaisRf(l.liquido)}</td></tr>`).join('')
    const ver = $('[data-lista="ev-tab"]'); ver.hidden = ev.length <= 8; ver.dataset.mais = `Ver os ${ev.length} resgates`; if ($('#ev-tab').classList.contains('ad-curta')) ver.textContent = ver.dataset.mais
    // a serra: o líquido de um resgate em cada mês; o fio, o que saiu do bolso
    const n = meses(), passo = Math.max(1, Math.ceil(n / 240)), ks = []; for (let k = 1; k <= n; k += passo) ks.push(k); if (ks[ks.length - 1] !== n) ks.push(n)
    const pts = [e.inicial, ...ks.map((k) => simularCdi(entrada({ meses: k }))?.liquido ?? 0)], fio = [e.inicial, ...ks.map((k) => e.inicial + e.mensal * k)]
    AD.desenharSerra({ pts, fio, zero: e.inicial === 0, etqAc: AD.reais(c.liquido), etqA: `Líquido ${AD.reais(c.liquido)}`, etqB: `Investido ${AD.reais(c.investido)}`, aria: `${reaisRf(c.liquido)} líquidos em ${mesesPorExtensoCdi(n)}, com ${reaisRf(c.investido)} investidos.` }, entrou)
  }

  const F = { inicial: $('#f-inicial'), mensal: $('#f-mensal'), prazo: $('#f-prazo'), pct: $('#f-pct'), cdi: $('#f-cdi') }
  function escrever() {
    F.inicial.value = nf(e.inicial, 0, 2); F.mensal.value = nf(e.mensal, 0, 2); F.prazo.value = nf(e.prazo, 0, 2); F.pct.value = nf(e.pct, 0, 2); F.cdi.value = nf(e.cdi, 0, 2)
    $$('[data-u]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === e.unidade))); $$('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === e.titulo)))
    $('#f-meses').textContent = `${nf(meses())} ${meses() === 1 ? 'mês' : 'meses'}.`
    $('#f-t-d').textContent = e.titulo === 'cdb' ? 'Com IR pela tabela regressiva, aporte por aporte.' : 'Isenta de IR para pessoa física; sem IOF nesta conta.'
  }
  $$('[data-g="pct"]').forEach((b) => b.addEventListener('click', () => { e.pct = +b.dataset.v; escrever(); render(true) }))
  for (const k in F) {
    F[k].addEventListener('input', () => { const v = ler(F[k].value, k === 'inicial' || k === 'mensal'); let ok = Number.isFinite(v) && v >= 0 && (k !== 'prazo' || v > 0)
      if (ok && k === 'prazo') { const m = Math.round(e.unidade === 'anos' ? v * 12 : v); ok = m >= 1 && m <= MESES_MAX_CDI }
      F[k].setAttribute('aria-invalid', String(!ok)); if (!ok) return; e[k] = v; $('#f-meses').textContent = `${nf(meses())} ${meses() === 1 ? 'mês' : 'meses'}.`; render(k === 'prazo') })
    F[k].addEventListener('change', escrever); F[k].addEventListener('focus', () => F[k].select())
  }
  $$('[data-u]').forEach((b) => b.addEventListener('click', () => { if (e.unidade === b.dataset.u) return; e.unidade = b.dataset.u; escrever(); render(true) }))
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => { e.titulo = b.dataset.t; escrever(); render(false) }))

  AD.iniciar(); escrever(); render(true)
})();
