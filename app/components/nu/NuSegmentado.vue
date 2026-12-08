<script setup lang="ts">
/**
 * NuSegmentado: o seletor segmentado da Aportou (segunda passada, 08/12/2026).
 * É o NuTrilho com outro nome (um componente só): trilho creme com o fio do
 * painel, a escolhida branca com a sombra do cartão (o C5Calc), a pílula que
 * desliza, rolagem de lado quando não cabe. Para modo, período, aba e os
 * valores prontos de calculadora. Filtro de lista (Todos · Ações · FIIs) é o
 * NuFiltro. A API é a do NuTrilho (opcoes, v-model, tom, tamanho, rotulo,
 * largo, papel, idBase, ocupado).
 *
 *   <NuSegmentado v-model="modo" :opcoes="[{ valor: 'mes', rotulo: 'Por mês' }, …]" rotulo="Ver por" tamanho="p" />
 */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <NuTrilho v-bind="($attrs as any)" />
</template>
