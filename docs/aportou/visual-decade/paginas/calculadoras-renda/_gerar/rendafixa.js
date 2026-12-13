// ——— a conta da renda fixa: app/utils/rendaFixa.ts, app/utils/cdi.ts e app/utils/selic.ts do site, só sem os tipos ———
const RF = (() => {
  const FAIXAS_IR_RENDA_FIXA = [[180, 0.225], [360, 0.2], [720, 0.175], [Infinity, 0.15]]
  const TABELA_IOF_REGRESSIVO = [96, 93, 90, 86, 83, 80, 76, 73, 70, 66, 63, 60, 56, 53, 50, 46, 43, 40, 36, 33, 30, 26, 23, 20, 16, 13, 10, 6, 3, 0]
  const LIMIAR_SELIC_POUPANCA_RF = 8.5
  function prazoEmDiasRf(qtd, unidade) { if (!Number.isFinite(qtd) || qtd <= 0) return 0; if (unidade === 'dias') return Math.round(qtd); if (unidade === 'meses') return Math.round((qtd * 365) / 12); return Math.round(qtd * 365) }
  function irRegressivoRf(dias) { for (const [ate, aliq] of FAIXAS_IR_RENDA_FIXA) if (dias <= ate) return aliq; return 0.15 }
  function iofRegressivoRf(dias) { if (!Number.isFinite(dias) || dias < 1) return 0; if (dias >= 30) return 0; return (TABELA_IOF_REGRESSIVO[Math.floor(dias) - 1] ?? 0) / 100 }
  function taxaPercentualDoCdiRf(cdiAnual, percentual) { const diario = (1 + cdiAnual / 100) ** (1 / 252) - 1; return ((1 + diario * (percentual / 100)) ** 252 - 1) * 100 }
  function taxaAnualDoTituloRf(indexador, taxa, premissas) {
    if (!Number.isFinite(taxa) || taxa < 0) return null
    if (indexador === 'cdi') { if (!Number.isFinite(premissas.cdiAnual) || premissas.cdiAnual <= -100) return null; return taxaPercentualDoCdiRf(premissas.cdiAnual, taxa) }
    if (indexador === 'pre') return taxa
    if (!Number.isFinite(premissas.ipcaAnual) || premissas.ipcaAnual <= -100) return null
    return ((1 + premissas.ipcaAnual / 100) * (1 + taxa / 100) - 1) * 100
  }
  const anualiza = (fatorPeriodo, dias) => fatorPeriodo ** (365 / dias) - 1
  function simularRendaFixa(e) {
    if (!Number.isFinite(e.valor) || e.valor <= 0) return null
    if (!Number.isFinite(e.dias) || e.dias < 1) return null
    const taxaAnual = taxaAnualDoTituloRf(e.indexador, e.taxa, e.premissas)
    if (taxaAnual == null || !Number.isFinite(taxaAnual)) return null
    const bruto = e.valor * (1 + taxaAnual / 100) ** (e.dias / 365)
    const rendimentoBruto = bruto - e.valor
    const tributado = e.titulo === 'cdb'
    const aliquotaIof = tributado ? iofRegressivoRf(e.dias) : 0
    const iof = rendimentoBruto > 0 ? rendimentoBruto * aliquotaIof : 0
    const aliquotaIr = tributado ? irRegressivoRf(e.dias) : 0
    const ir = rendimentoBruto - iof > 0 ? (rendimentoBruto - iof) * aliquotaIr : 0
    const liquido = bruto - iof - ir
    return { valor: e.valor, dias: e.dias, titulo: e.titulo, taxaAnual, bruto, rendimentoBruto, aliquotaIof, iof, aliquotaIr, ir, liquido, rendimentoLiquido: liquido - e.valor, rentabilidadeLiquidaPeriodo: liquido / e.valor - 1, rentabilidadeLiquidaAno: anualiza(liquido / e.valor, e.dias) }
  }
  function equivalenciaRf(e, para) {
    const base = simularRendaFixa(e); if (!base) return null; if (para === e.titulo) return e.taxa
    const alvo = base.liquido, liquidoCom = (t) => simularRendaFixa({ ...e, titulo: para, taxa: t })?.liquido ?? NaN
    let lo = 0, hi = Math.max(10, e.taxa * 4 + 50)
    if (!(liquidoCom(lo) <= alvo)) return 0
    for (let i = 0; i < 40 && liquidoCom(hi) < alvo; i++) hi *= 2
    if (!(liquidoCom(hi) >= alvo)) return null
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (liquidoCom(mid) < alvo) lo = mid; else hi = mid }
    return (lo + hi) / 2
  }
  function taxaMensalPoupancaRf(selicMetaAnual, trMensal) {
    if (!Number.isFinite(selicMetaAnual) || selicMetaAnual < 0) return null
    if (!Number.isFinite(trMensal) || trMensal < 0) return null
    const adicional = selicMetaAnual > LIMIAR_SELIC_POUPANCA_RF ? 0.005 : (1 + (0.7 * selicMetaAnual) / 100) ** (1 / 12) - 1
    return ((1 + adicional) * (1 + trMensal / 100) - 1) * 100
  }
  const mesesCompletosRf = (dias) => Math.floor((dias * 12) / 365 + 1e-9)
  function simularPoupancaRf(valor, dias, selicMetaAnual, trMensal) {
    if (!Number.isFinite(valor) || valor <= 0 || !Number.isFinite(dias) || dias < 1) return null
    const taxaMensal = taxaMensalPoupancaRf(selicMetaAnual, trMensal); if (taxaMensal == null) return null
    const meses = mesesCompletosRf(dias), liquido = valor * (1 + taxaMensal / 100) ** meses
    return { valor, dias, meses, taxaMensal, liquido, rendimentoLiquido: liquido - valor, rentabilidadeLiquidaPeriodo: liquido / valor - 1, rentabilidadeLiquidaAno: anualiza(liquido / valor, dias) }
  }

  // utils/cdi.ts
  const MESES_MAX_CDI = 600
  const diaDoAporteCdi = (k) => Math.round((k * 365) / 12)
  function taxasDoPercentualCdi(cdiAnual, percentual) { if (!Number.isFinite(cdiAnual) || cdiAnual <= -100 || !Number.isFinite(percentual) || percentual < 0) return null; const anual = taxaPercentualDoCdiRf(cdiAnual, percentual); return { anual, mensal: ((1 + anual / 100) ** (1 / 12) - 1) * 100 } }
  function simularCdi(e) {
    const inicial = Number.isFinite(e.inicial) && e.inicial > 0 ? e.inicial : 0, mensal = Number.isFinite(e.mensal) && e.mensal > 0 ? e.mensal : 0
    if (!Number.isFinite(e.inicial) || e.inicial < 0 || !Number.isFinite(e.mensal) || e.mensal < 0) return null
    if (inicial + mensal <= 0) return null
    if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_CDI) return null
    const taxas = taxasDoPercentualCdi(e.cdiAnual, e.percentual); if (!taxas) return null
    const dias = prazoEmDiasRf(e.meses, 'meses'), fatorAno = 1 + taxas.anual / 100, lotes = []
    if (inicial > 0) lotes.push({ valor: inicial, idade: dias })
    if (mensal > 0) for (let k = 1; k <= e.meses; k++) lotes.push({ valor: mensal, idade: dias - diaDoAporteCdi(k) })
    let investido = 0, bruto = 0, iof = 0, ir = 0
    for (const l of lotes) {
      const b = l.valor * fatorAno ** (l.idade / 365), rend = b - l.valor
      const iofLote = !e.isento && rend > 0 ? rend * iofRegressivoRf(l.idade) : 0
      const irLote = !e.isento && rend - iofLote > 0 ? (rend - iofLote) * irRegressivoRf(l.idade) : 0
      investido += l.valor; bruto += b; iof += iofLote; ir += irLote
    }
    const rendimentoBruto = bruto - investido, liquido = bruto - iof - ir, baseIr = rendimentoBruto - iof
    return { meses: e.meses, dias, taxaAnual: taxas.anual, taxaMensal: taxas.mensal, investido, bruto, rendimentoBruto, iof, ir, liquido, rendimentoLiquido: liquido - investido, aliquotaMediaIr: baseIr > 0 ? ir / baseIr : 0, aplicacoes: lotes.length }
  }
  const marcos = (meses) => { const m = []; if (meses <= 24) for (let k = 1; k <= meses; k++) m.push(k); else { for (let k = 12; k < meses; k += 12) m.push(k); m.push(meses) } return m }
  function evolucaoCdi(e) { if (!simularCdi(e)) return []; return marcos(e.meses).map((m) => { const c = simularCdi({ ...e, meses: m }); return { mes: m, investido: c.investido, bruto: c.bruto, imposto: c.iof + c.ir, liquido: c.liquido } }) }
  function mesesPorExtensoCdi(meses) { const a = Math.floor(meses / 12), m = meses % 12; const pa = a === 0 ? '' : a === 1 ? '1 ano' : `${a} anos`, pm = m === 0 ? '' : m === 1 ? '1 mês' : `${m} meses`; return pa && pm ? `${pa} e ${pm}` : pa || pm || '0 meses' }

  // utils/selic.ts
  const MESES_MAX_SELIC = 600, CUSTODIA_ANUAL_SELIC = 0.002, LIMITE_ISENTO_CUSTODIA_SELIC = 10000
  function taxasTesouroSelic(selicAnual, adicional) { if (!Number.isFinite(selicAnual) || selicAnual <= -100) return null; if (!Number.isFinite(adicional) || adicional <= -100) return null; const anual = ((1 + selicAnual / 100) * (1 + adicional / 100) - 1) * 100; if (anual <= -100) return null; return { anual, mensal: ((1 + anual / 100) ** (1 / 12) - 1) * 100 } }
  function simularSelic(e) {
    if (!Number.isFinite(e.inicial) || e.inicial < 0 || !Number.isFinite(e.mensal) || e.mensal < 0) return null
    const inicial = e.inicial > 0 ? e.inicial : 0, mensal = e.mensal > 0 ? e.mensal : 0
    if (inicial + mensal <= 0) return null
    if (!Number.isInteger(e.meses) || e.meses < 1 || e.meses > MESES_MAX_SELIC) return null
    const taxas = taxasTesouroSelic(e.selicAnual, e.adicional); if (!taxas) return null
    const dias = prazoEmDiasRf(e.meses, 'meses'), fatorAno = 1 + taxas.anual / 100, lotes = []
    if (inicial > 0) lotes.push({ valor: inicial, entra: 0 })
    if (mensal > 0) for (let k = 1; k <= e.meses; k++) lotes.push({ valor: mensal, entra: diaDoAporteCdi(k) })
    let investido = 0, bruto = 0, iof = 0, ir = 0
    for (const l of lotes) {
      const idade = dias - l.entra, b = l.valor * fatorAno ** (idade / 365), rend = b - l.valor
      const iofLote = rend > 0 ? rend * iofRegressivoRf(idade) : 0
      const irLote = rend - iofLote > 0 ? (rend - iofLote) * irRegressivoRf(idade) : 0
      investido += l.valor; bruto += b; iof += iofLote; ir += irLote
    }
    let custodia = 0
    if (e.custodia) for (let m = 0; m < e.meses; m++) {
      const ini = diaDoAporteCdi(m), fim = diaDoAporteCdi(m + 1); let saldo = 0
      for (const l of lotes) if (l.entra <= ini) saldo += l.valor * fatorAno ** ((ini - l.entra) / 365)
      const excedente = saldo - LIMITE_ISENTO_CUSTODIA_SELIC
      if (excedente > 0) custodia += excedente * ((1 + CUSTODIA_ANUAL_SELIC) ** ((fim - ini) / 365) - 1)
    }
    const rendimentoBruto = bruto - investido, liquido = bruto - iof - ir - custodia, baseIr = rendimentoBruto - iof
    return { meses: e.meses, dias, taxaAnual: taxas.anual, taxaMensal: taxas.mensal, investido, bruto, rendimentoBruto, iof, ir, custodia, liquido, rendimentoLiquido: liquido - investido, aliquotaMediaIr: baseIr > 0 ? ir / baseIr : 0, aplicacoes: lotes.length }
  }
  function poupancaComAportes(inicial, mensal, meses, taxaMensal) {
    if (!Number.isFinite(inicial) || inicial < 0 || !Number.isFinite(mensal) || mensal < 0) return null
    if (!Number.isInteger(meses) || meses < 1 || !Number.isFinite(taxaMensal) || taxaMensal < 0) return null
    if (inicial + mensal <= 0) return null
    const f = 1 + taxaMensal / 100; let saldo = inicial
    for (let m = 1; m <= meses; m++) saldo = saldo * f + mensal
    return saldo
  }
  function evolucaoSelic(e) { if (!simularSelic(e)) return []; return marcos(e.meses).map((m) => { const c = simularSelic({ ...e, meses: m }); return { mes: m, investido: c.investido, bruto: c.bruto, descontos: c.iof + c.ir + c.custodia, liquido: c.liquido } }) }

  // formatos de rendaFixa.ts
  const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const reaisRf = (v) => `R$\u00a0${nf2.format(Math.round(v * 100) / 100)}`
  const pctRf = (v, jaEmPct = false, casas = 2) => `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(jaEmPct ? v : v * 100)}%`

  return { prazoEmDiasRf, irRegressivoRf, iofRegressivoRf, taxaPercentualDoCdiRf, simularRendaFixa, equivalenciaRf, taxaMensalPoupancaRf, simularPoupancaRf, MESES_MAX_CDI, diaDoAporteCdi, taxasDoPercentualCdi, simularCdi, evolucaoCdi, mesesPorExtensoCdi, MESES_MAX_SELIC, taxasTesouroSelic, simularSelic, poupancaComAportes, evolucaoSelic, reaisRf, pctRf }
})();
