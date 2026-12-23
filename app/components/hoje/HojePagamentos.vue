<script setup lang="ts">
// Quem paga num dia, na /hoje: a mesma lista para hoje e para o próximo pregão.
// A linha inteira leva à página de proventos do papel, quando ele tem uma.
import type { PagadorDoDia } from '~/utils/paginaDoDia'

defineProps<{ itens: PagadorDoDia[] }>()
</script>

<template>
  <div>
    <ul class="hjp">
      <li v-for="x in itens" :key="x.ticker" class="hjp__linha" :class="{ 'hjp__linha--ir': x.href }">
        <NuAssetLogo :ticker="x.ticker" :letter="x.ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-gray-3)" :size="40" :radius="12" decorativo />
        <span class="hjp__quem">
          <NuxtLink v-if="x.href" :to="x.href" class="hjp__ticker">{{ x.ticker }}</NuxtLink>
          <span v-else class="hjp__ticker">{{ x.ticker }}</span>
          <span v-if="x.nome.toUpperCase() !== x.ticker" class="hjp__nome">{{ x.nome }}</span>
        </span>
        <span class="hjp__quanto">
          <span class="hjp__valor nu-num">{{ x.valor }}</span>
          <span class="hjp__detalhe">{{ x.detalhe }}</span>
        </span>
      </li>
    </ul>
    <p v-if="itens.some((x) => x.antesDoImposto)" class="hjp__nota">No JCP, o valor é antes do imposto.</p>
  </div>
</template>

<style scoped>
.hjp { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--nu-hn-fio); }
.hjp__linha {
  position: relative; display: flex; align-items: center; gap: 14px; padding: 14px 0;
  border-bottom: 1px solid var(--nu-hn-fio); transition: padding .25s var(--nu-ease-saida), background .25s;
}
.hjp__quem { flex: 1; min-width: 0; display: grid; gap: 2px; }
.hjp__quanto { flex: none; max-width: 56%; display: grid; gap: 2px; text-align: right; }
.hjp__ticker { color: var(--nu-hn-tinta); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); line-height: 1.3; text-decoration: none; }
/* o link cobre a linha inteira */
.hjp__linha--ir .hjp__ticker::after { content: ''; position: absolute; inset: 0; border-radius: 6px; }
.hjp__ticker:focus-visible { outline: none; }
.hjp__ticker:focus-visible::after { outline: 2px solid var(--nu-hn-azul); outline-offset: 2px; }
.hjp__valor { font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.3; white-space: nowrap; }
.hjp__nome, .hjp__detalhe { color: var(--nu-hn-cinza); font-size: var(--nu-fs-dense); line-height: 1.35; overflow-wrap: anywhere; }
.hjp__nota { margin: 12px 0 0; color: var(--nu-hn-cinza); font-size: var(--nu-fs-dense); line-height: 1.45; }
@media (hover: hover) and (pointer: fine) {
  .hjp__linha--ir:hover { padding-inline: 10px; background: color-mix(in srgb, var(--nu-hn-azul) 4%, transparent); }
}
@media (prefers-reduced-motion: reduce) { .hjp__linha { transition: none; } }
</style>
