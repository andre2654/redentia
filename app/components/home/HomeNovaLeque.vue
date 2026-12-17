<script setup lang="ts">
import type { LequeDaHome } from '~/content/home/leques'
defineProps<{ dados: LequeDaHome }>()
</script>

<template>
  <!-- As legendas e os três percentis ficam em HTML, legíveis mesmo em 320 px. -->
  <svg class="hn-lq" :viewBox.attr="`0 0 ${dados.w} ${dados.h}`" aria-hidden="true">
    <line v-for="x in dados.anos" :key="`g${x}`" class="hn-lq__grade" :x1.attr="x" :y1.attr="dados.topo" :x2.attr="x" :y2.attr="dados.base + 6" />
    <path v-for="(d, i) in dados.finos" :key="`f${i}`" :d="d" class="hn-lq__fino" :class="`hn-lq__fino--${i + 1}`" />
    <path v-for="(d, i) in dados.q" :key="`q${i}`" :d="d" class="hn-lq__forte" :class="{ 'hn-lq__forte--meio': i === 1 }" />
    <!-- o ponto de luz de onde tudo nasce -->
    <circle class="hn-lq__halo" :cx.attr="dados.hoje[0]" :cy.attr="dados.hoje[1]" r="22" />
    <circle class="hn-lq__ponto" :cx.attr="dados.hoje[0]" :cy.attr="dados.hoje[1]" r="7" />
  </svg>
</template>

<style scoped>
.hn-lq { display: block; width: 100%; height: auto; }
.hn-lq__grade { stroke: var(--nu-hn-claro-08); stroke-width: 1; }
.hn-lq__fino { fill: none; stroke-width: 1.2; stroke-opacity: .4; stroke-linejoin: round; }
.hn-lq__fino--1 { stroke: var(--nu-hn-leque-1); }
.hn-lq__fino--2 { stroke: var(--nu-hn-leque-2); }
.hn-lq__fino--3 { stroke: var(--nu-hn-leque-3); }
.hn-lq__fino--4 { stroke: var(--nu-hn-leque-4); }
.hn-lq__fino--5 { stroke: var(--nu-hn-leque-5); }
.hn-lq__forte { fill: none; stroke: var(--nu-hn-branco); stroke-width: 1.4; stroke-opacity: .95; stroke-linejoin: round; stroke-linecap: round; }
.hn-lq__forte--meio { stroke-width: 2; stroke-opacity: 1; }
.hn-lq__halo { fill: var(--nu-hn-sol); fill-opacity: .18; }
.hn-lq__ponto { fill: var(--nu-hn-branco); }
</style>
