/**
 * Classificação de símbolo por FORMATO — o único lugar do front com essas
 * regexes (antes duplicadas página × composable, "manter em sincronia").
 *
 * Três formas:
 *  - 'b3'   → PETR4, MXRF11, AAPL34 (letra inicial + 5-6 chars com dígito
 *             no fim). Classe resolvida: ativo B3.
 *  - 'flex' → AAPL, BTC, BRK-B (1-6 letras, hífen de classe opcional).
 *             O formato NÃO decide a classe: AAPL é ação americana, BTC é
 *             cripto e AMP é os dois (Ameriprise E token). Quem decide é o
 *             DADO — o useAcao sonda /tickers/{t} (universo US semeado no
 *             plano US0) e cai pra cripto no 404. Precedência tickers >
 *             cripto é deliberada: plataforma de investimentos, a ação ganha.
 *  - 'invalid' → resto (404 antes de qualquer fetch).
 */
export const B3_TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/
export const FLEX_SYMBOL_RE = /^[A-Z]{1,6}(-[A-Z])?$/

export type SymbolShape = 'b3' | 'flex' | 'invalid'

export function symbolShape(symbol: string): SymbolShape {
  const s = symbol.toUpperCase()
  if (B3_TICKER_RE.test(s)) return 'b3'
  if (FLEX_SYMBOL_RE.test(s)) return 'flex'
  return 'invalid'
}

/**
 * As criptos que o chat cita pelo símbolo e que ganham ícone nas peças da
 * conversa. Lista fechada e em caixa alta de propósito: "SOL" ou "ADA" em
 * minúscula no meio de um rótulo é palavra, não ativo.
 */
export const CRIPTOS_CONHECIDAS: readonly string[] = ['BTC', 'ETH', 'SOL', 'USDT', 'BNB', 'XRP', 'ADA', 'DOGE']

/**
 * O ativo que um rótulo de peça da conversa cita, ou null (06/12/2026). Serve
 * para decidir quem ganha ícone no ranking, no calendário, no mapa de calor,
 * no comparativo e afins. Conservadora de propósito: ícone em "CDBs e
 * caixinhas", "Renda fixa" ou "Total" seria mentira visual. Parece ativo:
 *  - a primeira palavra com forma de ticker da B3 (symbolShape 'b3'), escrita
 *    em caixa alta como veio ("BOVA11 (0,10% a.a.)" cita BOVA11; "Petr4" não);
 *  - a primeira palavra numa das criptos conhecidas, em caixa alta;
 *  - o rótulo que começa com "Tesouro" (o rótulo inteiro é o "ticker": o
 *    NuAssetLogo não acha ícone e desenha o tile de letra).
 */
export function pareceTicker(rotulo: string): string | null {
  const r = rotulo.trim()
  if (/^Tesouro\b/.test(r)) return r
  const primeira = r.split(/[\s,;:()·]+/)[0] ?? ''
  if (primeira && primeira === primeira.toUpperCase() && symbolShape(primeira) === 'b3') return primeira
  if (CRIPTOS_CONHECIDAS.includes(primeira)) return primeira
  return null
}

/**
 * O primeiro ticker citado num texto corrido (o título da linha do tempo, a
 * manchete da notícia), ou null. Mais estrito que pareceTicker: só a forma da
 * B3 em caixa alta, palavra inteira; cripto no meio de frase fica de fora
 * (um "SOL" de manchete não é a Solana).
 */
export function tickerNoTexto(texto: string): string | null {
  for (const palavra of texto.split(/[^A-Za-z0-9]+/)) {
    if (palavra && palavra === palavra.toUpperCase() && symbolShape(palavra) === 'b3') return palavra
  }
  return null
}
