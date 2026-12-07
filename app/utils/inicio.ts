/**
 * As contas do Início novo (ZHomeLogada e ZHomeVisitante, 07/12/2026), fora do
 * Vue para o teste ler sem Nuxt. Nada aqui inventa número: dado que falta vira
 * null e a peça some ou diz que não veio.
 *
 *  - proventosDaSemana: o cartão "Quem paga esta semana" do visitante, com os
 *    pagamentos de verdade do /dividends/upcoming (que já inclui o dia de hoje);
 *  - quemMexeuHoje: o cartão "Quem mexeu hoje" de quem assina, do dia de cada
 *    papel no /portfolio/today (o mesmo LinhaDoResultado da /carteira);
 *  - proventosAReceber: o cartão "Proventos" de quem assina, a agenda do
 *    /dividends/upcoming cruzada com a quantidade de cada posição (a mesma
 *    conta da agenda da /carteira: valor por ação × quantidade);
 *  - sugestoesDaCarteira: as três perguntas embaixo da caixa, com os papéis da
 *    própria carteira.
 */
import { nomeDaEmpresa } from './nomeB3.ts'

/* ——— datas, no fuso de São Paulo ——— */

/** 'YYYY-MM-DD' + n dias (meio-dia em UTC: sem pulo de horário de verão) */
export function maisDias(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** 0 = domingo … 6 = sábado */
export function diaDaSemana(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay()
}

/** '07/12' */
export function diaEMesCurto(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

/**
 * A semana do cartão: de hoje até a sexta. No sábado e no domingo, a semana que
 * vem inteira (segunda a sexta). `proxima` diz qual das duas, para o título.
 */
export function janelaDaSemana(hoje: string): { de: string; ate: string; proxima: boolean } {
  const dia = diaDaSemana(hoje)
  if (dia === 6 || dia === 0) {
    const segunda = maisDias(hoje, dia === 6 ? 2 : 1)
    return { de: segunda, ate: maisDias(segunda, 4), proxima: true }
  }
  return { de: hoje, ate: maisDias(hoje, 5 - dia), proxima: false }
}

/* ——— a agenda pública ——— */

export interface ItemDaAgenda {
  ticker: string
  name: string | null
  type?: string | null
  label: string
  rate: number
  payment_date: string
}

export interface DiaDaAgendaApi { date: string; items: ItemDaAgenda[] }

export interface LinhaDaSemana { data: string; dia: string; ticker: string; nome: string; valor: string }
export interface ProventosDaSemana {
  titulo: string
  total: number
  /** "de 07 a 11/12" */
  periodo: string
  linhas: LinhaDaSemana[]
}

const POR_ACAO = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
/** o valor por ação como a B3 publica: 'R$ 0,5669', 'R$ 1,00', 'R$ 0,095' (até 4 casas, no mínimo 2) */
export function valorPorAcao(v: number): string {
  return `R$ ${POR_ACAO.format(v)}`
}

/** "ISA ENERGIA ON      N1" → "Isa Energia"; "FII ABC IMOBCI  ER" → "Abc Imobci" (o nomeDaEmpresa da agenda, sem o "Fii") */
export function nomeDoPagador(bruto: string | null | undefined, ticker: string): string {
  const n = nomeDaEmpresa(String(bruto ?? '')).replace(/^Fii\s+/i, '').replace(/\s+Fii$/i, '').trim()
  return n || ticker
}

/** na mesma data, a ação antes do fundo e o fundo antes do BDR (o quadro mostra ISAE4, KNCR11, MXRF11) */
const ORDEM_DO_TIPO: Record<string, number> = { STOCK: 0, REIT: 1 }

/**
 * Os pagamentos da semana: o total (um por ticker e dia) e três linhas, uma de
 * cada dia diferente sempre que der (o quadro mostra 07/12, 11/12 e 14/12), na
 * ordem da data. Sem pagamento na janela, null: o cartão diz que a agenda não veio.
 */
export function proventosDaSemana(dias: DiaDaAgendaApi[] | null | undefined, hoje: string, n = 3): ProventosDaSemana | null {
  if (!Array.isArray(dias)) return null
  const { de, ate, proxima } = janelaDaSemana(hoje)
  const vistos = new Set<string>()
  const itens: ItemDaAgenda[] = []
  for (const d of dias) {
    for (const it of d?.items ?? []) {
      const data = String(it?.payment_date ?? d.date ?? '').slice(0, 10)
      if (!it?.ticker || !(it.rate > 0) || data < de || data > ate) continue
      const chave = `${it.ticker}|${data}`
      if (vistos.has(chave)) continue
      vistos.add(chave)
      itens.push({ ...it, payment_date: data })
    }
  }
  if (!itens.length) return null
  // a ordem da API dentro do dia fica (sort estável); só o tipo passa na frente
  itens.sort((a, b) => a.payment_date.localeCompare(b.payment_date) || (ORDEM_DO_TIPO[a.type ?? ''] ?? 2) - (ORDEM_DO_TIPO[b.type ?? ''] ?? 2))
  // uma por dia primeiro; se faltar dia, completa com as seguintes
  const escolhidas: ItemDaAgenda[] = []
  const dias1 = new Set<string>()
  for (const it of itens) {
    if (escolhidas.length >= n) break
    if (dias1.has(it.payment_date)) continue
    dias1.add(it.payment_date)
    escolhidas.push(it)
  }
  for (const it of itens) {
    if (escolhidas.length >= n) break
    if (!escolhidas.includes(it)) escolhidas.push(it)
  }
  escolhidas.sort((a, b) => a.payment_date.localeCompare(b.payment_date))
  const mesmoMes = de.slice(5, 7) === ate.slice(5, 7)
  return {
    titulo: proxima ? 'Quem paga na semana que vem' : 'Quem paga esta semana',
    total: itens.length,
    periodo: `de ${mesmoMes ? de.slice(8, 10) : diaEMesCurto(de)} a ${diaEMesCurto(ate)}`,
    linhas: escolhidas.map((it) => ({
      data: it.payment_date,
      dia: diaEMesCurto(it.payment_date),
      ticker: it.ticker,
      nome: nomeDoPagador(it.name, it.ticker),
      valor: valorPorAcao(it.rate),
    })),
  }
}

/* ——— a carteira de quem assina ——— */

export interface LinhaDoDia { ticker: string; nome: string; valor: number | null; diaValor: number | null }

/** Quem mais mexeu no R$ do dia (para cima ou para baixo), no máximo n. Sem o dia de nenhum papel, []. */
export function quemMexeuHoje(linhas: LinhaDoDia[] | null | undefined, n = 3): { ticker: string; nome: string; diaValor: number }[] {
  return (linhas ?? [])
    .filter((l): l is LinhaDoDia & { diaValor: number } => typeof l.diaValor === 'number' && Number.isFinite(l.diaValor) && Math.abs(l.diaValor) >= 0.005)
    .sort((a, b) => Math.abs(b.diaValor) - Math.abs(a.diaValor))
    .slice(0, n)
    .map((l) => ({ ticker: l.ticker, nome: l.nome, diaValor: l.diaValor }))
}

export interface ProventosAReceber {
  /** a soma do que está anunciado para as posições, de hoje em diante */
  total: number
  /** o próximo pagamento (um ticker, uma data) */
  proximo: { ticker: string; data: string; dia: string; valor: number }
  /** a data do último pagamento anunciado (a janela do backend vai até 180 dias) */
  ate: string
}

/**
 * A agenda anunciada × a quantidade de cada posição. Só entra o papel que a
 * pessoa tem e o pagamento de hoje em diante. Sem nenhum, null.
 */
export function proventosAReceber(
  dias: DiaDaAgendaApi[] | null | undefined,
  posicoes: { ticker: string; quantity: number }[] | null | undefined,
  hoje: string,
): ProventosAReceber | null {
  const qtd = new Map<string, number>()
  for (const p of posicoes ?? []) {
    if (p?.ticker && p.quantity > 0) qtd.set(p.ticker.toUpperCase(), (qtd.get(p.ticker.toUpperCase()) ?? 0) + p.quantity)
  }
  if (!qtd.size || !Array.isArray(dias)) return null
  const porPagamento = new Map<string, { ticker: string; data: string; valor: number }>()
  for (const d of dias) {
    for (const it of d?.items ?? []) {
      const q = qtd.get(String(it?.ticker ?? '').toUpperCase())
      const data = String(it?.payment_date ?? d.date ?? '').slice(0, 10)
      if (!q || !(it.rate > 0) || data < hoje) continue
      const chave = `${it.ticker.toUpperCase()}|${data}`
      const atual = porPagamento.get(chave)
      // o mesmo ticker no mesmo dia com dois avisos (dividendo e JCP) soma
      porPagamento.set(chave, { ticker: it.ticker.toUpperCase(), data, valor: (atual?.valor ?? 0) + it.rate * q })
    }
  }
  const lista = [...porPagamento.values()].sort((a, b) => a.data.localeCompare(b.data) || b.valor - a.valor)
  if (!lista.length) return null
  const p = lista[0]!
  return {
    total: lista.reduce((s, x) => s + x.valor, 0),
    proximo: { ...p, dia: diaEMesCurto(p.data) },
    ate: lista[lista.length - 1]!.data,
  }
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/**
 * As três perguntas embaixo da caixa, com a carteira da pessoa: quanto o maior
 * papel pesa, por que quem mais caiu hoje caiu (ou por que quem mais subiu
 * subiu) e quanto entra de provento no mês. O exemplo do campo é a pergunta do
 * papel que mais mexeu.
 */
export function sugestoesDaCarteira(
  linhas: LinhaDoDia[] | null | undefined,
  hoje: string,
): { exemplos: string[]; sugestoes: { texto: string; ticker?: string; icone?: 'calendario' }[] } {
  const ls = linhas ?? []
  const maior = [...ls].filter((l) => typeof l.valor === 'number').sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0))[0]
  const mexeu = quemMexeuHoje(ls, ls.length)
  const caiu = mexeu.filter((l) => l.diaValor < 0)[0]
  const subiu = mexeu.filter((l) => l.diaValor > 0)[0]
  const mes = MESES[Number(hoje.slice(5, 7)) - 1] ?? 'este mês'
  const sugestoes: { texto: string; ticker?: string; icone?: 'calendario' }[] = []
  if (maior) sugestoes.push({ texto: `Quanto ${artigo(maior.nome)} pesa na carteira?`, ticker: maior.ticker })
  const outro = caiu && caiu.ticker !== maior?.ticker ? caiu : subiu && subiu.ticker !== maior?.ticker ? subiu : caiu ?? subiu
  if (outro) sugestoes.push({ texto: `Por que ${artigo(outro.nome)} ${outro.diaValor < 0 ? 'caiu' : 'subiu'}?`, ticker: outro.ticker })
  sugestoes.push({ texto: `Quanto recebo em ${mes}?`, icone: 'calendario' })
  const primeiro = mexeu[0]
  const exemplos = primeiro ? [`Por que ${artigo(primeiro.nome)} ${primeiro.diaValor < 0 ? 'caiu' : 'subiu'} hoje`] : []
  return { exemplos, sugestoes }
}

/** "a Vale", "o Bradesco": o artigo pelo fim do nome; na dúvida, o nome sozinho (ticker, sigla) */
const FEMININAS = new Set(['vale', 'petrobras', 'weg', 'ambev', 'taesa', 'copel', 'sabesp', 'cemig', 'eletrobras', 'gerdau', 'suzano', 'klabin', 'embraer', 'localiza', 'natura', 'b3', 'raízen', 'rede d\'or', 'vibra', 'cosan', 'usiminas', 'braskem', 'equatorial', 'sanepar', 'totvs'])
function artigo(nome: string): string {
  const n = nome.trim()
  if (FEMININAS.has(n.toLowerCase())) return `a ${n}`
  if (!n || /\d/.test(n) || n === n.toUpperCase()) return n
  const ultima = n.split(/\s+/)[0]!.toLowerCase()
  if (/a$/.test(ultima)) return `a ${n}`
  if (/o$/.test(ultima)) return `o ${n}`
  return n
}

const SLUGS_DOS_MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** O link da agenda do mês corrente: '/dividendos/agenda/dezembro-2026', "Agenda de dezembro". */
export function agendaDoMes(hoje: string): { href: string; t: string } {
  const m = Number(hoje.slice(5, 7)) - 1
  return { href: `/dividendos/agenda/${SLUGS_DOS_MESES[m]}-${hoje.slice(0, 4)}`, t: `Agenda de ${MESES[m]}` }
}
