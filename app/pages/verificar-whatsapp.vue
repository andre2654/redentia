<script setup lang="ts">
import type { MeResponse } from '~/types/auth'
import { linkDoWhatsapp } from '~/utils/converse'

definePageMeta({ layout: false })
useHead({ title: 'Confirmar WhatsApp', meta: [{ name: 'robots', content: 'noindex,nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
const { iniciar, executar, ocupado, falha, mensagem, podeRepetir, revisar, concluir } = usePassagemWhatsapp('/verificar-whatsapp')
const { token } = useAuthState()
const pronto = ref(false)
const finalNumero = ref('')
const feito = ref(false)
const voltar = linkDoWhatsapp(undefined, 'Quero saber como está minha carteira.')!
const novo = linkDoWhatsapp(undefined, 'Quero confirmar meu número do WhatsApp.')!

async function preparar(sessao: string, _: string, signal: AbortSignal) {
  const me = await $fetch<MeResponse>('/api/backend/auth/me', {
    headers: { Authorization: 'Bearer ' + sessao }, signal, retry: 0, timeout: 12000,
  })
  if (signal.aborted || token.value !== sessao) return
  const digitos = me.user.celular?.replace(/\D/g, '')
  if (!digitos || digitos.length < 10) { falha.value = 'link'; return }
  finalNumero.value = digitos.slice(-4)
  pronto.value = true
}
iniciar(preparar)

function confirmar() {
  if (!pronto.value || feito.value || falha.value) return
  return executar(async (sessao, id, signal) => {
    const r = await $fetch<{ ok: boolean }>('/api/backend/me/verificar-whatsapp', {
      method: 'POST', headers: { Authorization: 'Bearer ' + sessao }, body: { id }, signal, timeout: 15000,
    })
    if (r?.ok !== true) throw new Error('Confirmação pendente')
    concluir()
    if (!signal.aborted && sessao === token.value) feito.value = true
  })
}
const titulo = computed(() => {
  if (falha.value) return podeRepetir.value ? 'Vamos tentar de novo?' : 'Não foi possível confirmar'
  if (feito.value) return 'Número confirmado'
  return pronto.value ? 'Este WhatsApp é seu?' : 'Conferindo sua conta'
})
const texto = computed(() => {
  if (mensagem.value) return mensagem.value
  if (feito.value) return 'Sua carteira já pode ser consultada na conversa. Suas preferências de avisos continuam iguais.'
  return pronto.value
    ? `O WhatsApp com final ${finalNumero.value} terá acesso aos dados da sua carteira. Só confirme se você pediu este link na conversa.`
    : 'Aguarde enquanto verificamos sua sessão na Aportou.'
})
</script>

<template>
  <WhatsappPassagem etapa="WhatsApp · Segurança" :titulo="titulo" :texto="texto" :ocupado="ocupado" :erro="!!falha" :feito="feito">
    <NuBotaoSeta v-if="podeRepetir" variante="carvao" largo @click="pronto ? revisar() : executar(preparar)">{{ pronto ? 'Revisar número' : 'Tentar novamente' }}</NuBotaoSeta>
    <NuBotaoSeta v-else-if="feito || falha" variante="carvao" largo :href="feito ? voltar : novo" rel="noreferrer">{{ feito ? 'Voltar ao WhatsApp' : 'Pedir outro link' }}</NuBotaoSeta>
    <template v-else-if="pronto">
      <NuBotaoSeta variante="carvao" largo :loading="ocupado" @click="confirmar">{{ ocupado ? 'Confirmando…' : 'Confirmar meu número' }}</NuBotaoSeta>
      <NuLinkSeta v-if="!ocupado" to="/conta" seta="nenhuma" style="margin-top:16px">Esse número não é meu</NuLinkSeta>
    </template>
  </WhatsappPassagem>
</template>
