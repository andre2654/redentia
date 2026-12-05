/**
 * A forma da resposta da IA no painel (05/12/2026): o texto em bolhas curtas,
 * as peças no lugar em que chegaram e as contas dos desenhos das peças.
 *
 * Bolhas: a voz nova separa as bolhas por linha em branco (a mesma regra do
 * WhatsApp, chat-service src/conversa/whatsapp/plano.ts). No site:
 *  - um bloco que começa como lista, tabela ou título (ou que segue uma frase
 *    terminada em ":") continua a bolha de antes, porque é a mesma ideia;
 *  - no máximo MAX_BOLHAS por resposta; o que passar se junta à última;
 *  - durante o stream o corte é estável: uma bolha só nasce quando chega texto
 *    depois da linha em branco (a linha em branco sozinha não cria balão vazio),
 *    e a decisão de juntar depende só do começo do bloco novo e do fim do
 *    anterior, que já chegaram inteiros.
 * Sem Vue e sem import de runtime, para o `node --test`.
 */
import type { PecaNaResposta } from '../types/chat-pecas'

export const MAX_BOLHAS = 3

/** Linha em branco (uma ou mais, com espaço no meio ou não) separa as bolhas. */
const SEPARADOR = /\r?\n[ \t]*(?:\r?\n[ \t]*)+/
/** bloco que é continuação de estrutura: lista, tabela, título */
const CONTINUA = /^(?:[-*•](?:\s|$)|\d+[.)](?:\s|$)|\||#)/

/** Os blocos do texto, já juntando o que é continuação. */
function blocos(texto: string): string[] {
  const out: string[] = []
  for (const cru of texto.split(SEPARADOR)) {
    const b = cru.trim()
    if (!b) continue
    const antes = out[out.length - 1]
    if (antes !== undefined && (CONTINUA.test(b) || /:$/.test(antes))) out[out.length - 1] = `${antes}\n\n${b}`
    else out.push(b)
  }
  return out
}

/** O texto da resposta cortado em bolhas (só o texto: sem peças no meio). */
export function bolhasDaResposta(texto: string, max = MAX_BOLHAS): string[] {
  return limitarBolhas(blocos(texto).map((t) => ({ k: 'bolha' as const, texto: t })), max).map((b) => (b as { texto: string }).texto)
}

export type ItemDaResposta =
  | { k: 'bolha'; texto: string; /** índice da bolha na resposta (chave estável da agenda de palavras) */ n: number }
  | { k: 'peca'; peca: PecaNaResposta }

type Bruto = { k: 'bolha'; texto: string } | { k: 'peca'; peca: PecaNaResposta }

function limitarBolhas(itens: Bruto[], max: number): Bruto[] {
  const idx = itens.flatMap((c, i) => (c.k === 'bolha' ? [i] : []))
  if (idx.length <= max) return itens
  const alvo = itens[idx[max - 1]!] as { k: 'bolha'; texto: string }
  const sobra = new Set(idx.slice(max))
  alvo.texto = [alvo.texto, ...idx.slice(max).map((i) => (itens[i] as { texto: string }).texto)].join('\n\n')
  return itens.filter((_, i) => !sobra.has(i))
}

/**
 * A resposta inteira na ordem do fio: texto e peças intercalados pelo ponto
 * em que cada peça chegou (`apos`). Peça sem `apos` (a do histórico) vai no fim.
 * `emBolhas` falso: o texto todo num balão só (o histórico antigo, idêntico).
 */
export function itensDaResposta(texto: string, pecas: PecaNaResposta[] = [], emBolhas = true, max = MAX_BOLHAS): ItemDaResposta[] {
  const brutos: Bruto[] = []
  const comTexto = (t: string) => {
    if (emBolhas) for (const b of blocos(t)) brutos.push({ k: 'bolha', texto: b })
    else if (t.trim()) brutos.push({ k: 'bolha', texto: t })
  }
  const ordenadas = pecas
    .map((p, i) => ({ p, i, apos: typeof p.apos === 'number' ? Math.max(0, p.apos) : Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.apos - b.apos || a.i - b.i)
  let corte = 0
  for (const { p, apos } of ordenadas) {
    if (Number.isFinite(apos) && apos > corte) {
      comTexto(texto.slice(corte, apos))
      corte = apos
    }
    if (!Number.isFinite(apos) && corte < texto.length) {
      comTexto(texto.slice(corte))
      corte = texto.length
    }
    brutos.push({ k: 'peca', peca: p })
  }
  if (corte < texto.length) comTexto(texto.slice(corte))
  let n = 0
  return (emBolhas ? limitarBolhas(brutos, max) : brutos).map((b) => (b.k === 'bolha' ? { ...b, n: n++ } : b))
}

/* ——— as contas dos desenhos ——— */

/** A fração de 0 a 1, presa nas pontas. */
export function fracao(v: number, de: number, ate: number): number {
  if (!Number.isFinite(v) || ate === de) return 0.5
  return Math.min(1, Math.max(0, (v - de) / (ate - de)))
}

/**
 * A série do gráfico de linha numa caixa de `largura` × `altura`, com folga
 * de `folga` em cima e embaixo. Devolve os pontos e o caminho SVG.
 */
export function caminhoDaSerie(ys: number[], largura: number, altura: number, folga = 0.1): { pontos: Array<{ x: number; y: number }>; d: string; min: number; max: number } {
  const finitos = ys.filter(Number.isFinite)
  if (finitos.length < 2) return { pontos: [], d: '', min: 0, max: 0 }
  const min = Math.min(...finitos)
  const max = Math.max(...finitos)
  const faixa = max - min || Math.abs(max) || 1
  const lo = min - faixa * folga
  const hi = max + faixa * folga
  const ult = ys.length - 1
  const pontos = ys.map((v, k) => ({
    x: +((k / ult) * largura).toFixed(2),
    y: +((1 - fracao(Number.isFinite(v) ? v : min, lo, hi)) * altura).toFixed(2),
  }))
  return { pontos, d: pontos.map((p, k) => `${k ? 'L' : 'M'}${p.x},${p.y}`).join(''), min, max }
}

/** A força da cor no mapa de calor: 0 a 1, raiz de |pct| sobre o maior |pct| (o pequeno ainda aparece). */
export function forcaDoCalor(pct: number, maiorAbs: number): number {
  if (!Number.isFinite(pct) || !(maiorAbs > 0)) return 0
  return Math.min(1, Math.sqrt(Math.abs(pct) / maiorAbs))
}

/**
 * As três marcas da faixa de cenário numa régua de 0 a 1, com 8% de folga em
 * cada ponta, e o lado do central (o que se compara com hoje fica com quem chama).
 */
export function posicoesDaFaixa(pessimista: number, central: number, otimista: number): { pessimista: number; central: number; otimista: number } {
  const lo = Math.min(pessimista, central, otimista)
  const hi = Math.max(pessimista, central, otimista)
  const folga = (hi - lo) * 0.08 || 1
  const em = (v: number) => +fracao(v, lo - folga, hi + folga).toFixed(4)
  return { pessimista: em(pessimista), central: em(central), otimista: em(otimista) }
}

/** O progresso da meta em fração (0 a 1) e em % inteiro para ler. */
export function progressoDaMeta(atual: number, alvo: number): { fracao: number; pct: number; falta: number } {
  if (!(alvo > 0) || !Number.isFinite(atual)) return { fracao: 0, pct: 0, falta: Math.max(0, alvo || 0) }
  const f = Math.min(1, Math.max(0, atual / alvo))
  return { fracao: f, pct: Math.floor(f * 100), falta: Math.max(0, alvo - atual) }
}

/** O comprimento da barra do ranking (0 a 1) pelo maior |valor|, com um mínimo para o menor ainda aparecer. */
export function barraDoRanking(v: number, maiorAbs: number, minimo = 0.06): number {
  if (!(maiorAbs > 0) || !Number.isFinite(v)) return minimo
  return Math.max(minimo, Math.min(1, Math.abs(v) / maiorAbs))
}
