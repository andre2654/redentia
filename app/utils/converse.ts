/**
 * "Converse com o seu dinheiro" (06/12/2026, pedido do dono): a janela que
 * apresenta a Aportou no WhatsApp a quem entra, com um celular tocando três
 * conversas de exemplo (NuConverse.vue). Aqui fica o que não depende do Vue:
 * as conversas, quanto cada uma dura, o link do WhatsApp e a porta de quando
 * a janela pode abrir sozinha (a regra em si é a de utils/convites.ts).
 *
 * Os números das conversas são de AMOSTRA (os mesmos das peças de amostra do
 * chat-service, em public/converse/): a janela mostra o jeito da conversa, não
 * a carteira de quem está vendo.
 */

import { podeAbrirSozinho, type Perfil, type Visita } from './convites.ts'

/** O WhatsApp da Aportou (o número que o dono passou em 06/12/2026): só dígitos, com o 55. */
export const WHATSAPP_DA_APORTOU = '5511940804337'

/**
 * A janela abre SOZINHA para quem entra? Ligada em 06/12/2026 por decisão do
 * dono ("para já funcionar desde já"). Para desligar, `false`: aí só
 * `?converse=1` abre, para conferir.
 */
export const CONVERSE_ABRE_SOZINHO: boolean = true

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
      { tipo: 'ela', texto: 'Estão previstos **R$ 912,07** em dezembro. Os primeiros são GARE11 e HSML11, dia 7.', hora: '09:14' },
      { tipo: 'foto', img: '/converse/proventos.png', alt: 'Proventos de dezembro: cinco pagamentos, R$ 912,07' },
      { tipo: 'botoes', rotulos: ['E depois do dia 7?', 'Avisos de pagamentos'] },
    ],
  },
  {
    id: 'ativos',
    chamada: 'e petr4 e btc, como tão?',
    dia: 'Hoje',
    passos: [
      { tipo: 'eu', texto: 'e petr4 e btc, como tão?', hora: '14:32' },
      { tipo: 'reacao', emoji: '👀' },
      { tipo: 'digitando', ms: 800 },
      { tipo: 'ela', texto: 'Petrobras fechou em alta de **1,24%**. O bitcoin caiu **6,4%** nas últimas 24 horas.', hora: '14:32' },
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
      { tipo: 'ela', texto: 'Você recebeu **R$ 150,62** de GARE11 hoje. Quer ver o que ainda está previsto?', hora: '08:02' },
      { tipo: 'eu', texto: 'boaaa! meu primeiro rendimento! e o resto do mês?', hora: '08:05' },
      { tipo: 'reacao', emoji: '🔥' },
      { tipo: 'digitando', ms: 800 },
      { tipo: 'ela', texto: 'Aí sim! Ainda estão previstos **R$ 761,45** até dia 21.', hora: '08:05' },
      { tipo: 'figurinha', img: '/converse/caiu-na-conta.webp', alt: 'Figurinha da Aportou: caiu na conta' },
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
 * Onde a janela pode abrir sozinha (C1Ordem, 07/12/2026): só no Início e na
 * carteira. Antes abria também em notícias, teses, conta, avisos e ativos; o
 * dono cortou para "uma janela por visita, no lugar certo". A regra inteira
 * (perfil, visita, recado) mora em utils/convites.ts; isto é só o recorte de
 * rotas, para quem quer saber sem montar a situação toda.
 */
export function rotaDoConverse(caminho: string): boolean {
  const c = (caminho || '/').split(/[?#]/)[0]!.replace(/(.)\/+$/, '$1').toLowerCase()
  return c === '/' || c === '/carteira'
}

export interface SituacaoDoConverse {
  /** `?converse=1`: abre sempre, para conferir em produção */
  forcado: boolean
  /** CONVERSE_ABRE_SOZINHO: a chave que liga a abertura automática */
  ligado: boolean
  /** quem chegou: visitante nunca vê o Converse sozinho */
  perfil: Perfil
  caminho: string
  /** a visita (sessionStorage): se já houve janela, ou se a conta nasceu nela */
  visita: Visita
  /** a marca permanente do Converse (localStorage): uma vez na vida da conta */
  jaViu: boolean
  /** há recado esperando a pessoa: o recado passa na frente */
  recadoNoAr: boolean
  /** outro diálogo já está aberto na página */
  outroDialogo: boolean
}

/**
 * A janela abre sozinha? A chave ligada, nenhum diálogo por cima, e o resto é
 * a regra comum dos convites (podeAbrirSozinho): só quem tem conta, uma vez,
 * só em '/' e '/carteira', nunca na visita em que a conta nasceu, nunca com
 * recado no ar e nunca se a visita já teve janela. `forcado` abre sempre.
 */
export function podeAbrirConverse(s: SituacaoDoConverse): boolean {
  if (s.forcado) return true
  if (!s.ligado || s.outroDialogo) return false
  return podeAbrirSozinho('converse', {
    perfil: s.perfil,
    caminho: s.caminho,
    visita: s.visita,
    jaViu: s.jaViu,
    recadoNoAr: s.recadoNoAr,
  })
}

/** Só a intenção viaja no link. A pessoa decide se envia o texto. */
export function linkDaPrimeiraCarteira() {
  return linkDoWhatsapp(WHATSAPP_DA_APORTOU, 'Quero saber como está minha carteira. Quero receber avisos de pagamentos e novidades da minha carteira pelo WhatsApp.')!
}
