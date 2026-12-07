/**
 * A tabela da /carteira de quem assina (K1Carteira, 07/12/2026): a carteira
 * vira a lista dos ativos, agrupada por classe, por conta ou por quem mexeu
 * hoje, e cada linha abre a gaveta do ativo. Aqui mora a conta, sem Vue:
 *
 *  - `montarAtivos`: uma linha por posição do /portfolio, com o dia do
 *    /portfolio/today, o preço médio e o banco (o "Por conta");
 *  - `juntarPorTicker`: o mesmo papel em dois bancos vira uma linha só nas
 *    visões por classe e por dia (o preço médio pondera pela quantidade, e só
 *    sai quando todos os pedaços têm preço médio);
 *  - `fatiasPorClasse`: a barra do topo azul (Ações, Fundos imobiliários, ETFs,
 *    Renda fixa, Cripto, Outros), na ordem do esboço;
 *  - `gruposDaTabela`: os grupos de cada visão, com o peso de cada linha;
 *  - `avisosDoAtivo`: os avisos do motor que falam de um ativo. O motor põe o
 *    ticker na chave do aviso ('datacom:PETR4:2026-12-10', 'fato.relevante:
 *    VALE3:…', 'sobreposicao:ITUB:2026-12'): o texto e o limite são os dele,
 *    nunca os do esboço ("Passou da linha de 15%" não existe no motor);
 *  - `perguntasDaGaveta`: as duas perguntas prontas da gaveta, sem conselho de
 *    compra ou venda.
 * Nunca número inventado: sem o dia, a coluna Hoje fica vazia; sem preço
 * médio, a gaveta não mostra o preço médio.
 */
import type { PortfolioPositionApi, PortfolioTodayApi } from '~/types/home'
import type { AtivoDaCarteira } from '~/types/carteira'
import type { Aviso } from '~/types/carteiraVisao'

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** o valor da posição: o current_value, senão preço × quantidade (a mesma regra de utils/portfolio.ts) */
function valorDa(p: PortfolioPositionApi): number {
  const v = num(p.current_value)
  if (v != null) return v
  const preco = num(p.current_price)
  return preco != null ? preco * (num(p.quantity) ?? 0) : 0
}

/** Uma linha por posição com valor, a maior primeiro. */
export function montarAtivos(portfolio: PortfolioPositionApi[] | null | undefined, today: PortfolioTodayApi | null | undefined): AtivoDaCarteira[] {
  const dia = new Map<string, { valor: number; pct: number }>()
  for (const p of today?.positions ?? []) {
    const v = num(p.day_change_amount), pct = num(p.day_change_pct)
    if (v != null && pct != null) dia.set(p.ticker.toUpperCase(), { valor: v, pct })
  }
  const out: AtivoDaCarteira[] = []
  for (const p of portfolio ?? []) {
    const valor = valorDa(p)
    if (!(valor > 0)) continue
    const quantidade = num(p.quantity) ?? 0
    const pm = num(p.average_price)
    const d = dia.get(p.ticker.toUpperCase())
    out.push({
      ticker: p.ticker,
      nome: (p.name || p.ticker).trim(),
      classe: p.asset_class ?? 'STOCK',
      valor,
      quantidade,
      precoMedio: pm != null && pm > 0 ? pm : null,
      instituicao: p.institution_name?.trim() || null,
      // o dia do /today vale para o papel inteiro; com o mesmo papel em dois bancos, o R$ do dia vai pela fração
      diaPct: d?.pct ?? null,
      diaValor: d ? d.valor : null,
    })
  }
  // o R$ do dia do /today é do papel somado: dividido entre os bancos pelo valor de cada pedaço
  const somaPorTicker = new Map<string, number>()
  for (const a of out) somaPorTicker.set(a.ticker.toUpperCase(), (somaPorTicker.get(a.ticker.toUpperCase()) ?? 0) + a.valor)
  for (const a of out) {
    const soma = somaPorTicker.get(a.ticker.toUpperCase()) ?? a.valor
    if (a.diaValor != null && soma > 0 && soma !== a.valor) a.diaValor = (a.diaValor * a.valor) / soma
  }
  return out.sort((a, b) => b.valor - a.valor)
}

/** O mesmo papel em mais de um banco vira uma linha. */
export function juntarPorTicker(ativos: AtivoDaCarteira[]): AtivoDaCarteira[] {
  const porTicker = new Map<string, AtivoDaCarteira[]>()
  for (const a of ativos) {
    const k = a.ticker.toUpperCase()
    if (!porTicker.has(k)) porTicker.set(k, [])
    porTicker.get(k)!.push(a)
  }
  const out: AtivoDaCarteira[] = []
  for (const partes of porTicker.values()) {
    const [p0] = partes
    if (partes.length === 1) { out.push({ ...p0! }); continue }
    const quantidade = partes.reduce((s, p) => s + p.quantidade, 0)
    const todosComPm = partes.every((p) => p.precoMedio != null) && quantidade > 0
    const diaValores = partes.map((p) => p.diaValor)
    const bancos = [...new Set(partes.map((p) => p.instituicao).filter((x): x is string => !!x))]
    out.push({
      ...p0!,
      valor: partes.reduce((s, p) => s + p.valor, 0),
      quantidade,
      precoMedio: todosComPm ? partes.reduce((s, p) => s + (p.precoMedio as number) * p.quantidade, 0) / quantidade : null,
      instituicao: bancos.length === 1 ? bancos[0]! : bancos.length ? bancos.join(', ') : null,
      diaValor: diaValores.every((v) => v != null) ? diaValores.reduce((s, v) => s + (v as number), 0) : null,
    })
  }
  return out.sort((a, b) => b.valor - a.valor)
}

/* ————— as classes (a barra do topo e o "Por classe") ————— */

export interface ClasseDaTabela {
  id: 'acoes' | 'fiis' | 'etfs' | 'rf' | 'cripto' | 'outros'
  nome: string
  /** o nome na legenda estreita do celular ("FIIs") */
  curto: string
  cor: string
}

export const CLASSES_DA_TABELA: ClasseDaTabela[] = [
  { id: 'acoes', nome: 'Ações', curto: 'Ações', cor: 'var(--nu-alloc-stock)' },
  { id: 'fiis', nome: 'Fundos imobiliários', curto: 'FIIs', cor: 'var(--nu-alloc-fii)' },
  { id: 'etfs', nome: 'ETFs', curto: 'ETFs', cor: 'var(--nu-sage)' },
  { id: 'rf', nome: 'Renda fixa', curto: 'Renda fixa', cor: 'var(--nu-alloc-fixed)' },
  { id: 'cripto', nome: 'Cripto', curto: 'Cripto', cor: 'var(--nu-alloc-crypto)' },
  { id: 'outros', nome: 'Outros', curto: 'Outros', cor: 'var(--nu-sand-3)' },
]

/** a classe da tabela pelo asset_class do /portfolio */
export function classeDaTabela(classe: string): ClasseDaTabela {
  const c = classe.toUpperCase()
  const id: ClasseDaTabela['id'] = c === 'STOCK' || c === 'BDR' ? 'acoes'
    : c === 'REIT' ? 'fiis'
      : c === 'ETF' ? 'etfs'
        : c === 'TREASURY' || c === 'FIXED_INCOME' ? 'rf'
          : c === 'CRYPTO' ? 'cripto'
            : 'outros'
  return CLASSES_DA_TABELA.find((x) => x.id === id)!
}

export interface FatiaDaClasse extends ClasseDaTabela {
  valor: number
  /** 0 a 100 */
  pct: number
}

/** As fatias da barra do topo, na ordem do esboço, só as que têm dinheiro. */
export function fatiasPorClasse(ativos: AtivoDaCarteira[]): FatiaDaClasse[] {
  const total = ativos.reduce((s, a) => s + a.valor, 0)
  if (!(total > 0)) return []
  const soma = new Map<string, number>()
  for (const a of ativos) {
    const c = classeDaTabela(a.classe)
    soma.set(c.id, (soma.get(c.id) ?? 0) + a.valor)
  }
  return CLASSES_DA_TABELA.filter((c) => (soma.get(c.id) ?? 0) > 0).map((c) => ({ ...c, valor: soma.get(c.id)!, pct: (soma.get(c.id)! / total) * 100 }))
}

/* ————— os grupos da tabela ————— */

export type ModoDaTabela = 'classe' | 'conta' | 'mexeu'

export interface LinhaDaTabela extends AtivoDaCarteira {
  /** única na tabela (o mesmo papel aparece uma vez por banco no "Por conta") */
  chave: string
  /** o peso na carteira, de 0 a 100 */
  pct: number
  /** algum aviso do motor que pede atenção fala deste ativo */
  atencao: boolean
}

export interface GrupoDaTabela {
  id: string
  nome: string
  /** a bolinha do grupo; null no "Quem mexeu hoje" (o grupo diz pela seta) */
  cor: string | null
  tom?: 'alta' | 'queda' | 'neutro'
  valor: number
  pct: number
  linhas: LinhaDaTabela[]
}

function linhaDe(a: AtivoDaCarteira, total: number, atencao: Set<string>, chave: string): LinhaDaTabela {
  return { ...a, chave, pct: total > 0 ? (a.valor / total) * 100 : 0, atencao: atencao.has(a.ticker.toUpperCase()) }
}

function grupo(id: string, nome: string, cor: string | null, linhas: LinhaDaTabela[], total: number, tom?: GrupoDaTabela['tom']): GrupoDaTabela {
  const valor = linhas.reduce((s, l) => s + l.valor, 0)
  return { id, nome, cor, tom, valor, pct: total > 0 ? (valor / total) * 100 : 0, linhas }
}

/**
 * Os grupos de cada visão. `ativos` são as posições como vieram (uma por
 * banco); `atencao`, os tickers com aviso que pede atenção (em maiúsculas).
 */
export function gruposDaTabela(ativos: AtivoDaCarteira[], modo: ModoDaTabela, atencao: Set<string> = new Set()): GrupoDaTabela[] {
  const total = ativos.reduce((s, a) => s + a.valor, 0)
  if (modo === 'conta') {
    const porBanco = new Map<string, AtivoDaCarteira[]>()
    for (const a of ativos) {
      const b = a.instituicao ?? 'Sem banco informado'
      if (!porBanco.has(b)) porBanco.set(b, [])
      porBanco.get(b)!.push(a)
    }
    return [...porBanco.entries()]
      .map(([b, lista]) => grupo(`conta:${b}`, b, null, lista.sort((x, y) => y.valor - x.valor).map((a) => linhaDe(a, total, atencao, `${a.ticker}@${b}`)), total))
      .sort((x, y) => (x.nome === 'Sem banco informado' ? 1 : y.nome === 'Sem banco informado' ? -1 : y.valor - x.valor))
  }
  const juntos = juntarPorTicker(ativos)
  if (modo === 'mexeu') {
    const linhas = juntos.map((a) => linhaDe(a, total, atencao, a.ticker))
    const subiram = linhas.filter((l) => l.diaPct != null && l.diaPct > 0).sort((x, y) => y.diaPct! - x.diaPct!)
    const cairam = linhas.filter((l) => l.diaPct != null && l.diaPct < 0).sort((x, y) => x.diaPct! - y.diaPct!)
    const parados = linhas.filter((l) => l.diaPct === 0)
    const semPreco = linhas.filter((l) => l.diaPct == null)
    return [
      grupo('mexeu:subiram', 'Subiram hoje', null, subiram, total, 'alta'),
      grupo('mexeu:cairam', 'Caíram hoje', null, cairam, total, 'queda'),
      grupo('mexeu:parados', 'Ficaram iguais', null, parados, total, 'neutro'),
      grupo('mexeu:sem-preco', 'Sem preço do dia', null, semPreco, total, 'neutro'),
    ].filter((g) => g.linhas.length)
  }
  const porClasse = new Map<string, LinhaDaTabela[]>()
  for (const a of juntos) {
    const c = classeDaTabela(a.classe)
    if (!porClasse.has(c.id)) porClasse.set(c.id, [])
    porClasse.get(c.id)!.push(linhaDe(a, total, atencao, a.ticker))
  }
  return CLASSES_DA_TABELA.filter((c) => porClasse.has(c.id)).map((c) => grupo(`classe:${c.id}`, c.nome, c.cor, porClasse.get(c.id)!, total))
}

/** A visão faz sentido com estes dados? (o "Por conta" pede banco; o "Quem mexeu hoje", o dia) */
export function modosDisponiveis(ativos: AtivoDaCarteira[]): ModoDaTabela[] {
  const m: ModoDaTabela[] = ['classe']
  if (ativos.some((a) => a.instituicao)) m.push('conta')
  if (ativos.some((a) => a.diaPct != null)) m.push('mexeu')
  return m
}

/** a largura da barra de peso (0 a 100): a escala vai até 20% da carteira, ou até o maior peso, se passar */
export function larguraDoPeso(pct: number, maior: number): number {
  const teto = Math.max(20, maior)
  return Math.max(0, Math.min(100, (pct / teto) * 100))
}

/* ————— os avisos de um ativo ————— */

/** os pedaços da chave do aviso que podem ser um ticker ('ideia.troca_dy:VALE3-TAEE11:2026-12' → VALE3, TAEE11) */
function pedacosDaChave(id: string): string[] {
  return id.split(':').slice(1).flatMap((p) => p.split(/[-.]/)).map((p) => p.trim().toUpperCase()).filter(Boolean)
}

/** a raiz do ticker (ITUB4 → ITUB), que o detector de sobreposição usa na chave */
function raiz(ticker: string): string | null {
  const t = ticker.toUpperCase()
  const r = t.replace(/\d{1,2}$/, '')
  return r !== t && r.length >= 4 ? r : null
}

/** Os avisos do motor que falam deste ativo, na ordem do motor. */
export function avisosDoAtivo(avisos: Aviso[] | null | undefined, ticker: string): Aviso[] {
  const t = ticker.toUpperCase()
  const r = raiz(t)
  return (avisos ?? []).filter((a) => {
    if (a.detector.startsWith('conexao')) return false
    const p = pedacosDaChave(a.id)
    return p.includes(t) || (!!r && a.detector === 'sobreposicao' && p.includes(r))
  })
}

/** O aviso pede atenção (a gravidade do motor), e não é só bom saber. */
export function pedeAtencao(a: Pick<Aviso, 'gravidade'>): boolean {
  return a.gravidade === 'alta' || a.gravidade === 'media'
}

/** Os tickers (em maiúsculas) com aviso que pede atenção, entre os da carteira. */
export function tickersComAtencao(avisos: Aviso[] | null | undefined, tickers: string[]): Set<string> {
  const out = new Set<string>()
  for (const t of tickers) if (avisosDoAtivo(avisos, t).some(pedeAtencao)) out.add(t.toUpperCase())
  return out
}

/* ————— a gaveta ————— */

/**
 * As duas perguntas prontas da gaveta. A primeira olha o ano (quando a série
 * de 12 meses já chegou); a segunda, o que o ativo paga. Sem artigo antes do
 * nome ("a Vale", "o Itaú"): o ticker não tem gênero.
 */
export function perguntasDaGaveta(a: Pick<AtivoDaCarteira, 'ticker' | 'nome' | 'classe'>, variacao12m: number | null = null): [string, string] {
  const c = classeDaTabela(a.classe).id
  const quem = c === 'rf' ? a.nome : a.ticker.toUpperCase()
  const primeira = variacao12m == null
    ? `O que mexeu com ${quem} nos últimos 12 meses?`
    : `Por que ${quem} ${variacao12m < 0 ? 'caiu' : 'subiu'} ${Math.abs(variacao12m) >= 20 ? 'tanto ' : ''}em 12 meses?`
  const segunda = c === 'rf' ? `Quando ${quem} vence e quanto rende?`
    : c === 'cripto' ? `Quanto ${quem} pesa no risco da minha carteira?`
      : `Quanto ${quem} paga de proventos?`
  return [c === 'rf' ? `Quanto ${quem} rendeu até aqui?` : primeira, segunda]
}

/** A variação, em %, entre o primeiro e o último preço da série (null com menos de dois pontos). */
export function variacaoDaSerie(serie: { v: number }[]): number | null {
  const pontos = serie.filter((p) => Number.isFinite(p.v) && p.v > 0)
  if (pontos.length < 2) return null
  return (pontos[pontos.length - 1]!.v / pontos[0]!.v - 1) * 100
}

/** O caminho SVG da linha de 12 meses e a área embaixo dela, numa caixa `l` × `a`. */
export function trilhaDaSerie(serie: { v: number }[], l: number, a: number, folga = 4): { linha: string; area: string } | null {
  const v = serie.map((p) => p.v).filter((x) => Number.isFinite(x))
  if (v.length < 2) return null
  const min = Math.min(...v), max = Math.max(...v)
  const amp = max - min || 1
  const pts = v.map((x, i) => [(i / (v.length - 1)) * l, folga + (1 - (x - min) / amp) * (a - folga * 2)] as const)
  const linha = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return { linha, area: `${linha} L${l} ${a} L0 ${a} Z` }
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** "Preços do pregão de sexta, 04/12/2026." a partir do 'AAAA-MM-DD' do /portfolio/today */
export function linhaDosPrecos(data: string | null | undefined): string | null {
  const m = data?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!))
  return `Preços do pregão de ${DIAS[d.getUTCDay()]}, ${m[3]}/${m[2]}/${m[1]}.`
}

/** O texto que vai junto da pergunta para o modelo (o ativo como está na carteira). */
export function contextoDoAtivo(a: LinhaDaTabela, brl: (n: number) => string): string {
  const partes = [`${a.nome} (${a.ticker}) na carteira: ${brl(a.valor)}, ${a.pct.toFixed(1).replace('.', ',')}% do total`]
  if (a.precoMedio != null) partes.push(`preço médio ${brl(a.precoMedio)}`)
  if (a.quantidade > 0) partes.push(`${a.quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} unidades`)
  if (a.diaPct != null) partes.push(`hoje ${a.diaPct >= 0 ? '+' : '−'}${Math.abs(a.diaPct).toFixed(2).replace('.', ',')}%`)
  if (a.instituicao) partes.push(`em ${a.instituicao}`)
  return `${partes.join('; ')}.`
}
