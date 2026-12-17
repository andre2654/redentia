<script setup lang="ts">
// Filtro de tipo (Todos/Ações/FIIs/BDRs) com value semântico RankingTypeFilter
// e tabs condicionais a meta.types. A troca vive no useRanking.setType (?type=
// na URL, sem reload, deep-linkável). Desde a 2ª rodada da Aportou
// (11/11/2026) é o trilho da base (NuTrilho): creme, com a escolhida na pílula
// carvão que desliza até a nova. Robustez (11/11/2026): enquanto a lista nova
// chega (`ocupado`), o trilho segura a escolha (aria-busy) e não aceita outra.
import type { RankingAssetType, RankingTypeFilter } from '~/types/rankings'

const props = defineProps<{
  types: RankingAssetType[]
  modelValue: RankingTypeFilter
  /** a lista do tipo escolhido ainda está chegando */
  ocupado?: boolean
}>()
const emit = defineEmits<{ (e: 'update:modelValue', v: RankingTypeFilter): void }>()

const LABELS: Record<RankingAssetType, string> = { acoes: 'Ações', fiis: 'FIIs', bdrs: 'BDRs' }

const tabs = computed(() => [
  { valor: 'todos' as RankingTypeFilter, rotulo: 'Todos' },
  ...props.types.map((t) => ({ valor: t as RankingTypeFilter, rotulo: LABELS[t] })),
])
</script>

<template>
  <div class="rtt">
    <NuTrilho :opcoes="tabs" :model-value="modelValue" :ocupado="ocupado" rotulo="Filtrar tipo de ativo" @update:model-value="emit('update:modelValue', $event)" />
    <RankFiltro :opcoes="tabs" :model-value="modelValue" :ocupado="ocupado" rotulo="Filtrar tipo de ativo" @update:model-value="emit('update:modelValue', $event)" />
  </div>
</template>

<style scoped>
.rtt :deep(select) { display:none; }
@media(max-width:620px) {
  .rtt :deep(.ntr) { display:none; }
  .rtt :deep(select) { display:block; }
}
</style>
