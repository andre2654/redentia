<script setup lang="ts">
// Uma seção do documento da /carteira (24/11/2026, o canvas do meio-termo):
// o título, a frase "no seu caso" e, embaixo, um painel. Uma ideia por seção.
// É um contêiner de consulta: o que vai dentro se arruma pela largura da SEÇÃO,
// não da janela (com o painel do chat aberto a coluna encolhe e a janela não).
defineProps<{ titulo: string; idTitulo: string }>()
</script>

<template>
  <section class="dsc" :aria-labelledby="idTitulo" data-clarity-mask="true">
    <h2 :id="idTitulo" class="dsc__t">{{ titulo }}</h2>
    <p v-if="$slots.frase" class="dsc__frase"><slot name="frase" /></p>
    <div class="dsc__corpo"><slot /></div>
  </section>
</template>

<style scoped>
/* uma seção dentro da sanfona da carteira: título de bloco 20/600, a frase em 15 cinza, o conteúdo a 20 */
.dsc { position: relative; padding: 24px 0 0; container: secao / inline-size; scroll-margin-top: 56px; }
.dsc__t { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); line-height: 1.3; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.dsc__frase { margin: 8px 0 0; max-width: 760px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.6; font-variant-numeric: tabular-nums; }
.dsc__corpo { display: flex; flex-direction: column; gap: 12px; margin-top: var(--nu-respiro-titulo, 20px); }
</style>
