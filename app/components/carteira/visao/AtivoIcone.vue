<script setup lang="ts">
import { tileFor } from '~/utils/portfolio'

const props = withDefaults(defineProps<{ ticker: string; classe: string; tamanho?: number }>(), { tamanho: 30 })
const cores = computed(() => tileFor(props.ticker, props.classe, props.ticker.charCodeAt(0) || 0))
</script>

<template>
  <span class="aic" aria-hidden="true" :style="{ '--lado': tamanho + 'px' }">
    <svg v-if="classe === 'TREASURY'" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
      <path d="M6 13 16 7l10 6H6Zm.5 11h19M8 21.5h16M10 15v5m4-5v5m4-5v5m4-5v5" />
    </svg>
    <NuAssetLogo v-else :ticker="ticker" :letter="ticker.charAt(0)" :tile-bg="cores[0]" :tile-fg="cores[1]"
      :size="tamanho" :radius="tamanho / 2" decorativo />
  </span>
</template>

<style scoped>
.aic { display: inline-grid; place-items: center; width: var(--lado); height: var(--lado); flex: none; border-radius: 50%; overflow: hidden; background: var(--nu-hn-papel); }
.aic svg { width: 100%; height: 100%; background: var(--nu-alloc-fixed); color: var(--nu-hn-papel); }
.aic :deep(.nal) { width: 100% !important; height: 100% !important; }
</style>
