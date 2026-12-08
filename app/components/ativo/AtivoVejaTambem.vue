<script setup lang="ts">
// "Veja também" do /asset: os links do resumo factual e os do fim da página
// (AcaoRelacionados) numa lista só, sem repetir destino. Todos continuam no
// HTML do servidor.
// Segunda passada (08/12/2026): a lista é a da base (NuVejaTambem forma="lista",
// linhas NuLinhaLink de 52 com o ícone pelo destino, sem quadradinho colorido, e o
// "Mais N links" na .nu-secao__mais). O rótulo continua <p> (não soma H2 às páginas).
// `visiveis`: quantos aparecem abertos; o resto fica no "Mais N links" (no HTML do servidor)
defineProps<{ links: { href: string; label: string }[]; visiveis?: number; colunas?: 1 | 2 }>()
</script>

<template>
  <NuVejaTambem v-if="links.length" forma="lista" :links="links" :visiveis="visiveis" :colunas="colunas ?? 1" :regua="false" class="avt" />
</template>
