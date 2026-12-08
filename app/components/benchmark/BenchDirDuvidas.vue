<script setup lang="ts">
// Fim do /benchmark-ia: as dúvidas na seção de perguntas do site (NuSecaoFaq,
// segunda passada 08/12/2026: sem o "Perguntar à IA", a conversa mora no canto)
// e o aviso legal no pé de conteúdo (NuPeMeta). O id "metodologia" é o destino
// do "Como medimos" do topo e do último item da faixa de seções.
import { BENCH_DISCLAIMER } from '~/content/benchmark-ia/metodologia'
import type { NuFaqItem } from '~/types/market'

defineProps<{ faq: NuFaqItem[] }>()
</script>

<template>
  <div id="metodologia" class="bdu">
    <NuSecaoFaq rotulo="Como medimos" titulo="Ficou com alguma dúvida?" dek="Como o ranking é feito, o que ele mede e o que ele não diz." :itens="faq" lado />
    <NuPeMeta class="bdu__aviso">{{ BENCH_DISCLAIMER }}</NuPeMeta>
  </div>
</template>

<style scoped>
.bdu { scroll-margin-top: 56px; padding: 0 var(--nu-coluna) var(--nu-respiro-pe); background: var(--nu-page); }
</style>
