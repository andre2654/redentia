<script setup lang="ts">
import type { CarteiraAllocationVM } from '~/types/carteira'

const props = defineProps<{ bancos?: CarteiraAllocationVM[]; pendentes: number }>()
const emit = defineEmits<{ abrir: [banco?: string] }>()
const contas = computed(() => props.bancos?.slice(0, 4) ?? [])
const outras = computed(() => (props.bancos?.length ?? 0) - contas.value.length)
</script>

<template>
  <div id="contas" role="group" class="origens" aria-label="Investimentos por instituição" data-clarity-mask="true">
    <button class="origens__abrir" aria-label="Ver contas" type="button" aria-haspopup="dialog" @click="emit('abrir')">
      <span>Contas<small v-if="outras"> +{{ outras }}</small></span>
      <HomeNovaSeta />
    </button>
    <span v-if="pendentes" class="origens__estado">
      {{ pendentes === 1 ? '1 conexão pendente' : pendentes + ' conexões pendentes' }}
    </span>
    <button v-for="b in contas" :key="b.name" class="origens__banco" type="button" aria-haspopup="dialog"
      :title="b.name" :aria-label="b.name + ', ' + b.pct + ' da carteira. Ver conta'" @click="emit('abrir', b.name)">
      <span class="origens__marca">
        <svg class="origens__anel" aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke-width="2">
          <circle cx="18" cy="18" r="17" stroke="var(--nu-hn-claro-16)" />
          <circle cx="18" cy="18" r="17" stroke="#9dbdff" pathLength="100" :stroke-dasharray="b.pctNum + ' 100'" transform="rotate(-90 18 18)" />
        </svg>
        <img v-if="marcaInstituicao(b.name)" :src="'/icons/logo-' + marcaInstituicao(b.name) + '.webp'" alt="" width="24" height="24">
        <span v-else>{{ b.name.charAt(0) }}</span>
      </span>
      <span class="origens__pct">{{ b.pct }}</span>
    </button>
  </div>
</template>

<style scoped>
.origens { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; font: 400 15px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.origens button { display: flex; align-items: center; background: none; color: inherit; font: inherit; gap: 10px; padding: 0; min-height: 44px; text-align: left; cursor: pointer; border: 0; border-radius: 8px; min-width: 0; }
.origens .origens__abrir { order: 1; margin-left: clamp(0px, 3cqi - 10px, 24px); padding-inline: 4px; justify-content: center; gap: 4px; font: 500 14px/1.25 var(--nu-font); }
.origens__abrir svg { width: 16px; flex: none; }
.origens__estado { color: var(--nu-amber-soft); display: block; order: 2; width: 100%; text-align: center; margin: 4px 0 0; font-size: 13px; }
.origens .origens__banco { flex: 1 0 40px; max-width: 92px; flex-direction: column; justify-content: center; gap: 4px; padding: 2px 0; font-size: 13px; }
.origens__marca { position: relative; width: 36px; height: 36px; display: grid; place-items: center; flex: none; }
.origens__anel { position: absolute; inset: 0; width: 100%; height: 100%; }
.origens__marca img { border-radius: 50%; }
.origens__pct { color: var(--nu-hn-claro-86); }
@container contas (min-width: 540px) {
  .origens { gap: 0 8px; }
  .origens .origens__banco { font-size: 14px; }
  .origens .origens__abrir { gap: 6px; font-size: 15px; }
}
@container contas (max-width: 320px) {
  .origens .origens__abrir { font-size: 13px; }
  .origens .origens__banco { font-size: 12px; }
  .origens__marca { width: 32px; height: 32px; }
}
.origens button:focus-visible { outline: 2px solid var(--nu-white); outline-offset: 1px; }
@media (hover:hover) and (pointer:fine) {
  .origens__banco:hover { background: var(--nu-hn-claro-08); }
  .origens__abrir:hover { color: #bed2ff; }
  .origens__abrir:hover svg { transform: translateX(3px); }
}
@media (prefers-reduced-motion: no-preference) {
  .origens button, .origens__abrir svg { transition: background .2s, color .2s, transform .2s var(--nu-ease-saida); }
}
</style>
