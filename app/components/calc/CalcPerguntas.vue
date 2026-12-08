<script setup lang="ts">
// As perguntas das calculadoras no desenho novo (site novo, 07/12/2026), como
// na preço teto: o título (o mesmo H2 de antes) e o "Perguntar à IA" à
// esquerda, o cartão branco à direita. Todas as perguntas saem no HTML do
// servidor (e no FAQPage, emitido pelo NuFaqAccordion); só as primeiras ficam à
// vista, o resto abre no "Ver as N perguntas".
const props = withDefaults(defineProps<{
  items: { q: string; a: string }[]
  /** quantas ficam à vista antes do "Ver as N" */
  visiveis?: number
  tag?: 'h2' | 'h3'
}>(), { visiveis: 7, tag: 'h2' })

const todas = ref(false)
const corta = computed(() => props.items.length > props.visiveis)
</script>

<template>
  <section class="cpg">
    <div class="cpg__lado">
      <component :is="tag" class="cpg__titulo"><slot name="titulo" /></component>
      <div v-if="$slots.dek" class="cpg__dek"><slot name="dek" /></div>
      <button v-if="corta" type="button" class="cpg__ver" :aria-expanded="todas" @click="todas = !todas">
        {{ todas ? 'Ver menos perguntas' : `Ver as ${items.length} perguntas` }}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <CalcPerguntarIa class="cpg__ia" />
      <slot name="lado" />
    </div>
    <div class="cpg__cartao" :class="{ 'cpg__cartao--curto': corta && !todas }" :style="{ '--cpg-n': visiveis }">
      <NuFaqAccordion :items="items" surface="white" solto />
    </div>
  </section>
</template>

<style scoped>
.cpg { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 72px; align-items: start; margin-top: 96px; }
.cpg__lado { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.cpg__titulo { margin: 0; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; }
.cpg__dek { color: var(--nu-gray); font-size: 17px; line-height: 1.6; }
.cpg__dek :deep(p) { margin: 0; }
.cpg__ver {
  display: inline-flex; align-items: center; gap: 2px; padding: 6px 0; border: 0; background: none; cursor: pointer;
  color: var(--nu-blue-text); font: inherit; font-size: 15px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.cpg__ver svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.cpg__ver:hover svg { transform: translateX(3px); }
.cpg__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 6px; }
.cpg__ia.cpg__ia { margin-top: 6px; }
.cpg__cartao { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra); }
.cpg__cartao :deep(.nfa) { border-top: 0; }
.cpg__cartao :deep(.nfa__q-text) { font-size: 18px; }
.cpg__cartao :deep(.nfa__a) { font-size: 16px; }
.cpg__cartao :deep(.nfa__item:last-child) { border-bottom: 0; }
.cpg__cartao--curto :deep(.nfa__item:nth-child(n + 8)) { display: none; }
.cpg__cartao--curto :deep(.nfa__item:nth-child(7)) { border-bottom: 0; }

@media (max-width: 1023px) {
  .cpg { grid-template-columns: minmax(0, 1fr); gap: 20px; margin-top: 64px; }
  .cpg__lado { display: contents; }
  .cpg__titulo { order: 0; font-size: 24px; }
  .cpg__dek { order: 1; margin-top: -8px; font-size: 15px; }
  .cpg__cartao { order: 2; padding: 0 18px; }
  .cpg__ver { order: 3; justify-self: center; }
  .cpg__ia.cpg__ia { order: 4; justify-self: start; margin-top: 0; }
}
</style>
