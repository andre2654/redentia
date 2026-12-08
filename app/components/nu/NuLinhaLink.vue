<script setup lang="ts">
/**
 * NuLinhaLink: a linha de lista que é link (segunda passada, 08/12/2026): o
 * "Veja também", as empresas do setor, as posições do ETF. Ícone (ou logo) à
 * esquerda, rótulo, apoio cinza opcional, chevron à direita. 52px, fio
 * --nu-cartao-fio em cima; sob o ponteiro o fundo creme de linha vaza 8px dos
 * lados com raio 12 e o chevron anda 2px. Empilhe dentro de um <ul> (o
 * NuVejaTambem forma="lista" já faz isso).
 *
 *   <NuLinhaLink to="/dividendos/PETR4" rotulo="Dividendos de PETR4" icone="cal" />
 *   <NuLinhaLink to="/asset/PRIO3" rotulo="PRIO3" apoio="PRIO"><template #icone><NuAssetLogo … :size="28" /></template></NuLinhaLink>
 *
 * Props: to, rotulo, apoio, icone (calc · cal · sobe · barras · papel; um traço de 16px,
 * sem quadradinho colorido), `auto` (escolhe o ícone pelo destino). Slot `icone` vence a prop.
 */
type Icone = 'calc' | 'cal' | 'sobe' | 'barras' | 'papel'
const props = defineProps<{ to: string; rotulo: string; apoio?: string; icone?: Icone; auto?: boolean }>()
function iconeDe(href: string): Icone {
  if (href.startsWith('/calculadora')) return 'calc'
  if (href.startsWith('/dividendos')) return 'cal'
  if (href.startsWith('/quanto-rende')) return 'sobe'
  if (href.startsWith('/setor') || href.startsWith('/ranking')) return 'barras'
  return 'papel'
}
const ic = computed(() => props.icone ?? (props.auto ? iconeDe(props.to) : undefined))
</script>

<template>
  <NuxtLink :to="to" class="nll">
    <span v-if="$slots.icone || ic" class="nll__ic" aria-hidden="true">
      <slot name="icone">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <template v-if="ic === 'calc'"><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 8h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></template>
          <template v-else-if="ic === 'cal'"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></template>
          <template v-else-if="ic === 'sobe'"><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></template>
          <template v-else-if="ic === 'barras'"><path d="M6 20V12M12 20V5M18 20v-6" /></template>
          <template v-else><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20Z" /><path d="M10 12h5M10 16h5" /></template>
        </svg>
      </slot>
    </span>
    <span class="nll__texto">
      <span class="nll__rotulo">{{ rotulo }}</span>
      <span v-if="apoio" class="nll__apoio">{{ apoio }}</span>
    </span>
    <svg class="nll__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
  </NuxtLink>
</template>

<style scoped>
.nll {
  position: relative; display: flex; align-items: center; gap: 12px; min-height: 52px; color: var(--nu-ink);
  border-top: 1px solid var(--nu-cartao-fio);
}
.nll::before {
  content: ''; position: absolute; inset: 2px -8px; z-index: -1; border-radius: 12px; background: var(--nu-row-hover); opacity: 0;
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
@media (hover: hover) {
  .nll:hover::before { opacity: 1; }
  .nll:hover .nll__rotulo { color: var(--nu-blue-text); }
  .nll:hover .nll__seta { transform: translateX(2px); }
}
.nll:focus-visible { outline: none; }
.nll:focus-visible::before { opacity: 1; outline: 3px solid var(--nu-blue); outline-offset: 0; }
.nll { isolation: isolate; }
.nll__ic { flex: none; display: flex; align-items: center; justify-content: center; width: 20px; color: var(--nu-gray); }
.nll__texto { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 8px; }
.nll__rotulo { min-width: 0; font-size: 15px; font-weight: var(--nu-w-medio); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.nll__apoio { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--nu-gray); font-size: 13.5px; }
.nll__seta { flex: none; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
@media (prefers-reduced-motion: reduce) { .nll__seta, .nll__rotulo, .nll::before { transition: none; } }
</style>
