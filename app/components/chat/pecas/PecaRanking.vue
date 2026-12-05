<script setup lang="ts">
// Ranking: mais de três itens pelo mesmo número, na ordem que o serviço mandou.
// O primeiro leva a bandeirinha no lugar do número; a barra mede cada um
// contra o maior. Queda (valor negativo) na cor de queda. Branco sobre creme.
// Conversas 12 e 18 do brief.
import type { Ranking } from '~/types/chat-pecas'

const props = defineProps<{ peca: Ranking }>()

const unidade = computed(() => props.peca.unidade ?? 'pct')
/** sinal só quando há valor negativo na lista (rendimento e peso não levam "+") */
const comSinal = computed(() => props.peca.itens.some((i) => i.valor < 0))
const maior = computed(() => Math.max(...props.peca.itens.map((i) => Math.abs(i.valor)), 0))
const itens = computed(() => props.peca.itens.map((i) => ({
  ...i,
  texto: valorDaPeca(i.valor, unidade.value, { sinal: comSinal.value }),
  largura: barraDoRanking(i.valor, maior.value) * 100,
  cai: i.valor < 0,
})))

const rotulo = computed(() => `${props.peca.titulo}: ${itens.value.map((i, k) => `${k + 1}º ${i.rotulo}, ${i.texto}`).join('; ')}`)
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <ol class="prk">
      <li v-for="(i, k) in itens" :key="`${k}-${i.rotulo}`" class="prk__item" :class="{ 'prk__item--primeiro': k === 0 }" :style="{ '--k': k }">
        <span class="prk__pos" aria-hidden="true">
          <ChatBandeira v-if="k === 0" :largura="16" :cor="i.cai ? 'var(--nu-red)' : 'var(--nu-blue)'" />
          <template v-else>{{ k + 1 }}</template>
        </span>
        <span class="prk__meio">
          <span class="prk__linha">
            <span class="prk__rot" :title="i.rotulo">{{ i.rotulo }}</span>
            <span class="prk__val" :class="{ 'prk__val--cai': i.cai }">{{ i.texto }}</span>
          </span>
          <span class="prk__trilho" aria-hidden="true"><span class="prk__barra" :class="{ 'prk__barra--cai': i.cai }" :style="{ width: `${i.largura}%` }" /></span>
        </span>
      </li>
    </ol>
  </PecaMoldura>
</template>

<style scoped>
.prk { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 12px; }
.prk__item { display: flex; align-items: center; gap: 12px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata)); }
.prk__pos {
  flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
  background: var(--nu-cream); color: var(--nu-gray-3); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-forte);
}
.prk__item--primeiro .prk__pos { background: var(--nu-blue-tint); }
.prk__meio { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.prk__linha { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.prk__rot { min-width: 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.prk__item--primeiro .prk__rot { font-weight: var(--nu-w-forte); }
.prk__val { flex: none; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); }
.prk__val--cai { color: var(--nu-red-text); }
.prk__trilho { display: block; height: 6px; border-radius: var(--nu-r-pill); background: var(--nu-cream); overflow: hidden; }
.prk__barra {
  display: block; height: 100%; border-radius: inherit; background: var(--nu-blue-pale);
  transform-origin: left; animation: prk-crescer var(--nu-dur-entrada) var(--nu-ease-saida) both; animation-delay: calc(120ms + var(--k) * var(--nu-passo-cascata));
}
.prk__item--primeiro .prk__barra { background: var(--nu-blue); }
.prk__barra--cai, .prk__item--primeiro .prk__barra--cai { background: var(--nu-red); }
@keyframes prk-crescer { from { transform: scaleX(0); } }
</style>
