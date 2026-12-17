/**
 * Tickers de /calculadora/preco-teto/{TICKER} que voltam ao índice.
 *
 * A base é a allowlist do Search Console, 15 de agosto a 14 de novembro de
 * 2026, quem teve pelo menos 2 cliques. Em cima dela entram os lotes de
 * liquidez já abertos (server/data/preco-teto-lotes.ts). Robots, sitemap e
 * os links internos usam este mesmo conjunto. HGLG11, PETR3 e KNRI11 não
 * estão na ordem dos lotes.
 *
 * O casamento ignora maiúsculas. A URL canônica continua em maiúsculas:
 * https://aportou.com.br/calculadora/preco-teto/{TICKER}
 */
import { PRECO_TETO_FICHA, tickersDosLotesAbertos } from '../../../server/data/preco-teto-lotes.ts'

export const PRECO_TETO_COM_CLIQUE = [
  'BBAS3', 'BBSE3', 'VALE3', 'PETR4', 'BBDC4', 'SAPR4', 'ITSA4', 'CPFE3',
  'ITUB4', 'TAEE11', 'CMIG4', 'BBDC3', 'BPAC11', 'AXIA3', 'POMO4', 'WEGE3',
  'ALOS3', 'BRBI11', 'CXSE3', 'TAEE4', 'TAEE3', 'JHSF3', 'PSSA3', 'EGIE3',
  'EQTL3', 'SAPR11', 'CPLE3', 'BRAP4', 'B3SA3', 'ITSA3', 'ABEV3', 'ABCB4',
  'GRND3', 'CURY3', 'TASA4', 'EMBJ3', 'PRSN11',
] as const

function juntarIndexaveis(): string[] {
  const vistos = new Set<string>()
  const saida: string[] = []
  for (const ticker of [...PRECO_TETO_COM_CLIQUE, ...tickersDosLotesAbertos()]) {
    if (vistos.has(ticker)) continue
    vistos.add(ticker)
    saida.push(ticker)
  }
  return saida
}

/** Allowlist de cliques mais os lotes abertos. A ordem não é a do sitemap. */
export const PRECO_TETO_INDEXAVEIS: readonly string[] = juntarIndexaveis()

const INDEXAVEIS = new Set<string>(PRECO_TETO_INDEXAVEIS)

export function tickersPrecoTetoIndexaveis(): readonly string[] {
  return PRECO_TETO_INDEXAVEIS
}

/** True quando o ticker (em qualquer caixa) está no conjunto indexável. */
export function precoTetoIndexavel(ticker: string): boolean {
  return INDEXAVEIS.has(String(ticker ?? '').trim().toUpperCase())
}

/**
 * Robots da página por ticker. Fora do conjunto, o mesmo `noindex, follow`
 * de 15/11/2026 (meta robots; estas URLs não têm X-Robots-Tag próprio). No
 * conjunto, undefined: sem meta robots e sem header de noindex.
 */
export function robotsDePrecoTeto(ticker: string): 'noindex, follow' | undefined {
  return precoTetoIndexavel(ticker) ? undefined : 'noindex, follow'
}

// Mantém a ordem dos lotes. A ausência de uma página não abre uma vaga
// para o lote seguinte nem transforma falhas temporárias em noindex.
export const PRECO_TETO_FORA_DO_SITEMAP = [
  'APXM11', 'FZDB11', 'JOPA3', 'JPPA11', 'LPLP11', 'PRSN11', 'RBRR11',
  'RPRI11', 'RZZI11', 'SCAR3', 'VCJR11', 'VGII11', 'VVEO3',
] as const
const semPagina = new Set<string>(PRECO_TETO_FORA_DO_SITEMAP)

/** Mesma seleção para o XML e para os links editoriais gerados sem consulta à API. */
export function precoTetoPublicavel(ticker: string): boolean {
  const codigo = String(ticker ?? '').trim().toUpperCase()
  return INDEXAVEIS.has(codigo) && !semPagina.has(codigo)
}

// Data da revisão que alterou os links e o conteúdo do modelo por ativo.
// A data da cotação continua visível separadamente na calculadora.
const REVISAO_POR_ATIVO = '2026-12-17'
export function modificacaoPrecoTeto(data?: string | null): string {
  return data && data > REVISAO_POR_ATIVO ? data : REVISAO_POR_ATIVO
}

function setorNormal(valor: string | null | undefined): string {
  const s = String(valor ?? '').trim().toLowerCase()
  if (!s || s === 'n/a') return ''
  return s
}

/**
 * Mantém duas referências líquidas e os vizinhos em volume. Cada posição i
 * também liga a 2i+1 e 2i+2 do setor para alcançar a cauda em poucos saltos.
 */
export function relacionadosPrecoTeto(
  ticker: string,
  setorVivo?: string | null,
): { ticker: string; href: string }[] {
  const eu = String(ticker ?? '').trim().toUpperCase()
  const setor = setorNormal(setorVivo) || setorNormal(PRECO_TETO_FICHA[eu]?.setor)
  if (!setor) return []
  const ordenados = Object.entries(PRECO_TETO_FICHA)
    .filter(([codigo, ficha]) => precoTetoPublicavel(codigo) && setorNormal(ficha.setor) === setor)
    .sort((a, b) => b[1].volume - a[1].volume || a[0].localeCompare(b[0]))
    .map(([codigo]) => codigo)
  const posicao = ordenados.indexOf(eu)
  const outros = ordenados.filter(codigo => codigo !== eu)
  const vizinhos = posicao < 0 ? [] : outros.slice(Math.max(0, posicao - 1), posicao + 1)
  const pares = posicao < 0 ? [] : ordenados.slice(2 * posicao + 1, 2 * posicao + 3)
  return [...new Set([...outros.slice(0, 2), ...vizinhos, ...pares, ...outros])]
    .slice(0, 6)
    .map(codigo => ({ ticker: codigo, href: `/calculadora/preco-teto/${codigo}` }))
}
