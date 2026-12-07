<script setup lang="ts">
// Os ícones de traço da moldura nova (07/12/2026): o desenho exato dos quadros
// (ZHomeLogada, ZHomeLogada_cel), em grade de 24 e traço de 1,75. Herdam a cor
// do texto; o do WhatsApp é verde de propósito (é a marca da conversa).
import type { IconeDaMoldura } from '~/utils/moldura'

withDefaults(defineProps<{ nome: IconeDaMoldura | 'buscar' | 'mais' | 'seta' | 'seta-fora' | 'abaixo' | 'olho' | 'olho-fechado' | 'fechar' | 'enviar' | 'clipe' | 'calendario'; tamanho?: number }>(), { tamanho: 18 })
</script>

<template>
  <svg
    :width.attr="tamanho" :height.attr="tamanho" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="mic" :class="{ 'mic--zap': nome === 'whatsapp' }"
  >
    <path v-if="nome === 'inicio'" d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z" />
    <template v-else-if="nome === 'carteira'"><rect x="3.5" y="6" width="17" height="13" rx="3" /><path d="M3.5 10h17M16 14.5h1.5" /></template>
    <template v-else-if="nome === 'teses'"><path d="M6 3.5h9l3.5 3.5v13.5H6z" /><path d="M9 11h6.5M9 14.5h6.5M9 18h4" /></template>
    <template v-else-if="nome === 'calculadoras'"><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></template>
    <path v-else-if="nome === 'rankings'" d="M5 20V11M12 20V4M19 20v-6" />
    <template v-else-if="nome === 'mercado'"><path d="M4 17l5-5 3.5 3.5L20 8" /><path d="M15 8h5v5" /></template>
    <template v-else-if="nome === 'guias'"><path d="M4 5.5c3-1 5.5-.5 8 1 2.5-1.5 5-2 8-1V19c-3-1-5.5-.5-8 1-2.5-1.5-5-2-8-1z" /><path d="M12 6.5V20" /></template>
    <template v-else-if="nome === 'explorar'"><circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></template>
    <template v-else-if="nome === 'whatsapp'">
      <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
      <path fill="currentColor" stroke="none" d="M9.3 8.4c.2-.4.5-.5.8-.5h.4c.2 0 .4.1.5.3l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.5 1 1.3 1.8 2.3 2.3l.6-.5c.2-.1.4-.2.6-.1l1.6.7c.2.1.3.3.3.5v.4c0 .3-.2.6-.5.8-.8.4-2.1.3-3.5-.6-1.1-.7-2-1.6-2.7-2.7-.9-1.4-1-2.7-.5-3.4z" />
    </template>
    <template v-else-if="nome === 'buscar'"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></template>
    <path v-else-if="nome === 'mais'" d="M12 5v14M5 12h14" />
    <path v-else-if="nome === 'seta'" d="M10 7l5 5-5 5" />
    <path v-else-if="nome === 'seta-fora'" d="M7 17L17 7M9 7h8v8" />
    <path v-else-if="nome === 'abaixo'" d="M8 10l4 4 4-4" />
    <template v-else-if="nome === 'olho'"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></template>
    <template v-else-if="nome === 'olho-fechado'"><path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4M6.6 6.7C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></template>
    <path v-else-if="nome === 'fechar'" d="M6 6l12 12M18 6L6 18" />
    <path v-else-if="nome === 'enviar'" d="M12 19V5M6 11l6-6 6 6" />
    <path v-else-if="nome === 'clipe'" d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.1 8.1a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />
    <template v-else-if="nome === 'calendario'"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></template>
  </svg>
</template>

<style scoped>
.mic { display: block; flex: none; }
.mic--zap { color: var(--nu-whatsapp-tinta); }
</style>
