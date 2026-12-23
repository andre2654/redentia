/**
 * O índice local das páginas da /busca (07/12/2026, quadro Y1Busca: "a cada
 * letra aparecem ativos com logo, preço e variação, depois calculadoras,
 * rankings e páginas"). Nada vem da API: a lista sai do que o site já declara
 * (o menu do topo antigo, utils/topo.ts, que é a mesma lista do Explorar do
 * celular; o registry dos rankings; as calculadoras do /calculadoras) e só
 * aponta para rota que existe.
 *
 * Também mora aqui a regra pura da tela, para o `node --test`:
 *  - `paginasQueCasam`: cada palavra digitada tem de começar uma palavra do
 *    título ou das palavras-chave ("petr" não acha "competição");
 *  - `pareceUmaPergunta`: quando o texto é uma pergunta, a pergunta vem antes
 *    dos resultados e o Enter pergunta;
 *  - `prefixosParecidos`: "xpto11" não achou nada, então "xpt", "xp"...
 *  - `diaRelativo`: "Aberta ontem", "Pergunta feita na quinta".
 *
 * Sem import de valor do Nuxt de propósito (caminhos relativos com .ts).
 */
import { NAV_DO_TOPO } from './topo.ts'
import { RANKINGS } from '../content/rankings/registry.ts'
import { anoDaEdicao, textoDaEdicao } from './anoDaEdicao.ts'
import { normBusca } from './buscaRanking.ts'

export type IconeDaBusca =
  | 'calc' | 'juros' | 'acoes' | 'dy' | 'ranking' | 'calendario' | 'livro'
  | 'tese' | 'tesouro' | 'noticia' | 'setor' | 'pergunta' | 'pagina' | 'imposto'

export interface PaginaDaBusca {
  /** 'pagina:/calculadora/preco-teto' */
  id: string
  grupo: 'calculadora' | 'ranking' | 'pagina'
  titulo: string
  sub: string
  href: string
  icone: IconeDaBusca
  /** palavras a mais que casam (sem aparecer na linha) */
  kw?: string
  /** pede conta (Simulação): fica fora para quem não entrou */
  soLogado?: boolean
}

const CALCULADORAS: Omit<PaginaDaBusca, 'id' | 'grupo'>[] = [
  { titulo: 'Preço teto', sub: 'Quanto pagar por uma ação', href: '/calculadora/preco-teto', icone: 'calc', kw: 'preco justo bazin graham valuation barata' },
  { titulo: 'Juros compostos', sub: 'Quanto um aporte mensal vira', href: '/calculadora/juros-compostos', icone: 'juros', kw: 'rendimento aporte' },
  { titulo: 'Simulador de ações', sub: 'Quanto um papel rendeu', href: '/calculadora/acoes', icone: 'acoes', kw: 'dividendos reinvestidos historico' },
  { titulo: 'Dividend yield', sub: 'Quanto um papel paga por ano', href: '/calculadora/dividend-yield', icone: 'dy', kw: 'dy proventos dividendos' },
  { titulo: 'Preço teto de FIIs', sub: 'Quanto pagar por uma cota', href: '/calculadora/preco-teto/fii', icone: 'calc', kw: 'fii fundos imobiliarios bazin' },
  { titulo: 'Aposentadoria', sub: 'Quanto investir para se aposentar', href: '/calculadora/aposentadoria', icone: 'juros', kw: 'inss renda passiva' },
  { titulo: 'Quanto investir', sub: 'O aporte mensal para chegar a uma meta', href: '/calculadora/quanto-investir', icone: 'juros', kw: 'meta aporte milhao' },
  { titulo: 'Planejamento patrimonial', sub: 'Quanto tempo e quanto investir até a meta', href: '/calculadora/planejamento', icone: 'juros', kw: 'meta patrimonio' },
  { titulo: 'Imposto de renda', sub: 'O imposto sobre ações e FIIs', href: '/calculadora/imposto-renda', icone: 'imposto', kw: 'ir darf' },
  { titulo: 'Simulador de renda fixa', sub: 'CDB, LCI, Tesouro Selic e poupança lado a lado', href: '/calculadora/renda-fixa', icone: 'juros', kw: 'renda fixa simulador comparador comparar cdb lci lca tesouro selic poupanca rendimento investimentos qual rende mais' },
  { titulo: 'CDB, LCI e LCA', sub: 'Quanto rende a renda fixa do banco, líquido', href: '/calculadora/cdb', icone: 'juros', kw: 'renda fixa cdi rendimento poupanca isento' },
  { titulo: 'CDI', sub: 'Quanto rende um % do CDI com aporte mensal', href: '/calculadora/cdi', icone: 'juros', kw: 'cdi rendimento aporte mensal renda fixa 100% do cdi selic' },
  { titulo: 'Selic', sub: 'Quanto rende o Tesouro Selic com aporte mensal', href: '/calculadora/selic', icone: 'juros', kw: 'selic tesouro selic rendimento aporte mensal custodia poupanca' },
  { titulo: 'Poupança', sub: 'Quanto rende a poupança com depósito mensal', href: '/calculadora/poupanca', icone: 'juros', kw: 'poupanca rendimento da poupanca simulador caderneta deposito mensal tr aniversario' },
  { titulo: 'IPCA', sub: 'Corrigir um valor pela inflação', href: '/calculadora/ipca', icone: 'juros', kw: 'ipca inflacao correcao monetaria corrigir valor poder de compra indice' },
  { titulo: 'IR de dividendos e JCP', sub: 'O imposto sobre proventos', href: '/calculadora/ir-dividendos-jcp', icone: 'imposto', kw: 'imposto juros sobre capital proprio' },
]

/** Páginas que não estão no menu do topo e têm rota própria. */
const PAGINAS_EXTRAS: Omit<PaginaDaBusca, 'id' | 'grupo'>[] = [
  { titulo: 'A bolsa hoje', sub: 'O Ibovespa, o que mexeu e quem paga proventos', href: '/hoje', icone: 'noticia', kw: 'ibovespa mercado pregao resumo do dia fechamento' },
  { titulo: 'Agenda de dividendos', sub: 'Quem paga proventos no mês, dia a dia', href: '/dividendos/agenda', icone: 'calendario', kw: 'proventos datas pagamento jcp' },
  { titulo: 'Teses', sub: 'As teses vivas da Aportou, com convicção e catalisadores', href: '/teses', icone: 'tese' },
  { titulo: 'Tesouro Direto', sub: 'Os títulos públicos e as taxas de hoje', href: '/tesouro', icone: 'tesouro', kw: 'selic ipca prefixado renda fixa' },
  { titulo: 'JCP', sub: 'Juros sobre capital próprio, como funciona', href: '/jcp', icone: 'livro', kw: 'juros sobre capital proprio proventos' },
  { titulo: 'Ações que pagam dividendos todo mês', sub: 'Quem paga provento mensal na B3', href: '/acoes-que-pagam-dividendos-mensais', icone: 'ranking', kw: 'mensais proventos renda' },
  { titulo: 'Planilha de preço teto', sub: 'A conta do preço teto numa planilha', href: '/planilha/preco-teto', icone: 'calc', kw: 'excel bazin graham' },
  { titulo: 'CNPJ para o Imposto de Renda', sub: 'O CNPJ de ações e FIIs e o texto da declaração', href: '/imposto-de-renda', icone: 'imposto', kw: 'declarar declaracao irpf acoes fiis informe de rendimentos bens e direitos' },
  { titulo: 'Metodologia', sub: 'De onde vêm os números da Aportou', href: '/metodologia', icone: 'pagina', kw: 'fontes dados' },
  { titulo: 'Estudos', sub: 'O que a Aportou achou nos dados públicos, com a fonte', href: '/estudos', icone: 'livro', kw: 'pesquisa levantamento imprensa citar' },
]

const ehRanking = (to: string) => /^\/(ranking|rankings|acoes-que-pagam)/.test(to)

function primeiraFrase(t: string): string {
  const m = /^(.*?[.!?])(\s|$)/.exec(t.trim())
  return (m ? m[1]! : t).trim()
}

/**
 * Todas as páginas que a busca acha. A ordem é a de leitura de cada grupo
 * (calculadoras, rankings, páginas) e vale como desempate. O ano entra só nas
 * palavras-chave dos rankings ("maiores altas 2026").
 */
export function indiceDePaginas(ano = anoDaEdicao()): PaginaDaBusca[] {
  const saida: PaginaDaBusca[] = []
  const vistos = new Set<string>()
  const por = (grupo: PaginaDaBusca['grupo'], p: Omit<PaginaDaBusca, 'id' | 'grupo'>) => {
    const href = p.href.replace(/\/+$/, '') || '/'
    if (vistos.has(href)) return
    vistos.add(href)
    saida.push({ ...p, href, id: `pagina:${href}`, grupo })
  }
  for (const c of CALCULADORAS) por('calculadora', { ...c, kw: 'calculadora ' + (c.kw ?? '') })
  por('pagina', { titulo: 'Calculadoras', sub: 'Todas as calculadoras de investimentos', href: '/calculadoras', icone: 'calc' })
  for (const g of NAV_DO_TOPO) {
    for (const c of g.children ?? []) {
      if (c.to.startsWith('/calculadora')) continue
      // o MCP e a simulação são páginas, os rankings vão no grupo deles
      const grupo = ehRanking(c.to) ? 'ranking' : 'pagina'
      const icone: IconeDaBusca = grupo === 'ranking' ? 'ranking'
        : c.to === '/guias' || c.to === '/glossario' || c.to === '/fiis' ? 'livro'
          : c.to === '/noticias' ? 'noticia'
            : c.to === '/setor' ? 'setor' : 'pagina'
      por(grupo, { titulo: c.label, sub: c.desc, href: c.to, icone, ...(c.authOnly ? { soLogado: true } : {}) })
    }
  }
  for (const m of Object.values(RANKINGS)) {
    por('ranking', { titulo: m.title, sub: primeiraFrase(m.lead), href: `/ranking/${m.slug}`, icone: 'ranking', kw: textoDaEdicao(m.h1, ano) })
  }
  for (const p of PAGINAS_EXTRAS) por(ehRanking(p.href) ? 'ranking' : 'pagina', p)
  return saida
}

/** As palavras de um texto, sem acento e sem caixa. */
export function palavrasDaBusca(texto: string): string[] {
  return normBusca(texto).split(/[^a-z0-9]+/).filter(Boolean)
}

/**
 * Casa? Cada palavra digitada começa alguma palavra do título ou das
 * palavras-chave. Devolve a força (menor é melhor): 0 tudo no título, 1 com
 * ajuda das palavras-chave; -1 não casa.
 */
export function forcaDoCasamento(q: string, p: Pick<PaginaDaBusca, 'titulo' | 'kw'>): number {
  const qs = palavrasDaBusca(q)
  if (!qs.length) return -1
  const titulo = palavrasDaBusca(p.titulo)
  // o apoio não entra: a primeira frase de um ranking cita empresas ("Petrobras") e casaria à toa
  const extra = palavrasDaBusca(p.kw ?? '')
  let forca = 0
  for (const w of qs) {
    if (titulo.some((t) => t.startsWith(w))) continue
    if (w.length >= 3 && extra.some((t) => t.startsWith(w))) { forca = 1; continue }
    return -1
  }
  return forca
}

/** As páginas que casam com o texto, as do título antes, na ordem do índice. */
export function paginasQueCasam(q: string, indice: readonly PaginaDaBusca[], logado = false): PaginaDaBusca[] {
  const consulta = q.trim().replace(/^calculadora\s+de\s+/i, 'calculadora ')
  const casadas: { p: PaginaDaBusca; f: number; i: number }[] = []
  indice.forEach((p, i) => {
    if (p.soLogado && !logado) return
    const f = forcaDoCasamento(consulta, p)
    if (f >= 0) casadas.push({ p, f, i })
  })
  return casadas.sort((a, b) => a.f - b.f || a.i - b.i).map((x) => x.p)
}

const COMECO_DE_PERGUNTA = /^(quando|quanto|quantos|quantas|qual|quais|como|por que|porque|pq|o que|onde|quem|devo|vale a pena|e bom|eh bom|sera|tem como|me explica|explica|compensa|faz sentido|preciso)\b/

/**
 * O texto é uma pergunta (e não um ticker ou o nome de uma página)? Termina
 * em "?", começa como pergunta, ou tem cinco palavras ou mais.
 */
export function pareceUmaPergunta(texto: string): boolean {
  const t = texto.trim()
  if (!t) return false
  if (/\?\s*$/.test(t)) return true
  const n = normBusca(t).replace(/\s+/g, ' ')
  if (COMECO_DE_PERGUNTA.test(n)) return true
  return n.split(' ').filter(Boolean).length >= 5
}

const PALAVRAS_VAZIAS = new Set([
  'quando', 'quanto', 'quantos', 'quantas', 'qual', 'quais', 'como', 'porque', 'onde', 'quem', 'paga', 'pagam', 'pagar', 'para', 'pela',
  'pelo', 'esta', 'esse', 'essa', 'isso', 'agora', 'hoje', 'devo', 'minha', 'meus', 'minhas', 'seus', 'suas', 'mais', 'menos', 'muito', 'sobre', 'entre',
  'voce', 'acoes', 'acao', 'vale', 'pena', 'fazer', 'tenho', 'preciso', 'melhor', 'melhores', 'caiu', 'subiu', 'cair', 'subir',
])

/** As palavras de uma pergunta que dizem o assunto ("petrobras", "dividendos"). */
export function assuntosDaPergunta(texto: string): string[] {
  return palavrasDaBusca(texto).filter((w) => w.length >= 4 && !PALAVRAS_VAZIAS.has(w))
}

/**
 * "xpto11" não achou nada: os prefixos a tentar, do mais longo ao de duas
 * letras, sem os dígitos do fim ("xpto", "xpt", "xp").
 */
export function prefixosParecidos(texto: string): string[] {
  const base = normBusca(texto.trim()).replace(/\s+/g, '').replace(/\d+$/, '')
  const out: string[] = []
  for (let n = Math.min(base.length, 8); n >= 2; n--) {
    const p = base.slice(0, n)
    if (p !== normBusca(texto.trim())) out.push(p)
  }
  return out
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** O dia em São Paulo ('YYYY-MM-DD'). */
function diaSp(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(ms))
}

/**
 * Quando foi, curto: "hoje", "ontem", "na quinta" (até seis dias), "em 21/11".
 * Sem data guardada (recente de antes desta versão): null.
 */
export function diaRelativo(em: number | null | undefined, agora: number): string | null {
  if (!em || !Number.isFinite(em) || em > agora + 60_000) return null
  const a = diaSp(em)
  const b = diaSp(agora)
  const dias = Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  if (dias < 7) {
    const d = new Date(`${a}T12:00:00Z`).getUTCDay()
    return d === 0 || d === 6 ? `no ${DIAS[d]}` : `na ${DIAS[d]}`
  }
  return `em ${a.slice(8, 10)}/${a.slice(5, 7)}`
}

/**
 * O que o ticker é, numa frase curta, pela classe e pelo número do fim:
 * "Ação ordinária, com voto", "Ação preferencial", "Fundo imobiliário".
 */
export function classeDoTicker(ticker: string, tipo: string): string {
  const t = ticker.toUpperCase()
  if (tipo === 'REIT') return 'Fundo imobiliário'
  if (tipo === 'AGRI_FUND') return 'Fiagro'
  if (tipo === 'BDR') return 'BDR'
  if (tipo === 'ETF') return 'ETF da B3'
  if (tipo === 'US_STOCK') return 'Ação dos EUA'
  if (tipo === 'US_ETF') return 'ETF dos EUA'
  if (tipo === 'STOCK') {
    if (/3$/.test(t)) return 'Ação ordinária, com voto'
    if (/[456]$/.test(t)) return 'Ação preferencial'
    if (/11$/.test(t)) return 'Unit'
    return 'Ação'
  }
  return 'Ativo'
}

/** "Preços do pregão de sexta, 04/12/2026." a partir do 'YYYY-MM-DD' mais novo do índice. */
export function linhaDosPrecosDaBusca(dataIso: string | null | undefined): string | null {
  if (!dataIso || !/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) return null
  const d = new Date(`${dataIso}T12:00:00Z`)
  const dia = DIAS[d.getUTCDay()]
  return `Preços do pregão de ${dia}, ${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}/${dataIso.slice(0, 4)}.`
}
