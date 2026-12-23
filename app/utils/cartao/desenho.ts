/**
 * O cartão do link: a imagem que o WhatsApp, o LinkedIn e o X mostram quando alguém manda uma
 * página da Aportou, e a imagem em pé que a pessoa guarda ou posta.
 *
 * Função pura: recebe o cartão pronto (textos e números já formatados) e devolve o SVG. Quem monta
 * o texto é o servidor, a partir de números conferidos (utils/cartao/contas.ts). O endereço da
 * imagem nunca carrega frase: se carregasse, qualquer um faria a Aportou "dizer" o que quisesse.
 *
 * O corpo do número sai da largura real das letras (larguras.ts): "R$ 1,03 milhão" e "R$ 980"
 * ocupam a mesma coluna sem encostar no painel.
 */
import { LARGURAS, type PesoDoCartao } from './larguras.ts'

/**
 * A curva de um saldo (com o que saiu do bolso por baixo), a linha de um preço, barras de um ano,
 * uma comparação (as barras têm a mesma régua) ou uma lista (valores que não se comparam entre si,
 * como o dividendo por ação de empresas diferentes: por isso não tem barra).
 */
export type DesenhoDoCartao =
  | { tipo: 'curva'; valores: number[]; base?: number[] }
  | { tipo: 'linha'; valores: number[] }
  | { tipo: 'barras'; valores: number[]; rotulos?: string[]; destaque?: number }
  | { tipo: 'comparar'; linhas: { nome: string; texto: string; valor: number; destaque?: boolean }[] }
  | { tipo: 'lista'; linhas: { nome: string; texto: string }[] }

export interface Cartao {
  /** a pergunta ou a premissa, miúda, acima do número */
  olho: string
  /** o número (ou a frase curtíssima) que ocupa o cartão */
  numero: string
  /** uma frase embaixo do número */
  apoio: string
  /** o cartão inteiro numa frase: título da prévia do link, texto alternativo e mensagem pronta */
  frase: string
  desenho: DesenhoDoCartao
  /** a etiqueta escura sobre o painel azul */
  etiqueta?: string
  /** a última linha: o que o número é (padrão: conta, não recomendação) */
  aviso?: string
}

export type FormatoDoCartao = 'link' | 'emPe'

export const MEDIDAS: Readonly<Record<FormatoDoCartao, { largura: number; altura: number }>> = {
  link: { largura: 1200, altura: 630 },
  emPe: { largura: 1080, altura: 1920 },
}

export const AVISO_PADRAO = 'É uma conta, não uma recomendação.'

const TINTA = '#111827'
const CINZA = '#4B5563'
const CREME = '#FAF3EC'
const AZUL = '#2563EB'
const LUZ = '#F6F2E9'

export function escapar(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Largura do texto em px. Letra fora da tabela (não deveria haver) conta como um "m". */
export function larguraDoTexto(texto: string, corpo: number, peso: PesoDoCartao, entreLetras = 0): number {
  const tabela = LARGURAS[peso]
  let em = 0
  for (const letra of texto) em += (tabela[letra] ?? tabela.m ?? 0.9) + entreLetras
  return em * corpo
}

/** O maior corpo, entre `minimo` e `maximo`, em que o texto cabe na coluna. */
export function corpoQueCabe(texto: string, coluna: number, maximo: number, minimo: number, peso: PesoDoCartao, entreLetras = 0): number {
  const naUnidade = larguraDoTexto(texto, 1, peso, entreLetras)
  if (naUnidade <= 0) return maximo
  return Math.max(minimo, Math.min(maximo, Math.floor(coluna / naUnidade)))
}

/** "R$ 10.810" e "11% ao ano" não se partem no fim da linha: o espaço vira o que não quebra. */
function semPartirNumero(texto: string): string {
  return texto.replace(/R\$ (?=\d)/g, 'R$\u00A0').replace(/(\d) (?=(?:mil|milhão|milhões|bilhão|bilhões|anos?|meses|mês|dias?)\b)/g, '$1\u00A0')
}

function preencher(palavras: string[], coluna: number, corpo: number, peso: PesoDoCartao): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra
    if (atual && larguraDoTexto(tentativa, corpo, peso) > coluna) {
      linhas.push(atual)
      atual = palavra
    } else {
      atual = tentativa
    }
  }
  if (atual) linhas.push(atual)
  return linhas
}

/**
 * Quebra em linhas pela largura real, equilibradas: a coluna encolhe até o ponto em que o texto
 * ainda cabe no mesmo número de linhas, e nenhuma palavra sobra sozinha embaixo. O que não cabe
 * no máximo de linhas termina em reticências.
 */
export function quebrarTexto(texto: string, coluna: number, corpo: number, peso: PesoDoCartao, maximoDeLinhas: number): string[] {
  const palavras = semPartirNumero(texto.trim()).split(/ +/).filter(Boolean)
  const linhas = preencher(palavras, coluna, corpo, peso)
  if (linhas.length <= maximoDeLinhas) {
    if (linhas.length < 2) return linhas
    let menor = coluna / 2
    let maior = coluna
    for (let volta = 0; volta < 12; volta++) {
      const meio = (menor + maior) / 2
      const tentativa = preencher(palavras, meio, corpo, peso)
      if (tentativa.length === linhas.length && tentativa.every(l => larguraDoTexto(l, corpo, peso) <= meio)) maior = meio
      else menor = meio
    }
    return preencher(palavras, maior, corpo, peso)
  }
  const visiveis = linhas.slice(0, maximoDeLinhas)
  let ultima = visiveis[maximoDeLinhas - 1] ?? ''
  while (ultima && larguraDoTexto(`${ultima}…`, corpo, peso) > coluna) ultima = ultima.slice(0, -1).trimEnd()
  visiveis[maximoDeLinhas - 1] = `${ultima.replace(/[,.;:]$/, '')}…`
  return visiveis
}

/** O aviso quebra entre as frases, não no meio delas; frase que não cabe na coluna quebra como texto comum. */
export function quebrarAviso(textoDele: string, coluna: number, corpo: number, peso: PesoDoCartao): string[] {
  if (larguraDoTexto(textoDele, corpo, peso) <= coluna) return [textoDele]
  const linhas: string[] = []
  for (const frase of textoDele.split(/(?<=\.) (?=\p{Lu})/u)) {
    const junta = linhas.length ? `${linhas.at(-1)} ${frase}` : frase
    if (linhas.length && larguraDoTexto(junta, corpo, peso) <= coluna) linhas[linhas.length - 1] = junta
    else linhas.push(frase)
  }
  return linhas.length <= 2 && linhas.every(l => larguraDoTexto(l, corpo, peso) <= coluna)
    ? linhas
    : quebrarTexto(textoDele, coluna, corpo, peso, 2)
}

interface Bloco { linhas: string[]; corpo: number; entrelinha: number }

/** O maior corpo em que o texto inteiro cabe em `linhas` linhas; no menor, o que sobra vira reticências. */
export function blocoQueCabe(textoDele: string, coluna: number, maximo: number, minimo: number, peso: PesoDoCartao, linhas: number): Bloco {
  for (let corpo = maximo; ; corpo -= 2) {
    const quebradas = quebrarTexto(textoDele, coluna, corpo, peso, linhas)
    const inteiro = !quebradas.at(-1)?.endsWith('…') && quebradas.every(l => larguraDoTexto(l, corpo, peso) <= coluna)
    if (inteiro || corpo - 2 < minimo) return { linhas: quebradas, corpo, entrelinha: Math.round(corpo * 1.24) }
  }
}

interface Linha { texto: string; x: number; y: number; corpo: number; peso: PesoDoCartao; cor: string; entreLetras?: number; meio?: boolean }

function texto(l: Linha): string {
  const espaco = l.entreLetras ? ` letter-spacing="${(l.entreLetras * l.corpo).toFixed(2)}"` : ''
  const ancora = l.meio ? ' text-anchor="middle"' : ''
  return `<text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" font-family="Figtree" font-size="${l.corpo}" font-weight="${l.peso}" fill="${l.cor}"${espaco}${ancora}>${escapar(l.texto.replace(/\u00A0/g, ' '))}</text>`
}

/** O logo de verdade (public/logo-aportou.svg), na altura pedida. */
function logo(x: number, y: number, altura: number, claro = false): string {
  const cor = claro ? '#FFFFFF' : TINTA
  const bandeira = claro ? '#A9C4FF' : AZUL
  const escala = altura / 178
  return `<g transform="translate(${x} ${y}) scale(${escala.toFixed(4)}) translate(2 40)">`
    + `<g fill="none" stroke="${cor}" stroke-width="25"><circle cx="50" cy="50" r="37.5"/><circle cx="173" cy="50" r="37.5"/><circle cx="280.5" cy="50" r="37.5"/><circle cx="520.5" cy="50" r="37.5"/><path d="M593.5 2 V54 A35.25 35.25 0 0 0 664 54"/></g>`
    + `<g fill="${cor}"><rect x="83" y="2" width="25" height="98"/><path d="M121 2 H146 V124 A12 12 0 0 1 134 136 H121 Z"/><path d="M340 100 V26 A26 26 0 0 1 366 0 H399 V23 H372 Q365 23 365 31 V100 Z"/><path d="M408 -25 Q408 -38 421 -38 H433 V62 Q433 77 448 77 H463 V101 H440 Q408 101 408 69 Z"/><rect x="651.5" y="2" width="25" height="98"/></g>`
    + `<path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z" fill="${bandeira}"/></g>`
}

function bandeira(x: number, y: number, largura: number, cor: string): string {
  const escala = largura / 65
  return `<path transform="translate(${x} ${y}) scale(${escala.toFixed(4)}) translate(-408 8)" d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z" fill="${cor}"/>`
}

interface Quadro { x: number; y: number; w: number; h: number }

const finito = (v: number) => Number.isFinite(v)
const arredondar = (v: number) => Math.round(v * 10) / 10

/** No máximo `maximo` pontos, igualmente espaçados (interpolados: a curva não treme), com as duas pontas. */
export function rarear(valores: number[], maximo: number): number[] {
  if (valores.length <= maximo) return valores
  const passo = (valores.length - 1) / (maximo - 1)
  return Array.from({ length: maximo }, (_, i) => {
    const posicao = i * passo
    const antes = Math.floor(posicao)
    const depois = Math.min(valores.length - 1, antes + 1)
    return valores[antes]! + (valores[depois]! - valores[antes]!) * (posicao - antes)
  })
}

function pontos(valores: number[], q: Quadro, minimo: number, maximo: number): [number, number][] {
  const faixa = maximo - minimo || 1
  return valores.map((v, i) => [
    q.x + (valores.length === 1 ? q.w : (i / (valores.length - 1)) * q.w),
    q.y + q.h - ((v - minimo) / faixa) * q.h,
  ])
}

const caminho = (ps: [number, number][]) => ps.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')

function desenhar(d: DesenhoDoCartao, q: Quadro, painel: Quadro, corpoDoRotulo: number): string {
  const pe = painel.y + painel.h
  if (d.tipo === 'curva' || d.tipo === 'linha') {
    const valores = rarear(d.valores.filter(finito), 160)
    if (valores.length < 2) return ''
    const base = d.tipo === 'curva' && d.base ? rarear(d.base.filter(finito), 160) : []
    const todos = [...valores, ...base]
    const minimo = d.tipo === 'curva' ? Math.min(0, ...todos) : Math.min(...todos)
    const maximo = Math.max(...todos)
    const ps = pontos(valores, q, minimo, maximo)
    const [fimX, fimY] = ps[ps.length - 1]!
    const area = `${caminho(ps)} L${fimX.toFixed(1)} ${pe} L${ps[0]![0].toFixed(1)} ${pe} Z`
    const linhaDaBase = base.length > 1
      ? `<path d="${caminho(pontos(base, q, minimo, maximo))}" fill="none" stroke="#A9C4FF" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>`
      : ''
    return `<mask id="some"><rect x="${painel.x}" y="${painel.y}" width="${painel.w}" height="${painel.h}" fill="url(#aoLado)"/></mask><path d="${area}" fill="url(#cheio)" mask="url(#some)"/>${linhaDaBase}`
      + `<path d="${caminho(ps)}" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`
      + `<circle cx="${fimX.toFixed(1)}" cy="${fimY.toFixed(1)}" r="13" fill="#FFFFFF"/><circle cx="${fimX.toFixed(1)}" cy="${fimY.toFixed(1)}" r="26" fill="#FFFFFF" fill-opacity="0.22"/>`
  }
  if (d.tipo === 'barras') {
    const valores = d.valores.map(v => (finito(v) && v > 0 ? v : 0))
    const maximo = Math.max(...valores)
    if (!valores.length || maximo <= 0) return ''
    const vao = q.w / valores.length
    const espessura = Math.min(vao * 0.62, 64)
    return valores.map((v, i) => {
      const h = Math.max(v > 0 ? 8 : 4, (v / maximo) * q.h)
      const x = q.x + vao * i + (vao - espessura) / 2
      const cor = i === d.destaque ? '#FFFFFF' : '#A9C4FF'
      const opacidade = i === d.destaque ? 1 : v > 0 ? 0.62 : 0.28
      const rotulo = d.rotulos?.[i]
        ? texto({ texto: d.rotulos[i]!, x: x + espessura / 2, y: q.y + q.h + corpoDoRotulo * 1.5, corpo: corpoDoRotulo, peso: 700, cor: LUZ, meio: true })
        : ''
      return `<rect x="${x.toFixed(1)}" y="${(q.y + q.h - h).toFixed(1)}" width="${espessura.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(10, espessura / 3).toFixed(1)}" fill="${cor}" fill-opacity="${opacidade}"/>${rotulo}`
    }).join('')
  }
  if (d.tipo === 'lista') {
    const itens = d.linhas.slice(0, 4)
    const passo = q.h / Math.max(itens.length, 3)
    const corpoDoValor = Math.min(corpoDoRotulo * 1.7, passo * 0.42)
    return itens.map((l, i) => {
      const y = q.y + passo * i
      return (i ? `<rect x="${q.x}" y="${y.toFixed(1)}" width="${q.w}" height="2" fill="#FFFFFF" fill-opacity="0.22"/>` : '')
        + texto({ texto: l.nome, x: q.x, y: y + passo * 0.2 + corpoDoRotulo * 0.8, corpo: corpoDoRotulo, peso: 500, cor: LUZ })
        + texto({ texto: l.texto, x: q.x, y: y + passo * 0.2 + corpoDoRotulo * 1.15 + corpoDoValor * 0.86, corpo: arredondar(corpoDoValor), peso: 800, cor: '#FFFFFF' })
    }).join('')
  }
  const linhas = d.linhas.filter(l => finito(l.valor)).slice(0, 4)
  const maximo = Math.max(...linhas.map(l => l.valor), 0)
  if (!linhas.length || maximo <= 0) return ''
  const passo = q.h / linhas.length
  const barra = Math.min(22, passo * 0.14)
  const corpoDoValor = Math.min(corpoDoRotulo * 1.7, passo * 0.34)
  return linhas.map((l, i) => {
    // nome, valor e barra, com a sobra dividida em cima e embaixo da linha
    const altura = corpoDoRotulo + corpoDoValor * 1.05 + barra * 1.9
    const y = q.y + passo * i + (passo - altura) / 2
    const w = Math.max(barra, (Math.max(0, l.valor) / maximo) * q.w)
    const yBarra = y + altura - barra
    return texto({ texto: l.nome, x: q.x, y: y + corpoDoRotulo * 0.8, corpo: corpoDoRotulo, peso: 500, cor: LUZ })
      + texto({ texto: l.texto, x: q.x, y: y + corpoDoRotulo + corpoDoValor * 0.88, corpo: arredondar(corpoDoValor), peso: 800, cor: '#FFFFFF' })
      + `<rect x="${q.x}" y="${yBarra.toFixed(1)}" width="${q.w}" height="${barra.toFixed(1)}" rx="${(barra / 2).toFixed(1)}" fill="#FFFFFF" fill-opacity="0.14"/>`
      + `<rect x="${q.x}" y="${yBarra.toFixed(1)}" width="${w.toFixed(1)}" height="${barra.toFixed(1)}" rx="${(barra / 2).toFixed(1)}" fill="${l.destaque ? '#FFFFFF' : '#A9C4FF'}" fill-opacity="${l.destaque ? 1 : 0.7}"/>`
  }).join('')
}

function etiqueta(textoDela: string, x: number, y: number, corpo: number): string {
  const w = larguraDoTexto(textoDela, corpo, 700) + corpo * 1.7
  const h = corpo * 1.9
  return `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${TINTA}"/>`
    + texto({ texto: textoDela, x: x + corpo * 0.85, y: y + h * 0.66, corpo, peso: 700, cor: '#FFFFFF' })
}

const DEFINICOES = `<defs><linearGradient id="azul" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1238C9"/><stop offset="0.5" stop-color="#3563DE"/><stop offset="1" stop-color="#1238C9"/></linearGradient>`
  + `<linearGradient id="cheio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.34"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.02"/></linearGradient>`
  + `<linearGradient id="aoLado" x1="0" y1="0" x2="1" y2="0"><stop offset="0.35" stop-color="#FFFFFF"/><stop offset="0.86" stop-color="#000000"/></linearGradient></defs>`

/**
 * Deitado, 1200×630: creme à esquerda com o texto, painel azul à direita com o desenho.
 * No balão do WhatsApp a imagem aparece com uns 280 pontos de largura: o que precisa ser lido ali
 * (pergunta, número, apoio) não desce de 32 px, e só o aviso fica menor.
 */
function cartaoDeLink(c: Cartao): string {
  const { largura, altura } = MEDIDAS.link
  const x = 64
  const coluna = 648
  const painel: Quadro = { x: 744, y: 24, w: 432, h: 582 }
  const olho = blocoQueCabe(c.olho, coluna, 42, 32, 700, 2)
  const apoio = blocoQueCabe(c.apoio, coluna, 36, 30, 500, 2)
  const aviso = quebrarAviso(c.aviso ?? AVISO_PADRAO, coluna, 20, 500)
  const corpoNumero = corpoQueCabe(c.numero, coluna, 150, 62, 800, -0.04)
  const alturaDoNumero = corpoNumero * 0.76
  const alturaDoTexto = olho.linhas.length * olho.entrelinha + 22 + alturaDoNumero + 38 + apoio.linhas.length * apoio.entrelinha
  // o bloco fica no meio do que sobra entre o logo e o aviso
  let y = 122 + (572 - 26 * aviso.length - 122 - alturaDoTexto) / 2
  const linhasDoOlho = olho.linhas.map((l, i) => texto({ texto: l, x, y: y + olho.entrelinha * i + olho.corpo * 0.8, corpo: olho.corpo, peso: 700, cor: AZUL }))
  y += olho.linhas.length * olho.entrelinha + 22
  const numero = texto({ texto: c.numero, x: x - corpoNumero * 0.045, y: y + alturaDoNumero, corpo: corpoNumero, peso: 800, cor: TINTA, entreLetras: -0.04 })
  y += alturaDoNumero + 38
  const linhasDoApoio = apoio.linhas.map((l, i) => texto({ texto: l, x, y: y + apoio.entrelinha * i + apoio.corpo * 0.8, corpo: apoio.corpo, peso: 500, cor: CINZA }))
  const cheio = c.desenho.tipo === 'comparar' || c.desenho.tipo === 'lista'
  const partes = [
    `<rect width="${largura}" height="${altura}" fill="${CREME}"/>`,
    logo(x, 46, 62),
    ...linhasDoOlho,
    numero,
    ...linhasDoApoio,
    ...aviso.map((l, i) => texto({ texto: l, x, y: 588 - 26 * (aviso.length - 1 - i), corpo: 20, peso: 500, cor: CINZA })),
    `<clipPath id="painel"><rect x="${painel.x}" y="${painel.y}" width="${painel.w}" height="${painel.h}" rx="44"/></clipPath>`,
    `<g clip-path="url(#painel)"><rect x="${painel.x}" y="${painel.y}" width="${painel.w}" height="${painel.h}" fill="url(#azul)"/>`,
    desenhar(
      c.desenho,
      cheio
        ? { x: painel.x + 40, y: painel.y + 116, w: painel.w - 80, h: painel.h - 152 }
        : c.desenho.tipo === 'barras'
          ? { x: painel.x + 30, y: painel.y + 190, w: painel.w - 60, h: painel.h - 190 - 96 }
          : { x: painel.x - 4, y: painel.y + 170, w: painel.w - 56, h: painel.h - 170 - 60 },
      painel,
      26,
    ),
    '</g>',
    bandeira(painel.x + 36, painel.y + 40, 66, '#FFFFFF'),
    c.etiqueta && !cheio ? etiqueta(c.etiqueta, painel.x + 122, painel.y + 42, 24) : '',
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">${DEFINICOES}${partes.join('')}</svg>`
}

/** Em pé, 1080×1920: o painel azul inteiro. O texto fica na faixa que o Instagram não cobre (250 a 1.600). */
function cartaoEmPe(c: Cartao): string {
  const { largura, altura } = MEDIDAS.emPe
  const x = 88
  const coluna = largura - x * 2
  const tudo: Quadro = { x: 0, y: 0, w: largura, h: altura }
  const corpoNumero = corpoQueCabe(c.numero, coluna, 230, 96, 800, -0.04)
  const olho = blocoQueCabe(c.olho, coluna, 52, 42, 700, 3)
  const apoio = blocoQueCabe(c.apoio, coluna, 48, 40, 500, 3)
  const aviso = quebrarAviso(c.aviso ?? AVISO_PADRAO, coluna, 30, 500)
  const yOlho = 440
  const yNumero = yOlho + (olho.linhas.length - 1) * olho.entrelinha + 34 + corpoNumero * 0.8
  const yApoio = yNumero + 50 + apoio.corpo * 0.8
  const topoDoDesenho = yApoio + (apoio.linhas.length - 1) * apoio.entrelinha + 70
  const cheio = c.desenho.tipo === 'comparar' || c.desenho.tipo === 'lista'
  const partes = [
    `<rect width="${largura}" height="${altura}" fill="url(#azul)"/>`,
    logo(x, 256, 96, true),
    ...olho.linhas.map((l, i) => texto({ texto: l, x, y: yOlho + i * olho.entrelinha, corpo: olho.corpo, peso: 700, cor: '#BFD3FF' })),
    texto({ texto: c.numero, x: x - corpoNumero * 0.045, y: yNumero, corpo: corpoNumero, peso: 800, cor: '#FFFFFF', entreLetras: -0.04 }),
    ...apoio.linhas.map((l, i) => texto({ texto: l, x, y: yApoio + i * apoio.entrelinha, corpo: apoio.corpo, peso: 500, cor: LUZ })),
    desenhar(
      c.desenho,
      cheio
        ? { x, y: topoDoDesenho, w: coluna, h: 1452 - topoDoDesenho }
        : c.desenho.tipo === 'barras'
          ? { x, y: topoDoDesenho + 40, w: coluna, h: 1380 - topoDoDesenho - 40 }
          : { x: -6, y: topoDoDesenho + 40, w: largura - 110, h: 1440 - topoDoDesenho - 40 },
      tudo,
      38,
    ),
    texto({ texto: 'aportou.com.br', x: largura / 2, y: 1534, corpo: 46, peso: 800, cor: '#FFFFFF', meio: true }),
    ...aviso.map((l, i) => texto({ texto: l, x: largura / 2, y: 1582 + i * 38, corpo: 30, peso: 500, cor: LUZ, meio: true })),
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">${DEFINICOES}${partes.join('')}</svg>`
}

export function svgDoCartao(c: Cartao, formato: FormatoDoCartao = 'link'): string {
  return formato === 'emPe' ? cartaoEmPe(c) : cartaoDeLink(c)
}
