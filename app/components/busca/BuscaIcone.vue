<script setup lang="ts">
// Os ícones da /busca, traço 1,75 como no quadro Y1Busca (07/12/2026). Um só
// componente para a lista, as recentes, a pergunta e o "sem resultado".
withDefaults(defineProps<{ nome: string; tamanho?: number }>(), { tamanho: 18 })
</script>

<template>
  <svg :width.attr="tamanho" :height.attr="tamanho" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="bic">
    <template v-if="nome === 'calc'"><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></template>
    <template v-else-if="nome === 'juros'"><path d="M4 19c5 0 9-3 12-9l2-4" /><path d="M14 6h4v4" /><path d="M4 19h16" /></template>
    <template v-else-if="nome === 'acoes'"><ellipse cx="12" cy="6.5" rx="7" ry="2.5" /><path d="M5 6.5v5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5" /><path d="M5 11.5v5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5" /></template>
    <template v-else-if="nome === 'ranking' || nome === 'dy'"><path d="M5 20V11M12 20V4M19 20v-6" /></template>
    <template v-else-if="nome === 'calendario'"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></template>
    <template v-else-if="nome === 'livro'"><path d="M4 5.5c3-1 5.5-.5 8 1 2.5-1.5 5-2 8-1V19c-3-1-5.5-.5-8 1-2.5-1.5-5-2-8-1z" /><path d="M12 6.5V20" /></template>
    <template v-else-if="nome === 'pergunta'"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" /><path d="M18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></template>
    <template v-else-if="nome === 'tesouro'"><path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z" /></template>
    <template v-else-if="nome === 'tese'"><path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3z" /><path d="M9.5 20.5h5" /></template>
    <template v-else-if="nome === 'noticia'"><rect x="4" y="4.5" width="16" height="15" rx="3" /><path d="M8 9h8M8 12.5h8M8 16h5" /></template>
    <template v-else-if="nome === 'setor'"><circle cx="12" cy="12" r="8" /><path d="M12 4v8l6 4" /></template>
    <template v-else-if="nome === 'imposto'"><path d="M7 3.5h7l4 4v13H7z" /><path d="M14 3.5v4h4M9.5 12.5h5M9.5 16h5" /></template>
    <template v-else-if="nome === 'lupa'"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></template>
    <template v-else-if="nome === 'lupa-menos'"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /><path d="M8 11h6" /></template>
    <template v-else-if="nome === 'fechar'"><path d="M7 7l10 10M17 7L7 17" /></template>
    <template v-else-if="nome === 'chevron'"><path d="M10 7l5 5-5 5" /></template>
    <template v-else-if="nome === 'seta'"><path d="M5 12h14M13 6l6 6-6 6" /></template>
    <template v-else-if="nome === 'subir'"><path d="M12 19V5M6 11l6-6 6 6" /></template>
    <template v-else><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M9 8h6M9 12h6M9 16h3" /></template>
  </svg>
</template>

<style scoped>
.bic { flex: none; display: block; }
</style>
