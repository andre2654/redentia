<script setup lang="ts">
/**
 * Uma sanfona fechada com o texto de sempre (decisão do dono, 07/12/2026: o
 * desenho novo corta o texto, a página não). O título continua um <h2> (ou o
 * nível que vier), dentro do <summary>; o conteúdo fica no HTML do servidor
 * mesmo fechado, como em todo <details>.
 */
withDefaults(defineProps<{ titulo: string; nivel?: 'h2' | 'h3'; aberta?: boolean }>(), { nivel: 'h2', aberta: false })
</script>

<template>
  <details class="rsf" :open="aberta || undefined">
    <summary class="rsf__cab">
      <component :is="nivel" class="rsf__titulo">{{ titulo }}</component>
      <NuMais :tamanho="28" tom="quieto" class="rsf__mais" />
    </summary>
    <div class="rsf__corpo"><slot /></div>
  </details>
</template>

<style scoped>
.rsf { border-top: 1px solid var(--nu-cream-2); }
.rsf__cab {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; padding: 14px 22px;
  cursor: pointer; list-style: none; border-radius: 12px;
}
.rsf__cab::-webkit-details-marker { display: none; }
.rsf__cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.rsf__titulo { margin: 0; font-size: 16px; font-weight: var(--nu-w-forte); letter-spacing: -0.005em; line-height: 1.35; color: var(--nu-ink); transition: color var(--nu-dur-rapida) var(--nu-ease-cor); }
.rsf__cab:hover .rsf__titulo { color: var(--nu-blue-text); }
.rsf__mais { flex: none; }
.rsf__corpo { padding: 0 22px 22px; max-width: 820px; color: var(--nu-gray-3); font-size: 15.5px; line-height: 1.6; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida); }
@media (max-width: 760px) { .rsf__cab, .rsf__corpo { padding-left: 16px; padding-right: 16px; } }
</style>
