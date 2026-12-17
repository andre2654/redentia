<script setup lang="ts">
// A bandeirinha do logo num ladrilho azul: o rosto da Aportou nas peças da home
// nova (a janela da carteira, o aviso, a conversa). Decorativo: o nome vem ao lado.
withDefaults(defineProps<{ tamanho?: number }>(), { tamanho: 28 })
</script>

<template>
  <span class="hn-emb" aria-hidden="true" :style="{ width: `${tamanho}px`, height: `${tamanho}px`, borderRadius: `${Math.round(tamanho * 0.28)}px` }">
    <svg viewBox="404 -12 74 60" :width.attr="Math.round(tamanho * 0.56)"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z" /></svg>
  </span>
</template>

<style scoped>
.hn-emb { display: inline-flex; align-items: center; justify-content: center; flex: none; background: var(--nu-hn-emblema); }
.hn-emb svg { display: block; height: auto; fill: var(--nu-hn-branco); }
</style>
