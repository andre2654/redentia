/**
 * "Converse com o seu dinheiro" (06/12/2026, pedido do dono): a janela que
 * apresenta a Aportou no WhatsApp a quem entra, com um celular tocando três
 * conversas de exemplo (NuConverse.vue). Aqui fica o que não depende do Vue:
 * as conversas, quanto cada uma dura, o link do WhatsApp e a regra de quando
 * a janela pode abrir sozinha.
 *
 * Os números das conversas são de AMOSTRA (os mesmos das peças de amostra do
 * chat-service, em public/converse/): a janela mostra o jeito da conversa, não
 * a carteira de quem está vendo.
 */

/** O WhatsApp da Aportou (o número que o dono passou em 06/12/2026): só dígitos, com o 55. */
export const WHATSAPP_DA_APORTOU = '5511940804337'

/**
 * A janela abre SOZINHA para quem entra? Desligado: a conversa que ela mostra
 * (a reação, as imagens, o carrossel) ainda só responde assim em contas de
 * teste. No dia em que o motor novo abrir para todos, é trocar para `true`.
 * Desligado, `?converse=1` continua abrindo, para conferir.
 */
export const CONVERSE_ABRE_SOZINHO: boolean = false

export type PassoDaConversa =
  | { tipo: 'eu', texto: string, hora: string }
  /** o emoji que a Aportou põe na mensagem da pessoa, antes de digitar */
  | { tipo: 'reacao', emoji: string }
  | { tipo: 'digitando', ms: number }
  /** `**assim**` vira negrito */
  | { tipo: 'ela', texto: string, hora: string }
  | { tipo: 'foto', img: string, alt: string }
  | { tipo: 'figurinha', img: string, alt: string }
  | { tipo: 'carrossel', cartoes: Array<{ img: string, texto: string }> }
  /** o carrossel desliza para o segundo cartão depois de `ms` */
  | { tipo: 'desliza', ms: number }
  | { tipo: 'botoes', rotulos: string[] }

export interface CenaDoConverse {
  id: string
  /** o exemplo que a pessoa toca, do lado do texto */
  chamada: string
  dia: string
  passos: PassoDaConversa[]
}

export const CENAS_DO_CONVERSE: CenaDoConverse[] = [
  {
    id: 'proventos',
    chamada: 'quanto cai de provento esse mês?',
    dia: 'Hoje',
    passos: [
      { tipo: 'eu', texto: 'quanto cai de provento esse mês?', hora: '09:14' },
      { tipo: 'reacao', emoji: '👀' },
      { tipo: 'digitando', ms: 900 },
      { tipo: 'ela', texto: '**R$ 912,07** em dezembro, em 5 pagamentos. O maior é PETR4, dia 21.', hora: '09:14' },
      { tipo: 'foto', img: '/converse/proventos.png', alt: 'Proventos de dezembro: cinco pagamentos, R$ 912,07' },
      { tipo: 'botoes', rotulos: ['Ver o ano inteiro', 'Me avisa quando cair'] },
    ],
  },
  {
    id: 'ativos',
    chamada: 'e petr4 e btc, como tão?',
    dia: 'Hoje',
    passos: [
      { tipo: 'eu', texto: 'e petr4 e btc, como tão?', hora: '14:32' },
      { tipo: 'reacao', emoji: '🫡' },
      { tipo: 'digitando', ms: 800 },
      { tipo: 'ela', texto: 'Petrobras segurando, bitcoin apanhando: **-6,4%** em 24h.', hora: '14:32' },
      { tipo: 'carrossel', cartoes: [
        { img: '/converse/petr4.png', texto: 'PETR4 · 8% da sua carteira' },
        { img: '/converse/btc.png', texto: 'BTC · 3% da sua carteira' },
      ] },
      { tipo: 'desliza', ms: 1500 },
    ],
  },
  {
    id: 'dividendo',
    chamada: 'caiu dividendo 💸',
    dia: 'Segunda',
    passos: [
      { tipo: 'figurinha', img: '/converse/caiu-na-conta.webp', alt: 'Figurinha da Aportou: caiu na conta' },
      { tipo: 'ela', texto: 'Caiu! **R$ 150,62** de GARE11 na sua conta 💸', hora: '08:02' },
      { tipo: 'eu', texto: 'boaaa! e o resto do mês?', hora: '08:05' },
      { tipo: 'reacao', emoji: '🔥' },
      { tipo: 'digitando', ms: 800 },
      { tipo: 'ela', texto: 'Faltam **R$ 761,45** até dia 21. Te aviso em cada um.', hora: '08:05' },
    ],
  },
]

/** A pausa antes da cena começar e o tempo que ela fica parada no fim, antes da próxima. */
export const RESPIRO_DO_CONVERSE = { antes: 450, depois: 2600 } as const

/** Quanto cada passo segura a conversa, em ms (o tempo de ler antes do passo seguinte). */
export function pausaDoPasso(p: PassoDaConversa): number {
  switch (p.tipo) {
    case 'eu': return 650
    case 'reacao': return 500
    case 'digitando': return p.ms
    case 'ela': return 900
    case 'foto': return 1100
    case 'figurinha': return 1300
    case 'carrossel': return 600
    case 'desliza': return p.ms + 900
    case 'botoes': return 400
  }
}

/** A cena inteira, do começo à troca: é o que a linha de progresso do exemplo percorre. */
export function duracaoDaCena(c: CenaDoConverse): number {
  return RESPIRO_DO_CONVERSE.antes + c.passos.reduce((s, p) => s + pausaDoPasso(p), 0) + RESPIRO_DO_CONVERSE.depois
}

/** `**assim**` em pedaços, para o template pôr o negrito sem v-html. */
export function pedacosDoTexto(texto: string): Array<{ texto: string, forte: boolean }> {
  return texto
    .split(/\*\*(.+?)\*\*/g)
    .map((t, i) => ({ texto: t, forte: i % 2 === 1 }))
    .filter((p) => p.texto.length > 0)
}

/** Só dígitos, com o 55 na frente; '' quando o que veio não é um número brasileiro com DDD. */
export function numeroDoWhatsapp(bruto: string | null | undefined): string {
  const d = String(bruto ?? '').replace(/\D/g, '')
  const comPais = d.startsWith('55') && d.length >= 12 ? d : (d.length === 10 || d.length === 11 ? `55${d}` : '')
  return comPais.length === 12 || comPais.length === 13 ? comPais : ''
}

/** O link que abre a conversa com a primeira mensagem pronta; null sem número configurado. */
export function linkDoWhatsapp(bruto: string | null | undefined = WHATSAPP_DA_APORTOU, mensagem = 'oi'): string | null {
  const n = numeroDoWhatsapp(bruto)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensagem)}` : null
}

/**
 * Onde a janela pode abrir sozinha: nas telas de quem já usa o produto. Fora
 * da entrada, da assinatura, das calculadoras e dos guias (quem chega pelo
 * Google não vê diálogo cobrindo a página; foi o que tirou o NuMcpPromo).
 */
export function rotaDoConverse(caminho: string): boolean {
  return ['/', '/carteira', '/noticias', '/teses', '/conta', '/avisos'].includes(caminho) || caminho.startsWith('/asset/')
}

export interface SituacaoDoConverse {
  /** `?converse=1`: abre sempre, para conferir em produção */
  forcado: boolean
  /** CONVERSE_ABRE_SOZINHO: a chave que liga a abertura automática */
  ligado: boolean
  logado: boolean
  caminho: string
  jaViu: boolean
  /** outro diálogo já está aberto na página */
  outroDialogo: boolean
}

/** A janela abre sozinha uma vez, para quem entrou, com a chave ligada e sem outro diálogo por cima. */
export function podeAbrirConverse(s: SituacaoDoConverse): boolean {
  if (s.forcado) return true
  return s.ligado && s.logado && rotaDoConverse(s.caminho) && !s.jaViu && !s.outroDialogo
}
