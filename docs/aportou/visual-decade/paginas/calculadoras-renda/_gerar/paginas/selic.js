(() => {
  const { $, $$, nf, ler } = AD

  // ——— a abertura: gotas de luz. Cada mês cai até o líquido daquele mês, do tamanho do que rendeu ———
  const G = { tela: null, g: null, W: 0, H: 0, cfg: null, t0: 0, pos: [], foco: -1 }
  function medirG() { const t = G.tela = G.tela || $('#sl-gotas'); G.g = t.getContext('2d'); const d = Math.min(2, devicePixelRatio || 1); G.W = t.offsetWidth; G.H = t.offsetHeight; t.width = G.W * d; t.height = G.H * d; G.g.setTransform(d, 0, 0, d, 0, 0) }
  function pintarG() {
    const { g, W, H, cfg } = G; if (!cfg || !W) return
    const pts = cfg.pts, fio = cfg.fio, n = pts.length - 1, larg = Math.max($('#sl-etq-a').offsetWidth, $('#sl-etq-b').offsetWidth) + 22
    const lo = Math.min(...pts, ...fio) , hi = Math.max(...pts, ...fio), x0 = 14, x1 = W - larg, y0 = H * .1, y1 = H * .92
    const X = (i) => x0 + i / n * (x1 - x0), Y = (v) => y1 - (v - lo) / (hi - lo || 1) * (y1 - y0)
    const rend = pts.map((v, i) => i ? Math.max(0, v - pts[i - 1] - cfg.aporte) : 0), rmax = Math.max(...rend, 1e-9), rmin = Math.min(...rend.slice(1))
    const raioMax = Math.min(11, Math.max(3.5, (x1 - x0) / n * .9)), agora = performance.now() - G.t0, dur = 1500, queda = 650
    g.clearRect(0, 0, W, H)
    // a poupança: o fio pontilhado
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath(); fio.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke(); g.setLineDash([])
    // a água: o líquido acumulado, bem leve, por baixo das gotas que já caíram
    let vivo = false; G.pos = []
    for (let i = 1; i <= n; i++) {
      const t0 = (i - 1) / Math.max(1, n - 1) * dur, p = AD.reduz ? 1 : AD.trava((agora - t0) / queda), r = 1.8 + Math.sqrt(AD.trava((rend[i] - rmin) / (rmax - rmin || 1))) * (raioMax - 1.8)
      if (p < 1) vivo = true; if (p <= 0) continue
      const y = Y(pts[i]), yy = -20 + (y + 20) * p * p, x = X(i); G.pos.push({ i, x, y, r })
      const foco = G.foco === i, apaga = G.foco > 0 && !foco ? .45 : 1
      const luz = g.createRadialGradient(x, yy, 0, x, yy, r * 3.2); luz.addColorStop(0, `rgba(255,236,214,${.9 * apaga})`); luz.addColorStop(.35, `rgba(150,185,255,${.45 * apaga})`); luz.addColorStop(1, 'rgba(60,110,255,0)')
      g.fillStyle = luz; g.beginPath(); g.arc(x, yy, r * 3.2, 0, 6.3); g.fill()
      g.fillStyle = foco ? '#ffd2a8' : `rgba(255,255,255,${.95 * apaga})`; g.beginPath(); g.arc(x, yy, r * (foco ? 1.25 : 1), 0, 6.3); g.fill()
      // ao tocar, um anel se abre na água
      if (p >= 1 && !AD.reduz) { const q = AD.trava((agora - t0 - queda) / 700); if (q < 1) { vivo = true; g.strokeStyle = `rgba(255,255,255,${.5 * (1 - q)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r + q * 16, (r + q * 16) * .35, 0, 0, 6.3); g.stroke() } }
    }
    if (G.foco > 0) { const f = G.pos.find((o) => o.i === G.foco); if (f) { const fl = g.createLinearGradient(0, 0, 0, f.y); fl.addColorStop(0, 'rgba(255,255,255,0)'); fl.addColorStop(1, 'rgba(255,255,255,.7)'); g.strokeStyle = fl; g.lineWidth = 1; g.beginPath(); g.moveTo(f.x, 0); g.lineTo(f.x, f.y - f.r - 3); g.stroke() } }
    const ea = $('#sl-etq-a'), eb = $('#sl-etq-b'); let ya = Y(pts[n]), yb = Y(fio[n]); if (Math.abs(ya - yb) < 26) { const m = (ya + yb) / 2, s = ya <= yb ? -1 : 1; ya = m + s * 13; yb = m - s * 13 }
    ea.style.top = `${ya}px`; eb.style.top = `${yb}px`
    if (vivo) setTimeout(pintarG, 16)
  }
  AD.abertura((cfg, entrou) => {
    G.cfg = cfg; const estreito = innerWidth < 620
    $('#sl-etq-a').textContent = estreito ? cfg.etqAc : cfg.etqA; $('#sl-etq-b').textContent = estreito ? (cfg.etqB || '').replace('Poupança ', 'Poup. ') : cfg.etqB
    $('#sl-campo').setAttribute('aria-label', cfg.aria); medirG(); if (entrou) G.t0 = performance.now(); pintarG()
  })
  { const campo = $('#sl-campo'), dica = $('#sl-dica')
    campo.addEventListener('pointermove', (ev) => { const r = campo.getBoundingClientRect(), x = ev.clientX - r.left; let m = null; for (const o of G.pos) if (!m || Math.abs(o.x - x) < Math.abs(m.x - x)) m = o; if (!m) return
      if (G.foco !== m.i) { G.foco = m.i; const c = G.cfg, k = c.ks[m.i - 1]; dica.innerHTML = `${c.mesTxt(k)} · <b>${AD.reais(c.pts[m.i])}</b> · rendeu ${AD.reais(Math.max(0, c.pts[m.i] - c.pts[m.i - 1] - c.aporte))}`; pintarG() }
      dica.style.left = `${Math.min(r.width - dica.offsetWidth / 2, Math.max(dica.offsetWidth / 2, m.x))}px`; dica.style.top = `${m.y - m.r}px`; dica.style.opacity = 1 })
    campo.addEventListener('pointerleave', () => { G.foco = -1; dica.style.opacity = 0; pintarG() }) }
  const { simularSelic, evolucaoSelic, poupancaComAportes, simularCdi, mesesPorExtensoCdi, MESES_MAX_SELIC, reaisRf, pctRf } = RF
  // a poupança do mês e o CDI que a página atual usou em 10/12/2026 (séries 195 e 4389 do SGS), para comparar
  const POUPANCA_MES = 0.6447, CDI = 13.65
  const e = { inicial: 10000, mensal: 500, prazo: 2, unidade: 'anos', adicional: 0, custodia: true, selic: 13.65 }
  // os links de sempre: ?valor=&aporte=&prazo=&unidade=
  const q = new URLSearchParams(location.search)
  { const v = ler(q.get('valor') || '', true); if (v >= 0) e.inicial = v; const a = ler(q.get('aporte') || '', true); if (a >= 0) e.mensal = a; const p = ler(q.get('prazo') || ''); if (p > 0) e.prazo = p; const u = q.get('unidade'); if (u === 'meses' || u === 'anos') e.unidade = u }
  const meses = () => Math.round(e.unidade === 'anos' ? e.prazo * 12 : e.prazo)
  const entrada = (o = {}) => ({ inicial: e.inicial, mensal: e.mensal, meses: meses(), selicAnual: e.selic, adicional: e.adicional, custodia: e.custodia, ...o })
  const aplicado = () => [e.inicial > 0 ? AD.curto(e.inicial) : '', e.mensal > 0 ? `${AD.curto(e.mensal)} por mês` : ''].filter(Boolean).join(' e ')

  function render(entrou) {
    const c = simularSelic(entrada())
    $('#pt-perg').textContent = `${aplicado()} por`
    $$('[data-g="anos"]').forEach((b) => b.setAttribute('aria-pressed', String(e.unidade === 'anos' && +b.dataset.v === e.prazo)))
    if (!c) { $('#pt-valor').textContent = '—'; $('#c-equi').textContent = 'Sem conta ainda: confira os valores e o prazo.'; return }
    AD.girar($('#pt-valor'), c.liquido, (v) => nf(Math.round(v)))
    $('#pt-l1').textContent = `No Tesouro Selic, líquido, em ${mesesPorExtensoCdi(c.meses)}`
    $('#pt-l2').innerHTML = `<b>${reaisRf(c.investido)}</b> investidos`
    $('#pt-l3').innerHTML = `<b>${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))}</b> de rendimento líquido`
    $('#c-inv').textContent = reaisRf(c.investido); $('#c-taxa').textContent = `${pctRf(c.taxaAnual, true)} ao ano, ${pctRf(c.taxaMensal, true, 3)} ao mês`
    $('#c-bruto').textContent = reaisRf(c.bruto)
    $('#c-ir').textContent = `− ${reaisRf(c.ir + c.iof + c.custodia)}`
    $('#c-iof').textContent = `IR ${reaisRf(c.ir)}${c.iof > 0 ? `, IOF ${reaisRf(c.iof)}` : ''}; custódia ${c.custodia > 0 ? reaisRf(c.custodia) : 'isenta'}`
    $('#c-liq').textContent = reaisRf(c.liquido); $('#c-rend').textContent = `Rendimento líquido: ${reaisRf(c.rendimentoLiquido)}`
    const p = poupancaComAportes(e.inicial, e.mensal, meses(), POUPANCA_MES), cdb = simularCdi({ inicial: e.inicial, mensal: e.mensal, meses: meses(), percentual: 100, cdiAnual: CDI, isento: false })
    $('#c-equi').innerHTML = `Com o mesmo dinheiro e o mesmo prazo, ${p != null ? `a poupança chegaria a <b>${reaisRf(p)}</b>` : ''}${p != null && cdb ? ' e ' : ''}${cdb ? `um CDB a 100% do CDI, a <b>${reaisRf(cdb.liquido)}</b> líquidos` : ''}. A poupança usa ${nf(POUPANCA_MES, 4, 4)}% ao mês e o CDB, um CDI de ${nf(CDI, 2, 2)}% ao ano: os números que a página atual usou em 10/12/2026.`
    const ev = evolucaoSelic(entrada())
    $('#ev-d').textContent = `O resgate em cada ${meses() <= 24 ? 'mês' : 'ano'}, com o IR de cada aplicação pela idade dela naquele dia e a custódia até ali.`
    $('#ev-l').innerHTML = ev.map((l) => `<tr><th>${mesesPorExtensoCdi(l.mes)}</th><td class="num so-largo">${reaisRf(l.investido)}</td><td class="num so-largo">${reaisRf(l.bruto)}</td><td class="num">${reaisRf(l.descontos)}</td><td class="num forte">${reaisRf(l.liquido)}</td></tr>`).join('')
    const ver = $('[data-lista="ev-tab"]'); ver.hidden = ev.length <= 8; ver.dataset.mais = `Ver os ${ev.length} resgates`; if ($('#ev-tab').classList.contains('ad-curta')) ver.textContent = ver.dataset.mais
    // a serra: o líquido de um resgate em cada mês; o fio, a poupança com o mesmo dinheiro
    const n = meses(), passo = Math.max(1, Math.ceil(n / 240)), ks = []; for (let k = 1; k <= n; k += passo) ks.push(k); if (ks[ks.length - 1] !== n) ks.push(n)
    const pts = [e.inicial, ...ks.map((k) => simularSelic(entrada({ meses: k }))?.liquido ?? 0)], fio = [e.inicial, ...ks.map((k) => poupancaComAportes(e.inicial, e.mensal, k, POUPANCA_MES) ?? 0)]
    AD.desenharSerra({ pts, fio, ks, aporte: e.mensal * passo, mesTxt: mesesPorExtensoCdi, zero: e.inicial === 0, etqAc: AD.reais(c.liquido), etqA: `Tesouro Selic ${AD.reais(c.liquido)}`, etqB: p != null ? `Poupança ${AD.reais(p)}` : '', aria: `Tesouro Selic: ${reaisRf(c.liquido)} líquidos em ${mesesPorExtensoCdi(n)}; a poupança, ${p != null ? reaisRf(p) : 'sem dado'}.` }, entrou)
  }

  const F = { inicial: $('#f-inicial'), mensal: $('#f-mensal'), prazo: $('#f-prazo'), adicional: $('#f-adicional'), selic: $('#f-selic') }
  function escrever() {
    F.inicial.value = nf(e.inicial, 0, 2); F.mensal.value = nf(e.mensal, 0, 2); F.prazo.value = nf(e.prazo, 0, 2); F.adicional.value = nf(e.adicional, 0, 4); F.selic.value = nf(e.selic, 0, 2)
    $$('[data-u]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === e.unidade))); $$('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.c === 'com') === e.custodia)))
    $('#f-meses').textContent = `${nf(meses())} ${meses() === 1 ? 'mês' : 'meses'}.`
  }
  $$('[data-g="anos"]').forEach((b) => b.addEventListener('click', () => { e.prazo = +b.dataset.v; e.unidade = 'anos'; escrever(); render(true) }))
  for (const k in F) {
    F[k].addEventListener('input', () => { const v = ler(F[k].value, k === 'inicial' || k === 'mensal'); let ok = Number.isFinite(v) && (k === 'adicional' ? v > -100 : v >= 0) && (k !== 'prazo' || v > 0)
      if (ok && k === 'prazo') { const m = Math.round(e.unidade === 'anos' ? v * 12 : v); ok = m >= 1 && m <= MESES_MAX_SELIC }
      F[k].setAttribute('aria-invalid', String(!ok)); if (!ok) return; e[k] = v; $('#f-meses').textContent = `${nf(meses())} ${meses() === 1 ? 'mês' : 'meses'}.`; render(k === 'prazo') })
    F[k].addEventListener('change', escrever); F[k].addEventListener('focus', () => F[k].select())
  }
  $$('[data-u]').forEach((b) => b.addEventListener('click', () => { if (e.unidade === b.dataset.u) return; e.unidade = b.dataset.u; escrever(); render(true) }))
  $$('[data-c]').forEach((b) => b.addEventListener('click', () => { e.custodia = b.dataset.c === 'com'; escrever(); render(false) }))

  AD.iniciar(); escrever(); render(true)
})();
