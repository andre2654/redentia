/**
 * A FORMA das respostas da IA (motor novo da conversa, 05/12/2026): as peças
 * visuais, a reação na mensagem da pessoa, os botões e a lista de escolha.
 *
 * Espelha, campo a campo, o contrato do chat-service (src/conversa/blocos.ts,
 * em zod lá; aqui só os tipos e uma conferência leve). O servidor já confere
 * os números contra as consultas do turno; o site só garante que uma peça
 * malformada nunca quebre a conversa: peça que não passa em `ehPeca` é
 * ignorada em silêncio, e o resto da resposta segue.
 *
 * Os eventos novos do fio SSE (src/llm/stream.ts):
 *   peca   { id, peca }                         a peça, na ordem em que chega
 *   reacao { emoji }                            vai na bolha da PESSOA
 *   botoes { texto?, botoes: [{ rotulo, envia? }] }
 *   lista  { texto?, chamada, itens: [{ rotulo, descricao?, envia? }] }
 * No histórico (GET /sessions/:id), a mensagem do assistente traz
 * meta.forma = { pecas: [{ id, peca }], reacao?, botoes?, lista? }.
 *
 * Sem Vue e sem import de runtime: o `node --test` lê este arquivo direto.
 */

/** Como o número é escrito: em reais, em %, em pontos de índice ou cru. */
export type Unidade = 'brl' | 'pct' | 'pontos' | 'numero'

interface Base {
  /** O título da peça ("Sua carteira · 05/12 14h40"). */
  titulo: string
  /** A frase que vai junto da peça, na voz da conversa. */
  legenda?: string
  /** De onde e de quando é o dado ("B3 · 05/12 14h32"). */
  fonte?: string
}

export interface LinhaComValor { rotulo: string; valor: number; unidade?: Unidade }

export interface CartaoDeIndicador extends Base {
  tipo: 'cartao_de_indicador'
  valor: number
  unidade?: Unidade
  variacoes?: LinhaComValor[]
  segmentos?: Array<{ rotulo: string; pct: number }>
  linhas?: LinhaComValor[]
}

export interface TabelaCurta extends Base {
  tipo: 'tabela_curta'
  linhas: Array<{ rotulo: string; valor: number | string; unidade?: Unidade; total?: boolean }>
}

export interface Comparativo extends Base {
  tipo: 'comparativo'
  a: string
  b: string
  linhas: Array<{ rotulo: string; a: number | string; b: number | string; unidade?: Unidade }>
}

export interface CalendarioDeProventos extends Base {
  tipo: 'calendario_de_proventos'
  total: number
  itens: Array<{ data: string; ativo: string; valor: number; pago?: boolean }>
}

export interface Ranking extends Base {
  tipo: 'ranking'
  unidade?: Unidade
  itens: Array<{ rotulo: string; valor: number }>
}

export interface MapaDeCalor extends Base {
  tipo: 'mapa_de_calor'
  itens: Array<{ rotulo: string; pct: number }>
}

export interface GraficoDeLinha extends Base {
  tipo: 'grafico_de_linha'
  unidade?: Unidade
  pontos: Array<{ x: string; y: number }>
  /** "R$ 142 mil → R$ 184 mil" */
  resumo?: string
}

export interface LinhaDoTempo extends Base {
  tipo: 'linha_do_tempo'
  itens: Array<{ quando: string; texto: string }>
}

export interface CartaoDeNoticia {
  tipo: 'cartao_de_noticia'
  titulo: string
  veiculo: string
  quando?: string
  url?: string
  legenda?: string
}

export interface FaixaDeCenario extends Base {
  tipo: 'faixa_de_cenario'
  unidade?: Unidade
  pessimista: number
  central: number
  otimista: number
  /** "12 meses", "até 2030" */
  horizonte?: string
}

export interface BarraDeMeta extends Base {
  tipo: 'barra_de_meta'
  atual: number
  alvo: number
  unidade?: Unidade
}

export interface Retrospectiva extends Base {
  tipo: 'retrospectiva'
  destaque: number
  unidade?: Unidade
  subtitulo?: string
  fichas?: string[]
  /** A frase à mão ("seu melhor mês desde julho!"). */
  recado?: string
}

export type Peca =
  | CartaoDeIndicador
  | TabelaCurta
  | Comparativo
  | CalendarioDeProventos
  | Ranking
  | MapaDeCalor
  | GraficoDeLinha
  | LinhaDoTempo
  | CartaoDeNoticia
  | FaixaDeCenario
  | BarraDeMeta
  | Retrospectiva

export type TipoDePeca = Peca['tipo']

export const TIPOS_DE_PECA: readonly TipoDePeca[] = [
  'cartao_de_indicador', 'tabela_curta', 'comparativo', 'calendario_de_proventos', 'ranking', 'mapa_de_calor',
  'grafico_de_linha', 'linha_do_tempo', 'cartao_de_noticia', 'faixa_de_cenario', 'barra_de_meta', 'retrospectiva',
]

/** As reações da conversa (brief 5.2). A reação substitui texto, não soma. */
export const REACOES = ['🫡', '👀', '👍', '🔥', '🎉', '🤝', '😅'] as const
export type Reacao = (typeof REACOES)[number]

export interface Botao { rotulo: string; /** o que volta como mensagem ao tocar; padrão: o rótulo */ envia?: string }
export interface Botoes { texto?: string; botoes: Botao[] }
export interface ItemDaLista { rotulo: string; descricao?: string; envia?: string }
export interface Lista { texto?: string; chamada: string; itens: ItemDaLista[] }

/**
 * O motor que escreveu o turno (session.start.motor ao vivo; meta.motor no histórico).
 * Ausente = 'atual': o motor de hoje, markdown longo num balão só. Só o 'novo' corta em bolhas.
 */
export type MotorDaConversa = 'atual' | 'novo'

/** O motor do evento session.start: 'novo' só quando vem escrito; qualquer outra coisa é o atual. */
export function motorDoEvento(data: unknown): MotorDaConversa {
  return ehObj(data) && data.motor === 'novo' ? 'novo' : 'atual'
}

/** Uma peça da resposta. `apos` é quantos caracteres do texto já tinham chegado (a ordem do fio). */
export interface PecaNaResposta { id: string; peca: Peca; apos?: number }

/* ——— a conferência leve ——— */

type Obj = Record<string, unknown>
const ehObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x)
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const txt = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
const txtOpc = (x: unknown) => x === undefined || x === null || typeof x === 'string'
const unidadeOpc = (x: unknown) => x === undefined || x === 'brl' || x === 'pct' || x === 'pontos' || x === 'numero'
const numOuTxt = (x: unknown) => num(x) || typeof x === 'string'
/** lista obrigatória: array com ao menos `min` itens, todos válidos */
const lista = (x: unknown, min: number, item: (i: Obj) => boolean) => Array.isArray(x) && x.length >= min && x.every((i) => ehObj(i) && item(i))
/** lista opcional: ausente ou válida */
const listaOpc = (x: unknown, item: (i: Obj) => boolean) => x === undefined || lista(x, 0, item)
const linhaComValor = (i: Obj) => txt(i.rotulo) && num(i.valor) && unidadeOpc(i.unidade)

const CONFERE: Record<TipoDePeca, (p: Obj) => boolean> = {
  cartao_de_indicador: (p) =>
    num(p.valor) && unidadeOpc(p.unidade) && listaOpc(p.variacoes, linhaComValor) && listaOpc(p.linhas, linhaComValor)
    && listaOpc(p.segmentos, (s) => txt(s.rotulo) && num(s.pct)),
  tabela_curta: (p) => lista(p.linhas, 1, (l) => txt(l.rotulo) && numOuTxt(l.valor) && unidadeOpc(l.unidade)),
  comparativo: (p) => txt(p.a) && txt(p.b) && lista(p.linhas, 1, (l) => txt(l.rotulo) && numOuTxt(l.a) && numOuTxt(l.b) && unidadeOpc(l.unidade)),
  calendario_de_proventos: (p) => num(p.total) && lista(p.itens, 1, (i) => txt(i.data) && txt(i.ativo) && num(i.valor)),
  ranking: (p) => unidadeOpc(p.unidade) && lista(p.itens, 1, (i) => txt(i.rotulo) && num(i.valor)),
  mapa_de_calor: (p) => lista(p.itens, 1, (i) => txt(i.rotulo) && num(i.pct)),
  grafico_de_linha: (p) => unidadeOpc(p.unidade) && txtOpc(p.resumo) && lista(p.pontos, 2, (i) => typeof i.x === 'string' && num(i.y)),
  linha_do_tempo: (p) => lista(p.itens, 1, (i) => txt(i.quando) && txt(i.texto)),
  cartao_de_noticia: (p) => txt(p.veiculo) && txtOpc(p.quando) && txtOpc(p.url),
  faixa_de_cenario: (p) => num(p.pessimista) && num(p.central) && num(p.otimista) && unidadeOpc(p.unidade) && txtOpc(p.horizonte),
  barra_de_meta: (p) => num(p.atual) && num(p.alvo) && p.alvo > 0 && unidadeOpc(p.unidade),
  retrospectiva: (p) => num(p.destaque) && unidadeOpc(p.unidade) && txtOpc(p.subtitulo) && txtOpc(p.recado)
    && (p.fichas === undefined || (Array.isArray(p.fichas) && p.fichas.every(txt))),
}

/** A peça tem o `tipo` conhecido e os campos obrigatórios no formato certo. */
export function ehPeca(x: unknown): x is Peca {
  if (!ehObj(x) || typeof x.tipo !== 'string' || !(x.tipo in CONFERE)) return false
  if (!txt(x.titulo) || !txtOpc(x.legenda) || !txtOpc(x.fonte)) return false
  return CONFERE[x.tipo as TipoDePeca](x)
}

export function ehReacao(x: unknown): x is Reacao {
  return typeof x === 'string' && (REACOES as readonly string[]).includes(x)
}

/** A peça do evento (ou de meta.forma.pecas[i]), conferida; null se não serve. */
export function pecaDoEvento(data: unknown): PecaNaResposta | null {
  if (!ehObj(data) || !txt(data.id) || !ehPeca(data.peca)) return null
  return { id: data.id, peca: data.peca }
}

/** Os botões do evento, conferidos: até 3, sem rótulo repetido. */
export function botoesDoEvento(data: unknown): Botoes | null {
  if (!ehObj(data) || !Array.isArray(data.botoes)) return null
  const vistos = new Set<string>()
  const botoes: Botao[] = []
  for (const b of data.botoes) {
    if (!ehObj(b) || !txt(b.rotulo)) continue
    const rotulo = b.rotulo.trim()
    if (vistos.has(rotulo)) continue
    vistos.add(rotulo)
    botoes.push({ rotulo, ...(txt(b.envia) ? { envia: b.envia.trim() } : {}) })
    if (botoes.length === 3) break
  }
  if (!botoes.length) return null
  return { ...(txt(data.texto) ? { texto: data.texto.trim() } : {}), botoes }
}

/** A lista do evento, conferida: até 10 itens, sem rótulo repetido. */
export function listaDoEvento(data: unknown): Lista | null {
  if (!ehObj(data) || !Array.isArray(data.itens)) return null
  const vistos = new Set<string>()
  const itens: ItemDaLista[] = []
  for (const i of data.itens) {
    if (!ehObj(i) || !txt(i.rotulo)) continue
    const rotulo = i.rotulo.trim()
    if (vistos.has(rotulo)) continue
    vistos.add(rotulo)
    itens.push({ rotulo, ...(txt(i.descricao) ? { descricao: i.descricao.trim() } : {}), ...(txt(i.envia) ? { envia: i.envia.trim() } : {}) })
    if (itens.length === 10) break
  }
  if (!itens.length) return null
  return { ...(txt(data.texto) ? { texto: data.texto.trim() } : {}), chamada: txt(data.chamada) ? data.chamada.trim() : 'Opções', itens }
}

/* ——— a forma na mensagem ——— */

/** O pedaço da mensagem do chat que a forma preenche (NuChatMsg estende isto). */
export interface MensagemComForma {
  role: 'user' | 'assistant'
  content: string
  /** as peças da resposta, na ordem em que chegaram */
  pecas?: PecaNaResposta[]
  botoes?: Botoes
  lista?: Lista
  /** o que a pessoa escolheu nos botões ou na lista (desliga o conjunto) */
  escolha?: string
  /** na mensagem da PESSOA: a reação da Aportou a ela */
  reacao?: Reacao
  /** na do assistente: o motor do turno (só o 'novo' corta o texto em bolhas) */
  motor?: MotorDaConversa
}

export const EVENTOS_DE_FORMA = ['peca', 'reacao', 'botoes', 'lista'] as const

/**
 * O redutor dos quatro eventos novos. `resposta` é a mensagem do assistente em
 * curso; `pergunta`, a da pessoa que abriu o turno (recebe a reação). Devolve
 * false quando o evento não é de forma (quem chamou trata os antigos).
 * Evento malformado é engolido: nada muda e a conversa segue.
 */
export function aplicarEventoDeForma(resposta: MensagemComForma, pergunta: MensagemComForma | undefined, nome: string, data: unknown): boolean {
  switch (nome) {
    case 'peca': {
      const p = pecaDoEvento(data)
      if (p && !(resposta.pecas ?? []).some((x) => x.id === p.id)) {
        resposta.pecas = [...(resposta.pecas ?? []), { ...p, apos: resposta.content.length }]
      }
      return true
    }
    case 'reacao': {
      const emoji = ehObj(data) ? data.emoji : undefined
      // no máximo uma por mensagem: a primeira vale
      if (pergunta && pergunta.role === 'user' && ehReacao(emoji) && !pergunta.reacao) pergunta.reacao = emoji
      return true
    }
    case 'botoes': {
      const b = botoesDoEvento(data)
      // botões OU lista, nunca os dois (o WhatsApp manda um só)
      if (b) { resposta.botoes = b; delete resposta.lista }
      return true
    }
    case 'lista': {
      const l = listaDoEvento(data)
      if (l) { resposta.lista = l; delete resposta.botoes }
      return true
    }
    default:
      return false
  }
}

/** A forma guardada no histórico (meta.forma), conferida peça a peça. */
export interface FormaDoHistorico { pecas: PecaNaResposta[]; reacao?: Reacao; botoes?: Botoes; lista?: Lista }

export function formaDoMeta(meta: unknown): FormaDoHistorico | null {
  const f = ehObj(meta) ? meta.forma : undefined
  if (!ehObj(f)) return null
  const pecas = Array.isArray(f.pecas) ? f.pecas.map(pecaDoEvento).filter((p): p is PecaNaResposta => p !== null) : []
  const botoes = f.botoes ? botoesDoEvento(f.botoes) : null
  const lista = !botoes && f.lista ? listaDoEvento(f.lista) : null
  const reacao = ehReacao(f.reacao) ? f.reacao : undefined
  if (!pecas.length && !botoes && !lista && !reacao) return null
  return { pecas, ...(reacao ? { reacao } : {}), ...(botoes ? { botoes } : {}), ...(lista ? { lista } : {}) }
}

/** A forma de um bloco de mensagens do assistente no histórico: a da última que a tiver. */
export function formaDoBloco(metas: unknown[]): FormaDoHistorico | null {
  let forma: FormaDoHistorico | null = null
  for (const m of metas) forma = formaDoMeta(m) ?? forma
  return forma
}

/** Os campos que a forma do histórico põe na mensagem do assistente (a reação fica de fora: é da pessoa). */
export function desenhoDaForma(forma: FormaDoHistorico | null): Pick<MensagemComForma, 'pecas' | 'botoes' | 'lista' | 'motor'> {
  if (!forma) return {}
  return {
    // quem tem forma é do motor novo
    motor: 'novo',
    ...(forma.pecas.length ? { pecas: forma.pecas } : {}),
    ...(forma.botoes ? { botoes: forma.botoes } : {}),
    ...(forma.lista ? { lista: forma.lista } : {}),
  }
}

/**
 * O motor de um bloco do histórico: 'novo' quando alguma mensagem traz
 * meta.motor === 'novo' ou meta.forma; senão o atual (a conversa antiga fica idêntica).
 */
export function motorDoBloco(metas: unknown[]): MotorDaConversa {
  return metas.some((m) => ehObj(m) && m.motor === 'novo') || formaDoBloco(metas) ? 'novo' : 'atual'
}

/** O texto é cortado em bolhas só no motor novo. */
export function emBolhas(m: Pick<MensagemComForma, 'motor'>): boolean {
  return m.motor === 'novo'
}

/** A resposta tem o que desenhar além do texto (peça, botões ou lista). A reação vai na bolha da pessoa. */
export function temFormaParaDesenhar(m: Pick<MensagemComForma, 'pecas' | 'botoes' | 'lista'>): boolean {
  return !!(m.pecas?.length || m.botoes || m.lista)
}

/** O texto que volta como mensagem da pessoa ao tocar um botão ou um item da lista. */
export function textoDaEscolha(e: Botao | ItemDaLista): string {
  return (e.envia ?? '').trim() || e.rotulo
}

/* ——— o cartão de ativo e as figurinhas (leva 2, 05/12/2026) ——— */

/**
 * O cartão de ativo: um papel por cartão ("e petr4?", o detalhe dos ativos da
 * carteira). Espelha src/conversa/ativo.ts do chat-service. Dois ou mais vão
 * juntos no carrossel (ChatCarrosselDeAtivos). O evento do fio que traz o
 * cartão ainda não existe: os componentes estão prontos, sem ligação.
 */
export type ClasseDoAtivo = 'acao' | 'fii' | 'etf' | 'bdr' | 'cripto' | 'tesouro' | 'indice' | 'moeda'

export interface CartaoDeAtivo {
  tipo: 'cartao_de_ativo'
  /** "PETR4", "HGLG11", "BTC" */
  ticker: string
  /** "Petrobras PN", "Bitcoin" */
  nome?: string
  classe?: ClasseDoAtivo
  preco: number
  /** padrão: 'brl' */
  unidade?: Unidade
  /** a variação do dia (ou das 24 h, na cripto), em % */
  variacao_pct?: number
  /** de quando é o preço: "fechamento de sexta, 04/12", "14h32" */
  quando?: string
  /** o traço do período: fechamentos do mais antigo ao mais novo (2 a 90) */
  serie?: number[]
  /** "30 dias", "12 meses" */
  periodo?: string
  /** a variação no período do traço, em % */
  variacao_no_periodo_pct?: number
  /** quanto a pessoa tem; ausente quando ela não tem o ativo */
  na_carteira?: { valor: number; pct: number; quantidade?: number; resultado_pct?: number }
  /** até 4 números de apoio: DY 12 meses, P/L, no ano */
  destaques?: Array<{ rotulo: string; valor: number; unidade?: Unidade }>
  /** o que vem: "data-com 12/12" */
  proximo?: string
  /** a frase que vai junto (até 160 caracteres) */
  legenda?: string
  /** de onde e de quando é o dado */
  fonte?: string
  /**
   * A cor dominante CRUA do ícone do ativo, "#rrggbb" (06/12/2026). O site
   * trata com utils/corDoAtivo.ts, a mesma regra do PNG; ausente ou fora do
   * formato, o cartão fica no neutro (o carvão da marca).
   */
  cor?: string
  /** A URL pública do ícone; ausente, o NuAssetLogo monta a de sempre (icons.brapi.dev). */
  icone?: string
}

const CLASSES_DO_ATIVO: readonly ClasseDoAtivo[] = ['acao', 'fii', 'etf', 'bdr', 'cripto', 'tesouro', 'indice', 'moeda']

/** O cartão tem o formato do contrato; o que não passa não desenha (como `ehPeca`). */
export function ehCartaoDeAtivo(x: unknown): x is CartaoDeAtivo {
  if (!ehObj(x) || x.tipo !== 'cartao_de_ativo') return false
  if (!txt(x.ticker) || x.ticker.length > 12 || !num(x.preco) || !unidadeOpc(x.unidade)) return false
  if (x.classe !== undefined && !(CLASSES_DO_ATIVO as readonly unknown[]).includes(x.classe)) return false
  if (x.variacao_pct !== undefined && !num(x.variacao_pct)) return false
  if (x.variacao_no_periodo_pct !== undefined && !num(x.variacao_no_periodo_pct)) return false
  if (!txtOpc(x.nome) || !txtOpc(x.quando) || !txtOpc(x.periodo) || !txtOpc(x.proximo) || !txtOpc(x.legenda) || !txtOpc(x.fonte)) return false
  // cor e ícone são enfeite: só o tipo é conferido; cor fora de "#rrggbb" vira o neutro no componente
  if (!txtOpc(x.cor) || !txtOpc(x.icone)) return false
  if (x.serie !== undefined && !(Array.isArray(x.serie) && x.serie.length >= 2 && x.serie.length <= 90 && x.serie.every(num))) return false
  if (x.na_carteira !== undefined) {
    const p = x.na_carteira
    if (!ehObj(p) || !num(p.valor) || !num(p.pct) || p.pct < 0 || p.pct > 100) return false
    if (p.quantidade !== undefined && !num(p.quantidade)) return false
    if (p.resultado_pct !== undefined && !num(p.resultado_pct)) return false
  }
  if (x.destaques !== undefined && !(lista(x.destaques, 0, linhaComValor) && (x.destaques as unknown[]).length <= 4)) return false
  return true
}

/**
 * As figurinhas que a tela sabe mostrar: o repertório fechado do chat-service (src/conversa/ativo.ts,
 * CHAVES_DAS_FIGURINHAS) com as reações do personagem (leva 3, 06/12/2026), as de situação e as aposentadas
 * (`sequencia`), que conversas antigas ainda têm no meta. O modelo escolhe uma chave, nunca uma URL.
 */
export const FIGURINHAS = [
  // as reações do personagem (a bandeirinha com rosto)
  'rindo', 'chorando', 'chocado', 'apaixonado', 'pensando', 'piscadinha', 'comemorando', 'rico', 'pobre', 'nervoso',
  'dormindo', 'joinha', 'vergonha', 'de_olho', 'oi',
  // as de situação
  'caiu_na_conta', 'chuva_de_dinheiro', 'bandeira_no_topo', 'quase_la', 'aportou', 'bom_descanso', 'ops',
  // aposentada: o modelo não escolhe mais, a conversa antiga ainda mostra
  'sequencia',
] as const
export type Figurinha = (typeof FIGURINHAS)[number]

export function ehFigurinha(x: unknown): x is Figurinha {
  return typeof x === 'string' && (FIGURINHAS as readonly string[]).includes(x)
}
