/**
 * A cor do cartão de ativo (06/12/2026): a cor crua da marca do ativo, que o
 * chat-service manda em `cartao.cor` (a dominante do ícone, "#rrggbb"), vira
 * o fundo do cartão e a tinta que se lê sobre ele.
 *
 * É o porte, conta por conta, de `coresDoCartao` do chat-service
 * (src/render/cor.ts), que desenha o PNG do WhatsApp. As duas pontas têm de
 * dar a MESMA cor para o mesmo ativo: quem vê o cartão no WhatsApp e depois no
 * site reconhece o ativo pela cor. Se a regra mudar lá, muda aqui junto (o
 * teste tests/cor-do-ativo.test.ts fixa os casos).
 *
 * Por que OKLCH e não HSL: no HSL, "escurecer 10%" deixa o amarelo marrom e o
 * azul quase igual; no OKLCH a luminosidade é perceptual, então a mesma regra
 * dá o mesmo peso visual a um laranja e a um azul.
 *
 * Sem Vue e sem import de runtime, para o `node --test` ler direto.
 */

export interface Rgb { r: number; g: number; b: number }

export type ModoDaCor = 'claro' | 'escuro' | 'neutro'

export interface CoresDoAtivo {
  /** 'claro': fundo claro e tinta escura (amarelo, ciano claro); 'escuro': o contrário; 'neutro': o carvão da marca */
  modo: ModoDaCor
  /** o fundo, em cima à esquerda */
  fundo: string
  /** o fundo, embaixo à direita (o degradê sutil para um tom mais fundo da mesma cor) */
  fundoFim: string
  /** a tinta do texto principal: passa AA (4,5:1) contra as duas pontas do degradê */
  tinta: string
  /** a tinta do texto de apoio (nome, "quando"): a principal misturada ao fundo, ainda com AA */
  tintaSuave: string
}

/**
 * Os neutros do cartão, em hex porque entram na conta de contraste (não dá
 * para medir contraste de um var()). São o ESPELHO dos tokens e o teste
 * confere contra app/assets/css/tokens.css:
 *   fundo #1B2434 = --nu-navy-2, fundoFim #111827 = --nu-navy,
 *   tinta #F6F2E9 = --nu-cream-text, tintaEscura #111827 = --nu-ink,
 *   tintaClara #FFFFFF = --nu-white.
 * O componente não usa estes hex: no modo neutro ele pinta com os tokens.
 */
export const NEUTRO_DO_CARTAO = {
  fundo: '#1B2434',
  fundoFim: '#111827',
  tinta: '#F6F2E9',
  tintaEscura: '#111827',
  tintaClara: '#FFFFFF',
} as const

export function hexParaRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = Number.parseInt(m[1] ?? '0', 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export function rgbParaHex({ r, g, b }: Rgb): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

/** Mistura `a` sobre `b` com o peso `p` de `a` (pôr `a` com opacidade `p` sobre o fundo `b`). */
export function misturar(a: string, b: string, p: number): string {
  const x = hexParaRgb(a)
  const y = hexParaRgb(b)
  if (!x || !y) return a
  return rgbParaHex({ r: x.r * p + y.r * (1 - p), g: x.g * p + y.g * (1 - p), b: x.b * p + y.b * (1 - p) })
}

/* contraste (WCAG 2) */

const linear = (c: number) => {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

export function luminancia(hex: string): number {
  const c = hexParaRgb(hex)
  if (!c) return 0
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b)
}

/** A razão de contraste WCAG entre o texto e o fundo: de 1 a 21. AA de texto comum pede 4,5. */
export function contraste(corDoTexto: string, corDoFundo: string): number {
  const a = luminancia(corDoTexto)
  const b = luminancia(corDoFundo)
  const [claro, escuro] = a > b ? [a, b] : [b, a]
  return (claro + 0.05) / (escuro + 0.05)
}

/* OKLCH */

export interface Oklch { l: number; c: number; h: number }

export function hexParaOklch(hex: string): Oklch {
  const c = hexParaRgb(hex) ?? { r: 0, g: 0, b: 0 }
  const r = linear(c.r)
  const g = linear(c.g)
  const b = linear(c.b)
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  const h = (Math.atan2(B, A) * 180) / Math.PI
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h }
}

/** OKLCH para sRGB linear, sem cortar (pode sair do intervalo 0..1). */
function oklchParaLinear({ l, c, h }: Oklch): [number, number, number] {
  const A = c * Math.cos((h * Math.PI) / 180)
  const B = c * Math.sin((h * Math.PI) / 180)
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

const gama = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255

/**
 * OKLCH para hex. Fora do gamut do sRGB, reduz o croma (não a luminosidade)
 * até caber: a cor perde um pouco de vivacidade, nunca muda de claridade.
 */
export function oklchParaHex(cor: Oklch): string {
  const dentro = (x: Oklch) => oklchParaLinear(x).every((v) => v >= -0.0005 && v <= 1.0005)
  let alvo = cor
  if (!dentro(alvo)) {
    let lo = 0
    let hi = cor.c
    for (let i = 0; i < 22; i++) {
      const meio = (lo + hi) / 2
      if (dentro({ ...cor, c: meio })) lo = meio
      else hi = meio
    }
    alvo = { ...cor, c: lo }
  }
  const [r, g, b] = oklchParaLinear(alvo)
  return rgbParaHex({ r: gama(Math.max(0, Math.min(1, r))), g: gama(Math.max(0, Math.min(1, g))), b: gama(Math.max(0, Math.min(1, b))) })
}

/* a cor do cartão */

/** Croma abaixo disto (OKLCH) é cinza: o cartão cai no neutro. */
const CROMA_DO_NEUTRO = 0.035
/** O teto de croma do fundo: a cor da marca crua (o laranja da Copel, o rosa da Fleury) cansa num cartão inteiro. */
const CROMA_MAXIMO = 0.16

/** A tinta de apoio: a principal a 80% sobre o fundo, subindo até passar AA contra as duas pontas. */
function tintaDeApoio(tinta: string, fundos: string[]): string {
  for (let p = 0.8; p < 1; p += 0.02) {
    const t = misturar(tinta, fundos[0]!, p)
    if (fundos.every((f) => contraste(t, f) >= 4.5)) return t
  }
  return tinta
}

/**
 * A cor crua da marca do ativo vira o fundo do cartão. A regra (a mesma do PNG):
 *
 *  1. sem cor, cor que não é "#rrggbb" ou cor quase cinza (croma OKLCH < 0,035):
 *     o neutro da marca (o carvão), com a tinta clara;
 *  2. o croma é limitado a 0,16;
 *  3. cor clara (luminosidade ≥ 0,80) ou quente (laranja a amarelo, matiz
 *     entre 40° e 115°, com luminosidade ≥ 0,65: escurecida, fica marrom)
 *     vira fundo CLARO, luminosidade entre 0,74 e 0,90 (croma até 0,14), com a
 *     tinta escura;
 *  4. o resto vira fundo ESCURO, luminosidade entre 0,34 e 0,52, com a tinta branca;
 *  5. o degradê vai da cor tratada a um tom 0,07 mais fundo (no claro, 0,05),
 *     com um pouco mais de croma;
 *  6. o contraste manda: se a tinta não passa 4,5:1 contra QUALQUER ponta do
 *     degradê, a luminosidade anda (escurece no escuro, clareia no claro) até
 *     passar. Nenhum cartão sai sem AA.
 */
export function coresDoAtivo(cor: string | undefined | null, neutro = NEUTRO_DO_CARTAO): CoresDoAtivo {
  const doNeutro = (): CoresDoAtivo => ({
    modo: 'neutro',
    fundo: neutro.fundo,
    fundoFim: neutro.fundoFim,
    tinta: neutro.tinta,
    tintaSuave: tintaDeApoio(neutro.tinta, [neutro.fundo, neutro.fundoFim]),
  })
  if (!cor || !hexParaRgb(cor)) return doNeutro()
  const o = hexParaOklch(cor)
  if (o.c < CROMA_DO_NEUTRO) return doNeutro()
  const c = Math.min(o.c, CROMA_MAXIMO)
  // laranja e amarelo escurecidos ficam marrons: com luz bastante, viram fundo claro de tinta escura
  const quente = o.h >= 40 && o.h <= 115 && o.l >= 0.65
  const claro = o.l >= 0.8 || quente
  if (claro) {
    let l = Math.max(0.74, Math.min(0.9, o.l))
    // no claro o croma pesa mais (o amarelo do BB cheio grita): teto menor
    const cc = Math.min(c, 0.14)
    for (let i = 0; i < 40; i++) {
      const fundo = oklchParaHex({ l, c: cc, h: o.h })
      const fundoFim = oklchParaHex({ l: l - 0.05, c: cc + 0.01, h: o.h })
      const tinta = neutro.tintaEscura
      if ((contraste(tinta, fundo) >= 4.5 && contraste(tinta, fundoFim) >= 4.5) || l >= 0.99) {
        return { modo: 'claro', fundo, fundoFim, tinta, tintaSuave: tintaDeApoio(tinta, [fundo, fundoFim]) }
      }
      l += 0.01
    }
  }
  let l = Math.max(0.34, Math.min(0.52, o.l))
  for (let i = 0; i < 40; i++) {
    const fundo = oklchParaHex({ l, c, h: o.h })
    const fundoFim = oklchParaHex({ l: Math.max(0.2, l - 0.07), c: Math.min(c + 0.01, CROMA_MAXIMO + 0.01), h: o.h })
    const tinta = neutro.tintaClara
    if ((contraste(tinta, fundo) >= 4.5 && contraste(tinta, fundoFim) >= 4.5) || l <= 0.2) {
      return { modo: 'escuro', fundo, fundoFim, tinta, tintaSuave: tintaDeApoio(tinta, [fundo, fundoFim]) }
    }
    l -= 0.01
  }
  return doNeutro()
}
