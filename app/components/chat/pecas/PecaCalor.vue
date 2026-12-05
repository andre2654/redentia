<script setup lang="ts">
// Mapa de calor: os ativos do dia, do mais verde ao mais vermelho, em ladrilhos.
// A cor é a paleta divergente da régua do mercado (tokens --nu-mapa-*,
// validada sobre o creme): o braço claro até o forte pela raiz de |%| sobre o
// maior |%| da peça; a areia é o zero. Texto branco a partir da força em que a
// régua troca a tinta (0,75 na alta, 0,63 na queda). Conversa 10 do brief.
import type { MapaDeCalor } from '~/types/chat-pecas'

const props = defineProps<{ peca: MapaDeCalor }>()

const ordenados = computed(() => [...props.peca.itens].sort((a, b) => b.pct - a.pct))
const maior = computed(() => Math.max(...props.peca.itens.map((i) => Math.abs(i.pct)), 0))
const ladrilhos = computed(() => ordenados.value.map((i) => {
  const f = forcaDoCalor(i.pct, maior.value)
  const alta = i.pct > 0
  const zero = i.pct === 0 || f === 0
  const fundo = zero
    ? 'var(--nu-mapa-zero)'
    : `color-mix(in oklab, ${alta ? 'var(--nu-mapa-alta)' : 'var(--nu-mapa-queda)'} ${Math.round(f * 100)}%, ${alta ? 'var(--nu-mapa-alta-claro)' : 'var(--nu-mapa-queda-claro)'})`
  const claro = !zero && f >= (alta ? 0.75 : 0.63)
  return { ...i, texto: valorDaPeca(i.pct, 'pct'), fundo, claro }
}))

const rotulo = computed(() => `${props.peca.titulo}: ${ladrilhos.value.map((i) => `${i.rotulo} ${i.texto}`).join('; ')}`)
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <ul class="pcl">
      <li
        v-for="(i, k) in ladrilhos" :key="`${k}-${i.rotulo}`" class="pcl__ladrilho" :class="{ 'pcl__ladrilho--claro': i.claro }"
        :style="{ background: i.fundo, '--k': k }"
      >
        <span class="pcl__rot" :title="i.rotulo">{{ i.rotulo }}</span>
        <span class="pcl__pct">{{ i.texto }}</span>
      </li>
    </ul>
  </PecaMoldura>
</template>

<style scoped>
.pcl { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 4px; }
.pcl__ladrilho {
  min-width: 0; min-height: 58px; padding: 9px 10px; border-radius: var(--nu-r-chip);
  display: flex; flex-direction: column; justify-content: space-between; gap: 4px;
  color: var(--nu-ink);
  animation: pcl-surgir var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * 30ms);
}
@keyframes pcl-surgir { from { opacity: 0; transform: scale(.94); } }
.pcl__ladrilho--claro { color: var(--nu-white); }
.pcl__rot { font-size: var(--nu-fs-dense); font-weight: var(--nu-w-forte); letter-spacing: 0.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcl__pct { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); white-space: nowrap; }
</style>
