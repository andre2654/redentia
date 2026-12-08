<script setup lang="ts">
// O fecho da tese (11/11/2026, docs/aportou/tese.md): UM painel azul só, no
// fim da página, para acompanhar a tese (quem entrou) ou criar a conta (o
// visitante), e a linha que diz o que uma tese é. O comportamento do botão é o
// de seguir de sempre (useThesisFollow, na página): o visitante vai ao /login
// com a volta para esta tese.
// `painel: false` deixa só o aviso (o convite do visitante já está logo acima)
// Robustez (11/11/2026): o painel entra ao rolar (v-revelar), na coluna de 1240.
withDefaults(defineProps<{ following: boolean; pending: boolean; visitante: boolean; painel?: boolean }>(), { painel: true })
const emit = defineEmits<{ acompanhar: [] }>()
</script>

<template>
  <section class="tfe" :class="{ 'tfe--so': !painel }">
    <div v-if="painel" v-revelar class="tfe__painel nu-cartao-b">
      <div class="tfe__texto">
        <p class="nu-secao__rotulo">Acompanhar</p>
        <h2 class="tfe__h2">Acompanhe esta tese.</h2>
        <p class="tfe__p">A tese é revalidada todo dia pela Aportou. Acompanhe e receba alertas.</p>
      </div>
      <div class="tfe__acao">
        <NuBotaoSeta variante="carvao" tamanho="m" :aria-pressed="visitante ? undefined : following" :aria-busy="pending || undefined" @click="emit('acompanhar')">
          {{ visitante ? 'Criar conta grátis' : following ? 'Acompanhando' : 'Acompanhar esta tese' }}
        </NuBotaoSeta>
        <span v-if="visitante" class="tfe__micro">Grátis, sem cartão de crédito</span>
      </div>
    </div>
    <p class="tfe__aviso">Tese é estudo, não é recomendação de compra ou venda.</p>
  </section>
</template>

<style scoped>
/* repasse (07/12/2026): o painel azul virou o cartão branco do canvas, com o
   botão carvão (seguir é ação forte que não é compra; o azul é o do convite) */
.tfe {
  background: var(--nu-page);
  padding: var(--nu-respiro-secao) var(--nu-coluna) var(--nu-respiro-secao);
}
.tfe__painel {
  padding: clamp(24px, 3vw, 32px); display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap;
}
.tfe__texto { position: relative; flex: 1 1 420px; min-width: min(280px, 100%); }
.tfe__h2 { margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }
.tfe__p { margin: 8px 0 0; max-width: 52ch; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.tfe__acao { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.tfe__micro { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.tfe--so { padding-top: 0; }
.tfe--so .tfe__aviso { margin-top: 0; }
.tfe__aviso { margin: 20px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); text-align: center; }
@media (max-width: 560px) {
  .tfe__acao, .tfe__acao :deep(.nbs) { width: 100%; }
  .tfe__acao :deep(.nbs) { display: flex; }
}

</style>
