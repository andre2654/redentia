<script setup lang="ts">
import {
  GRAFICOS_DESCRICAO,
  GRAFICOS_PATH,
  GRAFICOS_TITULO,
  AVISO,
  datasetsJsonLd,
  type Grafico,
} from '~/utils/graficos'

const { data } = await useAsyncData('graficos', () => $fetch<{ graficos: Grafico[], dateModified: string | null }>('/api/graficos'))
const graficos = computed(() => data.value?.graficos ?? [])
const origin = useSiteOrigin()

usePageSeo({
  title: GRAFICOS_TITULO,
  description: GRAFICOS_DESCRICAO,
  path: GRAFICOS_PATH,
  dateModified: computed(() => data.value?.dateModified ?? null),
  structuredData: datasetsJsonLd(origin, graficos.value),
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Gráficos', path: GRAFICOS_PATH },
  ],
})
</script>

<template>
  <div class="gr">
    <!-- topo azul curto (repasse da identidade, 07/12/2026): a trilha, o H1 e o texto de sempre -->
    <MercadoAzul
      rotulo="Gráficos"
      :trilha="[{ rotulo: 'Gráficos' }]"
      titulo="Números para citar."
      lead="CDI líquido, proventos com pagamento nesta semana e FIIs ordenados por dividend yield. Atualizam todo dia. Uso livre com crédito."
    />
    <p class="gr-aviso">{{ AVISO }}</p>
    <div v-for="grafico in graficos" :key="grafico.id" class="gr-banda">
      <GraficoPainel :grafico="grafico" />
    </div>
    <p v-if="!graficos.length" class="gr-vazio">Os dados destas séries não estão disponíveis agora.</p>
  </div>
</template>

<style scoped>
/* repasse da identidade (07/12/2026): sem hex nem faixas alternadas; cada
   gráfico é um cartão branco na coluna da moldura */
.gr { overflow-wrap: break-word; padding-bottom: var(--nu-respiro-pe); }
.gr-aviso, .gr-vazio {
  margin: 0; padding: calc(var(--nu-respiro-bloco) / 2) var(--nu-coluna) 0;
  color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.5;
}
.gr-vazio { padding-bottom: 72px; font-weight: var(--nu-w-texto); }
.gr-banda { padding: 0 var(--nu-coluna); margin-top: var(--nu-respiro-titulo); }
.gr-banda + .gr-banda { margin-top: var(--nu-respiro-bloco); }
</style>
