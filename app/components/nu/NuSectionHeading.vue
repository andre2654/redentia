<script setup lang="ts">
// Cabeçalho de seção: o eyebrow da marca (o corte azul + caixa alta, opcional),
// o h2 em 800 e o dek. Aportou, 11/11/2026: o eyebrow era um texto azul em
// caixa baixa; agora é o NuEyebrow. Slots permitem <br> no título.
// `id` vai no h2 (para a seção apontar com aria-labelledby).
// Identidade nova (07/12/2026): o título de seção do canvas, 30px/500 (24 no
// celular), e o dek cinza de 17px, 8px abaixo.
// Segunda passada (08/12/2026): o `eyebrow` sai como o rótulo do canvas
// (.nu-secao__rotulo: 14px 600 azul, em sentença, sem a bandeirinha nem a caixa alta).
defineProps<{ eyebrow?: string; dark?: boolean; id?: string }>()
</script>

<template>
  <div>
    <div v-if="eyebrow" class="nu-secao__rotulo nsh__rotulo" :class="{ 'nsh__rotulo--dark': dark }">{{ eyebrow }}</div>
    <h2 :id="id" class="nsh__title" :class="{ 'nsh__title--dark': dark, 'nsh__title--after-eyebrow': eyebrow }">
      <slot />
    </h2>
    <div v-if="$slots.dek" class="nsh__dek" :class="{ 'nsh__dek--dark': dark }">
      <slot name="dek" />
    </div>
  </div>
</template>

<style scoped>
.nsh__title {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.nsh__title--after-eyebrow { margin: 8px 0 0; }
.nsh__rotulo--dark { color: var(--nu-blue-soft); }
.nsh__title--dark { color: var(--nu-cream-text); }
.nsh__dek {
  color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto);
  line-height: 1.6; margin-top: 8px; max-width: 720px;
}
.nsh__dek :deep(strong) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.nsh__dek--dark { color: var(--nu-cream-text-70); }
.nsh__dek--dark :deep(strong) { color: var(--nu-cream-text); }
</style>
