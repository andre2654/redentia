<script setup lang="ts">
// Retrospectiva do mês: a peça para compartilhar, onde a marca brinca mais. Em
// cobalto cheio (brief 5.4), com a bandeirinha gigante e translúcida no fundo,
// o número grande, as fichas e o recado escrito à mão (Caveat, a letra do
// recado, como no NuRecado). Conversa 15 do brief.
import type { Retrospectiva } from '~/types/chat-pecas'

const props = defineProps<{ peca: Retrospectiva }>()

const destaque = computed(() => valorDaPeca(props.peca.destaque, props.peca.unidade ?? 'pct'))
const rotulo = computed(() => {
  const p = props.peca
  return [`${p.titulo}: ${destaque.value}`, p.subtitulo, ...(p.fichas ?? []), p.recado].filter(Boolean).join('; ')
})
</script>

<template>
  <PecaMoldura tom="cobalto" :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <template #fundo>
      <span class="prt__fundo"><ChatBandeira :largura="260" cor="var(--nu-white-14)" /></span>
    </template>
    <p class="prt__destaque">{{ destaque }}</p>
    <p v-if="peca.subtitulo" class="prt__sub">{{ peca.subtitulo }}</p>
    <ul v-if="peca.fichas?.length" class="prt__fichas">
      <li v-for="(f, k) in peca.fichas" :key="`${k}-${f}`" class="prt__ficha" :style="{ '--k': k }">{{ f }}</li>
    </ul>
    <p v-if="peca.recado" class="prt__recado">{{ peca.recado }}</p>
  </PecaMoldura>
</template>

<style scoped>
.prt__fundo { position: absolute; right: -54px; bottom: -36px; transform: rotate(-8deg); animation: prt-flutuar var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes prt-flutuar { from { opacity: 0; transform: rotate(-8deg) translateY(24px); } }
.prt__destaque { margin: 4px 0 0; color: var(--nu-white); font-size: 52px; font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1; overflow-wrap: anywhere; }
.prt__sub { margin: 8px 0 0; color: var(--nu-blue-on-blue); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.4; }
.prt__fichas { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0 0; padding: 0; list-style: none; }
.prt__ficha {
  max-width: 100%; padding: 5px 11px; border-radius: var(--nu-r-pill); background: var(--nu-blue-deep); box-shadow: inset 0 0 0 1px var(--nu-white-30);
  color: var(--nu-white); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.4;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(160ms + var(--k) * var(--nu-passo-cascata));
}
.prt__recado {
  margin: 14px 0 0; color: var(--nu-white); font-family: 'Caveat', 'Bradley Hand', 'Segoe Print', cursive;
  font-size: 26px; font-weight: var(--nu-w-medio); line-height: 1.1; transform: rotate(-2deg); transform-origin: left;
}
</style>
