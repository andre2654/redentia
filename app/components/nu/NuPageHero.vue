<script setup lang="ts">
// Hero de página (eyebrow + H1 gigante + subtítulo + slot de tabs/ações) —
// anatomia compartilhada das telas Nu (Notícias; Guias e Calculadoras reusam).
// size="lg": escala do hub /guias (H1 até 88px, paddings maiores, tabs a 38px).
//
// APORTOU (11/11/2026): o hero senta no creme da página, em continuidade com o
// topo e a régua (não é mais uma faixa de outro creme); o eyebrow é o da marca
// (o corte azul + caixa alta espaçada), o H1 vai em 800 com a entrelinha
// apertada e o subtítulo vira o lead da marca. Estrutura, textos e slots iguais.
// ROBUSTEZ (11/11/2026): a coluna do site (--nu-coluna), o título no tracking de
// exibição e a entrada em token (520ms na curva de saída). Tamanhos iguais.
defineProps<{ eyebrow: string; subtitle?: string; size?: 'lg' }>()
</script>

<template>
  <div class="nph" :class="{ 'nph--lg': size === 'lg' }">
    <div v-if="$slots.trilha" class="nph__trilha"><slot name="trilha" /></div>
    <NuEyebrow como="div" class="nph__eyebrow">{{ eyebrow }}</NuEyebrow>
    <h1 class="nph__title"><slot name="title" /></h1>
    <div v-if="subtitle" class="nph__sub">{{ subtitle }}</div>
    <div v-if="$slots.default" class="nph__actions"><slot /></div>
  </div>
</template>

<style scoped>
.nph {
  background: var(--nu-page);
  padding: clamp(24px, 3.6vw, 54px) var(--nu-coluna) clamp(20px, 2.8vw, 36px);
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) both;
}
.nph__trilha { margin: 0 0 6px; }
.nph__title {
  margin: 14px 0 0; color: var(--nu-hn-tinta); text-wrap: balance;
  font: 300 clamp(38px, 5vw, 68px)/1.04 var(--nu-hn-serifa); letter-spacing: -.025em;
}
.nph__sub {
  color: var(--nu-hn-cinza-2); font-size: clamp(16px, 1.4vw, 19px); font-weight: 400;
  line-height: 1.45; margin-top: 12px; max-width: 64ch; text-wrap: pretty;
}
.nph__actions { margin-top: 20px; }
@media (prefers-reduced-motion: reduce) { .nph { animation: none; } }
</style>
