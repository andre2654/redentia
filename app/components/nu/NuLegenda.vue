<script setup lang="ts">
/**
 * NuLegenda: a legenda de gráfico (segunda passada, 08/12/2026). A marca de 8px
 * (ou um traço de 14px: cheio, tracejado, pontilhado), o rótulo em 13px cinza
 * e o valor em tinta tabular. Um desenho só (eram três: ranking, borboleta,
 * linhas do benchmark; e os quadradinhos do P&L).
 *
 *   <NuLegenda :itens="[{ rotulo: 'Sua carteira', cor: 'var(--nu-blue)', valor: '+12,4%' }, { rotulo: 'CDI', cor: 'var(--nu-gray)', traco: 'tracejado' }]" />
 *
 * Props: itens ({ rotulo, cor, valor?, traco?: 'cheio' | 'tracejado' | 'pontilhado' }[]),
 * sobre (claro · escuro). É uma lista; o gráfico continua com o próprio resumo.
 */
withDefaults(defineProps<{
  itens: { rotulo: string; cor: string; valor?: string; traco?: 'cheio' | 'tracejado' | 'pontilhado' }[]
  sobre?: 'claro' | 'escuro'
}>(), { sobre: 'claro' })
</script>

<template>
  <ul class="nlg" :class="{ 'nlg--escuro': sobre === 'escuro' }">
    <li v-for="i in itens" :key="i.rotulo" class="nlg__item">
      <i class="nlg__marca" :class="i.traco && `nlg__marca--${i.traco}`" :style="{ '--nlg-cor': i.cor }" aria-hidden="true" />
      <span class="nlg__rotulo">{{ i.rotulo }}</span>
      <span v-if="i.valor" class="nlg__valor">{{ i.valor }}</span>
    </li>
  </ul>
</template>

<style scoped>
.nlg { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 0; padding: 0; list-style: none; font-size: 13px; line-height: 1.4; }
.nlg__item { display: inline-flex; align-items: center; gap: 7px; }
.nlg__marca { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--nlg-cor); }
.nlg__marca--cheio, .nlg__marca--tracejado, .nlg__marca--pontilhado { width: 14px; height: 0; border-radius: 0; background: none; border-top: 2px solid var(--nlg-cor); }
.nlg__marca--tracejado { border-top-style: dashed; }
.nlg__marca--pontilhado { border-top-style: dotted; }
.nlg__rotulo { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.nlg__valor { color: var(--nu-ink); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.nlg--escuro .nlg__rotulo { color: var(--nu-on-dark-2); }
.nlg--escuro .nlg__valor { color: var(--nu-creme); }
</style>
