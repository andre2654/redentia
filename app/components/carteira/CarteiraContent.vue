<script setup lang="ts">
// Miolo da carteira — usado APENAS pela página /carteira (a home `/` mostra só
// o resumo compacto). A página é um wrapper fino que cuida de auth, assinatura
// e SEO.
//
// REDESENHO DE 31/10/2026 (plano único + o conceito do Agora dos apps): a
// pessoa não precisa saber de tudo nem se preocupar. A ordem da tela responde
// uma pergunta por vez:
//  1. CarteiraAgora      "está tudo bem?" — o topo escuro do /asset ("a carteira
//                        no bolso", 05/11): a frase, o patrimônio e a curva (o losango
//                        do dia, que era a logo da marca antiga, saiu em 11/11)
//     CarteiraIdeias     "o que a Redentia encontrou?" — o botão "Ideias" do
//                        topo, que abre o modal (05/11; a barra entre o topo e
//                        o "Daqui a 5 anos" saiu)
//  2. CarteiraFuturo     "e daqui a 5 anos?" — o leque de 2.000 cenários (o
//                        único momento assinatura da tela, na banda navy)
//  3. CarteiraPosicoes   o total, a barra por classe e os grupos (papéis sob pedido)
//     CarteiraMundo      "onde está o meu dinheiro?" — país e região, num globo (05/11)
//     CarteiraCadeia     "as minhas empresas dependem umas das outras?" (05/11)
//  4. ProventosContas    o que está a caminho e as contas do Open Finance
//  5. CarteiraAnalise    desempenho, movimentações e P&L, sob pedido
// Sem Open Finance conectado a página VIRA o convite (CarteiraVazia). Seção
// sem dado real não renderiza. Nunca número inventado.
import type { CarteiraPayload, CarteiraAgoraVM } from '~/types/carteira'

import CarteiraVisao from '~/components/carteira/visao/CarteiraVisao.vue'
import { inicioDaRota } from '~/utils/marcaDaRota'

usarOlhoDaCarteira()

const props = defineProps<{ payload: CarteiraPayload }>()
const emit = defineEmits<{ (e: 'connected'): void }>()

const conectada = computed(() => props.payload.hero.state === 'patrimonio' && !!props.payload.agora)

// Primeiro saldo disponível com a tela montada, sem incluir valores na medição.
// Desde o início da navegação (1ª rota: SSR e rede incluídos) ou do clique (interna).
onMounted(() => {
  const inicio = inicioDaRota()
  let medido = false
  watch(() => props.payload.hero.patrimonio, saldo => {
    if (medido || !saldo || !conectada.value) return
    medido = true
    performance.clearMeasures('aportou.carteira.saldo')
    performance.measure('aportou.carteira.saldo', { start: inicio })
  }, { immediate: true, flush: 'post' })
})

// A /carteira nova (06/11/2026; real desde 07/11): com a resposta de
// GET /me/carteira/visao, ela; com a flag do servidor desligada para a pessoa
// (404 visao_desligada) ou sem resposta, esta tela, que não depende dela. No
// dev, ?cenario= força o mock (normal, calmo, velho, semgasto ou real).
//
// Abertura com `visaoPendente` (auditoria 17/12/2026, #6/#93): a tela nova monta
// já com o saldo da abertura e as seções da visão no esqueleto; a visão vem no
// cliente depois do saldo (useVisaoQueChega). Marcada (`desatualizada`), entra
// com a indicação de quando é e o topo fica no `patrimonio` da abertura até a
// atual chegar. Sem resposta nenhuma (desistiu ou flag desligada), a tela antiga
// com o que a abertura trouxe, sem as nove leituras.
const route = useRoute()
const pendente = () => conectada.value && !!props.payload.visaoPendente && !props.payload.visao
const chegando = useVisaoQueChega(pendente)
const legado = await useCarteiraVisao({ immediate: conectada.value && !props.payload.visao && !props.payload.visaoPendente })
// a do legado só vale para o payload que a pediu (revisão da leva 2b, A2)
const doLegado = useLegadoDoPayload(() => props.payload, () => conectada.value, legado)
const visao = computed(() => props.payload.visao ?? chegando.visao.value ?? doLegado.visao.value)
watch(() => props.payload, (atual, anterior) => {
  // payload novo: a visão que chegou para o anterior não vale mais (revisão da leva 2a, C1)
  chegando.reiniciar()
  doLegado.aoTrocar(atual, anterior)
})
const mockDoDev = computed(() => import.meta.dev && !!route.query.cenario)
// na espera: a visão ainda não veio e a espera não terminou sem ela
const emEspera = computed(() => pendente() && !chegando.visao.value && (chegando.fim.value == null || chegando.fim.value === 'cancelada'))
const visaoNova = computed(() => mockDoDev.value || !!visao.value || emEspera.value)
const topoDaAbertura = computed(() => props.payload.patrimonioTopo ?? null)
const marcadaEm = computed(() => !props.payload.visao && chegando.marcada.value ? chegando.visao.value?.geradoEm ?? null : null)
function conectou() {
  if (conectada.value && !props.payload.visao && !props.payload.visaoPendente) void legado.refresh()
  emit('connected')
}
const agora = computed(() => props.payload.agora as CarteiraAgoraVM)
// a cadeia só existe para ação; a seção diz se achou alguma ligação (o rail espera)
const temAcoes = computed(() => !!props.payload.posicoesMundo?.some((p) => p.classe === 'STOCK'))
const temCadeia = ref(false)
// os achados da Redentia AI, no modal do botão "Ideias" do topo: os pontos de
// atenção do score de hoje (sem nada a apontar, a linha calma); sem o score, o
// topo fica com o Perguntar
const achados = computed(() => {
  const p = props.payload
  if (!p.raiox) return null
  return { raiox: p.raiox, posicoes: p.posicoesMundo ?? [], olhadaEm: p.olhadaEm ?? null }
})

// A faixa abaixo do header vira o rail desta página quando há carteira (no
// lugar do "Mercado agora": a carteira não precisa do mercado piscando em
// cima). Só entra seção que está no DOM; ids batem com o template.
const railSections = computed<RailSection[]>(() => {
  if (!conectada.value || visaoNova.value) return []
  const p = props.payload
  const s: RailSection[] = [{ id: 'hoje', label: 'Hoje' }]
  s.push({ id: 'futuro', label: 'Daqui a 5 anos' })
  if (p.groups.length) s.push({ id: 'posicoes', label: 'Posições' })
  if (p.posicoesMundo?.length) s.push({ id: 'mundo', label: 'No mundo' })
  if (temAcoes.value && temCadeia.value) s.push({ id: 'cadeia', label: 'Na cadeia' })
  if (p.income && (p.income.agenda || p.income.month)) s.push({ id: 'renda-passiva', label: 'Proventos' })
  s.push({ id: 'contas', label: 'Contas' })
  return s
})
useSectionRail(railSections, { pageLabel: 'Carteira' })

// Âncoras vindas da home (#posicoes, #renda-passiva…): o scrollBehavior do
// Nuxt dispara antes do layout assentar. Correção pós-mount, como antes; as
// da análise completa (#pnl…) o CarteiraAnalise abre e rola.
onMounted(() => {
  const id = useRoute().hash.slice(1)
  if (!id || !railSections.value.some((s) => s.id === id)) return
  nextTick(() => scrollToRailSection(id))
  setTimeout(() => scrollToRailSection(id), 400)
})
</script>

<template>
  <!-- CLARITY (11/10/2026): toda seção com dado da pessoa leva
       data-clarity-mask="true"; o convite de conexão segue legível no funil. -->
  <CarteiraVisao
    v-if="conectada && visaoNova" :payload="payload" :visao="mockDoDev ? null : visao"
    :espera="!mockDoDev && emEspera" :topo="topoDaAbertura" :marcada-em="marcadaEm"
    :espera-acabou="chegando.fim.value === 'desistiu' || chegando.fim.value === 'desligada'" @connected="conectou"
  />
  <div v-else-if="conectada">
    <CarteiraAgora id="hoje" :agora="agora" :chart="payload.chart" :stats="payload.hero.stats" :achados="achados" @connected="conectou" />
    <CarteiraPerguntaInicial :atualizacao="agora.atualizado" />
    <CarteiraFuturo id="futuro" />
    <CarteiraPosicoes
      v-if="payload.groups.length && payload.hero.patrimonio"
      id="posicoes"
      :patrimonio="payload.hero.patrimonio"
      :groups="payload.groups"
      :allocation="payload.allocation"
    />
    <CarteiraMundo v-if="payload.posicoesMundo?.length" id="mundo" :posicoes="payload.posicoesMundo" />
    <CarteiraCadeia v-if="temAcoes" id="cadeia" :posicoes="payload.posicoesMundo!" @ligacoes="temCadeia = $event" />
    <CarteiraProventosContas :income="payload.income" @connected="conectou" />
    <CarteiraAnalise :payload="payload" />
  </div>
  <CarteiraVazia v-else @connected="conectou" />
</template>
