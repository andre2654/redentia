<script setup lang="ts">
// O pé das calculadoras (segunda passada, 08/12/2026): desenha o NuPeMeta, o pé
// de conteúdo do site (um fio, a fonte à esquerda, "Atualizado em dd/mm/aaaa" à
// direita). A faixa de antes ("Calculadora · X" + os chips "100% gratuito",
// "Cálculo instantâneo"… com pontinhos coloridos) saiu: era enfeite, repetia o
// convite logo acima e não é H2, H3 nem parágrafo de conteúdo.
// `label` e `chips` continuam aceitos e NÃO desenham nada (as páginas trocam aos
// poucos). `updated` (o texto "30 de abril de 2026") vira dd/mm/aaaa.
// Slot: a fonte e a metodologia ("Cálculos baseados na regra dos 4%…").
// A régua: fora do .cpa-corpo o pé leva a margem da coluna; dentro dele
// (`.cpa-pe .cms`) a margem é a do corpo.
defineProps<{
  /** aceito e ignorado (saiu na segunda passada) */
  label?: string
  /** aceito e ignorado (saiu na segunda passada) */
  chips?: string[]
  /** "30 de abril de 2026" (o texto de antes) */
  updated?: string
  /** ou a data direto: Date ou ISO */
  atualizado?: Date | string
  voltar?: string
  voltarRotulo?: string
}>()
</script>

<template>
  <NuPeMeta class="cms" :atualizado="atualizado ?? updated" :voltar="voltar" :voltar-rotulo="voltarRotulo">
    <template v-if="$slots.default" #default><slot /></template>
  </NuPeMeta>
</template>

<style scoped>
.cms { padding: 0 var(--nu-coluna) var(--nu-respiro-pe); }
</style>
