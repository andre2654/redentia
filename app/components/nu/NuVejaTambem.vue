<script setup lang="ts">
// O mesmo "Veja também" do /asset, na coluna das páginas de calculadora,
// proventos e quanto rende. Os chips quebram a linha; nada flutua por cima.
defineProps<{ links: { href: string; label: string }[] }>()
</script>

<template>
  <section v-if="links.length" class="nvt">
    <AtivoVejaTambem :links="links" />
  </section>
</template>

<style scoped>
.nvt {
  /* identidade nova (07/12/2026): na régua da coluna (a mesma do azul e das seções) */
  padding: clamp(40px, 5vw, 64px) var(--nu-coluna) clamp(48px, 6vw, 72px);
}
</style>
