/**
 * Inventário de páginas indexáveis do site — fonte única compartilhada por
 * /sitemap.xml e /llms-full.txt (PR-A, Frente 3a do PLANO-REFINO-POS-ATLAS).
 *
 * Regras:
 *  - Estáticas + calculadoras + cenários: hardcoded (espelham app/pages/*;
 *    os slugs de cenário vêm dos maps `scenarios` das páginas [scenario].vue).
 *  - Rankings: derivados do registry canônico (app/content/rankings/registry).
 *  - Teses, ativos, tesouro, cripto e dividendos: fetch do backend real com
 *    try/catch — se o backend falhar, a seção é omitida (sitemap parcial >
 *    sitemap 500).
 *  - Ativos /asset/{TICKER}: STOCK, REIT e ETF do /tickers-full, símbolo B3
 *    válido, sem alias. Alias 301, símbolo inválido 404 e deslistado 410 ficam
 *    de fora. Desde 03/12/2026 saem também BDR e ativo sem pregão há mais de
 *    15 dias (tickerDoSitemapDeAtivos); a página continua 200. A poda
 *    INDEXABLE_ASSETS (03/08 e 20/10/2026) saiu do sitemap em 26/10/2026:
 *    ela escondia páginas 200 com demanda (BBDC3, SANB4, ITUB3, …). A lista
 *    continua valendo só para os pares do setor (app/utils/paresDoSetor.ts).
 *  - Dividendos /dividendos/{TICKER}: pagadores de GET /dividends/tickers
 *    (STOCK, REIT e BDR, símbolo B3 válido). BDR entra porque a página
 *    responde 200 com histórico. Se o endpoint falhar, a lista curta
 *    (clássicos + demanda medida + top 100 de DY) só cobre a ausência de
 *    cópia anterior: não substitui o sitemap cheio. A guarda anti-404 tira
 *    ticker que o /tickers-full não conhece e alias (301).
 *  - Tesouro /tesouro/{slug} e cripto /asset/{SYMBOL} (top 20, símbolo válido)
 *    vêm do backend. O hub /tesouro entra; o hub /dividendos não (é 301).
 *  - Quanto rende: /quanto-rende/{TICKER} só com renda (não amortização) em
 *    12 meses, lida em GET /dividends/{TICKER} com fila limitada e cache de
 *    12 h, /quanto-rende/tesouro/{slug} quando a conta da taxa fecha, e
 *    /quanto-rende/{valor} para os valores em reais (lista fixa, sem fetch).
 *    Sem fallback de ticker: lista vazia ou endpoint fora omite só os papéis.
 */
import { FIIS_DESCRIPTION, FIIS_PATH, FIIS_TITLE } from '../../app/content/seo/fiis-hub'
import { RANKINGS } from '../../app/content/rankings/registry'
import {
  ACOES_BARATAS_DESCRIPTION,
  ACOES_BARATAS_PATH,
  acoesBaratasTitulo,
} from '../../app/content/seo/acoes-baratas'
import {
  ACOES_DIV_DESCRIPTION,
  ACOES_DIV_MENSAIS_DESCRIPTION,
  ACOES_DIV_MENSAIS_PATH,
  ACOES_DIV_MENSAIS_TITLE,
  ACOES_DIV_PATH,
  ACOES_DIV_TITLE,
} from '../../app/content/seo/acoes-dividendos'
import {
  FIIS_RANK_DESCRIPTION,
  FIIS_RANK_PATH,
  FIIS_RANK_TITLE,
} from '../../app/content/seo/rankings-fiis'
import {
  SMALL_CAPS_DESCRIPTION,
  SMALL_CAPS_PATH,
  SMALL_CAPS_TITLE,
} from '../../app/content/seo/rankings-small-caps'
import { SETORES } from '../../app/content/setores'
import { IR_DADO_EM, IR_DESCRIPTION, IR_PATH, IR_TITLE } from '../../app/content/imposto-de-renda/indice'
import { JCP_DESCRIPTION, JCP_TITLE } from '../../app/content/jcp'
import { ESTUDOS_DESCRIPTION, ESTUDOS_PATH, ESTUDOS_TITLE } from '../../app/content/estudos/index'
import { DADO_EM as ESTUDO_DIVIDENDOS_DADO_EM, ESTUDO_DESCRIPTION, ESTUDO_PATH, ESTUDO_TITLE } from '../../app/content/estudos/imposto-dividendos-2026'
import {
  TESOURO_RESERVA_DESCRIPTION,
  TESOURO_RESERVA_PATH,
  TESOURO_RESERVA_TITLE,
} from '../../app/content/seo/tesouro-reserva'
import {
  PLANILHA_PRECO_TETO_DESCRIPTION,
  PLANILHA_PRECO_TETO_PATH,
  PLANILHA_PRECO_TETO_TITLE,
} from '../../app/content/seo/planilha-preco-teto'
import {
  PRECO_TETO_FII_DESCRIPTION,
  PRECO_TETO_FII_PATH,
  PRECO_TETO_FII_TITLE,
} from '../../app/content/seo/preco-teto-fii'
import { paginasSitemapSetoresLista } from '../../app/utils/setoresLista'
import { GUIDE_DOCS } from '../../app/content/guias'
import { allTerms as glossaryTerms } from '../../app/content/glossario'
import { INDEXABLE_DIVIDENDS } from '../../app/content/seo/indexable-dividends'
import { symbolShape } from '../../app/utils/tickerClass'
import { tickersDePaginaDividendos, type DividendTickerRow } from './dividend-sitemap'
import {
  QUANTO_RENDE_SITEMAP_CONCORRENCIA,
  QUANTO_RENDE_SITEMAP_INTERVALO_MS,
  QUANTO_RENDE_SITEMAP_MAX_AGE,
  filtrarTickersComRenda,
  slugsDePaginaQuantoRendeTesouro,
  tickersDePaginaQuantoRende,
  type QuantoRendeTicker,
  type TesouroSitemapRow,
} from './quanto-rende-sitemap'
import { anoDaEdicao } from '../../app/utils/anoDaEdicao.ts'
import { spISODate } from '../../app/utils/format'
import { pregaoMaisRecente, tickerDoSitemapDeAtivos } from '../../app/utils/tickerSitemap'
import { PRECO_TETO_METODOS } from '../../app/content/calculadoras/preco-teto-metodos'
import { GRAFICOS_PAGINA } from '../../app/utils/graficos'
import { paginasPrecoTetoIndexaveis } from './preco-teto-sitemap'
import { paginasQuantoRendeValor } from '../../app/utils/quanto-rende-valor'
import { pathsImpostoRenda } from '../../app/utils/impostoRendaLiquidos.ts'
import { tituloImpostoRenda } from '../../app/utils/impostoRendaPagina.ts'
import { entradasAgenda } from '../../app/utils/agendaDividendos.ts'
import { carregarFontesAgenda } from './agenda-dividendos.ts'

export interface SitePage {
  path: string
  title: string
  description?: string
  /**
   * Data da última modificação real, YYYY-MM-DD. Vira <lastmod> no sitemap.
   *
   * REGRA DURA: só preencher quando a data é VERDADE verificável. O Google
   * ignora lastmod de sitemap que ele considera não-confiável, e uma vez
   * desacreditado o campo inteiro deixa de contar — inclusive nas URLs em que
   * ele estava certo. Por isso página sem data conhecida (glossário, setores,
   * institucional) fica SEM o campo, e não com a data do build.
   *
   * Fontes por seção (desde 23/09/2026 — antes, tudo que era "diário" recebia
   * o "último pregão" do CALENDÁRIO, e no congelamento do scraper de 28/08 a
   * 17/09 o sitemap dizia "mudou hoje" sobre página que mostrava "atualizado
   * em 28/08"):
   *  - guias:              dateModified do GUIDE_DOCS (data editorial real)
   *  - calculadoras:       CONTENT_VERSION de cada página
   *  - ativos, dividendos: `price_date` do ativo no /tickers-full (o pregão do
   *                        preço que a página mostra)
   *  - tesouro:            `price_date` do título (último preço da série)
   *  - teses:              `lastStudyDate` (o mesmo dateModified da /tese/{slug})
   *  - home, rankings:     o pregão mais recente com preço no /tickers-full
   *  - /teses, /noticias:  estudo mais recente / notícia mais recente
   *  - cripto e o resto:   ausente
   */
  lastmod?: string
}


export interface SiteSection {
  id: 'core' | 'calculadoras' | 'cenarios' | 'rankings' | 'setores' | 'glossario' | 'institucional' | 'teses' | 'ativos' | 'tesouro' | 'cripto' | 'dividendos' | 'imposto-de-renda' | 'quanto-rende' | 'preco-teto'
  title: string
  description?: string
  pages: SitePage[]
  /** Pode ser exibida, mas não deve substituir uma cópia completa do sitemap. */
  incompleta?: boolean
}

const CORE_PAGES: SitePage[] = [
  // fusão home+carteira (2026-07-13): o hub /mercado saiu e a home pública
  // herdou o panorama. Desde 23/12/2026 o /mercado leva à página do dia (/hoje).
  // lastmod de '/', '/hoje', '/noticias' e '/teses' sai do dado em getSiteSections
  { path: '/', title: 'Home', description: 'Panorama diário do mercado brasileiro: índices, altas, baixas, Tesouro Direto, notícias e a IA da Aportou.' },
  { path: '/hoje', title: 'A bolsa hoje', description: 'O Ibovespa com a hora do dado, o que mexeu na bolsa, quem paga proventos hoje e o próximo pregão da B3.' },
  { path: '/noticias', title: 'Notícias', description: 'Notícias do mercado financeiro brasileiro curadas e comentadas.' },
  { path: '/teses', title: 'Teses de investimento', description: 'Teses temáticas com empresas, score de convicção e fontes, revalidadas diariamente.' },
  { path: '/guias', title: 'Guias', description: 'Conteúdo educacional sobre investimentos no Brasil.' },
  // Guias individuais /guias/{slug}: derivados de GUIDE_DOCS (fonte única do
  // hub e das páginas). Só entra guia com doc escrito e registrado, então
  // toda URL do sitemap resolve 200. Cards href-only (ex.: Análise PETR4 →
  // /asset/PETR4) não têm doc e já entram pela seção de ativos.
  ...guideDocPages(),
  { path: '/calculadoras', title: 'Hub de calculadoras', description: 'Todas as calculadoras financeiras gratuitas da Aportou.', lastmod: '2026-12-17' },
  { path: '/mcp', title: 'Aportou MCP', description: 'Servidor MCP da Aportou: cotações, teses e notícias da B3 no Claude, no Cursor e no ChatGPT. Conectar a sua carteira faz parte da assinatura.', lastmod: '2026-12-23' },
  // A página do plano único (31/10/2026): R$ 19,99 por mês, 3 dias grátis.
  { path: '/assinar', title: 'Assinatura Aportou', description: 'Sua carteira de qualquer banco pelo Open Finance, testada em 2.000 cenários, com a IA que responde com os seus números.', lastmod: '2026-10-31' },
  { path: '/rankings', title: 'Hub de rankings', description: '22 rankings de ações, FIIs, BDRs e Tesouro Direto atualizados diariamente.' },
  { path: FIIS_PATH, title: FIIS_TITLE, description: FIIS_DESCRIPTION },
  // O hub do Tesouro estava fora do sitemap (só os títulos entravam) e teve
  // 2.446 impressões de 19/07 a 18/10/2026. lastmod = o preço mais novo dos títulos.
  { path: '/tesouro', title: 'Tesouro Direto hoje', description: 'As taxas de todos os títulos do Tesouro Direto, com preço e vencimento.' },
  { path: '/setor', title: 'Hub de setores', description: 'Os setores da B3 com empresas, valor de mercado somado e variação do dia.' },
  { path: '/glossario', title: 'Glossário do investidor', description: 'Dicionário do mercado financeiro brasileiro: os principais termos da bolsa explicados de forma clara, de A a Z.' },
  { path: '/jcp', title: JCP_TITLE, description: JCP_DESCRIPTION, lastmod: '2026-11-24' },
  { path: ESTUDOS_PATH, title: ESTUDOS_TITLE, description: ESTUDOS_DESCRIPTION },
  // Estudo com dado da B3 (14/12/2026): quem pagou o imposto novo sobre dividendos.
  { path: ESTUDO_PATH, title: ESTUDO_TITLE, description: ESTUDO_DESCRIPTION, lastmod: ESTUDO_DIVIDENDOS_DADO_EM },
  { path: '/benchmark-ia', title: 'Ranking de IAs em finanças', description: 'Dez IAs na mesma prova de finanças, corrigida por gabarito: números inventados, planos ruins, golpes e uma carteira de R$ 10 mil. Placar com margem de erro e custo declarado.' },
  { path: '/metodologia', title: 'Metodologia', description: 'Como cada calculadora e ranking funciona, fórmulas, fontes oficiais e limitações.' },
  // As páginas do produto de escritório (a landing e a de campanha) saíram com
  // o B2B em 12/11/2026: moram em redentia.com.br, no sitemap de lá.
  // O estudo WEALTH 2030 (/estudo/**) também foi para o B2B, em redentia.com.br
  // (decisão do dono, 14/11/2026: "Vem para o B2B").
  // /graficos muda todo dia, mas a data de cada série só existe depois do
  // fetch (BCB, agenda de proventos, pregão do ranking). Sem uma data única
  // verificável aqui, a página entra sem lastmod: o dateModified vive no
  // JSON-LD de cada gráfico, com a data da fonte.
  GRAFICOS_PAGINA,
]

const INSTITUCIONAL_PAGES: SitePage[] = [
  { path: '/institucional/about', title: 'Sobre a Aportou' },
  { path: '/institucional/contact', title: 'Contato' },
  { path: '/institucional/how-works', title: 'Como funciona' },
  { path: '/institucional/privacy', title: 'Política de privacidade' },
  { path: '/institucional/terms', title: 'Termos de uso' },
  { path: '/institucional/cookies', title: 'Política de cookies' },
]

const CALCULADORA_PAGES: SitePage[] = [
  { path: '/calculadora/juros-compostos', title: 'Calculadora de Juros Compostos', description: 'Simulador com aportes mensais. Fórmula M = C×(1+i)^n aplicada com gráfico e tabela.', lastmod: '2026-12-23' },
  { path: '/calculadora/preco-teto', title: 'Calculadora de Preço Teto', description: 'Graham, Bazin, P/L Setorial e VPA aplicados na hora a qualquer ação da B3.', lastmod: '2026-12-17' },
  { path: PRECO_TETO_FII_PATH, title: PRECO_TETO_FII_TITLE, description: PRECO_TETO_FII_DESCRIPTION, lastmod: '2026-11-29' },
  { path: PLANILHA_PRECO_TETO_PATH, title: PLANILHA_PRECO_TETO_TITLE, description: PLANILHA_PRECO_TETO_DESCRIPTION, lastmod: '2026-11-29' },
  { path: '/calculadora/dividend-yield', title: 'Calculadora de Dividend Yield', description: 'DY atual, projetado e on cost. Fórmula DY = (Dividendos Anuais / Preço) × 100.', lastmod: '2026-10-20' },
  { path: '/calculadora/imposto-renda', title: 'Calculadora de IR sobre Ações', description: '15% swing trade, 20% day trade, isenção de até R$ 20 mil/mês (DARF 6015 nos dois casos).', lastmod: '2026-10-15' },
  { path: '/calculadora/ir-dividendos-jcp', title: 'Calculadora de IR sobre dividendos e JCP', description: 'Líquido de dividendos (10% sobre o total acima de R$ 50 mil no mês) e de JCP (17,5% desde 1º de janeiro de 2026).', lastmod: '2026-12-17' },
  { path: '/calculadora/cdb', title: 'Calculadora de CDB, LCI e LCA', description: 'Rendimento líquido de CDB, LCI e LCA com IR regressivo e IOF, a equivalência entre LCI e CDB e a poupança no mesmo prazo.', lastmod: '2026-12-23' },
  { path: '/calculadora/cdi', title: 'Calculadora de CDI', description: 'Quanto rende um percentual do CDI com valor inicial e aporte mensal, com o IR e o IOF de cada aplicação e a evolução no tempo.', lastmod: '2026-12-23' },
  { path: '/calculadora/selic', title: 'Calculadora da Selic', description: 'Quanto rende o Tesouro Selic com valor inicial e aporte mensal, com o IR e o IOF de cada aplicação, a taxa de custódia e a comparação com a poupança.', lastmod: '2026-12-17' },
  { path: '/calculadora/poupanca', title: 'Calculadora da poupança', description: 'Quanto rende a poupança com valor inicial e depósito mensal, com o rendimento do dia do Banco Central, sem imposto de renda, e a comparação com CDB, Tesouro Selic e inflação.', lastmod: '2026-12-17' },
  { path: '/calculadora/renda-fixa', title: 'Simulador de renda fixa', description: 'Compara o mesmo dinheiro em CDB, LCI ou LCA, Tesouro Selic e poupança, com aporte mensal, o imposto de cada um e o percentual do CDI que faz a LCI empatar com o CDB.', lastmod: '2026-12-23' },
  { path: '/calculadora/ipca', title: 'Calculadora do IPCA', description: 'Corrige um valor pela inflação do IPCA entre dois meses, de julho de 1994 até o último mês publicado, com o índice de correção, a média ao ano e a correção ano a ano.', lastmod: '2026-12-17' },
  { path: '/calculadora/aposentadoria', title: 'Calculadora de Aposentadoria', description: 'Regra dos 4% aplicada com inflação, INSS e expectativa de vida (FIRE).', lastmod: '2026-05-01' },
  { path: '/calculadora/quanto-investir', title: 'Calculadora: Quanto Investir por Mês', description: 'Quanto aportar pra atingir uma meta financeira em prazo definido.', lastmod: '2026-12-23' },
  { path: '/calculadora/planejamento', title: 'Planejamento Patrimonial', description: 'Carteira recomendada da B3 baseada em dados históricos reais.', lastmod: '2026-05-01' },
  { path: '/calculadora/acoes', title: 'Simulador de Ações e Dividendos', description: 'Backtest com PETR4, ITUB4, VALE3 e dividendos reinvestidos.', lastmod: '2026-10-20' },
]

// Métodos de preço teto: /calculadora/preco-teto/{metodo}. Derivados do registry
// (app/content/calculadoras/preco-teto-metodos.ts) pra não haver lista duplicada.
// Demanda medida no Search Console: modificador de MÉTODO vale 2.956 impressões
// no cluster de preço teto contra 190 do modificador de TICKER (15,6x).
function precoTetoMetodoPages(): SitePage[] {
  return Object.values(PRECO_TETO_METODOS).map((m) => ({
    path: `/calculadora/preco-teto/${m.slug}`,
    title: m.metaTitle,
    description: m.metaDescription,
  }))
}

// Slugs = chaves dos maps `scenarios` em app/pages/calculadora/*/[scenario].vue
const CENARIO_PAGES: SitePage[] = [
  { path: '/calculadora/juros-compostos/500-reais-por-mes', title: 'Quanto rende R$ 500 por mês em juros compostos', description: 'R$ 500/mês a 10,5% a.a. = R$ 410 mil em 20 anos, R$ 1,12 mi em 30 anos.' },
  { path: '/calculadora/juros-compostos/1000-reais-por-mes', title: 'Quanto rende R$ 1.000 por mês em juros compostos', description: 'R$ 1.000/mês a 10,5% a.a. = R$ 820 mil em 20 anos, R$ 2,24 mi em 30 anos.' },
  { path: '/calculadora/juros-compostos/aposentar-com-1-milhao', title: 'Como juntar R$ 1 milhão investindo por mês', description: 'Aporte necessário por horizonte (10, 15, 20, 30 anos).' },
  { path: '/calculadora/juros-compostos/100-mil-em-5-anos', title: 'Como juntar R$ 100 mil em 5 anos', description: 'Aporte de R$ 1.280/mês a 10,5% a.a.' },
  { path: '/calculadora/juros-compostos/dobrar-dinheiro-regra-72', title: 'Em quantos anos meu dinheiro dobra (Regra de 72)', description: '72 dividido pela taxa = anos para dobrar (a 10% a.a., 7,2 anos).' },
  { path: '/calculadora/aposentadoria/aposentar-com-5000-mes', title: 'Quanto preciso pra aposentar com R$ 5.000 por mês', description: 'R$ 1,5 milhão via regra dos 4%.' },
  { path: '/calculadora/aposentadoria/aposentar-com-10000-mes', title: 'Como aposentar com R$ 10.000 por mês', description: 'R$ 3 milhões via regra dos 4%.' },
  { path: '/calculadora/aposentadoria/regra-dos-4-por-cento', title: 'Regra dos 4% explicada (Trinity Study)', description: 'Saque seguro do patrimônio na aposentadoria.' },
  { path: '/calculadora/aposentadoria/aposentadoria-fire-aos-45', title: 'FIRE no Brasil: aposentar aos 45', description: 'Lean, Regular e Fat FIRE adaptados ao Brasil.' },
  { path: '/calculadora/quanto-investir/juntar-1-milhao', title: 'Quanto investir pra juntar R$ 1 milhão', description: 'Aporte mensal por horizonte (10, 15, 20 anos).' },
  { path: '/calculadora/quanto-investir/juntar-100-mil', title: 'Quanto investir pra ter R$ 100 mil em 5 anos', description: 'Aporte mensal necessário a 10,5% a.a.' },
  { path: '/calculadora/quanto-investir/entrada-imovel', title: 'Quanto investir pra dar entrada em imóvel', description: 'Cenário típico: R$ 80 mil em 4 anos.' },
  { path: '/calculadora/quanto-investir/aposentadoria-2-milhoes', title: 'Quanto investir pra aposentar com R$ 2 milhões', description: 'Aporte mensal por horizonte de acumulação.' },
]

/**
 * Blue chips e FIIs conhecidos pro destaque do llms-full (o market_cap do
 * backend não serve de régua de relevância — ver comentário no fetch).
 * O llms-full intersecta com a lista viva, então ticker morto some sozinho.
 */
export const FEATURED_TICKERS = [
  'PETR4', 'PETR3', 'VALE3', 'ITUB4', 'BBDC4', 'BBAS3', 'ABEV3', 'WEGE3',
  'B3SA3', 'ITSA4', 'BPAC11', 'SANB11', 'EQTL3', 'RENT3', 'SUZB3', 'RADL3',
  'PRIO3', 'EMBJ3', 'VIVT4', 'TIMS3', 'UGPA3', 'VBBR3', 'CSAN3', 'GGBR4',
  'CSNA3', 'USIM5', 'CMIG4', 'CPLE6', 'ELET3', 'SBSP3', 'TOTS3', 'LREN3',
  'MGLU3', 'HAPV3', 'RDOR3', 'TAEE11', 'KLBN11', 'BRFS3', 'JBSS3', 'AZUL4',
  'MXRF11', 'HGLG11', 'KNIP11', 'KNCR11', 'XPML11', 'VISC11', 'BTLG11', 'HGRE11',
]

interface ThesisApiItem {
  id?: string
  title?: string
  description?: string
  /** estudo mais recente, 'YYYY-MM-DD' (Backend desde 23/09/2026) */
  lastStudyDate?: string | null
}

interface TickerApiItem {
  ticker?: string
  name?: string
  type?: string
  market_cap?: number | null
  /** pregão do preço, 'YYYY-MM-DD' (o `price_at` vem 'd/m', sem ano) */
  price_date?: string | null
  /** preenchido, a URL do código velho é 301 — não entra no sitemap */
  alias_of?: string | null
}

/** 'YYYY-MM-DD' válido ou undefined — lastmod inventado derruba o sitemap inteiro. */
function isoDate(v: unknown): string | undefined {
  const d = typeof v === 'string' ? v.slice(0, 10) : ''
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined
}

/** O mais recente de uma lista de 'YYYY-MM-DD' (undefined se nenhum). */
function latestDate(dates: Array<string | undefined>): string | undefined {
  return dates.reduce<string | undefined>((a, d) => (d && (!a || d > a) ? d : a), undefined)
}

/** Base direta do Laravel (mesma fonte do resto do app: runtimeConfig). */
function backendBase(): string {
  return useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api'
}

/**
 * Teses vivas do backend. Cacheado 1h em memória do processo (SWR) — o
 * conteúdo não depende do host da request, então a chave é fixa.
 */
const fetchThesisPages = defineCachedFunction(
  async (): Promise<SitePage[]> => {
    try {
      const res = await $fetch<{ data?: ThesisApiItem[] }>('/theses', {
        baseURL: backendBase(),
        timeout: 10_000,
      })
      const items = Array.isArray(res?.data) ? res.data : []
      return items
        .filter((t): t is ThesisApiItem & { id: string } => typeof t.id === 'string' && t.id.length > 0)
        .map((t) => ({
          path: `/tese/${t.id}`,
          title: t.title || t.id,
          description: t.description || undefined,
          lastmod: isoDate(t.lastStudyDate), // estudo mais recente (= dateModified da página)
        }))
    } catch {
      return [] // backend fora → omite a seção, sitemap continua de pé
    }
  },
  {
    name: 'site-pages-theses',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    // Sem validate, um timeout do backend gravava lista VAZIA no cache e o
    // sitemap servia a seção inteira ausente por 1 hora. Como as seções são
    // omitidas em silêncio (o catch devolve []), isso derrubava o sitemap de
    // ~1.950 para ~180 URLs sem nenhum erro aparecer em lugar nenhum.
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

/**
 * Ativos /asset/{TICKER} (payload ~1.1MB — por isso o cache de 1h importa).
 * STOCK, REIT e ETF. A página de ativo também serve BDR, mas o sitemap não o
 * anuncia, nem ativo sem pregão há mais de 15 dias (app/utils/tickerSitemap.ts).
 */
const fetchAssetPages = defineCachedFunction(
  async (): Promise<SitePage[]> => {
    try {
      const res = await $fetch<{ data?: TickerApiItem[] }>('/tickers-full', {
        baseURL: backendBase(),
        timeout: 20_000,
      })
      const items = Array.isArray(res?.data) ? res.data : []
      // O pregão de referência sai da própria lista (não do relógio): backend
      // atrasado um dia não apaga a seção inteira.
      const pregaoRef = pregaoMaisRecente(items)
      return items
        .flatMap((t) => {
          // Página 200 estável (alias, símbolo inválido e tipo fora de
          // STOCK/REIT/BDR/ETF não entram: 301, 404 ou outro universo;
          // deslistado não vem no /tickers-full), menos BDR e ativo sem pregão
          // há mais de 15 dias. Esses respondem 200 mas não trazem busca.
          const ticker = tickerDoSitemapDeAtivos(t, pregaoRef)
          return ticker ? [{ ...t, ticker }] : []
        })
        // Ordem alfabética de propósito: o market_cap do /tickers-full vem em
        // escalas misturadas e mutáveis (raw R$, milhões e um número pequeno
        // normalizado — verificado ao vivo 2026-07-13), então ordenar por ele
        // enterra blue chips embaixo de lixo delistado. Pro sitemap a ordem é
        // irrelevante; o llms-full usa FEATURED_TICKERS pra destacar os
        // conhecidos.
        .sort((a, b) => a.ticker.localeCompare(b.ticker))
        .map((t) => ({
          path: `/asset/${t.ticker}`,
          title: t.name
            ? `${t.ticker} (${t.name.replace(/\s+/g, ' ').trim()})`
            : t.ticker,
          lastmod: isoDate(t.price_date), // pregão do preço do próprio ativo
        }))
    } catch {
      return []
    }
  },
  {
    // v4 (03/12/2026): sem BDR e sem ativo parado; a v3 guardada tinha os dois.
    name: 'site-pages-assets-v4',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    // Sem validate, um timeout do backend gravava lista VAZIA no cache e o
    // sitemap servia a seção inteira ausente por 1 hora. Como as seções são
    // omitidas em silêncio (o catch devolve []), isso derrubava o sitemap de
    // ~1.950 para ~180 URLs sem nenhum erro aparecer em lugar nenhum.
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

/**
 * Universo CRU de tickers do backend, SEM a poda do INDEXABLE_ASSETS.
 *
 * Existe só pra a guarda anti-404 do /dividendos (ver getSiteSections). Não dá
 * pra reaproveitar `fetchAssetPages` ali: aquela lista já passou pela poda por
 * demanda, e ticker podado do /asset PODE ter /dividendos válido — BBSE3,
 * EVEN3, CGRA3, CGRA4, CEBR3 e CEBR6 são exatamente esse caso. Usar a lista
 * podada como régua removia as 6 pra pegar 1 inválido.
 */
interface UniverseEntry {
  ticker: string
  type?: string
  /** pregão do preço do ativo, 'YYYY-MM-DD' */
  priceDate?: string
  /** código novo: a URL deste ticker é 301, não entra no sitemap */
  aliasOf?: string | null
}

/** Tipos negociados na B3 — o pregão "mais recente" da home e dos rankings sai só deles. */
const B3_TYPES = new Set(['STOCK', 'REIT', 'BDR', 'ETF'])

const fetchTickerUniverse = defineCachedFunction(
  async (): Promise<UniverseEntry[]> => {
    try {
      const res = await $fetch<{ data?: TickerApiItem[] }>('/tickers-full', {
        baseURL: backendBase(),
        timeout: 20_000,
      })
      const items = Array.isArray(res?.data) ? res.data : []
      return items
        .filter((t): t is TickerApiItem & { ticker: string } => typeof t.ticker === 'string' && t.ticker.length > 0)
        .map((t) => ({
          ticker: t.ticker.toUpperCase(),
          type: t.type,
          priceDate: isoDate(t.price_date),
          aliasOf: t.alias_of ? String(t.alias_of).toUpperCase() : null,
        }))
    }
    catch { return [] }
  },
  {
    // v2 (23/09/2026): o valor passou de string[] a {ticker, type, priceDate}[]
    name: 'site-pages-ticker-universe-v2',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

interface TesouroApiItem {
  slug?: string
  name?: string
  indexer?: string
  rate?: string
  /** último preço publicado na série, 'YYYY-MM-DD' */
  price_date?: string | null
}

/** Títulos do Tesouro Direto → /tesouro/{slug} (~70 títulos vivos). */
const fetchTesouroPages = defineCachedFunction(
  async (): Promise<SitePage[]> => {
    try {
      const res = await $fetch<{ data?: TesouroApiItem[] }>('/tesouro', {
        baseURL: backendBase(),
        timeout: 10_000,
      })
      const items = Array.isArray(res?.data) ? res.data : []
      return items
        .filter((t): t is TesouroApiItem & { slug: string } => typeof t.slug === 'string' && t.slug.length > 0)
        .map((t) => ({
          path: `/tesouro/${t.slug}`,
          title: t.name || t.slug,
          description: t.rate ? `Taxa do dia: ${t.rate}${t.indexer ? ` (${t.indexer})` : ''}.` : undefined,
          lastmod: isoDate(t.price_date), // último preço publicado do título
        }))
    } catch {
      return []
    }
  },
  {
    name: 'site-pages-tesouro',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    // Sem validate, um timeout do backend gravava lista VAZIA no cache e o
    // sitemap servia a seção inteira ausente por 1 hora. Como as seções são
    // omitidas em silêncio (o catch devolve []), isso derrubava o sitemap de
    // ~1.950 para ~180 URLs sem nenhum erro aparecer em lugar nenhum.
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

interface CryptoApiItem {
  symbol?: string
  name?: string
}

/** Top 20 criptos → /asset/{SYMBOL} (mesma página de ativo). */
const fetchCryptoPages = defineCachedFunction(
  async (): Promise<SitePage[]> => {
    try {
      const res = await $fetch<{ data?: CryptoApiItem[] }>('/crypto?limit=20', {
        baseURL: backendBase(),
        timeout: 10_000,
      })
      const items = Array.isArray(res?.data) ? res.data : []
      return items
        // Só símbolo que a página de ativo aceita: FIGR_HELOC (top 20 em
        // 20/10/2026) tem `_`, a rota /asset/[ticker] responde 404 antes de
        // qualquer fetch e o sitemap publicava esse 404.
        .filter((c): c is CryptoApiItem & { symbol: string } =>
          typeof c.symbol === 'string' && c.symbol.length > 0 && symbolShape(c.symbol) !== 'invalid')
        .slice(0, 20)
        .map((c) => ({
          path: `/asset/${c.symbol.toUpperCase()}`,
          title: c.name ? `${c.symbol.toUpperCase()} (${c.name})` : c.symbol.toUpperCase(),
          // sem lastmod: o /crypto não tem data de dado confiável (timestamps
          // com fuso trocado) — ausente é melhor que inventado
        }))
    } catch {
      return []
    }
  },
  {
    name: 'site-pages-crypto',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    // Sem validate, um timeout do backend gravava lista VAZIA no cache e o
    // sitemap servia a seção inteira ausente por 1 hora. Como as seções são
    // omitidas em silêncio (o catch devolve []), isso derrubava o sitemap de
    // ~1.950 para ~180 URLs sem nenhum erro aparecer em lugar nenhum.
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

/**
 * Pagadoras clássicas de dividendos — cauda garantida do /dividendos/{TICKER}
 * mesmo com o backend fora (o top 20 do ranking de DY entra por cima, dedupe).
 */
const DIVIDEND_CLASSICS = [
  'ITUB4', 'PETR4', 'VALE3', 'ITSA4', 'BBAS3', 'BBDC4',
  'BBSE3', 'TAEE11', 'ABEV3', 'MXRF11', 'KNCR11', 'HGLG11',
]

interface RankingRowApiLite {
  ticker?: string
  name?: string
}

function dividendPage(ticker: string): SitePage {
  return {
    path: `/dividendos/${ticker}`,
    title: `Dividendos de ${ticker}`,
    description: `Histórico de proventos, dividend yield e agenda de pagamentos de ${ticker}.`,
    // lastmod = price_date do ativo, preenchido em getSiteSections (universo)
  }
}

/**
 * Lista anterior, usada só quando GET /dividends/tickers falha ou volta vazio:
 * 12 clássicos + demanda medida + top 100 do ranking de DY. O ranking não
 * pagina (limit=1000 devolve os mesmos 100). Símbolo inválido fica de fora.
 */
async function fetchDividendPagesFallback(): Promise<SitePage[]> {
  const tickers = new Set<string>([...DIVIDEND_CLASSICS, ...INDEXABLE_DIVIDENDS])
  try {
    const res = await $fetch<{ data?: RankingRowApiLite[] }>('/rankings/top-dividend-yield?limit=100', {
      baseURL: backendBase(),
      timeout: 10_000,
    })
    const items = Array.isArray(res?.data) ? res.data : []
    for (const row of items) {
      if (typeof row.ticker === 'string' && symbolShape(row.ticker) === 'b3') {
        tickers.add(row.ticker.toUpperCase())
      }
    }
  } catch {
    // ranking fora → segue só com os clássicos e a demanda medida
  }
  return [...tickers].filter((t) => symbolShape(t) === 'b3').map(dividendPage)
}

/**
 * GET /dividends/tickers. null = falhou ou voltou vazio. 429 (o endpoint
 * cabe em 60/min) e queda de rede tentam de novo: uma falha única não pode
 * gravar a lista curta no lugar dos ~1.000 pagadores.
 */
async function lerTickersDoEndpoint(): Promise<string[] | null> {
  const pausas = [0, 5_000, 20_000, 60_000]
  for (let i = 0; i < pausas.length; i++) {
    const pausa = pausas[i] ?? 0
    if (pausa > 0) await new Promise((r) => setTimeout(r, pausa))
    try {
      const hoje = spISODate()
      const res = await $fetch<{ data?: DividendTickerRow[] }>('/dividends/tickers', {
        baseURL: backendBase(),
        timeout: 20_000,
      })
      const tickers = tickersDePaginaDividendos(Array.isArray(res?.data) ? res.data : [])
      if (tickers.length > 0) return tickers
      return null
    } catch (e) {
      const status = statusDaResposta(e)
      const deNovo = status === 429 || status === null || (status !== null && status >= 500)
      if (!deNovo || i === pausas.length - 1) return null
    }
  }
  return null
}

/**
 * /dividendos/{TICKER}: pagadores de GET /dividends/tickers (STOCK, REIT e
 * BDR). BDR tem página 200 com histórico, então entra. Símbolo inválido
 * (MRSA3B) fica de fora: a rota 404a antes do fetch. Endpoint fora ou vazio
 * lança: a lista curta não entra neste cache. Ela só existe em
 * paginasDeDividendos, e com a geração marcada incompleta, pra não apagar
 * o sitemap cheio (16/11/2026: o fallback de 59 URLs tinha sido gravado
 * como cópia boa).
 */
const fetchDividendPages = defineCachedFunction(
  async (): Promise<SitePage[]> => {
    const tickers = await lerTickersDoEndpoint()
    if (!tickers) throw new Error('GET /dividends/tickers sem lista')
    return tickers.map(dividendPage)
  },
  {
    name: 'site-pages-dividends-v4',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    // Sem validate, um timeout do backend gravava lista VAZIA no cache e o
    // sitemap servia a seção inteira ausente por 1 hora. Como as seções são
    // omitidas em silêncio (o catch devolve []), isso derrubava o sitemap de
    // ~1.950 para ~180 URLs sem nenhum erro aparecer em lugar nenhum.
    // A lista curta (59) também não pode ficar aqui: length > 0 deixava ela
    // passar. Falha lança, e o nome v4 solta o cache v3 envenenado.
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

let geracaoDividendosCompleta = false

/** false = a lista veio do fallback. Não cachear por cima da cópia cheia. */
export function dividendosGeracaoCompleta(): boolean {
  return geracaoDividendosCompleta
}

export function resetDividendosGeracao(): void {
  geracaoDividendosCompleta = false
}

/**
 * Páginas de /dividendos/{TICKER}. Endpoint ok → lista cheia e geração
 * completa. Endpoint fora → lista curta, geração incompleta.
 */
async function paginasDeDividendos(): Promise<SitePage[]> {
  try {
    const pages = await fetchDividendPages()
    geracaoDividendosCompleta = pages.length > 0
    return pages
  } catch {
    geracaoDividendosCompleta = false
    return fetchDividendPagesFallback()
  }
}

function statusDaResposta(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

/**
 * GET /dividends/{TICKER}. [] = a API respondeu sem linhas (não é renda).
 * null = falha de rede: não dá para afirmar, e o ticker fica de fora.
 * 404 e 410 são "sem histórico", não falha transitória.
 */
async function historicoDeProventos(
  base: string,
  ticker: string,
  reservar: () => Promise<void>,
): Promise<unknown[] | null> {
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    await reservar()
    try {
      const res = await $fetch<{ data?: unknown[] }>(`/dividends/${encodeURIComponent(ticker)}`, {
        baseURL: base,
        timeout: 12_000,
      })
      return Array.isArray(res?.data) ? res.data : []
    } catch (e) {
      const status = statusDaResposta(e)
      if (status === 404 || status === 410) return []
      if (status === 429) await new Promise((r) => setTimeout(r, 1_500))
      if (tentativa === 0) continue
      return null
    }
  }
  return null
}

/**
 * Fila fixa, com largada espaçada. O cursor e o relógio andam antes do
 * await, então dois workers não pegam o mesmo ticker nem a mesma vaga.
 */
async function historicosEmFila(
  base: string,
  candidatos: readonly QuantoRendeTicker[],
): Promise<{ historicos: Record<string, unknown[] | null>; falhas: number }> {
  const historicos: Record<string, unknown[] | null> = {}
  let cursor = 0
  let falhas = 0
  let proximo = Date.now()
  function reservar(): Promise<void> {
    const agora = Date.now()
    const quando = Math.max(agora, proximo)
    proximo = quando + QUANTO_RENDE_SITEMAP_INTERVALO_MS
    const espera = quando - agora
    return espera > 0 ? new Promise((r) => setTimeout(r, espera)) : Promise.resolve()
  }
  async function worker() {
    while (cursor < candidatos.length) {
      const ticker = candidatos[cursor++]!.ticker
      const rows = await historicoDeProventos(base, ticker, reservar)
      historicos[ticker] = rows
      if (rows == null) falhas++
    }
  }
  const n = Math.min(QUANTO_RENDE_SITEMAP_CONCORRENCIA, candidatos.length)
  await Promise.all(Array.from({ length: n }, () => worker()))
  return { historicos, falhas }
}

export interface QuantoRendeTickersCache {
  tickers: QuantoRendeTicker[]
  /** false = alguma leitura falhou; não cachear, e o XML sai sem cache de borda */
  completo: boolean
}

let geracaoQuantoRendeCompleta = true

/** A rota do sitemap lê isto depois de getSiteSections. */
export function quantoRendeGeracaoCompleta(): boolean {
  return geracaoQuantoRendeCompleta
}

export function resetQuantoRendeGeracao(): void {
  geracaoQuantoRendeCompleta = true
}

/**
 * /quanto-rende/{TICKER}: candidatos de count_12m, confirmados pelo histórico.
 * count_12m conta amortização; a página 404a nesse caso. O histórico é o de
 * GET /dividends/{TICKER}, a mesma leitura da página. Cache de 12 h só quando
 * toda a fila respondeu. Falha de rede tira o ticker desta resposta e não
 * grava o buraco por 12 h. Sem fallback de clássicos.
 */
const fetchQuantoRendeTickers = defineCachedFunction(
  async (): Promise<QuantoRendeTickersCache> => {
    try {
      const hoje = spISODate()
      const res = await $fetch<{ data?: DividendTickerRow[] }>('/dividends/tickers?leitura=1&dia=' + hoje, {
        baseURL: backendBase(),
        timeout: 25_000,
      })
      const candidatos = tickersDePaginaQuantoRende(Array.isArray(res?.data) ? res.data : [])
      if (!candidatos.length) {
        geracaoQuantoRendeCompleta = false
        return { tickers: [], completo: false }
      }
      const lote = new Map<string, boolean>()
      for (const row of res.data ?? []) {
        if (row.ticker && row.leitura?.dia === hoje && typeof row.leitura.temRendaNaJanela === 'boolean') {
          lote.set(row.ticker, row.leitura.temRendaNaJanela)
        }
      }
      const faltantes = candidatos.filter(c => !lote.has(c.ticker))
      const { historicos, falhas } = await historicosEmFila(backendBase(), faltantes)
      for (const c of filtrarTickersComRenda(faltantes, historicos, hoje)) lote.set(c.ticker, true)
      const tickers = candidatos.filter(c => lote.get(c.ticker))
      const completo = falhas === 0
      geracaoQuantoRendeCompleta = completo
      return { tickers, completo }
    } catch {
      geracaoQuantoRendeCompleta = false
      return { tickers: [], completo: false }
    }
  },
  {
    name: 'site-pages-quanto-rende-v4',
    maxAge: QUANTO_RENDE_SITEMAP_MAX_AGE,
    swr: true,
    getKey: () => spISODate(),
    validate: (entry) => entry.value?.completo === true && Array.isArray(entry.value.tickers) && entry.value.tickers.length > 0,
  },
)

/** Lista crua de /tesouro para filtrar, a cada request, quem ainda tem conta. */
const fetchQuantoRendeTesouroRows = defineCachedFunction(
  async (): Promise<TesouroSitemapRow[]> => {
    try {
      const res = await $fetch<{ data?: TesouroSitemapRow[] }>('/tesouro', {
        baseURL: backendBase(),
        timeout: 10_000,
      })
      return Array.isArray(res?.data) ? res.data : []
    } catch {
      return []
    }
  },
  {
    name: 'site-pages-quanto-rende-tesouro-v1',
    maxAge: 3600,
    swr: true,
    getKey: () => 'all',
    validate: (entry) => Array.isArray(entry.value) && entry.value.length > 0,
  },
)

/** Data ('YYYY-MM-DD', fuso de São Paulo) da notícia mais recente → <lastmod> do /noticias. */
const fetchLatestNewsDate = defineCachedFunction(
  async (): Promise<string | null> => {
    try {
      const res = await $fetch<{ data?: Array<{ published_at?: string | null }> }>('/news/latest?limit=1', {
        baseURL: backendBase(),
        timeout: 10_000,
      })
      const raw = res?.data?.[0]?.published_at
      if (!raw) return null
      const ms = Date.parse(raw)
      if (!Number.isFinite(ms)) return null
      // en-CA formata YYYY-MM-DD
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date(ms))
    } catch {
      return null
    }
  },
  {
    name: 'site-pages-latest-news',
    maxAge: 3600,
    swr: true,
    getKey: () => 'latest',
    validate: (entry) => typeof entry.value === 'string',
  },
)

/** Guias escritos → /guias/{slug}, derivados do registry (fonte única). */
function guideDocPages(): SitePage[] {
  return Object.values(GUIDE_DOCS).map((g) => ({
    path: `/guias/${g.slug}`,
    title: g.title,
    description: g.description,
    lastmod: g.dateModified, // data editorial real do registry
  }))
}

function rankingPages(marketDate: string | undefined): SitePage[] {
  const listas = Object.values(RANKINGS).map((r) => ({
    path: `/ranking/${r.slug}`,
    title: r.title,
    description: r.metaDescription,
    lastmod: marketDate, // o pregão mais recente com preço: é dele que os rankings saem
  }))
  listas.push({
    path: ACOES_BARATAS_PATH,
    title: acoesBaratasTitulo(anoDaEdicao()),
    description: ACOES_BARATAS_DESCRIPTION,
    lastmod: marketDate,
  })
  listas.push({
    path: FIIS_RANK_PATH,
    title: FIIS_RANK_TITLE,
    description: FIIS_RANK_DESCRIPTION,
    lastmod: marketDate,
  })
  listas.push({
    path: SMALL_CAPS_PATH,
    title: SMALL_CAPS_TITLE,
    description: SMALL_CAPS_DESCRIPTION,
    lastmod: marketDate,
  })
  listas.push({
    path: ACOES_DIV_PATH,
    title: ACOES_DIV_TITLE,
    description: ACOES_DIV_DESCRIPTION,
    lastmod: marketDate,
  })
  listas.push({
    path: ACOES_DIV_MENSAIS_PATH,
    title: ACOES_DIV_MENSAIS_TITLE,
    description: ACOES_DIV_MENSAIS_DESCRIPTION,
    lastmod: marketDate,
  })
  return listas
}

/** Setores amplos (/setor) e segmentos do cadastro (/setores). */
function setorPages(): SitePage[] {
  return [
    ...SETORES.map((s) => ({
      path: `/setor/${s.ptSlug}`,
      title: `Setor ${s.name} na B3`,
      description: s.blurb,
    })),
    ...paginasSitemapSetoresLista(),
  ]
}

/** Glossário → /glossario/{slug}, derivados do registry (fonte única A-Z). */
function glossarioPages(): SitePage[] {
  return glossaryTerms.map((t) => ({
    path: `/glossario/${t.slug}`,
    title: `O que é ${t.term}?`,
    description: t.short,
  }))
}

/**
 * Inventário completo, agrupado. Sitemap achata tudo; llms-full renderiza
 * seção a seção (e corta a cauda de ativos).
 */
export async function getSiteSections(): Promise<SiteSection[]> {
  resetQuantoRendeGeracao()
  resetDividendosGeracao()
  const [teses, ativos, tesouro, cripto, dividendosCru, universoCru, latestNews, quantoRendePacote, quantoRendeTesouroCru, agendaFontes] = await Promise.all([
    fetchThesisPages(),
    fetchAssetPages(),
    fetchTesouroPages(),
    fetchCryptoPages(),
    paginasDeDividendos(),
    fetchTickerUniverse(),
    fetchLatestNewsDate(),
    fetchQuantoRendeTickers(),
    fetchQuantoRendeTesouroRows(),
    // null = os feeds caíram. As três URLs da agenda entram mesmo assim.
    carregarFontesAgenda().catch(() => null),
  ])
  const quantoRendeCru = quantoRendePacote.tickers

  // Datas do DADO (não do calendário): pregão de cada ativo e o mais recente
  // de todos, que é de onde saem a home e os 22 rankings.
  const priceDates = new Map(universoCru.map((e) => [e.ticker, e.priceDate]))
  // Só papel da B3: US_STOCK/US_ETF do /tickers-full negociam em feriado da B3
  // (Carnaval, Tiradentes, 20/11) e dariam à home e aos rankings um dia sem pregão.
  const marketDate = latestDate(universoCru.filter((e) => B3_TYPES.has(e.type ?? '')).map((e) => e.priceDate))
  const coreLastmod: Record<string, string | undefined> = {
    '/': marketDate,
    '/hoje': marketDate,
    '/noticias': latestNews ?? undefined,
    '/teses': latestDate(teses.map((t) => t.lastmod)),
    '/tesouro': latestDate(tesouro.map((t) => t.lastmod)),
  }
  const corePages = CORE_PAGES.map((p) => (p.path in coreLastmod ? { ...p, lastmod: coreLastmod[p.path] } : p))

  // GUARDA ANTI-404 NO SITEMAP (23/08/2026). A lista vem de
  // GET /dividends/tickers (ou, se ele falhar, do ranking de DY). Os dois
  // podem citar ticker que o /tickers-full do MESMO backend não conhece —
  // GUAR3 é o caso vivo do ranking. A página /dividendos/{T} 404a quando o
  // profile não existe, e alias responde 301. Sitemap com 404 é reportado
  // pelo Google e derruba a confiança no arquivo inteiro.
  //
  // A régua é o universo CRU (fetchTickerUniverse), NÃO a lista de `ativos`:
  // aquela já passou pela poda por demanda, e ticker podado do /asset pode ter
  // /dividendos válido. Medido: usar a lista podada removia BBSE3, EVEN3,
  // CGRA3, CGRA4, CEBR3 e CEBR6 — todas 200 — pra pegar um único GUAR3.
  // Alias (alias_of preenchido) sai: a URL é 301 pro código novo.
  // Só filtra quando o universo veio de fato: backend fora devolve [] e aí
  // filtrar apagaria a seção inteira, que é pior que um 404.
  const universo = new Map(universoCru.map((e) => [e.ticker, e]))
  const dividendos = (universo.size > 0
    ? dividendosCru.filter((p) => {
        const entrada = universo.get(p.path.split('/').pop()!.toUpperCase())
        return !!entrada && !entrada.aliasOf
      })
    : dividendosCru
  ).map((p) => ({ ...p, lastmod: priceDates.get(p.path.split('/').pop()!.toUpperCase()) }))

  // Mesma guarda anti-404 do /dividendos: alias é 301, ticker que o universo
  // não conhece é 404. Universo vazio (backend fora) não apaga a seção.
  const quantoRendeTickers = (universo.size > 0
    ? quantoRendeCru.filter((t) => {
        const entrada = universo.get(t.ticker)
        return !!entrada && !entrada.aliasOf
      })
    : quantoRendeCru
  ).map((t) => ({
    path: `/quanto-rende/${t.ticker}`,
    title: `Quanto rende ${t.ticker}`,
    description: `Proventos dos últimos 12 meses de ${t.ticker} aplicados a um valor, no preço de hoje.`,
    lastmod: priceDates.get(t.ticker),
  }))
  const quantoRendeTesouro = slugsDePaginaQuantoRendeTesouro(quantoRendeTesouroCru, spISODate()).map((t) => ({
    path: `/quanto-rende/tesouro/${t.slug}`,
    title: `Quanto rende ${t.name}`,
    description: `A taxa de hoje de ${t.name} aplicada a um valor.`,
    lastmod: t.lastmod,
  }))
  const quantoRende = [...paginasQuantoRendeValor(), ...quantoRendeTickers, ...quantoRendeTesouro]

  const sections: SiteSection[] = [
    { id: 'core', title: 'Páginas principais', pages: corePages },
    {
      id: 'calculadoras',
      title: 'Calculadoras financeiras',
      description: 'Fórmula e exemplo numérico no topo de cada página.',
      pages: [...CALCULADORA_PAGES, ...precoTetoMetodoPages()],
    },
    {
      id: 'cenarios',
      title: 'Cenários long-tail de calculadora',
      description: 'Páginas focadas com resposta direta no topo.',
      pages: CENARIO_PAGES,
    },
    {
      id: 'rankings',
      title: 'Rankings',
      description: '22 rankings de ações, FIIs, BDRs e Tesouro Direto, atualizados diariamente após o pregão.',
      pages: rankingPages(marketDate),
    },
    {
      id: 'setores',
      title: 'Setores da B3',
      description: 'O setor amplo fica em /setor/{slug}. O segmento do cadastro, com pelo menos cinco ativos, fica em /setores/{slug}.',
      pages: setorPages(),
    },
    {
      id: 'glossario',
      title: 'Glossário do investidor',
      description: 'Cada termo do mercado tem página própria em /glossario/{slug} com definição, exemplo e perguntas frequentes.',
      pages: glossarioPages(),
    },
    {
      id: 'institucional',
      title: 'Institucional',
      pages: INSTITUCIONAL_PAGES,
    },
  ]

  if (teses.length > 0) {
    sections.push({
      id: 'teses',
      title: 'Teses de investimento',
      description: 'Teses temáticas com empresas, convicção e fontes, revalidadas diariamente.',
      pages: teses,
    })
  }

  if (tesouro.length > 0) {
    // O guia /tesouro/tesouro-reserva não é título. Entra na frente da lista
    // viva e não substitui o sitemap quando o backend não devolve títulos.
    const titulos = tesouro.filter((p) => p.path !== TESOURO_RESERVA_PATH)
    sections.push({
      id: 'tesouro',
      title: 'Tesouro Direto',
      description: 'Cada título público tem página própria em /tesouro/{slug} com taxa do dia, preço e vencimento. O guia do Tesouro Reserva fica em /tesouro/tesouro-reserva.',
      pages: [
        {
          path: TESOURO_RESERVA_PATH,
          title: TESOURO_RESERVA_TITLE,
          description: TESOURO_RESERVA_DESCRIPTION,
          lastmod: '2026-11-28',
        },
        ...titulos,
      ],
    })
  }

  // A agenda entra na frente, no sitemap de dividendos. As três URLs pedidas
  // (hub, novembro e dezembro de 2026) ficam mesmo se o calendário falhar.
  // Mês extra só quando a lista daquele mês está inteira na base.
  const dividendosComAgenda = [...entradasAgenda(agendaFontes), ...dividendos]
  if (dividendosComAgenda.length > 0) {
    sections.push({
      id: 'dividendos',
      title: 'Dividendos por ativo',
      description: 'Agenda de dividendos por mês e histórico de proventos por ticker em /dividendos/{TICKER}.',
      pages: dividendosComAgenda,
      incompleta: !agendaFontes?.recentes.ok || !agendaFontes?.futuros.ok
        || !agendaFontes.recentes.itens.length || !agendaFontes.futuros.itens.length
        || !dividendos.length || !universo.size,
    })
  }

  const universoPorTicker = new Map(universoCru.map((e) => [e.ticker, e]))
  const impostoRenda = pathsImpostoRenda(universoPorTicker).map((path) => {
    const papel = path.split('/').pop()!
    return {
      path,
      title: tituloImpostoRenda(papel),
      description: `Como declarar ${papel} no IR: ficha, rendimentos e ganho de capital. Conteúdo educativo, não é consultoria tributária.`,
      lastmod: priceDates.get(papel),
    }
  })
  if (impostoRenda.length > 0) {
    sections.push({
      id: 'imposto-de-renda',
      title: 'Como declarar no Imposto de Renda',
      description: 'Como declarar no IR as ações e os fundos imobiliários mais negociados e mais procurados, com o CNPJ de cada um. Conteúdo educativo, não é consultoria tributária.',
      pages: [{ path: IR_PATH, title: IR_TITLE, description: IR_DESCRIPTION, lastmod: IR_DADO_EM }, ...impostoRenda],
    })
  }

  if (quantoRende.length > 0) {
    sections.push({
      id: 'quanto-rende',
      title: 'Quanto rende',
      description: 'Proventos de 12 meses aplicados a um valor em /quanto-rende/{TICKER}, a taxa de hoje de cada título em /quanto-rende/tesouro/{slug}, e a simulação por valor em reais.',
      pages: quantoRende,
      incompleta: !quantoRendePacote.completo || !quantoRendeTickers.length
        || !quantoRendeTesouro.length || !universo.size,
    })
  }

  if (cripto.length > 0) {
    sections.push({
      id: 'cripto',
      title: 'Criptomoedas',
      description: 'As 20 maiores criptomoedas com página própria em /asset/{SYMBOL}, preço em reais e dados de mercado.',
      pages: cripto,
    })
  }

  // Allowlist de cliques mais os lotes de liquidez já abertos, menos o
  // ticker cuja rota não responde 200. O resto de
  // /calculadora/preco-teto/{TICKER} segue no ar e noindex, e o filtro
  // semPrecoTetoPorTicker tira URL fora desse conjunto da semente antiga.
  // Os cinco métodos entram por precoTetoMetodoPages(), na seção calculadoras.
  const precoTeto = paginasPrecoTetoIndexaveis()
  if (precoTeto.length > 0) {
    sections.push({
      id: 'preco-teto',
      title: 'Preço teto por ativo',
      description: 'Preço-teto calculado pelo método Bazin para os tickers com clique medido. Estimativa educacional, não é recomendação.',
      pages: precoTeto,
    })
  }

  if (ativos.length > 0) {
    sections.push({
      id: 'ativos',
      title: 'Ativos individuais',
      description: 'Cada ticker tem página própria em /asset/{TICKER} com cotação, fundamentos, dividendos e análise.',
      pages: ativos,
    })
  }

  return sections
}
