/**
 * A agenda de dividendos no desenho novo (D1Dividendos, 07/12/2026).
 *
 * Tudo aqui é conta pura sobre a PaginaMes que o servidor já montou: o
 * número do topo, as barras, a semana, quais linhas ficam à mostra com o
 * "Ver todos" fechado. Nenhuma linha some do HTML: o que fica fechado é
 * escondido por classe (CSS), e o Google lê os 400 pagamentos e os links.
 *
 * O "hoje" vem do servidor (PaginaMes.hoje, o dia da leitura dos avisos no
 * fuso de São Paulo), então o servidor e o navegador desenham igual.
 */
import type { ClasseAgenda, DiaAgenda, EventoAgenda } from './agendaDividendos.ts'

const DIA_SEMANA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const DIA_SEMANA_LONGO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const MES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** Altura da barra mais alta, em px (o quadro: 92). */
export const ALTURA_BARRA = 92
/** Linhas à mostra por dia com a lista fechada: 3 no primeiro dia, 2 nos outros (o quadro). */
export const LINHAS_PRIMEIRO_DIA = 3
export const LINHAS_POR_DIA = 2
/** Dias à mostra com a lista fechada (o quadro: seis). */
export const DIAS_ABERTOS = 6

function partes(iso: string): { y: number, m: number, d: number } {
  const [y, m, d] = iso.split('-').map(Number)
  return { y: y ?? 0, m: m ?? 1, d: d ?? 1 }
}

function diaDaSemana(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay()
}

export function somarDias(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
}

const dois = (n: number) => String(n).padStart(2, '0')

/** '2026-12-07' → 'Segunda, 07/12' (o cabeçalho do dia na tabela). */
export function tituloCurtoDoDia(iso: string): string {
  const { m, d } = partes(iso)
  return `${DIA_SEMANA_LONGO[diaDaSemana(iso)]}, ${dois(d)}/${dois(m)}`
}

/** '2026-11-30' → '30/11'. */
export function diaMesAgenda(iso: string | null): string {
  if (!iso) return ''
  const { m, d } = partes(iso)
  return `${dois(d)}/${dois(m)}`
}

/** '2026-12-21' → '21 de dezembro'. */
export function diaDeMes(iso: string): string {
  const { m, d } = partes(iso)
  return `${d} de ${MES_LONGO[m - 1]}`
}

/** '2026-12-21' → '21 dez'. */
export function diaMesCurto(iso: string | null): string {
  if (!iso) return ''
  const { m, d } = partes(iso)
  return `${d} ${MES_CURTO[m - 1]}`
}

/** 'hoje' | 'amanhã' | null, para o selo do dia. */
export function seloDaAgenda(iso: string, hoje: string): 'hoje' | 'amanhã' | null {
  if (iso === hoje) return 'hoje'
  if (iso === somarDias(hoje, 1)) return 'amanhã'
  return null
}

export interface BarraAgenda {
  chave: string
  rotulo: string
  n: number
  altura: number
  destaque: boolean
  selo: 'hoje' | 'amanhã' | null
}

export interface TopoAgenda {
  modo: 'semana' | 'mes'
  numero: number
  /** as duas linhas ao lado do número */
  frase: [string, string]
  barras: BarraAgenda[]
  /** o que o leitor de tela lê no lugar das barras */
  rotulo: string
}

function altura(n: number, max: number): number {
  if (max <= 0 || n <= 0) return 6
  return Math.max(8, Math.round((n / max) * ALTURA_BARRA))
}

function contarPorDia(dias: DiaAgenda[]): Map<string, number> {
  return new Map(dias.map((d) => [d.data, d.eventos.length]))
}

/**
 * A semana do topo: de segunda a sexta, a que contém hoje (fim de semana: a
 * seguinte). Só conta dia dentro do mês da página. Sem pagamento nela (mês
 * passado, mês futuro, semana vazia), o topo vira o mês inteiro, com uma
 * barra por semana.
 */
export function topoDaAgenda(dias: DiaAgenda[], hoje: string, mes: { nome: string, ano: number, inicio?: string, fim?: string }): TopoAgenda {
  const porDia = contarPorDia(dias)
  const total = dias.reduce((n, d) => n + d.eventos.length, 0)
  const primeiro = dias[0]?.data ?? hoje
  const ultimo = dias[dias.length - 1]?.data ?? hoje
  const inicioMes = mes.inicio ?? `${primeiro.slice(0, 8)}01`
  const fimMes = mes.fim ?? ultimo

  const dow = diaDaSemana(hoje)
  const segunda = dow === 0 ? somarDias(hoje, 1) : dow === 6 ? somarDias(hoje, 2) : somarDias(hoje, 1 - dow)
  const semana = [0, 1, 2, 3, 4].map((i) => somarDias(segunda, i)).filter((d) => d >= inicioMes && d <= fimMes)
  const naSemana = semana.reduce((n, d) => n + (porDia.get(d) ?? 0), 0)

  if (semana.length && naSemana > 0) {
    const max = Math.max(...semana.map((d) => porDia.get(d) ?? 0))
    const proximo = semana.find((d) => d >= hoje) ?? semana[0]!
    const barras = semana.map((d) => {
      const n = porDia.get(d) ?? 0
      return { chave: d, rotulo: `${DIA_SEMANA_CURTO[diaDaSemana(d)]} ${dois(partes(d).d)}`, n, altura: altura(n, max), destaque: d === proximo, selo: seloDaAgenda(d, hoje) }
    })
    const a = semana[0]!
    const b = semana[semana.length - 1]!
    const fala = naSemana === 1 ? 'pagamento nesta semana,' : 'pagamentos nesta semana,'
    const periodo = a === b ? `em ${dois(partes(a).d)} de ${mes.nome}.` : `de ${dois(partes(a).d)} a ${dois(partes(b).d)} de ${mes.nome}.`
    return {
      modo: 'semana',
      numero: naSemana,
      frase: [fala, periodo],
      barras,
      rotulo: `Pagamentos por dia ${periodo.replace(/\.$/, '')}: ${barras.map((x) => `${DIA_SEMANA_LONGO[diaDaSemana(x.chave)]!.toLowerCase()} ${x.n}`).join(', ')}.`,
    }
  }

  // o mês inteiro, uma barra por semana (segunda a domingo, cortada no mês)
  const semanas: { a: string, b: string, n: number }[] = []
  let d = inicioMes
  while (d <= fimMes) {
    const dw = diaDaSemana(d)
    const fimSemana = somarDias(d, dw === 0 ? 0 : 7 - dw)
    const b = fimSemana < fimMes ? fimSemana : fimMes
    let n = 0
    for (let x = d; x <= b; x = somarDias(x, 1)) n += porDia.get(x) ?? 0
    semanas.push({ a: d, b, n })
    d = somarDias(b, 1)
  }
  const comPagamento = semanas.filter((s) => s.n > 0)
  const max = Math.max(0, ...comPagamento.map((s) => s.n))
  const maior = comPagamento.find((s) => s.n === max)
  const barras = comPagamento.map((s) => ({
    chave: s.a,
    rotulo: s.a === s.b ? `${dois(partes(s.a).d)}` : `${dois(partes(s.a).d)} a ${dois(partes(s.b).d)}`,
    n: s.n,
    altura: altura(s.n, max),
    destaque: s === maior,
    selo: null,
  }))
  return {
    modo: 'mes',
    numero: total,
    frase: [total === 1 ? 'pagamento com data' : 'pagamentos com data', `em ${mes.nome} de ${mes.ano}.`],
    barras,
    rotulo: `Pagamentos por semana em ${mes.nome} de ${mes.ano}: ${barras.map((x) => `de ${x.rotulo}, ${x.n}`).join('; ')}.`,
  }
}

export type FiltroAgenda = 'todos' | ClasseAgenda

export interface VistaDoDia {
  data: string
  /** o dia aparece com a lista fechada */
  aberto: boolean
  /** quantas linhas do filtro há no dia ("Ver os N") */
  n: number
  /** por linha (na ordem de dia.eventos): entra no filtro? fica à mostra com a lista fechada? */
  linhas: { noFiltro: boolean, aMostra: boolean }[]
}

/**
 * Com a lista fechada: os seis primeiros dias com linha do filtro, a partir
 * de hoje (mês corrente) ou do dia 1, com 3 linhas no primeiro e 2 nos
 * outros. `diasAbertos` são os dias que a pessoa abriu no "Ver os N".
 * Com `tudo`, todas as linhas do filtro ficam à mostra.
 */
export function vistaDaAgenda(dias: DiaAgenda[], hoje: string, filtro: FiltroAgenda, tudo: boolean, diasAbertos: ReadonlySet<string> = new Set()): VistaDoDia[] {
  const noFiltro = (e: EventoAgenda) => filtro === 'todos' || e.classe === filtro
  const comLinha = dias.filter((d) => d.eventos.some(noFiltro))
  const aPartir = comLinha.findIndex((d) => d.data >= hoje)
  // mês já passado: mostra o começo; senão, de hoje em diante (se sobrar pouco, puxa os dias de antes)
  let inicio = aPartir === -1 ? 0 : aPartir
  if (comLinha.length - inicio < DIAS_ABERTOS) inicio = Math.max(0, comLinha.length - DIAS_ABERTOS)
  const abertos = new Set(comLinha.slice(inicio, inicio + DIAS_ABERTOS).map((d) => d.data))
  const primeiro = comLinha[inicio]?.data
  return dias.map((dia) => {
    const flags = dia.eventos.map(noFiltro)
    const n = flags.filter(Boolean).length
    const diaAberto = tudo || abertos.has(dia.data) || diasAbertos.has(dia.data)
    const limite = tudo || diasAbertos.has(dia.data) ? Infinity : dia.data === primeiro ? LINHAS_PRIMEIRO_DIA : LINHAS_POR_DIA
    let k = 0
    const linhas = flags.map((f) => {
      if (!f) return { noFiltro: false, aMostra: false }
      k += 1
      return { noFiltro: true, aMostra: diaAberto && k <= limite }
    })
    return { data: dia.data, aberto: diaAberto && n > 0, n, linhas }
  })
}

/** "Ver os 49" / "Ver o único": o rótulo do link do dia. */
export function verOsN(n: number): string {
  return n === 1 ? 'Ver o pagamento' : `Ver os ${n}`
}
