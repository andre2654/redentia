<script setup lang="ts">
/**
 * NuArtigoTopo: o topo de artigo (segunda passada, 08/12/2026), para as
 * páginas que não têm azul (um guia, um verbete, uma tese, a metodologia, os
 * textos legais). Junta o NuArticleHero, o LegalHero e o topo do verbete: a
 * migalha, o H1 em --nu-fs-artigo (um tamanho só), o dek, a linha de meta
 * ("Atualizado em…", "13 min de leitura") e o fio na régua da coluna.
 *
 *   <NuArtigoTopo :migalha="[{ rotulo: 'Guias', to: '/guias' }, { rotulo: 'Renda fixa' }]"
 *     titulo="CDB, LCI e LCA: qual rende mais" dek="…" meta="Atualizado em 04/08/2026 · 13 min de leitura">
 *     <template #autor>…</template>
 *   </NuArtigoTopo>
 *
 * Props: migalha (itens da NuMigalha), titulo (vai no h1; ou o slot `titulo`), dek (ou
 * slot `dek`), meta (texto da linha de baixo), regua (padrão: sim; o topo leva a margem
 * da coluna). Slots: `titulo`, `dek`, `autor` (à esquerda da meta), `lado` (à direita do título).
 */
withDefaults(defineProps<{
  migalha?: { rotulo: string; to?: string }[]
  titulo?: string
  dek?: string
  meta?: string
  regua?: boolean
}>(), { regua: true })
</script>

<template>
  <header class="nat" :class="{ 'nat--regua': regua }">
    <NuMigalha v-if="migalha?.length" :itens="migalha" class="nat__migalha" />
    <div class="nat__corpo">
      <div class="nat__textos">
        <h1 class="nat__h1"><slot name="titulo">{{ titulo }}</slot></h1>
        <div v-if="dek || $slots.dek" class="nat__dek"><slot name="dek">{{ dek }}</slot></div>
      </div>
      <div v-if="$slots.lado" class="nat__lado"><slot name="lado" /></div>
    </div>
    <div v-if="meta || $slots.autor" class="nat__meta">
      <slot name="autor" />
      <p v-if="meta" class="nat__meta-texto">{{ meta }}</p>
    </div>
    <hr class="nu-fio nat__fio">
  </header>
</template>

<style scoped>
.nat { padding-top: clamp(32px, 5vw, 64px); }
.nat--regua { padding-inline: var(--nu-coluna); }
.nat__migalha { margin-bottom: 20px; }
.nat__corpo { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap; }
.nat__textos { flex: 1 1 520px; min-width: 0; max-width: 860px; display: flex; flex-direction: column; gap: 16px; }
.nat__h1 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-artigo); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.05; text-wrap: balance; }
.nat__dek { max-width: var(--nu-prosa-w); color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.nat__dek :deep(p) { margin: 0; }
.nat__lado { flex: none; }
.nat__meta { display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; margin-top: 24px; }
.nat__meta-texto { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.nat__fio { margin-top: 32px; }
</style>
