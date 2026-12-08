<script setup lang="ts">
// Cartão compacto de convite à IA (rótulo em caixa alta + frase 700), usado no
// TOC do guia; serve em qualquer sidebar.
// APORTOU (11/11/2026): cartão creme com o corte azul no rótulo; é clicável,
// então sobe 2px e ganha sombra ao passar o ponteiro, e a seta anda 3px.
// Sem `to` é um botão (o clique de quem usa abre o painel do chat, 11/11/2026).
const props = defineProps<{ kicker: string; text: string; to?: string }>()
const tag = computed(() => (props.to ? resolveComponent('NuxtLink') : 'button'))
</script>

<template>
  <component :is="tag" :to="to" :type="to ? undefined : 'button'" class="napc">
    <span class="napc__kicker"><MarcaCorte :largura="18" />{{ kicker }}</span>
    <span class="napc__text">{{ text }}</span>
    <svg class="napc__seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15" /><path d="M13.5 6.5 19 12l-5.5 5.5" /></svg>
  </component>
</template>

<style scoped>
.napc {
  display: block; width: 100%; border: 0; text-align: left; font-family: inherit; cursor: pointer; background: var(--nu-white); border-radius: var(--nu-r-cartao-p);
  padding: 20px; box-shadow: var(--nu-cartao-sombra);
  transition: transform .25s var(--nu-ease-saida), box-shadow .25s var(--nu-ease-saida);
}
.napc:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.napc:active { transform: scale(.99); }
.napc:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.napc__kicker {
  display: flex; align-items: center; gap: 8px; color: var(--nu-blue-text); font-size: 13px; font-weight: var(--nu-w-medio);
}
.napc__text {
  display: block; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio);
  line-height: 1.45; margin-top: 8px;
}
.napc__seta { display: block; margin-top: 12px; color: var(--nu-blue); transition: transform .25s var(--nu-ease-saida); }
.napc:hover .napc__seta { transform: translateX(3px); }
</style>
