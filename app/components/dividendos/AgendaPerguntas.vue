<script setup lang="ts">
// "Perguntas sobre a agenda" (D1Dividendos, 07/12/2026). Segunda passada
// (08/12/2026): a seção de perguntas do site (NuSecaoFaq), sem a
// reimplementação de antes. O FAQPage sai daqui, com o mesmo texto que a
// página mostra (useFaqSchema); a seção não emite o dela (schema=false), para
// a página ter um FAQPage só.
import type { FaqAgenda } from '~/utils/agendaDividendos'

const props = withDefaults(defineProps<{ itens: FaqAgenda[], titulo?: string }>(), { titulo: 'Perguntas sobre a agenda' })

useFaqSchema(props.itens)
</script>

<template>
  <NuSecaoFaq class="agp" :titulo="titulo" :itens="itens" :schema="false" nivel-pergunta="h3" />
</template>

<style scoped>
.agp { min-width: 0; margin: 0; padding: 0; }
</style>
