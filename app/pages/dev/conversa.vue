<script setup lang="ts">
// SÓ NO DEV (07/12/2026): a Conversa em tela cheia com uma conversa de
// exemplo já em andamento (os números do quadro X1Chat, de mentira), para ver
// as peças no lugar sem chamar o /api/chat de verdade (o proxy local aponta
// para produção). A figurinha fica de fora: o arquivo é servido pelo
// chat-service, que o dev não chama. `?painel=1` abre a mesma conversa no painel, por cima da
// página (X1ChatPainel); `?parado=1` tira o "digitando" do fim.
// `?estado=` põe no fim a resposta que falhou, para ver a mensagem e a saída
// de cada caso (07/12/2026): `rede` (sem conexão), `interrompida` (o stream
// caiu no meio), `limite` (429), `sessao` (o token venceu: "Entrar de novo"),
// `assinatura` (a conversa barrada; sem nova tentativa) e `antiga` (a conversa
// do histórico que não abriu). O "Tentar de novo" aqui manda pelo painel de
// verdade: no dev, não toque nele (o proxy local aponta para produção).
// Fora do `nuxi dev` a rota nem existe: o nuxt.config tira pages/dev/ da
// lista (pages:extend). O middleware de 404 fica como segunda trava.
import type { NuChatMsg } from '~/composables/useNuChat'
import type { CartaoDeAtivo } from '~/types/chat-pecas'

definePageMeta({
  conversaPropria: true,
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Conversa de exemplo (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
const estado = typeof route.query.estado === 'string' ? route.query.estado : ''
const parado = route.query.parado === '1' || !!estado
const noPainel = route.query.painel === '1'

const serie = (n: number, ini: number, fim: number) => Array.from({ length: n }, (_, i) => +(ini + (fim - ini) * (i / (n - 1)) + Math.sin(i * 1.7) * (Math.abs(fim - ini) * 0.18 + 0.4)).toFixed(2))
const cartao = (c: Partial<CartaoDeAtivo> & Pick<CartaoDeAtivo, 'ticker' | 'preco'>): CartaoDeAtivo => ({ tipo: 'cartao_de_ativo', unidade: 'brl', periodo: '12 meses', quando: 'Fechou sexta', ...c })

const TAEE = cartao({ ticker: 'TAEE11', nome: 'Taesa', classe: 'acao', preco: 39.15, variacao_pct: -1.34, serie: serie(40, 41.2, 39.1), variacao_no_periodo_pct: -5, destaques: [{ rotulo: 'DY 12 meses', valor: 8, unidade: 'pct' }], na_carteira: { valor: 15660, pct: 5.6 }, proximo: 'Paga R$ 348,00 em 29/12', cor: '#03286A' })
const VALE = cartao({ ticker: 'VALE3', nome: 'Vale', classe: 'acao', preco: 58.4, variacao_pct: 1.13, serie: serie(40, 70.2, 58.4), variacao_no_periodo_pct: -16.8, destaques: [{ rotulo: 'DY 12 meses', valor: 9.6, unidade: 'pct' }], na_carteira: { valor: 51976, pct: 18.6 }, cor: '#0E7C7B' })
const MXRF = cartao({ ticker: 'MXRF11', nome: 'Maxi Renda', classe: 'fii', preco: 8.76, variacao_pct: -0.45, serie: serie(40, 9.5, 8.76), variacao_no_periodo_pct: -7.7, destaques: [{ rotulo: 'DY 12 meses', valor: 13.5, unidade: 'pct' }], na_carteira: { valor: 21900, pct: 7.8 }, proximo: 'Paga R$ 225,00 em 15/12' })
const ITUB = cartao({ ticker: 'ITUB4', nome: 'Itaú Unibanco', classe: 'acao', preco: 37.9, variacao_pct: 0.4, serie: serie(40, 33, 37.9), variacao_no_periodo_pct: 14.2, destaques: [{ rotulo: 'DY 12 meses', valor: 7.1, unidade: 'pct' }], na_carteira: { valor: 18300, pct: 6.5 }, proximo: 'Paga R$ 151,06 em 02/01', cor: '#EC7000' })
const BBDC = cartao({ ticker: 'BBDC4', nome: 'Bradesco', classe: 'acao', preco: 14.34, variacao_pct: -0.8, serie: serie(40, 18, 14.3), variacao_no_periodo_pct: -20.9, destaques: [{ rotulo: 'DY 12 meses', valor: 8.4, unidade: 'pct' }], na_carteira: { valor: 40152, pct: 14.4 }, cor: '#CC092F' })

const m = (x: Partial<NuChatMsg> & Pick<NuChatMsg, 'id' | 'role' | 'content'>): NuChatMsg => ({ citations: [], followups: [], done: true, ...x })

// as peças entram no ponto do fio em que chegaram (`apos`: quantos caracteres do texto já tinham vindo)
const T1 = 'Você tem **R$ 856,06** a receber, em quatro pagamentos.'
const T2 = 'O maior é da Taesa: R$ 348,00 no dia 29.'
const U1 = 'Em 12 meses, a carteira recebeu **R$ 20.061,88**.'
const U2 = 'A Vale lidera. Passe os cartões para ver os quatro.'

const EXEMPLO: NuChatMsg[] = [
  m({ id: 'e1', role: 'user', content: 'Quanto vou receber de proventos em dezembro?', reacao: '👍' }),
  m({
    id: 'e2', role: 'assistant', motor: 'novo',
    content: `${T1}\n\n${T2}`,
    pecas: [{ id: 'p1', apos: T1.length + 2, peca: { tipo: 'calendario_de_proventos', titulo: 'Proventos a receber', total: 856.06, itens: [
      { data: '15/dez', ativo: 'MXRF11', valor: 225 }, { data: '15/dez', ativo: 'HGLG11', valor: 132 },
      { data: '29/dez', ativo: 'TAEE11', valor: 348 }, { data: '02/jan', ativo: 'ITUB4', valor: 151.06 },
    ], fonte: 'B3 · avisos de proventos' } }],
    cartoesDeAtivo: { id: 'c1', apos: T1.length + T2.length + 2, cartoes: [{ id: 'k1', cartao: TAEE }] },
    botoes: { botoes: [{ rotulo: 'Avisar no dia de cada pagamento' }, { rotulo: 'Quem mais pagou no ano?' }] }, escolha: 'Quem mais pagou no ano?',
  }),
  m({ id: 'e3', role: 'user', content: 'Quem mais pagou no ano?', reacao: '👀' }),
  m({
    id: 'e4', role: 'assistant', motor: 'novo',
    content: `${U1}\n\n${U2}`,
    pecas: [{ id: 'p2', apos: U1.length + 2, peca: { tipo: 'tabela_curta', titulo: 'Proventos recebidos em 12 meses', linhas: [
      { rotulo: 'VALE3', valor: 4995.12, unidade: 'brl' }, { rotulo: 'MXRF11', valor: 2961.34, unidade: 'brl' },
      { rotulo: 'ITUB4', valor: 2574.44, unidade: 'brl' }, { rotulo: 'BBDC4', valor: 2483.17, unidade: 'brl' },
      { rotulo: 'Carteira inteira', valor: 20061.88, unidade: 'brl', total: true },
    ], fonte: 'B3 · dez/25 a nov/26' } }],
    cartoesDeAtivo: { id: 'c2', apos: U1.length + U2.length + 2, cartoes: [{ id: 'k2', cartao: VALE }, { id: 'k3', cartao: MXRF }, { id: 'k4', cartao: ITUB }, { id: 'k5', cartao: BBDC }] },
    botoes: { botoes: [{ rotulo: 'Avisar antes da próxima data com' }, { rotulo: 'Por que a Vale pagou tanto?' }] },
    ...(parado ? {} : { escolha: 'Por que a Vale pagou tanto?' }),
  }),
  ...(parado ? [] : [
    m({ id: 'e5', role: 'user', content: 'Por que a Vale pagou tanto?', reacao: '🤝' }),
    m({ id: 'e6', role: 'assistant', content: '', done: false }),
  ]),
]

const PERGUNTA_QUE_FALHOU = m({ id: 'f1', role: 'user', content: 'E a Taesa, vai pagar mais em janeiro?' })
const FALHAS: Record<string, NuChatMsg[]> = {
  rede: [PERGUNTA_QUE_FALHOU, m({ id: 'f2', role: 'assistant', content: '', done: false, error: 'Sem conexão com a Aportou. Confira a sua internet.' })],
  interrompida: [PERGUNTA_QUE_FALHOU, m({ id: 'f2', role: 'assistant', motor: 'novo', content: 'A Taesa costuma pagar em', done: false, error: 'A resposta parou no meio do caminho.' })],
  limite: [PERGUNTA_QUE_FALHOU, m({ id: 'f2', role: 'assistant', content: '', done: false, error: 'Muitas perguntas em pouco tempo. Espere um minuto.' })],
  sessao: [PERGUNTA_QUE_FALHOU, m({ id: 'f2', role: 'assistant', content: '', done: false, error: 'Sua sessão expirou. Entre de novo para continuar a conversa.', authExpired: true })],
  assinatura: [PERGUNTA_QUE_FALHOU, m({ id: 'f2', role: 'assistant', content: '', done: false, error: 'A conversa é de quem assina a Aportou.', semNovaTentativa: true })],
}

const chat = useNuChat()
chat.messages.value = estado === 'antiga'
  ? [m({ id: 'f2', role: 'assistant', content: '', error: 'Não consegui abrir esta conversa. Ela continua guardada.', sessaoQueFalhou: 'exemplo' })]
  : [...EXEMPLO, ...(FALHAS[estado] ?? [])]
// o selo do alto ("Hoje, 10h42") e o "hoje, 10h42" do cabeçalho
useState<string | null>('conversa:inicio').value = new Date(Date.now() - 20 * 60_000).toISOString()
useState<boolean>('nu:chat:streaming').value = !parado
const painel = useChatPainel()
onMounted(() => { if (noPainel) painel.abrir() })
onBeforeUnmount(() => {
  useState<boolean>('nu:chat:streaming').value = false
  chat.messages.value = []
})
</script>

<template>
  <ChatTela v-if="!noPainel" exemplo />
  <div v-else class="dcv">
    <p>O painel abre por cima desta página, com a conversa de exemplo.</p>
  </div>
</template>

<style scoped>
.dcv { padding: 64px var(--nu-coluna); min-height: 80vh; color: var(--nu-gray); }
</style>
