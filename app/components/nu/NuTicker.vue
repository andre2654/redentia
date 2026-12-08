<script setup lang="ts">
/**
 * NuTicker: o código do ativo (segunda passada, 08/12/2026). Pílula de 24px,
 * 13px 600 tabular, sem letra espaçada. Carvão (padrão), neutro (creme), ou
 * alta/queda (o fundo claro do tom com ▲ ▼). Com `to`, vira link (hover azul,
 * foco no anel). Eram cinco desenhos (tgr__tk, tal__ticker, tat__t-ticker,
 * getc__tk, NuTickerChip).
 *
 *   <NuTicker codigo="PETR4" />
 *   <NuTicker codigo="VALE3" to="/asset/VALE3" tom="alta" />
 *   <NuTicker codigo="+5" tom="neutro" />            (o "mais N" da mesma fileira)
 *
 * Props: codigo, to, tom (carvao · neutro · alta · queda), tamanho (m 24px · p 20px).
 */
const props = withDefaults(defineProps<{ codigo: string; to?: string; tom?: 'carvao' | 'neutro' | 'alta' | 'queda'; tamanho?: 'm' | 'p' }>(), {
  tom: 'carvao', tamanho: 'm',
})
const tag = computed(() => (props.to ? resolveComponent('NuxtLink') : 'span'))
</script>

<template>
  <component :is="tag" :to="to" class="ntk" :class="[`ntk--${tom}`, `ntk--${tamanho}`, { 'ntk--link': to }]">
    <span v-if="tom === 'alta'" aria-hidden="true">▲</span><span v-else-if="tom === 'queda'" aria-hidden="true">▼</span>{{ codigo }}
  </component>
</template>

<style scoped>
:where(.ntk) {
  display: inline-flex; align-items: center; gap: 4px; flex: none; vertical-align: middle;
  height: 24px; padding: 0 9px; border-radius: var(--nu-r-pill);
  font-size: 13px; font-weight: var(--nu-w-medio); line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap;
}
:where(.ntk--p) { height: 20px; padding: 0 7px; font-size: 12px; }
.ntk--carvao { background: var(--nu-ink); color: var(--nu-white); }
.ntk--neutro { background: var(--nu-cream-2); color: var(--nu-ink); }
.ntk--alta { background: var(--nu-green-bg); color: var(--nu-green-text); }
.ntk--queda { background: var(--nu-red-bg); color: var(--nu-red-text); }
.ntk--alta span, .ntk--queda span { font-size: .72em; }
.ntk--link { transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor); }
.ntk--link.ntk--carvao:hover { background: var(--nu-blue); color: var(--nu-white); }
.ntk--link:not(.ntk--carvao):hover { color: var(--nu-blue-text); }
.ntk--link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
</style>
