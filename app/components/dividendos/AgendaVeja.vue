<script setup lang="ts">
// "Veja também" (D1Dividendos, 07/12/2026): as páginas irmãs, uma por linha.
// Segunda passada (08/12/2026): a lista do "Veja também" da base
// (NuVejaTambem forma="lista"), com o mesmo H2, os mesmos títulos e links.
const props = defineProps<{ links: { to: string, titulo: string, texto: string }[] }>()
const itens = computed(() => props.links.map((l) => ({ titulo: l.titulo, texto: l.texto, to: l.to })))
</script>

<template>
  <NuVejaTambem class="agv" forma="lista" nivel="h2" :itens="itens" :colunas="2" :regua="false" />
</template>

<style scoped>
.agv { min-width: 0; margin: 0; }
</style>
