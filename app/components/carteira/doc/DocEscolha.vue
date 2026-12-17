<script setup lang="ts">
// Um controle nativo, com o nome da escolha visível mesmo quando ocupa duas linhas.
defineProps<{ rotulo: string; texto: string }>()
const modelo = defineModel<string>({ required: true })
</script>

<template>
  <label class="escolha">
    <span aria-hidden="true">{{ texto }}</span>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    <select v-model="modelo" :aria-label="rotulo"><slot /></select>
  </label>
</template>

<style scoped>
.escolha { position: relative; display: inline-flex; align-items: center; gap: 8px; max-width: 100%; min-height: 44px; border-radius: 6px; color: var(--nu-blue-text); font: 550 16px/1.35 var(--nu-font); }
.escolha:hover span { text-decoration: underline; text-underline-offset: 4px; }
.escolha:focus-within { outline: 2px solid currentColor; outline-offset: 3px; }
svg { flex: none; }
select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; font-size: 16px; cursor: pointer; }
</style>
