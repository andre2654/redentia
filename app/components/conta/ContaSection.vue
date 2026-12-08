<script setup lang="ts">
// Painel de uma seção de /conta. Mesmo shape em todas as seções (Perfil,
// Avisos, Segurança, ...) → uma implementação só. O título é h2 (o h1 da
// página é o nome da conta no topo).
// A identidade nova (07/12/2026, docs/aportou/identidade-nova.md): o cartão
// branco do canvas (.nu-cartao-b, raio 24, a sombra fria), título de bloco de
// 20px em 600 e o apoio de 15px em cinza. O que fica DENTRO do cartão e pede
// fundo próprio usa o painel creme (.nu-painel), nunca outro cartão branco.
defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <section class="cse nu-cartao-b">
    <header class="cse__head">
      <h2 class="cse__title">{{ title }}</h2>
      <p v-if="subtitle" class="cse__sub">{{ subtitle }}</p>
    </header>
    <div class="cse__body"><slot /></div>
  </section>
</template>

<style scoped>
.cse { padding: 32px; }
.cse__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.cse__sub { margin: 6px 0 0; max-width: 62ch; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.cse__body { margin-top: 24px; }
@media (max-width: 640px) {
  .cse { padding: 20px; }
  .cse__body { margin-top: 20px; }
}
</style>
