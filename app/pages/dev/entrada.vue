<script setup lang="ts">
// SÓ NO DEV (07/12/2026, repasse dos fluxos de entrada): as peças que só
// aparecem com uma sessão de verdade (o muro da carteira, a volta do
// checkout, a carteira vazia, o primeiro banco, a ajuda da conexão), soltas
// numa página, para a foto e a conferência sem conta, sem cobrança e sem
// chamar a API. ?peca=muro | muro-pendente | boas-confirmando |
// boas-demorando | boas-pronta | vazia | primeiro | primeiro-generico | ajuda.
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no pages:extend).
import type { EntitlementsApi } from '~/types/assinatura'
import type { FalhaDeConexaoApi } from '~/services/carteira'

definePageMeta({
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Fluxos de entrada (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
const peca = computed(() => String(route.query.peca ?? 'muro'))
const ent = {
  plan: { slug: 'redentia', name: 'Aportou' },
  subscription: { status: 'trialing', trial_ends_at: '2026-12-10T12:00:00Z', current_period_end: '2026-12-10T12:00:00Z', cancel_at_period_end: false },
  has_active_subscription: true,
} as unknown as EntitlementsApi
const falha: FalhaDeConexaoApi = { instituicao: 'XP Investimentos', codigo: 'consentimento_recusado', frase: 'O banco recusou a autorização.', quando: '2026-12-07T12:00:00Z', tem_celular: true }
const pedir = async () => null
</script>

<template>
  <div>
    <AssinaturaMuro v-if="peca === 'muro'" />
    <AssinaturaMuro v-else-if="peca === 'muro-pendente'" pendente />
    <template v-else-if="peca.startsWith('boas-')">
      <AssinaturaBoasVindas :fase="(peca.slice(5) as 'confirmando' | 'demorando' | 'pronta')" :ent="ent" sem-carteira />
      <CarteiraVazia v-if="peca === 'boas-pronta'" />
    </template>
    <CarteiraVazia v-else-if="peca === 'vazia'" />
    <div v-else-if="peca.startsWith('primeiro')" style="padding: 48px var(--nu-coluna); max-width: 560px">
      <CarteiraPrimeiroBanco :banco="peca === 'primeiro' ? 'xp' : null" :depois="['itau', 'nubank']" teste="Teste até quinta, 10/12. Avisamos por e-mail na véspera. Cancele em Conta." />
    </div>
    <div v-else-if="peca === 'ajuda'" style="padding: 48px var(--nu-coluna); max-width: 560px">
      <CarteiraAjudaConexao :falha="falha" :pedir="pedir" />
    </div>
  </div>
</template>
