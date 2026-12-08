<script setup lang="ts">
/**
 * "Outros rankings" (R1Rankings): cartões brancos que são links de verdade
 * para as páginas de ranking. Quem escolhe os nove é irmaosDoRanking
 * (rankingCalmo.ts). Segunda passada (08/12/2026): é o NuVejaTambem da base em
 * grade (NuCartaoLink), com o título no mesmo H2 de antes.
 */
import type { PaginaDeRanking } from '~/utils/rankingCalmo'

const props = withDefaults(defineProps<{ itens: PaginaDeRanking[]; titulo?: string }>(), { titulo: 'Outros rankings' })
const itensDoBloco = computed(() => props.itens.map((it) => ({ titulo: it.rotulo, texto: it.resumo, to: it.to })))
</script>

<template>
  <NuVejaTambem forma="grade" :titulo="titulo" nivel="h2" :itens="itensDoBloco" :regua="false" class="rir" />
</template>
