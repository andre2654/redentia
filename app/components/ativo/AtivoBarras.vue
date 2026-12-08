<script setup lang="ts">
// O gráfico de proventos por ano do papel (segunda passada, 08/12/2026): UM
// desenho para o mesmo dado, que antes saía em três (o Histórico do /asset, a
// sanfona "Uma máquina de dividendos" e o resumo da /dividendos). É o do quadro
// A1Ativo: barras bege (--nu-line), a dos últimos 12 meses em carvão, o valor
// sem "R$" em cima (o leitor de tela ouve com ele), o ano embaixo, sobre o fio.
// A barra sob o ponteiro (ou em foco) acende e mostra a dica carvão; as outras
// recuam. As barras crescem do chão na entrada (CSS; param com movimento reduzido).
import type { AcaoDividendBar } from '~/types/acao'

const props = withDefaults(defineProps<{
  barras: AcaoDividendBar[]
  /** "ação" ou "cota" */
  unidade?: string
  /** a nota do pé (barsNote) */
  nota?: string
  /** altura do trilho, em px (170 no computador; o celular encolhe) */
  altura?: number
}>(), { unidade: 'ação', nota: undefined, altura: 170 })

const sobre = useSobreDoContexto()
const itens = computed(() => props.barras.map((b) => ({
  ...b,
  rotulo: b.current ? '12 meses' : b.year,
  curto: b.valFmt.replace(/^R\$\s*/, ''),
})))
const resumo = computed(() => `Proventos por ${props.unidade}, por ano: ${itens.value.map((b) => `${b.rotulo} R$ ${b.curto}`).join('; ')}.`)
const acesa = ref<number | null>(null)
const lado = (i: number) => (i === 0 ? 'esq' : i === itens.value.length - 1 ? 'dir' : 'meio')
</script>

<template>
  <figure class="aba" :style="{ '--aba-h': `${altura}px` }">
    <ol class="aba__cols" :aria-label="resumo" @mouseleave="acesa = null">
      <li
        v-for="(b, i) in itens" :key="b.year"
        v-contexto-chat="{ id: `provento-ano:${sobre}:${b.year}`, tipo: 'proventos', rotulo: rotuloComSobre(`Proventos ${b.year}`, sobre), texto: `Proventos${sobre ? ` de ${sobre}` : ''} em ${b.year}: ${b.valFmt}${b.current ? ' (últimos 12 meses)' : ''}. ${nota ?? ''}` }"
        class="aba__col" :class="{ 'aba__col--atual': b.current, 'aba__col--on': acesa === i, 'aba__col--recua': acesa != null && acesa !== i }"
        tabindex="0" :aria-label="`${b.current ? 'Últimos 12 meses' : b.year}: ${b.valFmt} por ${unidade}`"
        @mouseenter="acesa = i" @focus="acesa = i" @blur="acesa === i && (acesa = null)"
      >
        <span class="aba__v" aria-hidden="true">{{ b.curto }}</span>
        <span class="aba__trilho" aria-hidden="true">
          <span class="aba__barra" :style="{ height: `${Math.max(2, b.hPct)}%`, animationDelay: `${0.1 + i * 0.08}s` }" />
        </span>
        <span class="aba__ano" aria-hidden="true">{{ b.rotulo }}</span>
        <span v-if="acesa === i" class="aba__dica" :class="`aba__dica--${lado(i)}`" aria-hidden="true">
          <span class="aba__dica-a">{{ b.current ? 'Últimos 12 meses' : b.year }}</span>
          <span class="aba__dica-v">{{ b.valFmt }} por {{ unidade }}</span>
        </span>
      </li>
    </ol>
    <figcaption v-if="nota" class="aba__nota">{{ nota }}</figcaption>
  </figure>
</template>

<style scoped>
.aba { margin: 0; min-width: 0; }
.aba__cols { list-style: none; margin: 0; padding: 0; display: flex; align-items: stretch; gap: 14px; border-bottom: 1px solid var(--nu-line); }
.aba__col {
  position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: stretch; gap: 8px;
  outline: none; cursor: default; transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.aba__col--recua { opacity: .5; }
.aba__v, .aba__ano { font-size: 13px; text-align: center; white-space: nowrap; color: var(--nu-gray); font-variant-numeric: tabular-nums; }
.aba__v { font-weight: var(--nu-w-medio); }
.aba__ano { padding-bottom: 6px; }
.aba__trilho { height: var(--aba-h); display: flex; align-items: flex-end; }
.aba__barra {
  display: block; width: 100%; border-radius: 8px 8px 3px 3px; background: var(--nu-line);
  transform-origin: 50% 100%; animation: aba-cresce .6s var(--nu-ease-saida) both;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
@keyframes aba-cresce { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.aba__col--on .aba__barra { background: var(--nu-sand); }
.aba__col--atual .aba__v, .aba__col--atual .aba__ano { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.aba__col--atual .aba__barra, .aba__col--atual.aba__col--on .aba__barra { background: var(--nu-ink); }
.aba__col:focus-visible .aba__barra { box-shadow: 0 0 0 3px var(--nu-blue); }
.aba__dica {
  position: absolute; top: -8px; transform: translateY(-100%); z-index: 3; pointer-events: none;
  display: flex; flex-direction: column; gap: 4px; padding: 8px 12px; border-radius: var(--nu-r-cartao-p); white-space: nowrap;
  background: var(--nu-ink); color: var(--nu-white); box-shadow: var(--nu-cartao-sombra-folha); font-variant-numeric: tabular-nums;
  animation: aba-dica var(--nu-dur-media) var(--nu-ease-saida) both;
}
@keyframes aba-dica { from { opacity: 0; translate: 0 4px; } }
.aba__dica--meio { left: 50%; transform: translate(-50%, -100%); }
.aba__dica--esq { left: 0; }
.aba__dica--dir { right: 0; }
.aba__dica-a { color: var(--nu-on-dark-2); font-size: 12px; font-weight: var(--nu-w-texto); }
.aba__dica-v { font-size: 14px; font-weight: var(--nu-w-medio); }
.aba__nota { margin: 10px 0 0; font-size: 13px; line-height: 1.45; color: var(--nu-gray); }
@media (max-width: 1023px) {
  .aba__cols { gap: 6px; }
  .aba__v, .aba__ano { font-size: 11.5px; }
  .aba__trilho { height: calc(var(--aba-h) * .8); }
}
@media (prefers-reduced-motion: reduce) {
  .aba__barra { animation: none; transition: none; }
  .aba__col { transition: none; }
  .aba__dica { animation: none; }
}
</style>
