<script setup lang="ts">
// SÓ NO DEV (08/12/2026, segunda passada da identidade): a /simulacao sem
// sessão e sem o motor, para desenhar e fotografar. Monta o mesmo SimTela da
// página real com a carteira de exemplo do simMock; o resultado é o do mock
// (o selo "Dados ilustrativos" aparece, como quando o motor não responde).
// ?fase=assets | shock | result (padrão: result).
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no pages:extend); o
// middleware de 404 fica como segunda trava.
definePageMeta({
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Simulação (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
const fase = computed(() => {
  const f = String(route.query.fase ?? 'result')
  return f === 'assets' || f === 'shock' ? f : 'result'
})
</script>

<template>
  <SimTela :key="fase" :dev="fase" />
</template>
