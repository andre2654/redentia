<script setup lang="ts">
// O painel calmo do documento: fundo quente, sem sombra, com o nome do painel
// num rótulo pequeno em caixa alta e, à direita, o nome das colunas.
defineProps<{ rotulo: string }>()
</script>

<template>
  <div class="dpn">
    <div class="dpn__cab"><span>{{ rotulo }}</span><span v-if="$slots.colunas" class="dpn__cols"><slot name="colunas" /></span></div>
    <slot />
  </div>
</template>

<style scoped>
/* o painel creme dentro do cartão branco (.nu-painel, identidade-nova §1): rótulo 14/600 cinza, sem caixa alta */
.dpn { padding: 20px 24px; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); min-width: 0; }
.dpn__cab { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 8px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.dpn__cols { display: flex; flex: none; }
@media (max-width: 640px) { .dpn { padding: 16px; } }
</style>
