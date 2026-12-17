<script setup lang="ts">
// Cada leitura tem endereço próprio para o índice e os avisos.
defineProps<{ titulo: string; id: string }>()
</script>

<template>
  <section :id="id" class="leitura" :aria-labelledby="id + '-titulo'" data-clarity-mask="true">
    <h3 :id="id + '-titulo'" class="leitura__titulo">{{ titulo }}</h3>
    <slot />
  </section>
</template>

<style scoped>
.leitura { min-width: 0; container: leitura / inline-size; scroll-margin-top: calc(var(--nuh-h,72px) + 76px); }
.leitura__titulo {
  margin: 0 0 18px; color: var(--nu-hn-tinta);
  font: 300 clamp(27px,3.2cqi,36px)/1.08 var(--nu-hn-serifa); letter-spacing: -.035em;
  text-wrap: balance;
}
</style>
