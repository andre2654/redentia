<script setup lang="ts">
// Linha do tempo: a explicação de um movimento, em ordem. Cada passo marcado
// pela bandeirinha cobalto num trilho vertical (o marcador de lista do brief
// 5.4). Branco sobre creme. Conversa 13 do brief.
// Quando o título cita um ticker ("VALE3 · -6,1% na semana"), o ícone dele
// vai ao lado do título (06/12/2026); título sem ticker fica como era.
import type { LinhaDoTempo } from '~/types/chat-pecas'

const props = defineProps<{ peca: LinhaDoTempo }>()

const ticker = computed(() => tickerNoTexto(props.peca.titulo) ?? undefined)
const rotulo = computed(() => `${props.peca.titulo}: ${props.peca.itens.map((i) => `${i.quando}, ${i.texto}`).join('; ')}`)
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo" :ticker="ticker">
    <ol class="ptp">
      <li v-for="(i, k) in peca.itens" :key="`${k}-${i.quando}`" class="ptp__item" :style="{ '--k': k }">
        <span class="ptp__marca" aria-hidden="true"><ChatBandeira :largura="13" /></span>
        <span class="ptp__quando">{{ i.quando }}</span>
        <span class="ptp__texto">{{ i.texto }}</span>
      </li>
    </ol>
  </PecaMoldura>
</template>

<style scoped>
.ptp { position: relative; margin: 0; padding: 0; list-style: none; }
.ptp__item {
  position: relative; display: flex; flex-direction: column; gap: 2px; padding: 0 0 14px 30px;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * 90ms);
}
.ptp__item:last-child { padding-bottom: 0; }
/* o trilho que liga um passo ao próximo */
.ptp__item:not(:last-child)::before {
  content: ''; position: absolute; left: 9px; top: 20px; bottom: 2px; width: 2px; border-radius: 1px; background: var(--nu-line-2);
}
.ptp__marca { position: absolute; left: 3px; top: 3px; }
.ptp__quando { color: var(--nu-blue-text); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; line-height: 1.5; }
.ptp__texto { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.45; overflow-wrap: break-word; }
</style>
