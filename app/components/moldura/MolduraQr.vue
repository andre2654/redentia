<script setup lang="ts">
// O QR da conversa no WhatsApp (W4: "o QR e o número na lateral, dentro do
// cartão do Patrimônio, abaixo de um fio"). O desenho vem pronto de
// utils/qrDoWhatsapp.ts; aqui só a moldura branca de 3px com o fio, como no quadro.
import { QR_DO_WHATSAPP } from '~/utils/qrDoWhatsapp'

withDefaults(defineProps<{ tamanho?: number }>(), { tamanho: 76 })
const n = QR_DO_WHATSAPP.lado
</script>

<template>
  <span class="mqr">
    <svg
      :width.attr="tamanho" :height.attr="tamanho" :viewBox.attr="`-2 -2 ${n + 4} ${n + 4}`" shape-rendering="crispEdges"
      role="img" aria-label="QR code que abre a conversa com a Aportou no WhatsApp"
    >
      <rect x="-2" y="-2" :width.attr="n + 4" :height.attr="n + 4" fill="#FFFFFF" />
      <path :d="QR_DO_WHATSAPP.d" fill="currentColor" />
    </svg>
  </span>
</template>

<style scoped>
.mqr { display: block; flex: none; padding: 3px; border-radius: var(--nu-r-chip); background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-lateral-fio); color: var(--nu-ink); }
.mqr svg { display: block; }
</style>
