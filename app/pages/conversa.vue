<script setup lang="ts">
// A Conversa em tela cheia (X1Chat, 07/12/2026): a casa da conversa com a
// Aportou. Chega-se pela caixa de conversa de qualquer página, pelo "Abrir em
// tela cheia" do painel e pelas Conversas da lateral (?sessao=<id> reabre uma).
// Fica fora do Google: é tela de uso (noindex; nenhum sitemap a lista).
// O desenho mora em components/chat/ChatTela.vue (a galeria do dev usa a mesma).
definePageMeta({ conversaPropria: true })

usePageSeo({
  title: 'Conversa',
  description: 'Converse com a Aportou sobre o mercado e a sua carteira.',
  robots: 'noindex, nofollow',
})
</script>

<template>
  <ChatTela />
</template>
