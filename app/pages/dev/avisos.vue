<script setup lang="ts">
// SÓ NO DEV (08/12/2026, segunda passada): a /avisos ("Seus avisos") com as
// preferências de exemplo já lidas, sem o link do WhatsApp, sem sessão e sem
// chamar a API, para a foto do antes e do depois. A página é a mesma
// (pages/avisos.vue montada como componente); ela lê o exemplo que esta página
// fornece (`provide('avisos:exemplo')`). Salvar aqui grava de verdade: não toque.
// ?whatsapp=0 mostra a conta sem o aceite do WhatsApp.
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no pages:extend).
import Avisos from '~/pages/avisos.vue'

definePageMeta({
  rodape: 'enxuto',
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Avisos (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
provide('avisos:exemplo', {
  nome: 'André',
  podeWhatsapp: route.query.whatsapp !== '0',
  prefs: {
    daily_briefing: { whatsapp: true, email: false },
    carteira_provento_pago: { whatsapp: true, email: true },
    carteira_semana: { whatsapp: false, email: true },
    carteira_proventos_mes: { whatsapp: false, email: false },
    carteira_relatorio: { whatsapp: false, email: false },
  },
})
</script>

<template>
  <Avisos />
</template>
