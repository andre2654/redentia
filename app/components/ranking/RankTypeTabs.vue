<script setup lang="ts">
// Filtro de tipo (Todos/Ações/FIIs/BDRs) com value semântico RankingTypeFilter
// e opções condicionais a meta.types. A troca vive no useRanking.setType (?type=
// na URL, sem reload, deep-linkável). Segunda passada (08/12/2026): é o
// NuFiltro da base (a mesma pílula da agenda e das ações que pagam): filtrar
// uma lista é pílula, modo e período é o trilho. Enquanto a lista nova chega
// (`ocupado`), as outras opções ficam desabilitadas e a escolha não muda.
import type { RankingAssetType, RankingTypeFilter } from '~/types/rankings'

const props = defineProps<{
  types: RankingAssetType[]
  modelValue: RankingTypeFilter
  /** a lista do tipo escolhido ainda está chegando */
  ocupado?: boolean
}>()
const emit = defineEmits<{ (e: 'update:modelValue', v: RankingTypeFilter): void }>()

const LABELS: Record<RankingAssetType, string> = { acoes: 'Ações', fiis: 'FIIs', bdrs: 'BDRs' }

const opcoes = computed(() => [
  { valor: 'todos' as RankingTypeFilter, rotulo: 'Todos' },
  ...props.types.map((t) => ({ valor: t as RankingTypeFilter, rotulo: LABELS[t] })),
].map((o) => ({ ...o, desabilitada: !!props.ocupado && o.valor !== props.modelValue })))
</script>

<template>
  <NuFiltro :opcoes="opcoes" :model-value="modelValue" rotulo="Filtrar tipo de ativo" :aria-busy="ocupado || undefined" @update:model-value="emit('update:modelValue', $event as RankingTypeFilter)" />
</template>
