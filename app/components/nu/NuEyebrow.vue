<script setup lang="ts">
// O eyebrow da Aportou: o corte azul do "t" + o rótulo. Segunda passada
// (08/12/2026): sem caixa alta espaçada (14px 600, em sentença; .nu-eyebrow em
// base.css). Use pouco: o canvas quase não usa; o rótulo comum é .nu-secao__rotulo.
// `claro` é para fundo carvão ou azul: letra branca, corte no cobalto que lê
// sobre escuro (ou branco, sobre o gradiente azul, com `sobre="azul"`). Sobre
// a sálvia (`sobre="salvia"`) a letra fica carvão e o corte também: o cobalto
// não separa do verde.
withDefaults(defineProps<{ como?: string; sobre?: 'claro' | 'escuro' | 'azul' | 'salvia' }>(), { como: 'span', sobre: 'claro' })
</script>

<template>
  <component :is="como" class="nu-eyebrow" :class="{ 'nu-eyebrow--claro': sobre === 'escuro' || sobre === 'azul' }">
    <MarcaCorte :cor="sobre === 'azul' ? 'var(--nu-white)' : sobre === 'escuro' ? 'var(--nu-blue-on-dark)' : sobre === 'salvia' ? 'var(--nu-ink)' : 'var(--nu-blue)'" />
    <span><slot /></span>
  </component>
</template>
