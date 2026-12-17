<script setup lang="ts">
defineProps<{ espera: number; ocupado: boolean; celular?: boolean }>()
const emit = defineEmits<{ trocar: []; reenviar: [] }>()
</script>

<template>
  <div class="reenvio">
    <button type="button" :disabled="ocupado" @click="emit('trocar')">{{ celular ? 'Trocar número' : 'Trocar e-mail' }}</button>
    <button type="button" :disabled="espera > 0 || ocupado" @click="emit('reenviar')">{{ espera ? 'Reenviar em ' + espera + ' s' : 'Reenviar código' }}</button>
  </div>
</template>

<style scoped>
.reenvio { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; column-gap: 8px; }
.reenvio button { cursor: pointer; min-height: 44px; border: 0; padding: 0; background: none; color: var(--nu-blue-text); font: 600 15px var(--nu-font); }
.reenvio button:enabled:hover { text-decoration: underline; text-underline-offset: 4px; }
.reenvio button:disabled { cursor: default; font-weight: 400; color: var(--nu-hn-cinza); font-variant-numeric: tabular-nums; }
.reenvio button:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
@media (max-width: 350px) { .reenvio button { font-size: 14px; } }
</style>
