<script setup lang="ts">
// O Início (`/`) na moldura nova (ZHomeLogada e ZHomeVisitante, 07/12/2026).
// Uma tela por perfil da moldura (useMoldura().perfil), sempre com o topo azul e
// a caixa de conversa encaixada (HomeAzul):
//  - quem assina e tem carteira: os três cartões do dia (HomeCarteiraCartoes:
//    Pede a sua atenção, Quem mexeu hoje, Proventos) e a linha do pregão no pé.
//    A home antiga (a frase do dia, o gráfico de 12 meses, os fatos) saiu daqui:
//    a tela é a do quadro;
//  - visitante e conta sem assinatura: as portas do site (HomeAbertoCartoes:
//    calculadora de preço teto, proventos da semana, rankings e o filme) e, em
//    texto, o que a Aportou é, as ferramentas e as perguntas (HomeSobre). O que a
//    home de antes dizia e o quadro não mostra fica numa sanfona fechada no fim
//    (o texto que o Google lê não some). Conta sem assinatura não vê carteira
//    nenhuma (veto do dono): o botão do azul vira o convite do teste;
//  - entrou e a assinatura não chegou ('carregando'): esqueleto dos cartões.
// O snapshot da assinatura não entra no HTML do servidor (a borda cacheia a
// página): quem entrou sai do servidor como 'carregando'. O Google vê a do
// visitante. SEO (title, metas, WebSite, BreadcrumbList) fica na página
// (index.vue); o FAQPage sai daqui, uma vez, para todo perfil.
import { avisosLiberados } from '~/utils/carteiraVisao'
import { estadoDoPregao } from '~/utils/pregao'

const { isAuthenticated, clearSession } = useAuthState()
const { perfil } = useMoldura()
const assinatura = useAssinatura()
const aviso = useAvisoDaCarteira()
// os onMounted antes de qualquer await (senão não registram)
const agora = ref<Date | null>(null)
onMounted(() => {
  agora.value = new Date()
  if (isAuthenticated.value) void assinatura.carregar()
})

useFaqSchema(MERCADO_FAQS)

// resumo da carteira (só logado; anônimo não dispara fetch). Token morto
// (401/403) → limpa a sessão AQUI e a página volta para a do visitante na mesma
// resposta SSR. Sem assinatura, o /portfolio responde 402 e o resumo é null.
const resumoData = isAuthenticated.value ? await useCarteiraResumo() : null
if (resumoData?.data.value?.unauthenticated) {
  clearSession() // Set-Cookie de limpeza sai na própria resposta SSR
}
const resumo = computed(() =>
  resumoData?.data.value && !resumoData.data.value.unauthenticated ? resumoData.data.value : null)

/** a tela da carteira: quem assina e tem carteira conectada */
const daCarteira = computed(() => perfil.value === 'assinante' && resumo.value?.state === 'patrimonio')
/** a tela aberta: visitante, conta sem assinatura e quem assina sem banco conectado */
const aberta = computed(() => perfil.value === 'visitante' || perfil.value === 'conta' || (perfil.value === 'assinante' && !daCarteira.value))

// os avisos do motor da carteira: só no cliente, para quem assina e tem carteira
watch(daCarteira, (sim) => { if (sim && import.meta.client) void aviso.consultar({ comItens: true }) }, { immediate: true })
// a regra da carteira: nada antes das 10h de um dia de pregão (avisosLiberados)
const liberado = computed(() => !!agora.value && avisosLiberados(estadoDoPregao(agora.value).estado))
const pontos = computed(() => (liberado.value ? aviso.itens.value : null))

// a linha do pé: de qual pregão são os preços (o dia do preço da carteira; fora dela, o do Ibovespa)
const { bolsa } = await useBolsaDoDia()
const diaDoPreco = computed(() => (daCarteira.value ? resumo.value?.dia?.priceDate : null) ?? bolsa.value?.ibov?.data ?? null)
const notaDoPe = computed(() => {
  const d = diaDoPreco.value
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return null
  const dt = new Date(`${d.slice(0, 10)}T12:00:00Z`)
  const semana = dt.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }).replace('-feira', '')
  return `Preços do pregão de ${semana}, ${dt.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}.`
})
</script>

<template>
  <div class="hct">
    <HomeAzul :resumo="resumo" :pontos="daCarteira && pontos?.length ? pontos.length : null" />

    <div class="hct__corpo">
      <template v-if="daCarteira">
        <h1 class="nu-sr-only">A sua carteira hoje</h1>
        <HomeCarteiraCartoes :resumo="resumo" :pontos="pontos" :consultado="aviso.consultado.value" :olhados="aviso.olhados.value" />
      </template>

      <template v-else-if="aberta">
        <HomeConviteCel v-if="perfil !== 'assinante'" />
        <HomeAbertoCartoes />
        <!-- os 2.000 cenários (10/12/2026): a chamada da assinatura fora da sanfona, logo depois das portas -->
        <AssinaturaCenarios de="inicio-cenarios" class="hct__cenarios" />
        <HomeSobre>
          <!-- a home de antes, fechada na sanfona: o como funciona, o que a Aportou não é, a bolsa do dia,
               os rankings e as ferramentas abertas (o texto e os links que o Google já lia) -->
          <HomeComoFunciona />
          <HomeOQueNaoE />
          <HomeBolsa />
          <HomeRankings />
          <HomeMais />
        </HomeSobre>
      </template>

      <!-- entrou e a assinatura não chegou: os três cartões em esqueleto, na altura dos prontos -->
      <div v-else class="hct__esq" aria-hidden="true">
        <h1 class="nu-sr-only">Início</h1>
        <NuSkeleton v-for="i in 3" :key="i" width="100%" height="176px" radius="card" />
      </div>

      <!-- o pé de conteúdo do site (NuPeMeta): o mesmo da carteira, do login e da /assinar -->
      <NuPeMeta v-if="notaDoPe" quieto class="hct__pe">{{ notaDoPe }}<template v-if="aberta"> A {{ MARCA.nome }} não é corretora e não recomenda compra ou venda.</template></NuPeMeta>
    </div>
  </div>
</template>

<style scoped>
.hct__corpo { padding: 26px var(--nu-coluna) var(--nu-respiro-pe); } /* 26px: das sugestões da conversa aos cartões, como no quadro */
.hct__esq { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.hct__pe { margin-top: var(--nu-respiro-bloco); }
.hct__cenarios { margin-top: 12px; }
@media (max-width: 1023px) {
  .hct__corpo { padding-top: 20px; padding-bottom: 24px; }
  .hct__esq { grid-template-columns: minmax(0, 1fr); gap: 12px; }
}
</style>
