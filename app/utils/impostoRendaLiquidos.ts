/**
 * Os tickers de /imposto-de-renda/{TICKER}: os 50 mais líquidos e, desde
 * 14/12/2026, os 212 mais procurados fora deles (lista logo abaixo).
 *
 * OS 50 MAIS LÍQUIDOS
 *
 * Ordem: volume financeiro do pregão em PRECO_TETO_FICHA, do maior para o
 * menor. Empate de volume: ticker A–Z.
 * RZZI11 está no topo da ficha, mas GET /tickers/RZZI11 responde 404
 * (24/11/2026). A página seria um 404 no sitemap. Entra o seguinte, XPML11.
 * tests/imposto-renda-ticker.test.ts quebra se a ficha mudar a régua.
 */
export const TICKERS_IMPOSTO_RENDA = [
  'VALE3', 'EMBJ3', 'PETR4', 'ITUB4', 'TRXB11', 'PRIO3', 'TJKB11', 'SUZB3',
  'WEGE3', 'BPAC11', 'PETR3', 'AURA33', 'AXIA3', 'BBAS3', 'HBCR11', 'VIVT3',
  'B3SA3', 'SBSP3', 'BBDC4', 'RDOR3', 'EQTL3', 'CSMG3', 'VBBR3', 'RENT3',
  'TIMS3', 'CPOF11', 'SEED11', 'SANB11', 'BBSE3', 'UGPA3', 'MGLU3', 'ABEV3',
  'ITSA4', 'IRBR3', 'GGBR4', 'ENGI11', 'SMFT3', 'CPFE3', 'ENEV3', 'TAEE11',
  'CYRE3', 'KNCR11', 'ITUB3', 'RBRL11', 'RAIL3', 'TRXF11', 'BRAP4', 'CPLE3',
  'TOTS3', 'XPML11',
] as const

/**
 * A segunda leva (14/12/2026): os tickers mais procurados fora dos 50, para a
 * temporada da declaração (março a maio).
 *
 * COMO A LISTA FOI MONTADA
 *   1. Search Console, 14/08 a 11/12/2026, redentia.com.br e aportou.com.br
 *      somados: exibições das páginas do ticker (/asset, /dividendos,
 *      /quanto-rende e /calculadora/preco-teto). Ordem: da mais exibida para a
 *      menos; a última da lista teve 46 exibições.
 *   2. Só ação e fundo imobiliário vivos no /tickers-full (preço de dezembro,
 *      sem alias_of). ETF ficou de fora: o imposto muda com o tipo do fundo.
 *   3. Só quem tem CNPJ no cadastro (GET /fundamentals/{t}/overview, conferido
 *      ticker a ticker em 14/12/2026). É o que a busca da página pede: sem o
 *      CNPJ, a página não entra. Dos 250 primeiros, 26 caíram aqui (Fiagro e
 *      FI-Infra, que a API lista junto com os fundos imobiliários).
 *
 * COMO ATUALIZAR: refaça os três passos; não acrescente ticker à mão sem
 * conferir o CNPJ e a classe.
 */
export const TICKERS_IMPOSTO_RENDA_PROCURADOS = [
  'SAPR4', 'CMIG4', 'POMO4', 'UNIP6', 'POMO3', 'WIZC3', 'GRND3', 'MXRF11',
  'GARE11', 'RIAA3', 'VULC3', 'TAEE4', 'CXSE3', 'SYNE3', 'VGIR11', 'SOJA3',
  'MELK3', 'AXIA7', 'LOGG3', 'HGLG11', 'KLBN4', 'BRSR6', 'VAMO3', 'ALOS3',
  'BBDC3', 'LAVV3', 'CACR11', 'ISAE4', 'WDCN3', 'GGRC11', 'SLCE3', 'SAUD3',
  'ARTE11', 'HAPV3', 'BAZA3', 'BTLG11', 'VIVA3', 'FESA4', 'EGIE3', 'DIRR3',
  'RZAT11', 'MDNE3', 'CEAB3', 'TELB4', 'KNRI11', 'USIM3', 'ALLD3', 'PLPL3',
  'AUAU3', 'CVCB3', 'ITSA3', 'AURE3', 'PSSA3', 'NATU3', 'AZZA3', 'PCIP11',
  'TAEE3', 'UNIP3', 'CEBR5', 'POSI3', 'KLBN11', 'BMGB4', 'CSNA3', 'UNIP5',
  'BEEF3', 'RBRY11', 'CSUD3', 'CMIG3', 'BRBI11', 'CEBR3', 'RBRX11', 'MANA11',
  'MBRF3', 'SCAR3', 'FLRY3', 'SAPR11', 'LREN3', 'EVEN3', 'CEBR6', 'PINE14',
  'EURO11', 'BTHF11', 'BEES3', 'LEVE3', 'ARML3', 'DEVA11', 'PQDP11', 'VVEO3',
  'SAPR3', 'FESA3', 'CEEB3', 'TGAR11', 'PINE4', 'ARRI11', 'KIVO11', 'EKTR4',
  'ONCO3', 'KNHF11', 'AFHI11', 'MCLO11', 'RADL3', 'SPTW11', 'BRKM5', 'VGHF11',
  'ALZR11', 'VSLH11', 'CMIN3', 'CPTS11', 'TRIS3', 'JHSF3', 'INTB3', 'KLBN3',
  'SNME11', 'CGRA4', 'EZTC3', 'VLID3', 'OBTC3', 'KNIP11', 'VRTA11', 'CLSC4',
  'FIQE3', 'CAML3', 'RNEW4', 'SNSY5', 'TTEN3', 'ALUP11', 'CGAS5', 'ABCB4',
  'MOVI3', 'RECV3', 'SMTO3', 'BGIP4', 'PGMN3', 'HABT11', 'BEES4', 'PMLL11',
  'FIIB11', 'WHGR11', 'SANB4', 'CSAN3', 'EQPA3', 'RBVA11', 'ALUP4', 'TPIS3',
  'ETER3', 'BRSR3', 'ROMI3', 'TASA4', 'ASAI3', 'CGRA3', 'HGBS11', 'XLPR11',
  'WHRL3', 'CURY3', 'KNSC11', 'LVBI11', 'KORE11', 'MCCI11', 'VISC11', 'BRAP3',
  'VRTM11', 'JALL3', 'KEPL3', 'BAUH4', 'DTCY3', 'SAPI11', 'HBRE3', 'VSHO11',
  'MOTV3', 'TRPL11', 'PORD11', 'HFOF11', 'BCRI11', 'MTRE3', 'HGRE11', 'RENT4',
  'RNGO11', 'USIM5', 'WLMM4', 'CASH3', 'MILS3', 'BNBR3', 'SPXS11', 'WLMM3',
  'SNEL11', 'VGRI11', 'GTWR11', 'MDIA3', 'SHUL4', 'CLSC3', 'FATN11', 'CPSH11',
  'GEPA4', 'GMAT3', 'TEND3', 'VILG11', 'VIUR11', 'MULT3', 'HYPE3', 'ONDA11',
  'ECOR3', 'IGTI4', 'MYPK3', 'URPR11', 'BTCI11', 'IGTI11', 'KNUQ11', 'RANI3',
  'GOAU4', 'PPLA11', 'BRCR11', 'COGN3',
] as const

const CONJUNTO = new Set<string>([...TICKERS_IMPOSTO_RENDA, ...TICKERS_IMPOSTO_RENDA_PROCURADOS])

export function tickerNaListaImpostoRenda(ticker: string): boolean {
  return CONJUNTO.has(ticker.trim().toUpperCase())
}

/** URLs do sitemap. Universo vazio não apaga a lista. Alias e ticker ausente saem. */
export function pathsImpostoRenda(
  universo?: ReadonlyMap<string, { aliasOf?: string | null }>,
): string[] {
  return [...CONJUNTO].filter((ticker) => {
    if (!universo || universo.size === 0) return true
    const entrada = universo.get(ticker)
    return !!entrada && !entrada.aliasOf
  }).map((ticker) => `/imposto-de-renda/${ticker}`)
}
