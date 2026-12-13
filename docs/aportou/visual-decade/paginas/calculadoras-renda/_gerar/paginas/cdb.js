(() => {
  const { $, $$, nf, ler } = AD

  // ——— a abertura: a linha do tempo. A régua vai até um pouco depois do resgate; a escada do IR desce sobre ela ———
  AD.abertura((cfg) => {
    const D = cfg.dias, fim = Math.max(900, Math.ceil(D * 1.2 / 30) * 30), pc = (d) => `${Math.min(d, fim) / fim * 100}%`, limites = [[0, 180], [180, 360], [360, 720], [720, fim]], ir = [22.5, 20, 17.5, 15]
    const f = D <= 180 ? 0 : D <= 360 ? 1 : D <= 720 ? 2 : 3, palco = $('.cb-palco')
    palco.toggleAttribute('data-isento', cfg.isento)
    $$('.cb-degrau').forEach((el, k) => { const [a, b] = limites[k]; el.style.left = pc(a); el.style.width = `calc(${pc(b)} - ${pc(a)})`; el.style.height = cfg.isento ? '6px' : `${ir[k] / 22.5 * 100}%`; el.toggleAttribute('data-aqui', !cfg.isento && k === f) })
    const iof = $('#cb-iof'); iof.style.width = pc(30); iof.hidden = cfg.isento && !cfg.iof
    $('#cb-marco').style.left = pc(D)
    $('#cb-marco-t').textContent = `Resgate em ${nf(D)} ${D === 1 ? 'dia' : 'dias'}${cfg.isento ? ', sem IR' : ` · IR ${nf(ir[f], 0, 1)}%`}`
    $('#cb-leg').textContent = cfg.isento ? 'LCI e LCA não pagam IR para pessoa física: a escada some, o rendimento fica inteiro' : 'A escada é o IR sobre o rendimento: quanto mais tempo, menos imposto'
    const corte = $("#cb-trilho").offsetWidth < 640 ? .75 : .93, marcas = [0, 180, 360, 720].filter((d) => d < fim * corte)
    $('#cb-eixo').innerHTML = marcas.map((d) => `<span style="left:${pc(d)}">${d ? nf(d) : 'Hoje'}</span>`).join('') + `<span style="left:100%">${nf(fim)} dias</span>`
    $('#cb-regua').setAttribute('aria-label', cfg.aria)
    // a etiqueta do marco não sai da tela
    requestAnimationFrame(() => { const t = $('#cb-marco-t'), tr = $('#cb-trilho').getBoundingClientRect(), x = Math.min(D, fim) / fim * tr.width, w = t.offsetWidth; t.style.transform = `translate(${Math.max(-x, Math.min(-w / 2, tr.width - x - w))}px, -6px)` })
  })
  const { simularRendaFixa, equivalenciaRf, simularPoupancaRf, prazoEmDiasRf, irRegressivoRf, reaisRf, pctRf } = RF
  // CalcCdbSection.vue: os padrões, os nomes e as frases
  const TAXA_PADRAO = { cdi: 100, pre: 12, ipca: 6 }
  const NOME = { cdb: 'CDB', lci: 'LCI ou LCA' }
  const e = { valor: 10000, prazo: 1, unidade: 'anos', titulo: 'cdb', indexador: 'cdi', taxa: 100, cdi: 13.65, ipca: 4.5, selic: 14.25, tr: 0 }
  // os links de sempre: ?valor=&prazo=&unidade=&titulo=&tipo=&taxa=
  const q = new URLSearchParams(location.search)
  { const v = ler(q.get('valor') || '', true); if (v > 0) e.valor = v; const p = ler(q.get('prazo') || ''); if (p > 0) e.prazo = p
    const u = q.get('unidade'); if (['dias', 'meses', 'anos'].includes(u)) e.unidade = u; const t = q.get('titulo'); if (t === 'cdb' || t === 'lci') e.titulo = t
    const i = q.get('tipo'); if (['cdi', 'pre', 'ipca'].includes(i)) e.indexador = i; const tx = ler(q.get('taxa') || ''); e.taxa = Number.isFinite(tx) && tx >= 0 ? tx : TAXA_PADRAO[e.indexador] }

  const taxaEscrita = (t) => e.indexador === 'cdi' ? `${nf(t, 0, 2)}% do CDI` : e.indexador === 'pre' ? `${nf(t, 0, 2)}% ao ano` : `IPCA + ${nf(t, 0, 2)}% ao ano`
  const dias = () => prazoEmDiasRf(e.prazo, e.unidade)
  const prazoEscrito = () => { const n = e.prazo, u = e.unidade, rot = u === 'dias' ? (n === 1 ? 'dia' : 'dias') : u === 'meses' ? (n === 1 ? 'mês' : 'meses') : (n === 1 ? 'ano' : 'anos'); const base = `${nf(n, 0, 2)} ${rot}`; return u === 'dias' ? base : `${base} (${nf(dias())} dias corridos)` }
  const prazoCurto = () => { const n = e.prazo, u = e.unidade; return `${nf(n, 0, 2)} ${u === 'dias' ? (n === 1 ? 'dia' : 'dias') : u === 'meses' ? (n === 1 ? 'mês' : 'meses') : (n === 1 ? 'ano' : 'anos')}` }
  const entrada = (o = {}) => ({ valor: e.valor, dias: dias(), titulo: e.titulo, indexador: e.indexador, taxa: e.taxa, premissas: { cdiAnual: e.cdi, ipcaAnual: e.ipca }, ...o })

  function render(entrou) {
    const c = simularRendaFixa(entrada()), outro = e.titulo === 'cdb' ? 'lci' : 'cdb'
    $('#q-t').textContent = `A conta do ${NOME[e.titulo]}`
    $('#pt-perg').textContent = `${AD.curto(e.valor)} em`
    marcar()
    if (!c) { $('#pt-valor').textContent = '—'; $('#c-equi').textContent = 'Sem conta ainda: confira o valor, o prazo e a taxa.'; return }
    AD.girar($('#pt-valor'), c.liquido, (v) => nf(Math.round(v)))
    $('#pt-l1').textContent = `${NOME[e.titulo]} a ${taxaEscrita(e.taxa)}, líquido, em ${prazoCurto()}`
    $('#pt-l2').innerHTML = `<b>${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))}</b> de rendimento`
    $('#pt-l3').textContent = e.titulo === 'cdb' ? `IR de ${pctRf(c.aliquotaIr, false, 1).replace(',0%', '%')}${c.iof > 0 ? ', depois do IOF' : ''}` : 'Sem IR para pessoa física'
    $('#c-bruto').textContent = reaisRf(c.bruto); $('#c-taxa').textContent = `Taxa do título: ${pctRf(c.taxaAnual, true)} ao ano`
    $('#c-ir-t').textContent = e.titulo === 'cdb' ? `IR (${pctRf(c.aliquotaIr, false, 1).replace(',0%', '%')})` : 'IR'
    $('#c-ir').textContent = e.titulo === 'cdb' ? `− ${reaisRf(c.ir)}` : 'Isenta'
    $('#c-iof').textContent = c.iof > 0 ? `IOF (${nf(c.aliquotaIof * 100)}% do rendimento): − ${reaisRf(c.iof)}` : (e.titulo === 'cdb' ? 'Sem IOF depois de 30 dias' : 'Sem IOF nesta conta')
    $('#c-liq').textContent = reaisRf(c.liquido); $('#c-ano').textContent = `${pctRf(c.rentabilidadeLiquidaAno)} ao ano`; $('#c-per').textContent = `${pctRf(c.rentabilidadeLiquidaPeriodo)} no período`
    const eq = equivalenciaRf(entrada(), outro)
    let t = eq == null ? '' : e.titulo === 'lci' ? `Esta LCI ou LCA de ${taxaEscrita(e.taxa)} equivale a um CDB de <b>${taxaEscrita(eq)}</b> neste prazo. Acima disso, o CDB entrega mais líquido; abaixo, menos.` : `Este CDB de ${taxaEscrita(e.taxa)} equivale a uma LCI ou LCA de <b>${taxaEscrita(eq)}</b> neste prazo. Acima disso, o título isento entrega mais líquido; abaixo, menos.`
    if (e.titulo === 'lci' && dias() < 90) t += ' LCI e LCA têm prazo mínimo definido em regulação. Confira se o prazo informado existe na oferta.'
    $('#c-equi').innerHTML = t
    // CDB, LCI ou LCA e poupança no mesmo prazo
    const o = simularRendaFixa(entrada({ titulo: outro })), p = simularPoupancaRf(e.valor, dias(), e.selic, e.tr)
    const cdb = c.titulo === 'cdb' ? c : o, lci = c.titulo === 'lci' ? c : o
    const linhas = [[`CDB a ${taxaEscrita(e.taxa)}`, reaisRf(cdb.ir + cdb.iof), reaisRf(cdb.liquido), pctRf(cdb.rentabilidadeLiquidaAno)], [`LCI ou LCA a ${taxaEscrita(e.taxa)}`, 'Isenta', reaisRf(lci.liquido), pctRf(lci.rentabilidadeLiquidaAno)]]
    if (p) linhas.push([`Poupança a ${pctRf(p.taxaMensal, true, 4)} ao mês`, 'Isenta', reaisRf(p.liquido), pctRf(p.rentabilidadeLiquidaAno)])
    $('#cmp-d').textContent = `${reaisRf(e.valor)} por ${prazoEscrito()}. CDB e LCI ou LCA com a mesma taxa, para ver o peso do imposto.`
    $('#cmp-l').innerHTML = linhas.map((l) => `<tr><th>${l[0]}</th><td class="num">${l[1]}</td><td class="num forte">${l[2]}</td><td class="num">${l[3]}</td></tr>`).join('')
    // a régua do IR
    const D = dias(), f = D <= 180 ? 0 : D <= 360 ? 1 : D <= 720 ? 2 : 3
    $$('.cdb-escada > div').forEach((x) => x.toggleAttribute('data-aqui', +x.dataset.f === f))
    $('#dg-t').innerHTML = `<b>${nf(D)} ${D === 1 ? 'dia' : 'dias'}</b>: ${pctRf(irRegressivoRf(D), false, 1).replace(',0%', '%')} do rendimento${D < 30 ? ', mais o IOF' : ''}`
    // a serra: o líquido se resgatasse em cada dia (os degraus do IR aparecem); o fio, a poupança, que só rende no aniversário
    const passo = Math.max(1, Math.ceil(D / 360)), ds = []; for (let k = 1; k <= D; k += passo) ds.push(k); if (ds[ds.length - 1] !== D) ds.push(D)
    const pts = [e.valor, ...ds.map((k) => simularRendaFixa(entrada({ dias: k }))?.liquido ?? e.valor)]
    const fio = p ? [e.valor, ...ds.map((k) => simularPoupancaRf(e.valor, k, e.selic, e.tr)?.liquido ?? e.valor)] : null
    AD.desenharSerra({ dias: D, isento: e.titulo !== 'cdb', iof: c.iof > 0, pts, fio, etqAc: AD.reais(c.liquido), etqA: `${NOME[e.titulo]} ${AD.reais(c.liquido)}`, etqB: p ? `Poupança ${AD.reais(p.liquido)}` : '', aria: `${NOME[e.titulo]}: ${reaisRf(c.liquido)} líquidos em ${prazoCurto()}${p ? `; a poupança, ${reaisRf(p.liquido)}` : ''}.` }, entrou)
  }

  // a pílula: só escolher
  function marcar() {
    $$('[data-g="titulo"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === e.titulo)))
    const k = e.unidade === 'meses' && e.prazo === 6 ? '6m' : e.unidade === 'anos' && e.prazo === 1 ? '1a' : e.unidade === 'anos' && e.prazo === 2 ? '2a' : ''
    $$('[data-g="prazo"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === k)))
  }
  const F = { valor: $('#f-valor'), prazo: $('#f-prazo'), taxa: $('#f-taxa'), cdi: $('#f-cdi'), ipca: $('#f-ipca'), selic: $('#f-selic'), tr: $('#f-tr') }
  function escrever() {
    F.valor.value = nf(e.valor, 0, 2); F.prazo.value = nf(e.prazo, 0, 2); F.taxa.value = nf(e.taxa, 0, 2); F.cdi.value = nf(e.cdi, 0, 2); F.ipca.value = nf(e.ipca, 0, 2); F.selic.value = nf(e.selic, 0, 2); F.tr.value = nf(e.tr, 0, 4)
    $$('[data-u]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === e.unidade))); $$('[data-i]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.i === e.indexador)))
    $('#f-taxa-r').textContent = `Taxa (${{ cdi: '% do CDI', pre: '% ao ano', ipca: '% ao ano + IPCA' }[e.indexador]})`
    $('#f-taxa-d').textContent = { cdi: '100 é o CDI inteiro. 110 é 110% do CDI.', pre: 'A taxa fechada na aplicação, ao ano.', ipca: 'A taxa fixa que o título paga acima da inflação.' }[e.indexador]
    $('#f-dias').textContent = `${nf(dias())} dias corridos.`
  }
  $$('[data-g]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.g === 'titulo') e.titulo = b.dataset.v
    else { const m = { '6m': [6, 'meses'], '1a': [1, 'anos'], '2a': [2, 'anos'] }[b.dataset.v]; e.prazo = m[0]; e.unidade = m[1] }
    escrever(); render(true)
  }))
  for (const k in F) {
    F[k].addEventListener('input', () => { const v = ler(F[k].value, k === 'valor'); const ok = Number.isFinite(v) && (k === 'valor' || k === 'prazo' ? v > 0 : v >= 0); F[k].setAttribute('aria-invalid', String(!ok)); if (!ok) return; e[k] = v; $('#f-dias').textContent = `${nf(dias())} dias corridos.`; render(k === 'prazo') })
    F[k].addEventListener('change', escrever); F[k].addEventListener('focus', () => F[k].select())
  }
  $$('[data-u]').forEach((b) => b.addEventListener('click', () => { e.unidade = b.dataset.u; escrever(); render(true) }))
  // trocar o tipo de rentabilidade troca a taxa de exemplo do campo
  $$('[data-i]').forEach((b) => b.addEventListener('click', () => { if (e.indexador === b.dataset.i) return; e.indexador = b.dataset.i; e.taxa = TAXA_PADRAO[e.indexador]; escrever(); render(false) }))

  AD.iniciar(); escrever(); render(true)
})();
