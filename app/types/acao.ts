/**
 * Tipos do domínio ação (PR2 /asset/[ticker]).
 *  - *Api  = shapes REAIS do backend (verificados via curl no proxy 2026-07-11)
 *  - Acao* = view-models da página (shape do design Redentia Acoes Nu.dc.html)
 *
 * Gotchas de runtime confirmados (≠ docs):
 *  - /indices/{name}/prices responde com `IBOV`/`IFIX` (o `^BVSP` documentado
 *    retorna `{data:[]}` — símbolo migrou no indices-scraper de 2026-07-04);
 *  - /consensus/{t} NÃO 204a: devolve 200 com `coverage:'none'` e campos null;
 *  - /dividends/{t} vem com a chave literal `"label "` (espaço no fim) e
 *    `rate` como string;
 *  - redentia_score é 0-10 (topo real do universo ≈ 4,4) e `ranking_breakdown`
 *    são POSIÇÕES por ranking, não sub-scores 0-100.
 */

import type { AcaoResumoVM } from '../utils/assetResumo'
import type { NuDir, NuFaqItem, NuNewsFeaturedItem, NuNewsRowItem } from '~/types/market'

/* ————— shapes da API ————— */

/** GET /api/tickers/{t} → data (ProfileResource). */
export interface TickerProfileApi {
  ticker: string
  name: string
  logo: string | null
  type: string // 'STOCK' | 'REIT' | 'ETF' | 'BDR' | 'US_STOCK' | 'US_ETF'
  /** 'BRL' na B3, 'USD' nos tipos US — o formatador R$/US$ decide por AQUI (us0) */
  currency?: string
  market_price: number | null
  change_percent: number | null
  price_at: string | null // 'd/m' SEM ano (gotcha documentado)
  /** a mesma data COM ano, 'YYYY-MM-DD' (Backend desde 23/09/2026) */
  price_date?: string | null
  market_cap: number | null // NÃO usar: vem truncado (PETR4 = 1.02) — usar fundamentals
  sector: string | null
  industry_category: string | null
  long_business_summary: string | null
}

/** GET /api/tickers/{t}/prices?mode= e /api/indices/{n}/prices?mode= → data[]. */
export interface PricePointApi {
  ticker?: string
  name?: string
  market_price: number | null
  change_percent?: number | null
  price_at: string // 'YYYY-MM-DD' (série vem com data completa)
}

/** GET /api/fundamentals/{t}/overview → data (campos usados na tela). */
export interface FundamentalsOverviewApi {
  ticker: string
  key_statistics: {
    dividend_yield: string | null
    forward_pe: string | null
    price_to_book: string | null
    trailing_eps: string | null
    earnings_annual_growth: string | null
    ytd_return: string | null
  } | null
  financial_data: {
    total_revenue: string | null
    profit_margins: string | null
    return_on_equity: string | null
    return_on_assets: string | null
    free_cashflow: string | null
    revenue_growth: string | null
  } | null
  scrape_extras: {
    asset_type: string
    valuation?: {
      dividend_yield: number | null
      price_to_earnings: number | null
      price_to_book: number | null
      ev_ebitda: number | null
      market_cap: number | null
    } | null
    leverage?: { net_debt_to_ebitda: number | null } | null
    /** mínima e máxima de 52 semanas (a trava da variação do ano, utils/variacaoNoAno.ts) */
    market?: { min_price_52_weeks: number | null; max_price_52_weeks: number | null } | null
    growth?: { revenue_cagr_5y: number | null; earnings_cagr_5y: number | null } | null
    quality?: {
      return_on_equity: number | null
      return_on_assets: number | null
      net_margin: number | null
    } | null
    /**
     * Cadastro da empresa. No BDR, company_name é o nome inteiro da matriz
     * ('Palantir Technologies Inc. Shs -A-'), que a coluna da B3 corta em 12.
     */
    identity?: { company_name: string | null; cnpj?: string | null } | null
    /** presente só em FIIs (asset_type: 'fii') */
    fii?: {
      dividend_yield_12m: number | null
      price_to_book: number | null
      book_value_per_share: number | null
      monthly_income_avg_24m: number | null
      ifix_share: number | null
      num_shareholders: number | null
      trading_name: string | null
      /** mínima e máxima de 52 semanas, quando o overview do FII traz */
      min_price_52_weeks?: number | null
      max_price_52_weeks?: number | null
    } | null
    /**
     * presente só em ETFs (asset_type: 'etf') — verificado ao vivo 2026-07-13
     * (IVVB11). É a ÚNICA fonte de dados de ETF: valuation/quality vêm vazios,
     * então extractFund devolve null e a página degradava pra vazia antes do
     * PR de tipos de ativo.
     */
    etf?: {
      price: number | null
      change_12m: number | null
      min_price_52_weeks: number | null
      max_price_52_weeks: number | null
      num_shareholders: number | null
      volume: number | null
      lot_size: number | null
      market: string | null
      isin_code: string | null
      book_name: string | null
      cnpj: string | null
      fund_start_date: string | null // 'dd/mm/yyyy'
      trading_name: string | null // vem SUJO ('ETF DA BOLSA AMERICANA cotação e composição')
    } | null
  } | null
}

/**
 * GET /api/crypto/{idOrSymbol} → data (campos usados; verificado ao vivo
 * 2026-07-13). Preços em BRL; cache de 5 min no backend.
 */
export interface CryptoDetailApi {
  id: string
  symbol: string
  name: string
  image: string | null
  rank: number | null
  price_brl: number | null
  change_24h_pct: number | null
  change_7d_pct: number | null
  change_30d_pct: number | null
  appreciation_12m_pct: number | null
  market_cap_brl: number | null
  volume_24h_brl: number | null
  market_cap_dominance_pct: number | null
  min_52w_brl: number | null
  max_52w_brl: number | null
  circulating_supply: number | null
  max_supply: number | null
  ohlc?: { last_updated: string | null } | null
}

/**
 * GET /api/crypto/{idOrSymbol}/prices?range= → data[] (diário).
 * GOTCHA runtime: `price_usd` vem null; ranges aceitos ≠ /tickers: `30d` (31
 * pts), `6m` (182), `5y`, `full`; qualquer outro valor cai no default de 12
 * meses (366 pts).
 */
export interface CryptoPricePointApi {
  price_at: string // 'YYYY-MM-DD'
  price_brl: number | null
  price_usd: number | null
}

/** GET /api/rankings/redentia-score → data[] (campos usados). */
export interface ScoreRowApi {
  ticker: string
  redentia_score: number | null // escala 0-10 (display /100 = ×10)
}

/** GET /api/consensus/{t} → 200 (coverage 'none' = não coberto). */
export interface ConsensusApi {
  ticker: string
  coverage: string
  recommendation: string | null
  price: {
    close: number | null
    target_low: number | null
    target_average: number | null
    target_high: number | null
  }
  upside_percent: number | null
  breakdown: {
    bullish: number | null
    neutral: number | null
    bearish: number | null
    analyst_count: number | null
  }
  refreshed_at: string | null
}

/** GET /api/dividends/{t} → data[] (⚠️ chave real é `"label "`, com espaço). */
export interface DividendApi {
  ticker: string
  payment_date: string // 'YYYY-MM-DD'
  /** data-com 'YYYY-MM-DD' (Backend PR #54); sem ela, a janela usa o pagamento */
  ex_date?: string | null
  rate: string
  /** GOTCHA runtime: a chave vem como `"label "` (espaço no fim) — ver parseProventos */
  'label '?: string | null
  label?: string | null
}

/** GET /api/assets/{t}/editorial → data (404 = não gerado). */
export interface EditorialApi {
  ticker: string
  description: string | null
  thesis_pros: string | null // PROSA longa (não bullets — gotcha)
  thesis_cons: string | null
  /**
   * Estes dois SEMPRE existiram no banco (migration
   * 2026_05_04_120000_create_asset_editorials_table) e a API SEMPRE os devolveu
   * (AssetEditorialController::show), mas faltavam aqui — e o que não está no
   * tipo é descartado em silêncio na borda. Resultado medido em 03/08/2026:
   * ~2.150 palavras por ativo escritas, pagas, persistidas e buscadas no SSR,
   * das quais o site renderizava 220 caracteres (useAcao.ts:614 e :624).
   */
  peers_comparison: string | null
  history_summary: string | null
  faq_extended: { question: string; answer: string }[] | null
  generated_at: string | null
}

/** Bloco editorial pronto pra render (prosa longa por seção + FAQ visível). */
export interface AcaoEditorialVM {
  /** Seções com corpo de verdade. Seção sem texto não entra (nada de H2 vazio). */
  sections: { id: string; heading: string; body: string }[]
  faq: NuFaqItem[]
  /**
   * Sempre null na página. O carimbo de geração do banco não é data de
   * revisão e a seção não o exibe.
   */
  generatedAt: null
}

/** GET /api/theses/{slug} → data.companies[] (papel do ativo por empresa). */
export interface ThesisCompanyApi {
  ticker: string
  name: string
  role: string | null
  status: string | null
  rationale: string | null
}

export interface ThesisDetailApi {
  id: string
  title: string
  image: string | null
  conviction: number | null
  description: string
  companies?: ThesisCompanyApi[]
}

/**
 * GET /api/etfs/{ticker}/xray → flat (sem wrapper `data`). Carteira mensal
 * da CVM (as_of = fim do mês de competência), exposição look-through, taxas
 * em cascata e correlações pré-computadas. Pesos em fração 0..1; taxas em
 * % a.a. 404 = não-ETF ou carteira não ingerida (front esconde a seção).
 */
export interface EtfXrayApi {
  ticker: string
  name: string | null
  as_of: string
  source: string
  profile: {
    underlying_index: string | null
    geography: string | null
    asset_class: string | null
    hedge: string | null
    factor: string | null
    description: string | null
    cnpj: string | null
    situation: string | null
    warnings: string[]
  } | null
  composition: {
    total_positions: number
    coverage_weight: number
    groups: { type: string; weight: number }[]
    holdings: {
      rank: number
      ticker: string | null
      name: string | null
      type: string
      weight: number | null
      market_value: number | null
      isin: string | null
    }[]
  }
  exposure: {
    by_sector: { sector: string; weight: number }[]
    top_assets: { ticker: string | null; name: string | null; type: string; weight: number; via: string[] }[]
    /** consolidada COMPLETA (mesmo shape do top_assets, sem o corte de 15). Ausente em cache antigo do CDN. */
    assets?: { ticker: string | null; name: string | null; type: string; weight: number; via: string[] }[]
  }
  /** árvore de fundos aninhados; ausente em cache antigo do CDN (até 1h após o deploy) */
  tree?: EtfXrayTreeNodeApi[]
  fees: {
    management_fee: number | null
    management_fee_source: string | null
    total_expense_ratio: number | null
    nested: { via: string; fund: string; kind: string; weight: number; fee: number; contribution: number }[]
    unmapped_fund_weight: number
    incomplete: boolean
    note: string
  }
  correlations: {
    period_default: string
    benchmarks: { symbol: string; period: string; corr: number; n_obs: number }[]
    holdings_matrix: { period: string; symbols: string[]; matrix: (number | null)[][] }[]
  }
  refreshed_at: string
}

/** nó da árvore de look-through: weight é fração do PAI, eff_weight fração do ETF raiz */
export interface EtfXrayTreeNodeApi {
  key: string
  ticker: string | null
  name: string | null
  type: string
  weight: number | null
  eff_weight: number | null
  market_value: number | null
  children: EtfXrayTreeNodeApi[]
  /** etf_b3 cuja carteira ainda não foi ingerida — a UI diz isso, não finge folha */
  unopened?: boolean
  /** o fundo reaparece acima no caminho (ex.: TECX11↔PKIN11) */
  cycle?: boolean
}

/* ————— view-models (shape do design) ————— */

/**
 * Tipo do ativo resolvido em runtime: scrape_extras.asset_type quando existe,
 * fallback no `type` do ProfileResource; 'crypto' vem da ROTA (símbolo curto
 * A-Z fora do formato B3 → GET /crypto/{symbol}).
 */
export type AssetKind = 'stock' | 'fii' | 'bdr' | 'etf' | 'crypto'

export type AcaoRange = '1mo' | '6mo' | '12mo' | '5y'

/** enum completo do `mode` de /prices (PR5: o IBOV da tese olha além de 12M). */
export type PriceMode = AcaoRange | 'ytd' | '3mo' | '2y' | '3y' | '4y' | '5y' | 'full'

export interface SeriesPoint {
  t: string // 'YYYY-MM-DD'
  v: number
}

export type TagVariant = 'green' | 'amber' | 'gray'

export interface AcaoTag {
  text: string
  variant: TagVariant
}

export interface AcaoHeroVM {
  companyLine: string // 'Petrobras · PETR4'
  ticker: string
  priceFmt: string // 'R$ 38,25'
  changeLine: string | null // '+R$ 0,29 (0,76%) hoje' (null = sem variação do dia)
  dir: NuDir
  metaLine: string // 'fech. anterior R$ 37,96 · atualizado em 10/07'
  /** logo redondo antes do nome (cripto usa o `image` do backend; B3 omite) */
  logo?: string | null
  /** pill outline ao lado do nome — default 'B3' (cripto: 'CRIPTO') */
  exchangeLabel?: string
}

export interface AcaoStatRow {
  l: string
  v: string
  /** cor de destaque do valor (PR5: 'Desde o lançamento' verde na tese). Só alta. */
  accent?: 'green'
  /** fonte e data do número, na linha de baixo do card. Ausente = o bloco não cita. */
  fonte?: string
}

export interface AcaoPerfilRow {
  name: string
  tag: AcaoTag
}

export interface AcaoMetricCard {
  kind: 'metric'
  label: string
  value: string
  tag: AcaoTag | null
}

export interface AcaoInsightCard {
  kind: 'insight'
  insight: string
  cta: string
  href: string
}

export type AcaoFundCard = AcaoMetricCard | AcaoInsightCard

export interface AcaoThesisRowVM {
  slug: string
  title: string
  image: string | null
  conviction: number | null
  /** trecho em bold do 'Papel do ativo' */
  roleStrong: string
  /** resto da frase (sem bold) */
  roleRest: string
}

export interface AcaoDividendBar {
  year: string
  valFmt: string
  hPct: number // altura % do máximo
  current: boolean
  /** soma crua do ano (R$ por ação/cota). Ausente só em seeds manuais. */
  valor?: number
}

export interface AcaoDividendsVM {
  heading: [string, string] // 2 linhas do H2
  subtitle: string
  rows: AcaoStatRow[]
  bars: AcaoDividendBar[]
  /** rodapé das barras: renda por ano, ou amortização quando o papel só devolveu capital */
  barsNote: string
  /** renda por ação/cota com data-com nos últimos 12M (pra pill personalizada qty × sum) */
  sum12: number
  /**
   * Os proventos de renda da janela de 12 meses, um por linha, pela data-com
   * (a tabela "Os últimos 12 meses" do topo novo, 07/12/2026). A soma deles é
   * o `sum12`. Ausente em seed antigo.
   */
  eventos12?: AcaoProventoEventoVM[]
  /** o próximo pagamento com data (a soma das linhas que pagam nesse dia) */
  proximo?: { valor: number; pagamento: string } | null
}

/** Um provento de renda da janela de 12 meses (AcaoDividendsVM.eventos12). */
export interface AcaoProventoEventoVM {
  /** 'YYYY-MM-DD': a data-com; sem ela (`comData` false), o pagamento */
  data: string
  comData: boolean
  /** 'YYYY-MM-DD' do pagamento; '' = a definir */
  pagamento: string
  valor: number
  /** 'Dividendo', 'JCP', 'Rendimento' (o rótulo da B3) */
  tipo: string
  /** o pagamento ainda não caiu (ou não tem data) */
  aReceber: boolean
}

/**
 * O preço teto de Bazin do topo novo do /asset (07/12/2026): a MESMA conta da
 * /calculadora/preco-teto/{TICKER} (dividendoParaBazin ÷ 6%), só quando essa
 * página existe e há renda.
 */
export interface AcaoPrecoTetoVM {
  valor: number
  /** o dividendo por ação/cota da conta */
  dividendo: number
  /** 'soma' = proventos de 12 meses; 'dy' = DY oficial × cotação (a soma não fecha) */
  fonte: 'soma' | 'dy'
  /** o yield do método, em % (6) */
  yieldPct: number
  href: string
}

export interface AcaoScoreVM {
  score100: number
  pill: AcaoTag
  subScores: { name: string; value: number }[]
}

export interface AcaoConsensusVM {
  pill: string // 'COMPRAR'
  pillVariant: TagVariant
  upsideFmt: string // '+34,8%'
  subLine: string
  rangeBar: { fromPct: number; widthPct: number; targetPct: number; dotPct: number }
  labels: { current: string; avg: string; high: string }
  footnote: string
}

export interface AcaoAiReadVM {
  pros: string[]
  cons: string[]
}

export interface AcaoAiVM {
  updatedLabel: string // 'atualizada hoje'
  score: AcaoScoreVM | null
  consensus: AcaoConsensusVM | null
  read: AcaoAiReadVM | null
}

/** Bloco "Outras empresas do setor" no fim do /asset (AcaoPares.vue). */
export interface AcaoParesVM {
  /** nome do registry ('Serviços financeiros') e a página do setor */
  setor: { nome: string; href: string }
  itens: { ticker: string; nome: string }[]
}

/** GET /assets/{t}/supply-chain — uma ligação da cadeia (Backend: SupplyChainService::forTicker). */
export interface SupplyLinkApi {
  ticker: string
  tickers: string[]
  /** nome completo ('Braskem S.A.', 'GE Aerospace') */
  nome: string
  /** coluna bruta da B3 do papel ('BRASKEM     PNA     N1'); null nos EUA */
  nome_b3: string | null
  o_que: string | null
  anual: { valor: number; moeda: string; ano: number | null; informado_por: string | null } | null
  contratado: { valor: number | null; moeda: string | null; contratos: number; informado_por: string | null } | null
  participacao_receita: number | null
  /** todos os tipos de prova da ligação ('cvm_partes_relacionadas', 'edgar_10k'…) */
  tipos_fonte: string[]
  /** as provas inteiras (até 8): pesquisa primeiro, contratos da CVM depois */
  fontes: {
    tipo: string
    url: string
    data: string | null
    trecho: string
    informado_por: string | null
    o_que: string | null
    valor: number | null
    moeda: string | null
    tipo_valor: string | null
    ano: number | null
  }[]
}

export interface SupplyChainApi {
  ticker: string
  compra_de: SupplyLinkApi[]
  vende_para: SupplyLinkApi[]
  /** receita e custo do ano (DFP da CVM); null sem DFP (banco, seguradora, EUA) */
  totais: { ano: number; receita: number; custo: number | null; fonte: string; url: string } | null
  /** o que sobra depois das listadas: valor null quando a conta não fecha */
  restante: {
    clientes: SupplyRestApi | null
    custo: SupplyRestApi | null
  } | null
}

export interface SupplyRestApi {
  valor: number | null
  /** soma das ligações com listadas que entraram na conta (valor anual em R$ do mesmo ano) */
  listadas: number
  /** ligações daquele lado que não entraram (contrato, dólar, sem valor) */
  fora_da_conta: number
}

/** Uma ligação de "Compra de / Vende para" (CadeiaRazao.vue, via utils/cadeiaLeitura). */
export interface AcaoCadeiaItemVM {
  /** ticker da empresa; nos nós de resto, uma chave ('resto-clientes') */
  ticker: string
  /** nó "Outros clientes" / "Restante do custo": sem logo e sem link */
  resto: boolean
  nome: string
  /** 'nafta', 'transporte ferroviário'; null quando a fonte não diz */
  oQue: string | null
  /** 'R$ 16,2 bi' · 'R$ 70,4 bi' · '12%'; null sem valor na fonte */
  valor: string | null
  /** o que o número é: 'em 2025' · 'em contratos' · 'da receita' (vai embaixo no celular) */
  valorQuando: string | null
  /** o painel que abre ao clicar na etiqueta (valor ou "Indisponível") */
  detalhe: AcaoCadeiaDetalheVM
}

/** Painel de detalhe de uma ligação (AcaoCadeiaDetalhe.vue). */
export interface AcaoCadeiaDetalheVM {
  /** 'Petrobras vende para Braskem' · 'O restante do custo da Braskem' */
  titulo: string
  /** 'Petrobras' → 'Braskem' (quem vende → quem compra) */
  de: string
  para: string
  /** o que circula, inteiro (na linha do grafo ele corta com reticências) */
  oQue: string | null
  /** 'R$ 16,2 bi em 2025 · informado pela Braskem'; vazio = nenhuma fonte disse quanto */
  valores: { valor: string; quando: string; por: string | null }[]
  /** nós de resto: a conta que dá o valor (receita − listadas = resto) */
  conta: { sinal: '' | '−' | '='; rotulo: string; valor: string }[] | null
  /** observação da conta ('inclui 5 ligações sem valor anual de 2025…') */
  nota: string | null
  /** de onde veio o total (DFP), com link */
  fonteConta: { rotulo: string; url: string } | null
  provas: {
    /** 'Relatório anual na SEC (20-F)' · 'Formulário de Referência (CVM)' */
    fonte: string
    /** '09/04/2026' */
    data: string | null
    por: string | null
    /** 'R$ 30,1 bi em contrato'; null quando a prova não traz número */
    valor: string | null
    trecho: string
    /** 20-F e 10-K são em inglês: a tela avisa em vez de traduzir */
    emIngles: boolean
    url: string
  }[]
}

/** Bloco "De quem compra e para quem vende" do /asset (CadeiaRazao.vue). */
export interface AcaoCadeiaVM {
  compraDe: AcaoCadeiaItemVM[]
  vendePara: AcaoCadeiaItemVM[]
  /** 'Formulário de Referência (CVM) e relatórios anuais na SEC' */
  fontes: string
  /**
   * Quanto da receita e do custo do ano as ligações com valor explicam
   * (GET /assets/{t}/supply-chain → totais + restante). É o "restante" dito
   * com honestidade: o que conhecemos é uma fração. null sem DFP do ano.
   */
  cobertura?: AcaoCadeiaCoberturaVM | null
}

export interface AcaoCadeiaLadoVM {
  /** 'R$ 497,5 bi' (receita) ou o custo dos produtos vendidos */
  total: string
  /** soma das ligações com listadas que entram na conta (valor anual em R$ do ano) */
  conhecido: string
  /** '3,2%' · 'menos de 0,1%' · '0%' */
  pct: string
  /** 0..100, para a barra fina */
  pctN: number
  /** ligações daquele lado sem valor anual comparável (contrato, dólar, sem valor) */
  semValor: number
}

export interface AcaoCadeiaCoberturaVM {
  ano: number
  /** 'DFP consolidada (CVM)' */
  fonte: string
  url: string
  /** vendas: a receita do ano; null quando a empresa não tem cliente listado */
  receita: AcaoCadeiaLadoVM | null
  /** compras: o custo dos produtos vendidos; null sem fornecedor listado */
  custo: AcaoCadeiaLadoVM | null
}

export interface AcaoNewsVM {
  featured: NuNewsFeaturedItem
  rows: NuNewsRowItem[]
}

export interface AcaoSeriesPair {
  asset: SeriesPoint[]
  ibov: SeriesPoint[]
}

/** Seção "O fundo" (ETF): linhas cadastrais no lugar dos fundamentos de empresa. */
export interface AcaoFundInfoVM {
  heading: [string, string]
  sub: string
  rows: AcaoStatRow[]
}

/* ————— Raio-X de ETF (seção AcaoEtfXray) ————— */

export interface EtfXraySeg {
  label: string
  pct: number // 0..100 (largura da barra)
  pctLabel: string // '61,4%'
  color: string // var(--nu-alloc-*)
}

export interface EtfXrayRow {
  rank: number
  ticker: string | null
  name: string
  typeLabel: string
  pct: number
  pctLabel: string
  /** por quais ETFs aninhados a exposição chega (look-through) */
  via: string[]
}

export interface EtfXrayCorrRow {
  symbol: string
  corr: number
  /** |corr| em 0..100 pra largura da barra divergente */
  magPct: number
  neg: boolean
  corrLabel: string // '0,99'
  tag: AcaoTag
}

export interface EtfXrayMatrix {
  period: string
  symbols: string[]
  matrix: (number | null)[][]
}

/**
 * Layout "duas bandas finas" (Opção B, escolhida pelo dono em 19/08/2026):
 * banda branca (composição) + banda creme (custo e movimento), cada uma com
 * H2 à esquerda no padrão das outras seções; o detalhe completo (carteira
 * inteira, exposição look-through, matriz, ficha) abre num modal.
 */
export interface AcaoEtfXrayVM {
  asOfLabel: string // 'Carteira de julho/2026 · CVM'
  stale: boolean
  /** sub da banda 1: '83 posições reportadas à CVM. As 5 maiores são 36% do fundo.' */
  subLine: string
  compBar: EtfXraySeg[]
  /** top-5 na página; a lista completa vive em modalHoldings */
  top: EtfXrayRow[]
  moreCount: number
  totalPositions: number
  feeCards: AcaoMetricCard[]
  feeNested: AcaoStatRow[]
  feeNote: string | null
  /** correlação da página: só 12m, até 4 linhas (o resto no modal) */
  pageCorr: EtfXrayCorrRow[]
  modal: {
    holdings: EtfXrayRow[]
    sectorBar: EtfXraySeg[]
    topAssets: EtfXrayRow[]
    /** consolidada completa (todos os ativos finais ponderados); cai pro topAssets em cache antigo */
    assetsAll: EtfXrayRow[]
    /** árvore expansível; vazia em cache antigo do CDN */
    tree: EtfXrayTreeNodeVM[]
    rows12: EtfXrayCorrRow[]
    rows90: EtfXrayCorrRow[]
    matrix12: EtfXrayMatrix | null
    matrix90: EtfXrayMatrix | null
    fundInfoRows: AcaoStatRow[]
    warnings: string[]
  }
}

/** nó da árvore no VM: percentuais prontos pro template */
export interface EtfXrayTreeNodeVM {
  key: string
  ticker: string | null
  name: string
  typeLabel: string
  /** fração do pai, 0..100 */
  pctLocal: number | null
  pctLocalLabel: string
  /** fração do ETF raiz, 0..100 — normaliza a barra */
  pctEff: number | null
  pctEffLabel: string | null
  expandable: boolean
  /** nota honesta: 'carteira ainda não ingerida' | 'já aparece acima' | 'fundo fora da bolsa' */
  note: string | null
  children: EtfXrayTreeNodeVM[]
}

export interface AcaoPayload {
  ticker: string
  name: string
  kind: AssetKind
  /** pregão do dado exibido, 'YYYY-MM-DD' — o dateModified da página (null = não declara) */
  dataDate: string | null
  hero: AcaoHeroVM
  currentPrice: number | null
  series12: AcaoSeriesPair | null
  chartStats: AcaoStatRow[]
  perfil: AcaoPerfilRow[]
  fundHeading: [string, string]
  /** subtítulo da seção de fundamentos (muda por tipo: B3/informes/matriz USD) */
  fundSub: string
  fcards: AcaoFundCard[]
  /** só ETF: dados cadastrais do fundo (null pros demais tipos) */
  fundInfo: AcaoFundInfoVM | null
  /** só ETF: raio-X (carteira CVM + taxas em cascata + correlação); null = sem carteira ingerida */
  etfXray: AcaoEtfXrayVM | null
  theses: AcaoThesisRowVM[]
  dividends: AcaoDividendsVM | null
  ai: AcaoAiVM | null
  news: AcaoNewsVM | null
  /** Prosa editorial longa por ativo. null quando não há editorial gerado. */
  editorial: AcaoEditorialVM | null
  /** De quem a empresa compra e para quem vende (só ação; null sem ligação verificada). */
  cadeia: AcaoCadeiaVM | null
  /** Outras empresas do setor (só ação, com 3 pares ou mais; ver utils/paresDoSetor.ts). */
  pares: AcaoParesVM | null
  /** Ranking do setor e dividendos do ticker, quando o destino responde 200. */
  relacionados: { href: string; label: string }[]
  /**
   * Link pro simulador de /calculadora/acoes com o ativo preenchido
   * (utils/simulador.ts). null quando o simulador não cobre o tipo
   * (BDR, US, cripto): link que abre a calculadora vazia é promessa quebrada.
   */
  simuladorHref: string | null
  /** Preço teto de Bazin (topo novo, 07/12/2026). Ausente/null sem a página da calculadora ou sem renda. */
  precoTeto?: AcaoPrecoTetoVM | null
  /** Nome do setor conhecido ('Energia'), para o "Sobre". Ausente/null fora do registry. */
  setorNome?: string | null
  /** Prosa factual do SSR (cotação, indicadores, proventos, FAQ visível). */
  resumo: AcaoResumoVM | null
  seo: {
    title: string
    description: string
    faq: { question: string; answer: string }[]
  }
}
