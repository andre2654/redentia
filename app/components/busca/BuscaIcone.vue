<script setup lang="ts">
import type { IconeDaBusca } from '~/utils/buscaPaginas'

defineProps<{ nome: IconeDaBusca }>()
const desenhos: Record<IconeDaBusca, string> = {
  calc: 'M6 2.5h12q2 0 2 2v15q0 2-2 2H6q-2 0-2-2v-15q0-2 2-2ZM8 7h8M8 11h.1m3.9 0h.1m3.9 0h.1M8 14.5h.1m3.9 0h.1m3.9 0V18M8 18h.1m3.9 0h.1',
  ranking: 'M3 20h18M5 16V9h4v7m1 0V4h4v12m1 0v-5h4v5',
  calendario: 'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2ZM3 9h18M8 2v4M16 2v4M8 14h3m4 0h1',
  livro: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  tese: 'M4 4q0-1 1-1h14q1 0 1 1v16q0 1-1 1H5q-1 0-1-1ZM8 8h8M8 12h8M8 16h4',
  tesouro: 'M3 9h18L12 3ZM5 12v5m5-5v5m4-5v5m5-5v5M3 21h18',
  noticia: 'M6 4h15v14q0 3-3 3H5q-3 0-3-3V9h4Zm0 5v9M10 8h7M10 12h7M10 16h4',
  setor: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  pergunta: 'M3 6q0-3 3-3h12q3 0 3 3v9q0 3-3 3h-9l-6 4Z',
  pagina: 'M5 19 19 5M5 5h14v14',
  imposto: 'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2ZM9 9h6m-6 4h4',
  acoes: 'M2 17l7-7 4 4 8-9M14 5h7v7',
  dy: 'M4 20 20 4M7 4a3 3 0 1 0 .01 0M17 14a3 3 0 1 0 .01 0',
  juros: 'M3 19h18M4 15Q15 15 19 4M13 6l6-2 2 6',
}
</script>
<template>
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="desenhos[nome]" />
  </svg>
</template>
