<script setup lang="ts">
// Cartão de notícia: o veículo, a hora e o título. Nunca o texto inteiro. Com
// url (só http/https), o cartão inteiro abre a matéria numa aba nova.
// Branco sobre creme. Conversa 13 do brief.
import type { CartaoDeNoticia } from '~/types/chat-pecas'

const props = defineProps<{ peca: CartaoDeNoticia }>()

const href = computed(() => (props.peca.url && /^https?:\/\//i.test(props.peca.url) ? props.peca.url : undefined))
const cabeca = computed(() => [props.peca.veiculo, props.peca.quando].filter(Boolean).join(' · '))
const rotulo = computed(() => `Notícia de ${cabeca.value}: ${props.peca.titulo}`)
</script>

<template>
  <PecaMoldura :titulo="cabeca" :rotulo="rotulo">
    <a v-if="href" :href="href" target="_blank" rel="noopener noreferrer nofollow" class="pnt pnt--link">
      <span class="pnt__titulo">{{ peca.titulo }}</span>
      <span class="pnt__ir">Ler no {{ peca.veiculo }}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg></span>
    </a>
    <p v-else class="pnt"><span class="pnt__titulo">{{ peca.titulo }}</span></p>
  </PecaMoldura>
</template>

<style scoped>
.pnt { display: flex; flex-direction: column; gap: 10px; margin: 0; color: var(--nu-ink); text-decoration: none; }
.pnt__titulo {
  font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-texto); line-height: 1.35;
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: break-word;
}
.pnt__ir {
  display: inline-flex; align-items: center; gap: 4px; min-height: 28px; max-width: 100%;
  color: var(--nu-blue-text); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pnt--link:hover .pnt__titulo { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
.pnt--link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 4px; border-radius: 6px; }
</style>
