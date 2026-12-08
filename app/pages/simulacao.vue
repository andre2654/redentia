<script setup lang="ts">
// ============================================================================
// PROTÓTIPO /simulacao — Redentia Simulação (avaliação de UX/UI do dono).
//
// O resultado vem do MOTOR (POST /simulations/run); simMock.ts sobrou como
// fallback ilustrativo quando o motor não responde. O plano real (aprovado 24/08) troca as peças:
// motor → Laravel ScenarioEngineService (MC mensal índice+beta) · biblioteca → tabela
// simulation_scenarios + rotina semanal · auth gate (padrão carteira.vue).
//
// EXCEÇÃO DE MOVIMENTO SANCIONADA PELO DONO: esta rota usa GSAP (lazy,
// só aqui) e quebra a política "entrada única" do DS §9 — morph entre
// séries, contadores e stagger fazem parte do produto desta tela.
// ============================================================================

definePageMeta({
  layout: 'default',
  // AUTH OBRIGATÓRIA (diretriz do dono: /simulacao é só pra logado). Mesmo
  // padrão inline de carteira.vue:21-24 — anônimo vai pro /login preservando
  // o destino. Até 27/08 a rota estava só com noindex e era publicamente
  // acessível, o que não sustenta uma tela que gera peça pra cliente.
  middleware: [
    (to) => {
      const token = useCookie<string | null>('nu:token')
      if (token.value) return
      return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`, { replace: true })
    },
  ],
})
usePageSeo({
  title: 'Simulação: o futuro da sua carteira',
  description: 'Simule cenários de 10 anos na sua carteira. Protótipo.',
  path: '/simulacao',
  noindex: true,
})

// O miolo mora no SimTela (08/12/2026): a /dev/simulacao monta a mesma tela com o mock.
</script>

<template>
  <SimTela />
</template>
