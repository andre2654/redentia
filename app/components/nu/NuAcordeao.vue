<script setup lang="ts">
/**
 * NuAcordeao: UM item que abre e fecha (11/11/2026, robustez). Para o que é
 * longo e secundário: a pergunta do FAQ, "Ver os anteriores", a seção do
 * relatório. O NuFaqAccordion é uma lista destes.
 *
 *   <NuAcordeao v-model:aberto="aberto" fio>
 *     <template #titulo>Como a Aportou lê a carteira?</template>
 *     <p>…</p>
 *   </NuAcordeao>
 *
 * Props
 *   aberto (v-model:aberto)  sem v-model, o item guarda o próprio estado (começa fechado)
 *   fio          o fio de 1px (--nu-line) embaixo do item, para empilhar numa lista
 *   como         a tag em volta do botão do cabeçalho: div (padrão) ou h2/h3 quando
 *                o título é título de seção (o leitor de tela navega por eles)
 *   nivel        o mesmo que `como`, no nome das outras peças: h2 · h3 · h4 · p (segunda passada)
 *   sub          a linha cinza de 14px debaixo do título (ou o slot `sub`)
 *   cartao       o item mora num cartão branco (raio 24, respiro 4x28): a sanfona solta
 *                de "Mais sobre este ranking", do DocMais da carteira
 *   tamanhoMais  o círculo do "+": 28 · 32 (padrão) · 36
 * Slots: `titulo` (o cabeçalho), `sub` e o padrão (o conteúdo).
 * Evento: update:aberto.
 *
 * O cabeçalho é um <button> com aria-expanded e aria-controls; o "+" (NuMais)
 * gira 45° ao abrir e, sob o ponteiro, o título fica cobalto. O conteúdo está
 * SEMPRE no HTML do servidor (o Google e o print leem tudo): fechado, ele fica
 * com altura 0 (grid-template-rows 0fr → 1fr) e `inert`, não sai do DOM. A
 * altura e a opacidade animam juntas em --nu-dur-lenta --nu-ease-troca.
 * O texto do conteúdo vem em 16px/500, --nu-gray, a 24px do fio. O "+" é o
 * creme do canvas (NuMais, 07/12/2026); sob o ponteiro, o creme de faixa.
 */
const props = withDefaults(defineProps<{ fio?: boolean; como?: string; nivel?: 'h2' | 'h3' | 'h4' | 'p'; sub?: string; cartao?: boolean; tamanhoMais?: 28 | 32 | 36 }>(), {
  fio: false, como: 'div', nivel: undefined, sub: undefined, cartao: false, tamanhoMais: 32,
})
const tagCabeca = computed(() => props.nivel ?? props.como)
const aberto = defineModel<boolean>('aberto', { default: false })
const dobraId = `${useId()}-dobra`
</script>

<template>
  <div class="nac" :class="{ 'nac--aberto': aberto, 'nac--fio': fio, 'nac--cartao': cartao }">
    <component :is="tagCabeca" class="nac__cabeca">
      <button type="button" class="nac__cab" :aria-expanded="aberto" :aria-controls="dobraId" @click="aberto = !aberto">
        <span class="nac__textos">
          <span class="nac__titulo"><slot name="titulo" /></span>
          <span v-if="sub || $slots.sub" class="nac__sub"><slot name="sub">{{ sub }}</slot></span>
        </span>
        <NuMais class="nac__mais" :aberto="aberto" :tamanho="tamanhoMais" />
      </button>
    </component>
    <div :id="dobraId" class="nac__dobra" :inert="!aberto || undefined">
      <div class="nac__dentro">
        <div class="nac__corpo"><slot /></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
:where(.nac--fio) { border-bottom: 1px solid var(--nu-painel-fio); }
.nac__cabeca { margin: 0; font: inherit; }
.nac__cab {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px;
  width: 100%; min-height: 44px; padding: 18px 0; border: 0; border-radius: var(--nu-r-tag);
  background: none; color: var(--nu-ink); cursor: pointer; text-align: left;
  font: inherit; -webkit-tap-highlight-color: transparent;
}
.nac__textos { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.nac__sub { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; }
/* o item num cartão branco (a sanfona solta no meio da página) */
:where(.nac--cartao) { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
.nac--cartao .nac__cab { min-height: 68px; padding: 20px 0; }
@media (max-width: 640px) { :where(.nac--cartao) { padding: 2px 20px; } }
.nac__titulo {
  min-width: 0; font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-titulo); line-height: 1.3;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.nac__cab:hover .nac__titulo { color: var(--nu-blue-text); }
.nac__cab:hover .nac__mais { background-color: var(--nu-band); color: var(--nu-ink); }
/* o anel de foco abraça o título e o "+" (o cabeçalho é a linha inteira, sem respiro dos lados) */
.nac__cab:focus-visible { outline: none; }
.nac__cab:focus-visible::after {
  content: ''; position: absolute; inset: 8px -8px; border-radius: var(--nu-r-chip); pointer-events: none;
  outline: 3px solid var(--nu-blue); outline-offset: 0;
}
/* a altura anima de 0 ao conteúdo, com a opacidade junto */
.nac__dobra {
  display: grid; grid-template-rows: 0fr; opacity: 0;
  transition: grid-template-rows var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-lenta) var(--nu-ease-troca);
}
.nac--aberto .nac__dobra { grid-template-rows: 1fr; opacity: 1; }
.nac__dentro { min-height: 0; overflow: hidden; }
.nac__corpo { padding-bottom: 24px; color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6; }
</style>
