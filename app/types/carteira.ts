/**
 * Tipos do domínio Carteira (PR8 `/carteira`).
 *  - *Api = shapes REAIS do backend (verificados em Backend/app/... 2026-07-11:
 *    PortfolioTradesController (index/income/equityCurve), DividendCalendar-
 *    Controller (upcoming), PluggyController)
 *  - Carteira*VM = view-models por seção (shape do design Redentia Carteira
 *    Nu.dc.html — CONTRATO de UX)
 *
 * DIRETRIZ Nº1 (dono): tela dinâmica por card — cada VM carrega o contrato
 * de estado (cheio | parcial | vazio); `null` = seção some. Nunca número
 * inventado, nunca card quebrado.
 */
import type { ResultadoDaCarteira } from '~/utils/resultadoDaCarteira'
import type { NuDir } from '~/types/market'
import type { HomeChartVM } from '~/types/home'
import type { ResumoDoDia } from '~/utils/diaDaCarteira'

/* ————— shapes da API ————— */

/**
 * GET /portfolio/trades?period= → { data[], meta } (auth). Três espécies na
 * MESMA lista (id prefixado):
 *  - 'round-*'  venda pareada FIFO (openedAt=1ª compra, closedAt=venda,
 *               openPrice=PM dos lotes, closePrice=preço de venda, resultAmount=P&L)
 *  - 'open-*'   posição em aberto AGREGADA por ticker (openedAt=1ª compra,
 *               openPrice=PM, resultAmount=P&L não realizado)
 *  - 'income-*' provento (side DIVIDEND/JCP/INCOME, resultAmount=valor,
 *               quantity=cotas na data → rate = amount/qty)
 */
export interface TradeApi {
  id: string
  openedAt: string // ISO8601
  closedAt: string | null
  ticker: string
  name: string | null
  side: string // BUY | DIVIDEND | JCP | INCOME
  quantity: number
  openPrice: number | null
  closePrice: number | null
  resultAmount: number | null
  kind: 'day' | 'swing' | 'hold'
  volume: number
}
export interface TradesApi {
  data: TradeApi[]
  meta: { period: string; from: string | null; to: string; total_trades: number; closed_trades: number; open_trades: number; income_entries: number }
}

/** GET /dividends/upcoming?days=&limit= (PUB) — agrupado por payment_date. */
export interface UpcomingDividendsApi {
  data: {
    date: string // 'YYYY-MM-DD'
    count: number
    items: {
      ticker: string
      name: string | null
      logo: string | null
      type: string | null
      label: string // 'Dividendos' | 'JCP' | 'JCP + Dividendos'…
      rate: number // R$/ação
      payment_date: string
      last_date_prior: string | null
    }[]
  }[]
  total: number
}

/* ————— view-models por seção ————— */

/** Hero: 'patrimonio' (tem carteira) | 'connect' (a página vira conexão). */
export interface CarteiraHeroVM {
  state: 'patrimonio' | 'connect'
  patrimonio: string | null // 'R$ 84.321,24'
  hojeTxt: string | null // '+R$ 761,20 (0,91%) hoje' — null = parcial (sem /today)
  hojeDir: NuDir
  metaLine: string | null // '6 ativos · atualizado hoje, 08:30'
  /** 3 stats do design — só as com dado real (Retorno total some sem custo) */
  stats: { label: string; value: string; tone: 'green' | 'red' | 'ink' }[]
}

export interface CarteiraAllocationVM {
  name: string
  pctNum: number
  pct: string // '71,9%'
  val: string // 'R$ 60.647' (mascarável)
  color: string // var(--nu-alloc-*)
}

export interface CarteiraRowVM {
  ticker: string
  /** rótulo da linha (ticker, ou nome pro Tesouro/CDB) */
  label: string
  sub: string // '520 cotas · PM R$ 24,10' (máscara: PM R$ ••)
  letter: string
  tileBg: string
  tileFg: string
  val: string // 'R$ 14.274' (mascarável)
  ret: string | null // '+13,90%' — null quando sem custo (coluna honesta)
  retDir: NuDir
  href: string | null // /asset/{t} pra equities; null = linha sem link
}

export interface CarteiraGroupVM {
  name: string // 'Ações'
  color: string // var(--nu-alloc-*) / var(--nu-class-*)
  count: string // '5 ativos'
  total: string // 'R$ 60.647' (mascarável)
  share: string // '71,9%'
  /** participação numérica 0-100 — largura da barra da sidebar (posicoes-v2) */
  shareNum: number
  ret: string | null // '+12,4%' — null = sem custo no grupo (pill some)
  retKind: 'up' | 'down' | 'flat'
  rows: CarteiraRowVM[]
  cta: string
  ctaHref: string
  /** variação do grupo no dia ('−1,03%') — null = sem /portfolio/today pros papéis dele */
  dia?: string | null
  diaDir?: NuDir
}

/**
 * O topo calmo da /carteira (Agora, 31/10/2026): os números que a frase e a
 * pílula escondida precisam. A frase é montada no componente com o relógio do
 * pregão (utils/carteira-agora.ts). Campo null = o pedaço da frase não afirma.
 */
export interface CarteiraAgoraVM {
  /** price_dates.today do /portfolio/today ('2026-10-30') */
  priceDate: string | null
  carteiraPct: number | null
  /** Ibovespa no MESMO dia de preço (série casada por data) */
  bolsaPct: number | null
  diaValor: string | null // '+R$ 412,30' (mascarável)
  diaPct: string | null // '+0,62%'
  diaDir: NuDir
  /** o papel que caiu 5% ou mais no dia (o pior), com o nome da frase */
  alerta: { ticker: string; nome: string; pct: number } | null
  patrimonio: string // 'R$ 66.170,58' (mascarável)
  ativos: string // '6 ativos'
  atualizado: string | null // 'agora', 'há 5 min'
  /** caiu provento no dia de preço (a aba de baixo do losango; proventoDoDiaDe) */
  provento: boolean
  /** o total e os papéis do provento do dia; null sem provento */
  proventoDoDia: { valor: number; tickers: string[] } | null
}

export interface ScoreMetricVM {
  label: string // 'DIVERSIFICAÇÃO'
  value: string // '62/100' | 'Beta 0,84' | 'DY 6,1%'
  tag: string // 'Atenção' | 'Controlado' | 'Excelente'
  tagTone: 'green' | 'amber'
  fillPct: number // 0-100
  fillTone: 'green' | 'amber'
  note: string
}

/**
 * O score determinístico da carteira (useCarteira, buildRaioX): sem IA, as
 * métricas recalculadas a cada carga. Alimenta as Ideias do topo
 * (utils/achadosDaCarteira.ts). O Raio-X da carteira (a seção e a análise
 * escrita pela IA) saiu da tela em 07/11/2026.
 */
export interface CarteiraScoreVM {
  score: number // 0-100
  /** banda isolada ('Boa saúde') — mesma régua nas duas telas (home + /carteira) */
  band: string
  /** nº de métricas com score <70 — reusado pelo mini-dashboard e atalhos da home */
  attention: number
  metrics: ScoreMetricVM[]
}

export interface CarteiraIncomeVM {
  sub: string // 'R$ 4.980 nos últimos 12 meses' (mascarável)
  month: {
    label: string // 'JULHO'
    countBadge: string // '4 pagamentos'
    total: string // '+R$ 512,40' (mascarável)
    subLabel: string // 'recebidos até agora' | 'recebidos no mês'
    payments: { d: string; ticker: string; tipo: string; val: string }[]
  } | null
  record: {
    value: string // 'R$ 618' (mascarável)
    sub: string // 'recorde em um mês · mai 2026'
    bars: { mes: string; hPct: number; top: boolean }[]
    avg: string // 'R$ 502' (mascarável)
  } | null
  agenda: {
    rows: { d: string; m: string; ticker: string; tipo: string; val: string }[]
    footLabel: string // 'Previsto até setembro'
    footVal: string // '+R$ 406' (mascarável)
  } | null
}

export interface CarteiraMovementVM {
  key: string
  d: string // '05'
  m: string // 'JUL'
  ticker: string
  letter: string
  tileBg: string
  tileFg: string
  badge: 'Provento' | 'Compra' | 'Venda'
  sub: string
  valRaw: number
  val: string // '+R$ 217,40' / '-R$ 758,00' (mascarável)
  /** 'AAAA-MM': a venda cruza com o selo do mês no imposto (a /carteira nova) */
  mes?: string
}

export interface CarteiraMovementsVM {
  monthLabel: string // 'Julho 2026'
  saldo: string // '+R$ 418,40' (mascarável)
  saldoDir: NuDir
  monthEvents: CarteiraMovementVM[]
  /** janela completa buscada (12m) — revelada pelo 'Ver extrato completo' */
  allEvents: CarteiraMovementVM[]
}

export interface CarteiraHeatmapCellVM {
  txt: string // '+2,8%'
  alpha: number // 0.12–1 (função hmCell portada)
  neg: boolean
  inkWhite: boolean
}

export interface CarteiraHeatmapVM {
  sub: string // 'Retorno mensal da carteira, com proventos · 2023–2026'
  years: {
    y: string
    cells: (CarteiraHeatmapCellVM | null)[] // 12 posições; null = vazia
    ano: string // '+11,3%'
    anoNeg: boolean
  }[]
  note: string // 'jul/2026 é parcial · células vazias são meses futuros'
}

/**
 * Resumo da carteira pra home `/` logada (refinamento 2026-07-13): alimenta a
 * banda azul "Sua carteira" (patrimônio + variação + atalhos) E o mini-
 * dashboard "Sua carteira hoje" no card do hero. Estados: 'patrimonio'
 * (conectado) | 'connect' (sem Open Finance → convite compacto); token morto
 * → `unauthenticated` (quem consome limpa a sessão). Cada campo do mini-
 * dashboard é null quando o dado real faltou → o mini-card correspondente
 * SOME (diretriz nº1, nunca número inventado). Os números vêm dos MESMOS
 * builders da /carteira (buildRaioX/buildMovements/income) — cada campo só
 * existe quando a seção-destino também renderiza, então as âncoras nunca
 * apontam pro vazio.
 */
export interface CarteiraResumoVM {
  unauthenticated?: boolean
  state: 'patrimonio' | 'connect'
  patrimonio: string | null // 'R$ 84.712,44' (mascarável)
  hojeTxt: string | null // '+R$ 761,20 (0,91%) hoje' — null se /today degradou
  hojeDir: NuDir
  /** proventos 12M ('R$ 4.980', mascarável) — null = /income indisponível ou zero */
  proventos12m: string | null
  /** o score determinístico (mesma régua da /carteira) — null = score indisponível */
  score: { val: number; band: string; tone: 'green' | 'amber' } | null
  /** nº de movimentações na janela de 12m do /portfolio/trades — null = sem eventos */
  movCount: number | null
  movLabel: string | null // 'últimos 12 meses' (janela honesta do fetch)
  /** pontos de atenção do score (0 = estado positivo) — null = score indisponível */
  atencao: number | null
  /** o dia da carteira para o topo da home (utils/diaDaCarteira.ts) — null sem carteira */
  dia?: ResumoDoDia | null
  /** o ganho em R$ e quem subiu ou caiu no dia (utils/resultadoDaCarteira.ts, 24/11/2026) */
  resultado?: ResultadoDaCarteira | null
  /** proventos recebidos em 12 meses, em R$ */
  proventos12mValor?: number | null
  /** o topo escuro da /carteira no Início (24/11/2026): o mesmo `agora`, a curva e a fileira de lá; null sem carteira */
  topo?: { agora: CarteiraAgoraVM | null; chart: HomeChartVM | null; stats: CarteiraHeroVM['stats']; /** a barra de classes do trilho (24/11) */ alocacao?: CarteiraAllocationVM[] } | null
}

/** Payload único do useAsyncData da /carteira. */
export interface CarteiraPayload {
  /** token morto → a página limpa a sessão e redireciona pro /login */
  unauthenticated?: boolean
  /** o servidor respondeu 402/403 assinatura_necessaria → a página vira o paywall */
  semAssinatura?: boolean
  hero: CarteiraHeroVM
  /** o topo calmo — null sem carteira */
  agora: CarteiraAgoraVM | null
  allocation: CarteiraAllocationVM[]
  chart: HomeChartVM | null
  positionsSub: string | null // '5 classes · role para explorar' (posicoes-v2)
  groups: CarteiraGroupVM[]
  /** o score determinístico (buildRaioX), para as Ideias do topo; null sem carteira */
  raiox: CarteiraScoreVM | null
  income: CarteiraIncomeVM | null
  movements: CarteiraMovementsVM | null
  heatmap: CarteiraHeatmapVM | null
  /** a seção "No mundo" (05/11/2026); ausente no payload vazio */
  posicoesMundo?: CarteiraPosicaoMundo[]
  /** quando a carteira foi carregada (ISO): a hora em que a Redentia "olhou" */
  olhadaEm?: string
  /** o ganho em R$ e o dia de cada ativo (utils/resultadoDaCarteira.ts, 24/11/2026); null sem carteira */
  resultado?: ResultadoDaCarteira | null
  /** proventos recebidos em 12 meses, em R$ (do /portfolio/income); null sem o dado */
  proventos12mValor?: number | null
  /** a tabela da carteira (K1Carteira, 07/12/2026): uma linha por posição, com o dia, o preço médio e o banco */
  ativos?: AtivoDaCarteira[]
}

/**
 * Uma posição na tabela da /carteira (utils/carteiraTabela.ts): uma por banco,
 * como o /portfolio devolve. Os números são crus (R$ e %); quem desenha formata.
 */
export interface AtivoDaCarteira {
  ticker: string
  nome: string
  /** asset_class do /portfolio (STOCK, REIT, ETF, BDR, CRYPTO, TREASURY, FIXED_INCOME) */
  classe: string
  valor: number
  quantidade: number
  /** null sem preço médio no /portfolio */
  precoMedio: number | null
  /** o banco ou corretora da conexão; null quando o /portfolio não diz */
  instituicao: string | null
  /** o dia do /portfolio/today; null quando ele não precificou o papel (Tesouro, cripto) */
  diaPct: number | null
  diaValor: number | null
}

/**
 * Uma posição para a seção "No mundo" da /carteira (CarteiraMundo): o valor
 * CRU em R$ (a conta em % é de utils/exposicaoNoMundo.ts).
 */
export interface CarteiraPosicaoMundo {
  ticker: string
  /** asset_class do /portfolio (STOCK, REIT, ETF, BDR, CRYPTO, TREASURY…) */
  classe: string
  valor: number
  /** o nome da posição ('Tesouro IPCA+ 2035'): a lista mostra o título por ele, não pelo ISIN */
  nome: string | null
}
