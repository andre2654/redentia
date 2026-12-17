<script setup lang="ts">
import type { LinhaAcaoDividendo } from '~/utils/acoesDividendos'

const props = defineProps<{ itens: LinhaAcaoDividendo[]; posicoes?: Set<number>; mensal?: boolean }>()
const linhas = computed(() => props.itens.map(item => {
  const dy = { rotulo: 'DY em 12 meses', valor: item.dyTexto ?? '—' }
  const meses = { rotulo: 'Meses com pagamento', valor: item.mesesTexto }
  return {
    ticker: item.ticker, nome: item.nome,
    numeros: [
      ...(props.mensal ? [meses, dy] : [dy, meses]),
      { rotulo: 'Último pagamento', valor: item.ultimoTexto ?? '—' },
      { rotulo: 'Setor', valor: item.setor ?? '—' },
      { rotulo: 'Pregão', valor: item.pregao ?? '—' },
    ],
  }
}))
</script>

<template>
  <RecorteLista :itens="linhas" :posicoes="posicoes" :rotulo="mensal ? 'Meses com pagamento' : 'Dividend yield'">
    <template #links="{ item }">
      <NuxtLink :to="`/dividendos/${item.ticker}`">Dividendos</NuxtLink>
      <NuxtLink :to="`/asset/${item.ticker}`">Ativo</NuxtLink>
    </template>
  </RecorteLista>
</template>
