<script setup lang="ts">
// O fecho da tese (11/11/2026, docs/aportou/tese.md), na segunda passada
// (08/12/2026) o fecho do site: o MercadoFecho (cartão branco, título de seção,
// apoio, um botão e a linha "Tese é estudo…").
//  - visitante: "Criar conta grátis" leva ao /login com a volta para esta tese
//    (o mesmo destino do seguir de sempre, useThesisFollow), em carvão: o azul
//    da tela é o do muro da lista de ativos. A regra de quando o painel aparece
//    (`painel`) é a de antes (o H2 do fecho não some do HTML);
//  - quem entrou: "Acompanhar esta tese" segue/deixa de seguir aqui mesmo (um
//    clique, aria-pressed). O MercadoFecho só sabe navegar, então este caso usa
//    as mesmas medidas e classes do cartão dele, com o botão carvão (o azul da
//    tela é da conta, não do seguir).
// `painel: false` deixa só o aviso, no pé de conteúdo da base (NuPeMeta).
const props = withDefaults(defineProps<{ following: boolean; pending: boolean; visitante: boolean; slug: string; painel?: boolean }>(), { painel: true })
const emit = defineEmits<{ acompanhar: [] }>()
const AVISO = 'Tese é estudo, não é recomendação de compra ou venda.'
const paraEntrar = computed(() => `/login?redirect=${encodeURIComponent(`/tese/${props.slug}`)}`)
</script>

<template>
  <MercadoFecho
    v-if="painel && visitante"
    rotulo="Acompanhar" variante="carvao" :primary="{ label: 'Criar conta grátis', to: paraEntrar }" :aviso="`Grátis, sem cartão de crédito. ${AVISO}`"
    class="tfe"
  >
    <template #title>Acompanhe esta tese.</template>
    <template #subtitle>A tese é revalidada todo dia pela Aportou. Acompanhe e receba alertas.</template>
  </MercadoFecho>

  <section v-else-if="painel" class="tfe tfe--conta">
    <div v-revelar class="tfe__cartao nu-cartao-b">
      <div class="tfe__texto">
        <p class="nu-secao__rotulo">Acompanhar</p>
        <h2 class="nu-secao__titulo tfe__h2">Acompanhe esta tese.</h2>
        <p class="nu-secao__dek tfe__p">A tese é revalidada todo dia pela Aportou. Acompanhe e receba alertas.</p>
        <p class="tfe__aviso">{{ AVISO }}</p>
      </div>
      <div class="tfe__acao">
        <NuBotaoSeta
          :variante="following ? 'contorno' : 'carvao'" tamanho="m" :aria-pressed="following" :aria-busy="pending || undefined"
          @click="emit('acompanhar')"
        >{{ following ? 'Acompanhando' : 'Acompanhar esta tese' }}</NuBotaoSeta>
      </div>
    </div>
  </section>

  <NuPeMeta v-else regua fim class="tfe__so" :aviso="AVISO" />
</template>

<style scoped>
/* as medidas do MercadoFecho (respiro de seção, cartão com 32 por dentro) */
.tfe--conta { padding: var(--nu-respiro-secao) var(--nu-coluna); }
.tfe__cartao {
  padding: clamp(24px, 3vw, 32px); display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap;
}
.tfe__texto { flex: 1 1 440px; min-width: min(300px, 100%); display: flex; flex-direction: column; gap: 8px; }
.tfe__h2 { max-width: 24ch; }
.tfe__p { max-width: 52ch; }
.tfe__aviso { margin: 4px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.tfe__acao { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.tfe__so { margin-top: 48px; }
@media (max-width: 560px) {
  .tfe__cartao { padding: 20px; }
  .tfe__acao, .tfe__acao :deep(.nbs) { width: 100%; }
  .tfe__acao :deep(.nbs) { display: flex; }
}
</style>
