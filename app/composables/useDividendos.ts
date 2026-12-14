/**
 * Dados do /dividendos/[ticker] — landing SEO de proventos (long-tail
 * "dividendos petr4", top orgânico da Redentia antiga).
 *
 * SSR-FIRST como o /asset: o fetch roda no servidor via useAsyncData pra o
 * HTML da 1ª resposta já sair indexável com números reais. Fontes:
 *  - GET /tickers/{t}            → nome + cotação (404 = ticker não existe)
 *  - GET /fundamentals/{t}/overview → DY 12M oficial + asset_type (fii vs ação)
 *  - GET /dividends/{t}          → histórico completo de proventos
 *
 * DY, soma de 12 meses, contagem e barras saem de app/utils/proventos.ts, a
 * MESMA leitura do /asset: data-com (`ex_date`) decide a janela, só renda
 * entra na soma e no DY, amortização aparece à parte, e o DY é o do site
 * (resolveSiteDy), o mesmo número nas duas páginas.
 *
 * Gotchas herdados do PR2 (types/acao.ts): o payload de /dividends vem com a
 * chave literal `"label "` (espaço no fim) e `rate` como string — tratados
 * aqui igual ao useAcao.
 *
 * Regras de existência (thin content é pior que nada):
 *  - profile 404                         → 404
 *  - papel deslistado (envelope `delisted` do perfil, 410 no perfil ou 410
 *    no /dividends) → 410, igual ao /asset (app/utils/delisted.ts)
 *  - histórico VAZIO (fetch ok) + sem DY → 404 (nada pra dizer)
 *  - histórico indisponível (fetch falhou) + sem DY → 503 (transitório;
 *    404 transitório envenenaria o índice do Google)
 *  - histórico vazio/indisponível mas DY existe → renderiza com aviso honesto
 *  - backend INTEIRO fora: PETR4 degrada pro seed (números do design, mesmo
 *    padrão do useAcao); qualquer outro ticker → 503.
 */
import type { AcaoDividendBar, AcaoStatRow, TickerProfileApi } from '~/types/acao'
import type { NuFaqItem } from '~/types/market'
import type { BlocoDividendos } from '~/utils/dividendosBlocos'
import type { BlocoProximos, ParesSegmento } from '~/utils/dividendosExtras'
import type { ProventoRow } from '~/utils/proventos'
import type { RenamedRota } from '~/utils/delisted'

/* ————— tipos do payload ————— */

export interface DivEduSection {
  title: string
  paragraphs: string[]
}

export interface DividendosPayload {
  /**
   * Pregão da cotação usada no DY, 'YYYY-MM-DD' (price_date do perfil). É o
   * dateModified da página — nunca o calendário. null = não declara.
   */
  dataDate?: string | null
  ticker: string
  name: string
  isFii: boolean
  hero: {
    companyLine: string
    sub: string
    stats: AcaoStatRow[]
  }
  /** seção "o que pagou em 12 meses" (stats + barras anuais) — null sem dados */
  resumo: {
    heading: [string, string]
    subtitle: string
    rows: AcaoStatRow[]
    bars: AcaoDividendBar[]
    /** rodapé das barras: renda por ano, ou amortização quando o papel só devolveu capital */
    barsNote: string
    /** fonte e data dos números deste bloco */
    fonte: string
  } | null
  /**
   * Próximo pagamento anunciado (ou parcela a definir). null quando não há.
   * Data ex não é um dia da API: é o pregão seguinte à data com.
   */
  proximo: {
    com: string
    ex: string
    pagamento: string
    linhas: { tipo: string; valor: string }[]
    fonte: string
  } | null
  /**
   * false quando a API respondeu e não há nenhum provento. Fetch que falhou
   * não entra aqui: isso é indisponível, não histórico vazio.
   */
  temHistorico: boolean
  /** tabela do histórico real — null quando não há linhas pra mostrar */
  history: {
    columns: string[]
    rows: string[][]
    note: string
  } | null
  /** aviso honesto quando a tabela não existe (vazio vs indisponível) */
  historyNotice: string | null
  edu: DivEduSection[]
  faq: NuFaqItem[]
  /**
   * H2s de data com, pagamento, valor, último provento, JCP 2026,
   * anunciados de 2027 e dividend yield. Vazio quando o histórico falhou
   * e não há DY: aí não há número honesto para um bloco novo.
   */
  blocos: BlocoDividendos[]
  /** Aviso CVM já usado na agenda. A página mostra uma vez. */
  notaCvm: string
  /** Avisos com data com ou pagamento futuro. Não entra no FAQ. */
  proximos: BlocoProximos
  /** Outras empresas do mesmo industry_category, por volume. Não entra no FAQ. */
  pares: ParesSegmento
  /** simulador de /calculadora/acoes com o ativo preenchido; null se o tipo não é coberto (utils/simulador.ts) */
  simuladorHref: string | null
  /** /quanto-rende/{TICKER} só com renda em 12 meses; sem isso a página é 404 */
  quantoRendeHref: string | null
  /** /calculadora/preco-teto/{TICKER}; null se a página não existe ou segue noindex (utils/preco-teto-pagina.ts) */
  precoTetoHref: string | null
  seo: { title: string; description: string }
}

/* ————— helpers ————— */

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// proventos unitários pequenos (JCP de R$ 0,0213) precisam de mais casas
const nf24 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })

function num(x: unknown): number | null {
  if (x == null) return null
  const n = Number(x)
  return Number.isFinite(n) ? n : null
}

function isoDia(v: unknown): string | null {
  const s = typeof v === 'string' ? v.slice(0, 10) : ''
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null
}

/** '2026-08-20' → '20 ago 2026' (mesmo formato do /asset). */
function dateShortPt(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${Number(d)} ${MONTHS_PT[Number(m) - 1] ?? m} ${y}`
}

/** 'PETROBRAS   PN   N2' → 'Petrobras' (a regra é a do useAcao: utils/nomeB3.ts). */
function prettyName(raw: string, fiiTradingName?: string | null): string {
  if (fiiTradingName) return fiiTradingName
  return nomeDaEmpresa(raw)
}

/* ————— núcleo de dados (real e seed convergem aqui) ————— */

interface Core {
  ticker: string
  name: string
  isFii: boolean
  /** type do ProfileResource (STOCK, REIT, BDR…), decide se o simulador cobre o ativo */
  type: string | null
  price: number | null
  /** 'oficial' = DY do overview · 'sem-renda' = zero porque não houve renda com data com */
  dyBasis: 'oficial' | 'sem-renda' | null
  /** pregão da cotação, 'YYYY-MM-DD' */
  priceDate: string | null
  /** hoje em São Paulo: data da janela de 12 meses */
  hoje: string
  /**
   * Linhas do próximo pagamento (a data mais próxima, ou parcelas a definir).
   * Vazio = a página não destaca um próximo.
   */
  nextRows: { comIso: string | null; payIso: string | null; tipo: string; valor: string }[]
  /**
   * DY 12M em %: o do site (resolveSiteDy, app/utils/proventos.ts), o MESMO
   * número do /asset. 0 = sem provento de renda com data-com em 12 meses.
   */
  dy: number | null
  /**
   * renda de 12M ÷ cotação fecha com o DY (±5%): só então o texto diz que o DY
   * sai da soma. Sem fechar (desdobramento na janela), a soma aparece sozinha.
   */
  dyMatchesSum: boolean
  /** renda com data-com nos últimos 12M (R$ por cota/ação); amortização fora */
  sum12: number
  /** proventos de renda distintos (um por data-com) nos últimos 12M */
  count12: number
  /** amortização com data-com nos últimos 12M (R$ por cota/ação), fora da soma e do DY */
  cap12: number
  /** último pagamento efetivado / próximo anunciado COM data (ISO); parcela a definir fica fora */
  last: string | null
  next: string | null
  /** sem próximo com data, mas com parcela anunciada e pagamento a definir */
  nextPending: boolean
  /** a soma de 12M inclui parcela com pagamento a definir */
  pendingIn12: boolean
  freq: string | null
  bars: AcaoDividendBar[]
  /** o que as barras somam: renda; amortização só quando o papel não teve renda em 12 meses */
  barsKind: 'renda' | 'capital'
  barsNote: string
  strongest: { year: string; valFmt: string } | null
  /** 'ok' = histórico com linhas · 'vazio' = a API respondeu sem nenhuma · 'indisponivel' = o fetch falhou */
  hist: 'ok' | 'vazio' | 'indisponivel'
  /** industry_category do perfil. null se não veio. O cadastro cobre o buraco. */
  segmentoBruto: string | null
  /** linhas da tabela — null = fetch do histórico falhou (indisponível) */
  historyRows: string[][] | null
  /** null = fetch do histórico falhou. [] = a API respondeu sem provento. */
  rows: ProventoRow[] | null
}

function coreFromApi(
  ticker: string,
  profile: TickerProfileApi,
  overview: Record<string, any> | null,
  dividends: Record<string, unknown>[] | null,
): Core {
  const se = overview?.scrape_extras ?? null
  const isFii = se?.asset_type === 'fii' || profile.type === 'REIT'
  // BDR: o nome inteiro da matriz, como no /asset (ver utils/nomeB3.ts).
  const bdrName = se?.asset_type === 'bdr' || profile.type === 'BDR' ? nomeDoBdr(se?.identity?.company_name) : null
  const name = bdrName ?? prettyName(profile.name, se?.fii?.trading_name ?? null)
  const price = profile.market_price

  // Data-com quando a API manda (ex_date), rótulo pelas duas chaves e renda
  // separada de capital: parseProventos (a mesma leitura do /asset).
  const rows = dividends === null ? null : parseProventos(dividends)
  const all = rows ?? []
  const today = spISODate()
  const w = proventos12m(all, today)
  // UM DY no site (D1): o /asset chama o mesmo resolveSiteDy com os mesmos
  // insumos. Até 23/09/2026 o title dizia "R$ 3,10 por ação em 12 meses (DY
  // 1,10%)" no BBDC4 a R$ 18,44: soma de uma fonte, DY de outra.
  const site = resolveSiteDy({ overviewDy: overviewDyOf(overview), price, rows, today })

  // Barras de renda; papel que só devolveu capital em 12 meses (BRIP11,
  // INFB11, ENJU3...) mostra as de amortização, com rodapé próprio, em vez de
  // perder o bloco inteiro (a mesma regra do /asset: proventosChart).
  const chart = proventosChart(all, w, isFii, today)
  // ano mais forte do recorte anual de RENDA (a mesma régua das barras)
  let strongest: Core['strongest'] = null
  for (const b of chart.kind === 'renda' ? chart.bars : []) {
    const v = Number(b.valFmt.replace(/[^\d,]/g, '').replace(',', '.'))
    if (!strongest || v > Number(strongest.valFmt.replace(/[^\d,]/g, '').replace(',', '.'))) {
      strongest = { year: b.year, valFmt: b.valFmt }
    }
  }

  // Tabela: pela data de PAGAMENTO, futuros primeiro, histórico inteiro.
  // Parcela com pagamento a definir (#54) sai como "A definir": no topo, junto
  // dos anunciados, se a data com é dos últimos 12 meses; senão, na data com.
  // O campo da API se chama ex_date, mas é a data com (último dia com direito):
  // bate com last_com_date de /dividends/tickers e com last_date_prior de
  // /dividends/upcoming. A data ex (pregão seguinte) não vem como dia próprio.
  const agenda = proventosAgenda(all, today)
  const cutoff12 = isoMinusDays(today, 365)
  // Anunciados primeiro, o pagamento mais próximo no topo. Depois o passado,
  // do mais recente para o mais antigo.
  const futuro = (d: ProventoRow) => (d.payDate ? d.payDate > today : d.date >= cutoff12)
  const byPay = [...all].sort((a, b) => {
    const fa = futuro(a)
    const fb = futuro(b)
    if (fa !== fb) return fa ? -1 : 1
    if (fa) {
      const ka = a.payDate || '9999-12-31'
      const kb = b.payDate || '9999-12-31'
      return ka.localeCompare(kb) || a.date.localeCompare(b.date)
    }
    const ka = a.payDate || a.date
    const kb = b.payDate || b.date
    return kb.localeCompare(ka)
  })
  const fallbackLabel = isFii ? 'Rendimento' : 'Provento'
  const linha = (d: ProventoRow) => ({
    comIso: d.hasExDate ? d.date : null,
    payIso: d.payDate || null,
    tipo: `${d.label || fallbackLabel}${!d.payDate || d.payDate > today ? ' (anunciado)' : ''}`,
    valor: `R$ ${nf24.format(d.rate)}`,
  })
  const historyRows: string[][] | null = rows === null
    ? null
    : byPay.map((d) => {
        const item = linha(d)
        return [
          item.comIso ? dateShortPt(item.comIso) : 'Não informada',
          item.payIso ? dateShortPt(item.payIso) : 'A definir',
          item.tipo,
          item.valor,
        ]
      })
  const linhasProximas = agenda.next
    ? all.filter((d) => d.payDate === agenda.next)
    : agenda.pendingUpcoming
      ? all.filter((d) => !d.payDate && d.date >= cutoff12)
      : []
  const nextRows = linhasProximas.map(linha)

  return {
    ticker,
    name,
    isFii,
    price,
    dyBasis: site.basis,
    priceDate: isoDia(profile.price_date),
    hoje: today,
    nextRows,
    dy: site.value,
    dyMatchesSum: site.sumMatches,
    sum12: w.income12,
    count12: w.events12,
    cap12: w.capital12,
    last: agenda.last,
    next: agenda.next,
    nextPending: !agenda.next && agenda.pendingUpcoming,
    pendingIn12: agenda.pendingIn12,
    freq: proventosFrequency(w.events12),
    bars: chart.bars,
    barsKind: chart.kind,
    // BDR não paga JCP. O rodapé compartilhado diz "Dividendos + JCP" pra ação.
    barsNote: !isFii && profile.type === 'BDR'
      ? chart.note.replace('Dividendos + JCP', 'Dividendos')
      : chart.note,
    strongest,
    hist: rows === null ? 'indisponivel' : rows.length ? 'ok' : 'vazio',
    historyRows,
    rows,
    type: profile.type ?? null,
    segmentoBruto: segmentoDoPerfil(profile.industry_category),
  }
}

function segmentoDoPerfil(industry: string | null | undefined): string | null {
  const t = String(industry ?? '').trim()
  if (!t || t.toLowerCase() === 'n/a') return null
  return t
}

/* ————— builders de copy (regras honestas; sem travessão em copy pública) ————— */

function buildPayload(c: Core): DividendosPayload {
  const unit = c.isFii ? 'cota' : 'ação'
  // BDR tem texto próprio de pagamento e de imposto: sem JCP e sem a isenção do dividendo daqui
  const isBdr = !c.isFii && c.type === 'BDR'
  const kind = c.isFii ? 'rendimentos' : 'dividendos'
  /** "3 proventos" / "1 rendimento" */
  const evWord = (n: number) => (c.isFii ? (n === 1 ? 'rendimento' : 'rendimentos') : n === 1 ? 'provento' : 'proventos')
  const priceFmt = c.price != null ? `R$ ${nf2.format(c.price)}` : null
  const dyFmt = c.dy != null ? `${nf2.format(c.dy)}%` : null
  const sum12Fmt = c.sum12 > 0 ? `R$ ${nf2.format(c.sum12)}` : null
  const cap12Fmt = c.cap12 > 0 ? `R$ ${nf2.format(c.cap12)}` : null
  // 16 papéis em 23/09/2026 só devolveram capital em 12 meses (BRIP11,
  // INFB11, ENJU3...): "não registrou pagamentos" seria falso.
  const capOnly = c.sum12 <= 0 && cap12Fmt
    ? `${c.ticker} não distribuiu ${kind} nos últimos 12 meses: os ${cap12Fmt} por ${unit} do período foram amortização, devolução do capital investido.`
    : null
  // Sem renda em 12 meses, a frase depende do que se SABE do histórico: com
  // ele fora do ar ou vazio, "não registrou pagamentos" seria afirmação sem base.
  const noRecent = capOnly
    ?? (c.hist === 'ok'
      ? `${c.ticker} não registrou pagamentos nos últimos 12 meses.`
      : c.hist === 'indisponivel'
        ? `O histórico de proventos de ${c.ticker} está temporariamente indisponível.`
        : `Ainda não temos os pagamentos de ${c.ticker} na nossa base de proventos.`)
  const lastFmt = c.last ? dateShortPt(c.last) : null
  const nextFmt = c.next ? dateShortPt(c.next) : null
  const fonteCotacao = c.price != null
    ? `Fonte: Brapi (B3)${c.priceDate ? `, pregão de ${dateShortPt(c.priceDate)}` : ''}.`
    : null
  // DY do overview não cita provedor: a origem não está verificada. O zero
  // calculado da ausência de renda em GET /dividends cita os avisos da B3.
  const fonteDy = c.dy != null && c.dyBasis === 'sem-renda'
    ? `Fonte: avisos de proventos da B3, até ${dateShortPt(c.hoje)}.`
    : null
  const fonteProventos = `Fonte: avisos de proventos da B3, pela data com até ${dateShortPt(c.hoje)}.`
  const comFonte = (texto: string, fonte: string | null) => (fonte ? `${texto} ${fonte}` : texto)
  // DY oficial, soma de 12 meses e cotação que não fecham entre si (±5%):
  // juntos no hero ou no resumo, o leitor divide e acha outro número (BBDC4
  // "1,09% · R$ 2,64 · R$ 18,03" dá 14,6%). Nesse caso a soma sai do hero e do
  // resumo, e onde ela aparece vem marcada como valor pago, sem ajuste.
  const openCalc = c.dy != null && c.dy > 0 && c.sum12 > 0 && !c.dyMatchesSum
  const asPaid = openCalc ? ', valores como foram pagos, sem ajuste' : ''

  /* hero */
  const stats: AcaoStatRow[] = []
  if (dyFmt) stats.push({ l: 'Dividend yield (12M)', v: dyFmt, ...(fonteDy ? { fonte: fonteDy } : {}) })
  if (sum12Fmt && !openCalc) stats.push({ l: c.isFii ? 'Rendimentos (12M)' : 'Proventos (12M)', v: `${sum12Fmt} / ${unit}`, fonte: fonteProventos })
  else if (cap12Fmt && !sum12Fmt) stats.push({ l: 'Amortização (12M)', v: `${cap12Fmt} / ${unit}`, fonte: fonteProventos })
  if (priceFmt && fonteCotacao) stats.push({ l: 'Cotação', v: priceFmt, fonte: fonteCotacao })
  if (nextFmt) stats.push({ l: 'Próximo pagamento', v: nextFmt, fonte: fonteProventos })
  else if (c.nextPending) stats.push({ l: 'Próximo pagamento', v: 'a definir', fonte: fonteProventos })
  else if (lastFmt) stats.push({ l: 'Último pagamento', v: lastFmt, fonte: fonteProventos })

  const heroSub = c.sum12 > 0
    ? openCalc
      ? `${c.name} distribuiu ${c.count12} ${evWord(c.count12)} nos últimos 12 meses. Veja o histórico completo, as datas e o que esperar dos próximos pagamentos.`
      : `${c.name} distribuiu ${sum12Fmt} por ${unit} em ${kind} nos últimos 12 meses. Veja o histórico completo, as datas e o que esperar dos próximos pagamentos.`
    : capOnly
      ? `${capOnly} Veja o histórico completo e as datas de cada pagamento.`
      : c.hist === 'ok'
        ? `${c.name} não registrou pagamentos nos últimos 12 meses. Veja o histórico completo e o dividend yield do papel na B3.`
        : `Veja o dividend yield de ${c.name} e o histórico de proventos do papel na B3.`

  /* resumo 12M */
  let resumo: DividendosPayload['resumo'] = null
  if (c.bars.length) {
    const rows: AcaoStatRow[] = []
    if (dyFmt) rows.push({ l: 'Dividend yield (12M)', v: dyFmt })
    if (sum12Fmt && !openCalc) rows.push({ l: `Total por ${unit} (12M)`, v: sum12Fmt })
    if (cap12Fmt) rows.push({ l: `Amortização por ${unit} (12M)`, v: cap12Fmt })
    if (c.isFii && c.sum12 > 0 && !openCalc) rows.push({ l: 'Média mensal (12M)', v: `R$ ${nf2.format(c.sum12 / 12)}` })
    if (c.freq) rows.push({ l: 'Frequência', v: c.freq })
    if (c.count12 > 0) rows.push({ l: `${c.isFii ? 'Rendimentos' : 'Proventos'} em 12 meses`, v: String(c.count12) })
    if (nextFmt) rows.push({ l: 'Próximo pagamento', v: nextFmt })
    else if (c.nextPending) rows.push({ l: 'Próximo pagamento', v: 'a definir' })
    if (lastFmt && !nextFmt) rows.push({ l: 'Último pagamento', v: lastFmt })
    const fontesResumo = [...new Set([fonteDy, fonteProventos].filter((f): f is string => !!f))]
    resumo = {
      heading: c.barsKind === 'capital'
        ? ['Capital devolvido', 'em 12 meses.']
        : c.isFii && c.freq === 'Mensal' ? ['Renda que cai', 'todo mês.'] : ['O que pagou', 'em 12 meses.'],
      subtitle: c.sum12 > 0
        ? openCalc
          ? `${c.count12} ${evWord(c.count12)} nos últimos 12 meses`
          : `${sum12Fmt} por ${unit} nos últimos 12 meses${c.count12 ? `, em ${c.count12} ${evWord(c.count12)}` : ''}`
        : cap12Fmt
          ? `Sem ${kind} nos últimos 12 meses, e ${cap12Fmt} por ${unit} em amortização`
          : 'Sem pagamentos nos últimos 12 meses',
      rows,
      bars: c.bars,
      barsNote: `${openCalc ? `${c.barsNote} · valores como foram pagos, sem ajuste` : c.barsNote}. ${fonteProventos}`,
      fonte: fontesResumo.join(' '),
    }
  }

  /* próximo pagamento: data com, data ex (pregão seguinte) e data de pagamento */
  let proximo: DividendosPayload['proximo'] = null
  if (c.nextRows.length) {
    const comIsos = [...new Set(c.nextRows.map((r) => r.comIso).filter((d): d is string => !!d))]
    const payIsos = [...new Set(c.nextRows.map((r) => r.payIso).filter((d): d is string => !!d))]
    const comTxt = comIsos.length ? comIsos.map(dateShortPt).join(', ') : 'Não informada'
    const payTxt = payIsos.length ? payIsos.map(dateShortPt).join(', ') : 'A definir'
    const fonteBits = ['Fonte: avisos de proventos da B3.']
    if (comIsos.length === 1) fonteBits.push(`Data com em ${dateShortPt(comIsos[0]!)}.`)
    else if (comIsos.length > 1) fonteBits.push(`Datas com em ${comIsos.map(dateShortPt).join(', ')}.`)
    if (payIsos.length === 1) fonteBits.push(`Data de pagamento em ${dateShortPt(payIsos[0]!)}.`)
    else if (payIsos.length > 1) fonteBits.push(`Datas de pagamento em ${payIsos.map(dateShortPt).join(', ')}.`)
    fonteBits.push('A data ex é o pregão seguinte à data com e não vem como dia separado nesta base.')
    proximo = {
      com: comTxt,
      ex: comIsos.length ? 'Pregão seguinte à data com' : 'Não informada',
      pagamento: payTxt,
      linhas: c.nextRows.map((r) => ({ tipo: r.tipo, valor: r.valor })),
      fonte: fonteBits.join(' '),
    }
  }

  /* tabela do histórico + avisos honestos */
  let history: DividendosPayload['history'] = null
  let historyNotice: string | null = null
  if (c.historyRows && c.historyRows.length) {
    const notaEx = 'A data ex é o pregão seguinte à data com. A base informa a data com e não traz a data ex como dia separado.'
    history = {
      columns: ['Data com', 'Data de pagamento', 'Tipo', `Valor por ${unit}`],
      rows: c.historyRows,
      note: c.isFii
        ? `Valores brutos por cota informados pelo fundo à B3. Rendimentos de FIIs são isentos de IR pra pessoa física dentro das regras do segmento. ${notaEx} ${fonteProventos}`
        : isBdr
          ? `Valores por BDR informados à B3. BDR não paga JCP, e o dividendo dele não tem a isenção do dividendo de ação brasileira. ${notaEx} ${fonteProventos}`
          : `Valores brutos por ação informados à B3. JCP tem 17,5% de IR retido na fonte desde 1º de janeiro de 2026, pelo art. 8º da Lei Complementar 224/2025; dividendos são isentos pra pessoa física até R$ 50 mil por mês de cada empresa. ${notaEx} ${fonteProventos}`,
    }
  } else if (c.historyRows) {
    historyNotice = `Ainda não temos os pagamentos de ${c.ticker} na nossa base de proventos. ${dyFmt ? `O dividend yield de ${dyFmt} acima vem dos dados consolidados de mercado.${fonteDy ? ` ${fonteDy}` : ''}` : 'Assim que houver anúncio novo, ele aparece aqui.'}`
  } else {
    historyNotice = `O histórico detalhado de ${c.ticker} está temporariamente indisponível. ${dyFmt ? `O dividend yield de ${dyFmt} vem dos dados consolidados de mercado.${fonteDy ? ` ${fonteDy}` : ''}` : ''} Tente de novo em alguns minutos.`.trim()
  }

  /* seções educacionais (2-3 h2, adaptadas por tipo) */
  const edu: DivEduSection[] = []
  const freqLower = c.freq ? c.freq.toLowerCase() : null
  if (c.isFii) {
    edu.push({
      title: `Como funcionam os rendimentos de ${c.ticker}`,
      paragraphs: [
        `Por lei (Lei 8.668/93), todo fundo imobiliário distribui no mínimo 95% do lucro apurado no semestre. Na prática, a maioria dos FIIs anuncia um rendimento por cota todos os meses: o fundo divulga o valor, define a data-com (quem tem a cota nesse dia recebe) e paga dias depois, direto na conta da corretora.`,
        c.count12 > 0
          ? `Nos últimos 12 meses, ${c.ticker} distribuiu ${c.count12} ${evWord(c.count12)}${freqLower ? `, uma cadência ${freqLower}` : ''}. Quem compra a cota depois da data com não recebe o rendimento daquele anúncio, entra no ciclo seguinte. ${fonteProventos}`
          : `${noRecent} Vale conferir os relatórios gerenciais e os fatos relevantes do fundo antes de investir esperando renda mensal.`,
      ],
    })
  } else {
    edu.push({
      title: `Como funciona o pagamento de dividendos de ${c.ticker}`,
      paragraphs: [
        isBdr
          ? `${c.name} paga os dividendos no país de origem, e a instituição depositária repassa o valor a quem tem o BDR, convertido em reais e depois do imposto retido lá fora. Por isso o valor por BDR não bate com o anunciado no exterior, e o crédito chega dias depois. BDR não paga JCP, que é figura da lei brasileira.`
          : `${c.name} distribui parte do lucro aos acionistas de duas formas: dividendos, isentos de imposto de renda pra pessoa física até R$ 50 mil por mês de cada empresa, e JCP (juros sobre capital próprio), com 17,5% retidos na fonte. O conselho aprova os pagamentos depois da divulgação dos resultados, define a data-com (quem tem a ação nesse dia recebe) e o valor por ação.`,
        c.count12 > 0
          ? `Nos últimos 12 meses, ${c.ticker} distribuiu ${c.count12} ${evWord(c.count12)}${freqLower ? `, uma cadência ${freqLower}` : ''}. Quem compra a ação depois da data com não recebe o provento daquele anúncio, entra no ciclo seguinte. ${fonteProventos}`
          : `${noRecent} Isso pode refletir um ciclo de lucro fraco, prioridade de caixa pra reduzir dívida ou mudança na política de distribuição, vale acompanhar os fatos relevantes da empresa.`,
      ],
    })
  }
  if (c.sum12 > 0) {
    const p1Bits: string[] = [`Nos últimos 12 meses, ${c.ticker} distribuiu ${sum12Fmt} por ${unit}${asPaid}`]
    if (dyFmt && c.dyMatchesSum) p1Bits.push(`, um dividend yield de ${dyFmt} sobre a cotação`)
    if (c.isFii && !openCalc) p1Bits.push(`, o equivalente a R$ ${nf2.format(c.sum12 / 12)} por cota ao mês na média`)
    p1Bits.push('.')
    if (c.strongest) p1Bits.push(` No recorte anual recente, o ano mais forte foi ${c.strongest.year}, com ${c.strongest.valFmt} por ${unit}.`)
    p1Bits.push(` ${fonteProventos}${fonteDy && c.dyMatchesSum ? ` ${fonteDy}` : ''}`)
    edu.push({
      title: `O histórico de ${c.ticker} em números`,
      paragraphs: [
        p1Bits.join(''),
        `Histórico é retrato, não promessa: proventos dependem de lucro, caixa e decisão ${c.isFii ? 'do gestor' : 'do conselho'} a cada ciclo. Use o número de 12 meses como régua, compare com o gráfico ano a ano acima e desconfie de yield muito acima dos pares.`,
      ],
    })
  }
  // Imposto conferido na fonte em 15/10/2026 (PR #68; o guia
  // imposto-sobre-dividendos é a referência): Lei 15.270/2025 desde 01/01/2026
  // (10% sobre o total acima de R$ 50 mil/mês da mesma empresa), JCP a 17,5%
  // (LC 224/2025) e FII isento só com 100 cotistas ou mais. BDR segue o guia
  // como-investir-em-bdr: sem JCP e sem a isenção do dividendo daqui.
  edu.push(
    c.isFii
      ? {
          title: 'Rendimentos isentos de imposto de renda',
          paragraphs: [
            `Rendimentos mensais de FIIs são isentos de IR pra pessoa física desde que o fundo seja negociado em bolsa, tenha pelo menos 100 cotistas e o investidor detenha menos de 10% das cotas, condições que os grandes fundos listados na B3 cumprem com folga.`,
            `A isenção vale pro rendimento mensal. Ganho de capital na venda das cotas paga 20% sobre o lucro, sem faixa de isenção. A retenção sobre dividendos de ações acima de R$ 50 mil por mês, em vigor desde 2026, não alcança o rendimento de FII.`,
          ],
        }
      : isBdr
        ? {
            title: 'Dividendos de BDR e imposto de renda',
            paragraphs: [
              `O dividendo de BDR não tem a isenção do dividendo de ação brasileira. É rendimento vindo do exterior, com regra própria de tributação e de declaração no Brasil, depois do imposto já retido no país de origem.`,
              `Como a regra muda por lei e pelo país da empresa, confirme a vigente antes de calcular. A venda do BDR com lucro também paga IR, sem a isenção de vendas de até R$ 20 mil por mês que vale pras ações.`,
            ],
          }
        : {
            title: 'Dividendos, JCP e imposto de renda',
            paragraphs: [
              `Desde 2026 (Lei 15.270/2025), dividendos de ações seguem isentos de IR pra pessoa física até R$ 50 mil por mês pagos pela mesma empresa. Acima disso, a empresa retém 10% sobre o total do mês. JCP nunca foi isento: são 17,5% retidos na fonte desde 1º de janeiro de 2026, pelo art. 8º da Lei Complementar 224/2025, sem esse limite, mas no agregado costuma compensar, porque a empresa abate o pagamento como despesa e paga menos imposto corporativo.`,
              `Pra maioria dos investidores, nada muda: R$ 50 mil por mês de uma só empresa fica muito acima do que a carteira típica recebe. Quem soma mais de R$ 600 mil de renda no ano entra também na tributação mínima, apurada na declaração anual.`,
            ],
          },
  )

  /* FAQ (respostas com os dados reais quando existem) */
  const nextComFmt = proximo && proximo.com !== 'Não informada' ? proximo.com : null
  const whenA = c.count12 > 0
    ? `Nos últimos 12 meses, ${c.ticker} distribuiu ${c.count12} ${evWord(c.count12)}${freqLower ? `, uma cadência ${freqLower}` : ''}.${lastFmt ? ` O último pagamento foi em ${lastFmt}.` : ''}${nextFmt ? ` O próximo já anunciado tem pagamento em ${nextFmt}${nextComFmt ? `, com data com em ${nextComFmt}` : ''}. A data ex é o pregão seguinte à data com.` : c.nextPending ? ` Há provento já anunciado com data de pagamento ainda a definir${nextComFmt ? `, e data com em ${nextComFmt}` : ''}.` : ' Novos anúncios saem como fato relevante e aparecem no histórico desta página.'} ${fonteProventos}`
    : `${noRecent} Novos anúncios saem como fato relevante no site de RI e aparecem no histórico desta página.`
  // O DY citado é SEMPRE o mesmo do resto da página e do /asset. A resposta
  // ramifica pelo que a página sabe: a soma só "gera" o DY quando fecha com
  // ele (dyMatchesSum), e soma de 12 meses sem DY não pode virar "sem
  // pagamentos recentes" (a página afirma a soma logo abaixo).
  const capOut = cap12Fmt ? ` A amortização de ${cap12Fmt} por ${unit} no período fica fora da conta, porque devolve capital.` : ''
  const dyA = comFonte(
    c.dy != null && c.sum12 > 0 && c.dyMatchesSum
      ? `O dividend yield de 12 meses de ${c.ticker} é ${dyFmt}: os ${sum12Fmt} por ${unit} em ${c.isFii ? 'rendimentos' : 'proventos'} com data com nos últimos 12 meses, divididos pela cotação.${capOut} O número muda todos os dias com o preço, então use como referência, não como garantia.`
      : c.dy != null && c.dy > 0 && c.sum12 > 0
        // O oficial não fecha com a soma da página. A causa varia (desdobramento
        // na janela, cotação que andou desde o fechamento, número de outra
        // fonte), então o texto descreve as duas contas e não afirma o porquê.
        ? `O dividend yield de 12 meses de ${c.ticker} é ${dyFmt}. O DY oficial é calculado sobre os ${c.isFii ? 'rendimentos' : 'proventos'} com data com nos últimos 12 meses, ajustados, e a cotação do fechamento; a soma da tabela desta página mostra os valores como foram pagos.${capOut} O número muda todos os dias com o preço, então use como referência, não como garantia.`
        : c.dy === 0
          ? `${capOnly ? `${capOnly} Amortização não é rendimento, então` : `${c.ticker} não distribuiu ${kind} com data com nos últimos 12 meses, então`} o dividend yield de 12 meses de ${c.ticker} é zero. Acompanhe a página do ativo pra ver quando a distribuição voltar.`
          : c.dy != null
            ? `O dividend yield de 12 meses de ${c.ticker} é ${dyFmt}, pelos dados consolidados de mercado. ${c.hist === 'indisponivel' ? 'O histórico detalhado de proventos está temporariamente indisponível nesta página.' : `Os pagamentos de ${c.ticker} ainda não estão na nossa base de proventos.`}`
            : c.sum12 > 0
              ? `${c.ticker} distribuiu ${sum12Fmt} por ${unit} em ${kind} nos últimos 12 meses. O dividend yield oficial de 12 meses está indisponível agora. Acompanhe a página do ativo pra ver quando o dado voltar.`
              : `O dividend yield de 12 meses de ${c.ticker} está indisponível agora. Acompanhe a página do ativo pra ver quando o dado voltar.`,
    c.dy === 0 || c.dyBasis === 'sem-renda' ? fonteProventos : fonteDy,
  )
  const howMuchA = comFonte(
    c.sum12 > 0
      ? `${c.ticker} distribuiu ${sum12Fmt} por ${unit} em ${kind} nos últimos 12 meses${asPaid}${c.count12 ? `, em ${c.count12} ${evWord(c.count12)}` : ''}.${c.isFii && !openCalc ? ` Na média, R$ ${nf2.format(c.sum12 / 12)} por cota ao mês.` : ''}${cap12Fmt ? ` Fora isso, devolveu ${cap12Fmt} por ${unit} em amortização, que é capital de volta e fica fora do dividend yield.` : ''} A soma conta pela data com: quem tinha a ${unit} nesse dia tem direito ao provento, mesmo que o pagamento caia depois${c.pendingIn12 ? ' ou ainda esteja a definir' : ''}. A tabela desta página lista cada pagamento com data com, data de pagamento, tipo e valor.`
      : capOnly
        ? `${capOnly} Amortização não é rendimento, então fica fora do dividend yield. A tabela desta página lista cada pagamento com data com, data de pagamento, tipo e valor.`
        : c.hist === 'ok'
          ? `${c.ticker} não pagou proventos nos últimos 12 meses. O histórico completo da página mostra os anos anteriores quando existem.`
          : `${noRecent} Assim que houver pagamento registrado, ele aparece aqui.`,
    fonteProventos,
  )

  const blocosPack = montarBlocosDividendos({
    ticker: c.ticker,
    isFii: c.isFii,
    isBdr,
    rows: c.rows,
    dy: c.dy,
    dyBasis: c.dyBasis,
    dyMatchesSum: c.dyMatchesSum,
    price: c.price,
    priceDate: c.priceDate,
    hoje: c.hoje,
  })

  const faq: NuFaqItem[] = [
    { q: `Quando o ${c.ticker} paga ${kind}?`, a: whenA },
    { q: `Qual o dividend yield de ${c.ticker}?`, a: dyA },
    { q: `Quanto o ${c.ticker} pagou nos últimos 12 meses?`, a: howMuchA },
    c.isFii
      ? {
          q: `Os rendimentos de ${c.ticker} são isentos de IR?`,
          a: `Sim. Rendimentos de FIIs são isentos de imposto de renda pra pessoa física desde que o fundo seja listado em bolsa, tenha 100 ou mais cotistas e o investidor detenha menos de 10% das cotas. A isenção vale pro rendimento mensal; ganho de capital na venda das cotas paga 20%, sem faixa de isenção.`,
        }
      : {
          q: `Os dividendos de ${c.ticker} pagam imposto de renda?`,
          a: isBdr
            ? `Sim. O dividendo de BDR não tem a isenção do dividendo de ação brasileira: chega depois do imposto retido no país de origem e entra como rendimento do exterior, com regra própria de tributação e de declaração no Brasil. BDR não paga JCP.`
            : `Até R$ 50 mil por mês pagos pela mesma empresa, não: o dividendo segue isento pra pessoa física. Acima disso, desde 2026 (Lei 15.270/2025), a empresa retém 10% sobre o total do mês. JCP tem 17,5% retidos na fonte desde 1º de janeiro de 2026, pelo art. 8º da Lei Complementar 224/2025, sem limite de isenção.`,
        },
    ...blocosPack.faq,
    {
      q: `Onde acompanhar os próximos pagamentos de ${c.ticker}?`,
      a: `Os anúncios oficiais saem como fato relevante no site de RI e no sistema da CVM. Esta página consolida o histórico com dados da B3, e a página do ativo na Aportou traz cotação, fundamentos, notícias e a leitura da IA da Aportou sobre ${c.ticker}.`,
    },
  ]

  /* SEO. O número fica na description e na página: o title tem 50 caracteres
     antes de " · Aportou" e não cabe ticker, ano, valor e DY juntos. */
  const descBits: string[] = []
  if (c.sum12 > 0) descBits.push(`${c.ticker} distribuiu ${sum12Fmt} por ${unit} em ${kind} nos últimos 12 meses${dyFmt && c.dyMatchesSum ? `, dividend yield de ${dyFmt}` : ''}.`)
  else if (capOnly) descBits.push(capOnly)
  else if (c.dy === 0) descBits.push(`${c.ticker} não distribuiu ${kind} nos últimos 12 meses.`)
  else if (dyFmt) descBits.push(`Dividend yield de ${c.ticker}: ${dyFmt}.`)
  else descBits.push(`Proventos de ${c.name} (${c.ticker}) na B3.`)
  descBits.push(`Veja o histórico completo, datas e próximos pagamentos de ${c.name}.`)

  return {
    ticker: c.ticker,
    name: c.name,
    isFii: c.isFii,
    hero: { companyLine: `${c.name} · ${c.ticker}`, sub: heroSub, stats },
    resumo,
    proximo,
    temHistorico: c.hist !== 'vazio',
    history,
    historyNotice,
    edu,
    faq,
    blocos: blocosPack.blocos,
    notaCvm: blocosPack.notaCvm,
    proximos: montarProximosPagamentos({
      rows: c.rows,
      hoje: c.hoje,
      unidade: c.isFii ? 'cota' : isBdr ? 'BDR' : 'ação',
    }),
    pares: montarParesSegmento(c.ticker, c.segmentoBruto),
    simuladorHref: simuladorAcoesHref(c.ticker, c.type),
    quantoRendeHref: c.sum12 > 0 ? `/quanto-rende/${c.ticker}` : null,
    precoTetoHref: hrefPrecoTetoDeDividendos({ ticker: c.ticker, type: c.type, renda12m: c.sum12 }),
    seo: {
      title: tituloDividendos(c.ticker, c.name),
      description: descBits.join(' '),
    },
  }
}

/* ————— seed do design (PETR4) — só pra backend 100% offline ————— */

function petr4Seed(): DividendosPayload {
  return buildPayload({
    ticker: 'PETR4',
    name: 'Petrobras',
    isFii: false,
    type: 'STOCK',
    price: 38.25,
    dyBasis: 'oficial',
    priceDate: null,
    hoje: spISODate(),
    nextRows: [],
    dy: 6.95,
    dyMatchesSum: true,
    sum12: 2.66,
    count12: 4,
    cap12: 0,
    barsKind: 'renda',
    barsNote: 'Dividendos + JCP por ação, por ano · 2026 considera os últimos 12 meses',
    hist: 'indisponivel',
    last: null,
    next: '2026-08-21',
    nextPending: false,
    pendingIn12: false,
    freq: 'Trimestral',
    bars: [
      { year: '2021', valFmt: 'R$ 2,10', hPct: 30.7, current: false },
      { year: '2022', valFmt: 'R$ 6,84', hPct: 100, current: false },
      { year: '2023', valFmt: 'R$ 4,25', hPct: 62.1, current: false },
      { year: '2024', valFmt: 'R$ 2,91', hPct: 42.5, current: false },
      { year: '2025', valFmt: 'R$ 2,52', hPct: 36.8, current: false },
      { year: '2026', valFmt: 'R$ 2,66', hPct: 38.9, current: true },
    ],
    strongest: { year: '2022', valFmt: 'R$ 6,84' },
    historyRows: null, // sem histórico inventado: aviso honesto no lugar da tabela
    rows: null,
    segmentoBruto: null,
  })
}

/* ————— carga SSR ————— */

function statusOf(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

/**
 * Pra onde vai o 301 do código trocado no /dividendos: o /dividendos do código
 * novo só se ele tiver provento. Sem provento, aquela página é 404 com noindex
 * (REAG3 → ARND3 em 29/09/2026: /dividends/ARND3 = `{data: []}`), então o 301
 * vai pro /asset do código novo. 1 GET dos dividends do DESTINO; 404/410 dele
 * também é "sem provento". Checagem que falhou (rede, 5xx, 429) mantém o
 * /dividendos: erro transitório não decide rota.
 */
async function rotaDoCodigoNovo(base: string, novo: string): Promise<RenamedRota> {
  try {
    const r = await acaoFetchDividends(base, novo)
    return parseProventos(r?.data).length > 0 ? 'mesma' : 'asset'
  } catch (e) {
    const status = statusOf(e)
    return status === 404 || status === 410 ? 'asset' : 'mesma'
  }
}

async function loadDividendos(base: string, ticker: string): Promise<DividendosPayload> {
  let res: Awaited<ReturnType<typeof acaoFetchProfile>>
  try {
    res = await acaoFetchProfile(base, ticker)
  } catch (e) {
    const status = statusOf(e)
    if (status === 404) {
      throw createError({ statusCode: 404, statusMessage: `Ativo ${ticker} não encontrado` })
    }
    // Mesmo veredito do /asset: se o perfil um dia responder 410, "saiu da
    // B3" não pode virar "nosso servidor caiu".
    if (status === 410) {
      throw delistedError(ticker, delistedAtOfError(e))
    }
    // o seed do design só no dev (em produção era provento inventado com cache público)
    if (ticker === 'PETR4' && import.meta.dev) return petr4Seed()
    throw createError({ statusCode: 503, statusMessage: 'Dados temporariamente indisponíveis' })
  }

  // SINAL PRIMÁRIO do deslistado (o mesmo do useAcao): perfil 200 com
  // `delisted: true` no envelope. Até 23/09/2026 esta página não olhava o
  // envelope, o /dividends e o /overview respondiam 410, os dois viravam
  // "indisponível" e a regra de existência abaixo servia 503 — BRFS3, JBSS3,
  // NEOE3, MOAR3, ELMD3, BCFF11, MFAI11 e AXIA5 diziam ao Google "volte
  // depois" sobre páginas que não voltam.
  if (isDelistedEnvelope(res)) {
    throw delistedError(ticker, delistedAtOf(res))
  }
  // Código trocado (rename/merger): 301 pro código novo, mesma regra do /asset
  // (app/utils/delisted.ts → renamedTargetOf). A página de destino depende de
  // o código novo ter provento: ver rotaDoCodigoNovo.
  const renamedTo = renamedTargetOf(res, ticker)
  if (renamedTo) throw renamedError(ticker, renamedTo, await rotaDoCodigoNovo(base, renamedTo))
  const profile: TickerProfileApi = res.data

  const [overviewR, dividendsR] = await Promise.allSettled([
    acaoFetchOverview(base, ticker),
    acaoFetchDividends(base, ticker),
  ])

  // CINTO-E-SUSPENSÓRIO: o histórico de proventos é a espinha desta página
  // (o papel da série de preços no /asset). 410 nele é o backend afirmando a
  // deslistagem mesmo que o envelope do perfil não tenha vindo marcado.
  // 410 só no overview NÃO derruba: o DY é complemento, e a regra de
  // existência abaixo já decide o que fazer sem ele.
  if (dividendsR.status === 'rejected' && statusOf(dividendsR.reason) === 410) {
    throw delistedError(ticker, delistedAtOfError(dividendsR.reason))
  }
  const overview = overviewR.status === 'fulfilled' ? overviewR.value?.data ?? null : null
  const dividends = dividendsR.status === 'fulfilled'
    ? ((dividendsR.value?.data ?? []) as unknown as Record<string, unknown>[])
    : null

  const core = coreFromApi(ticker, profile, overview, dividends)

  // Regras de existência: ticker existe mas nunca pagou E não tem DY → 404
  // (thin content). O 404 já sai com noindex, follow (app/error.vue). Se o
  // histórico está vazio mas há DY, a página renderiza e o robots da página
  // pede noindex, follow. Histórico só INDISPONÍVEL (fetch falhou) sem DY → 503.
  const hasAnyDividend = (core.historyRows?.length ?? 0) > 0 || core.bars.length > 0
  if (!hasAnyDividend && core.dy == null) {
    if (dividends === null) {
      throw createError({ statusCode: 503, statusMessage: 'Dados temporariamente indisponíveis' })
    }
    throw createError({ statusCode: 404, statusMessage: `${ticker} não tem histórico de proventos` })
  }

  const priceDate = typeof profile.price_date === 'string' ? profile.price_date.slice(0, 10) : ''
  return { ...buildPayload(core), dataDate: /^\d{4}-\d{2}-\d{2}$/.test(priceDate) ? priceDate : null }
}

/* ————— composable ————— */

export async function useDividendos(ticker: string) {
  const config = useRuntimeConfig()
  // Server: URL direta do Laravel (sem loopback no próprio Nitro).
  // Client: proxy same-origin /api/backend (zero CORS).
  const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  const clientBase = '/api/backend'

  const { data, error } = await useAsyncData<DividendosPayload>(
    `dividendos:${ticker}`,
    () => loadDividendos(import.meta.server ? serverBase : clientBase, ticker),
  )

  return { data, error }
}
