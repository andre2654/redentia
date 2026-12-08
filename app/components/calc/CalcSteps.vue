<script setup lang="ts">
// Os passos educacionais das calculadoras ("Como usar a calculadora de X").
// Segunda passada (08/12/2026): o cartão de raio 32 com o trilho azul que
// enchia com a rolagem e os números "01" de 29px em 800 saíram; é o NuPassos da
// base (o desenho da AssinaturaCobranca: ponto de 28 com o número, trilho de
// 2px, título 17/600, texto 15 cinza). O título de cada passo segue em h4 e o
// texto segue com o HTML local (strong), como o conteúdo de antes.
const props = defineProps<{ steps: { title?: string; html: string }[] }>()
const passos = computed(() => props.steps.map((s) => ({ titulo: s.title, texto: s.html })))
</script>

<template>
  <div class="cst">
    <NuPassos :passos="passos" tag="h4" html />
  </div>
</template>

<style scoped>
.cst { padding-top: 8px; }
</style>
