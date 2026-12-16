<script setup lang="ts">
import { linkDoWhatsapp } from '~/utils/converse'
const etapa = ref<'abrindo' | 'erro' | 'dados'>('abrindo')
// O fragmento nunca viaja no pedido HTTP nem concede acesso à conta.
definePageMeta({ layout: false })
useHead({ title: 'Assinatura da Aportou', meta: [{ name: 'robots', content: 'noindex,nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
const { token, isAuthenticated } = useAuthState()
const assinatura = useAssinatura()
const quiz = useQuizAssinatura()
const aviso = ref('Conferindo a conta para abrir o pagamento…')
onMounted(async () => {
  const key = 'checkout-whatsapp'
  const fragmento = location.hash.slice(1)
  history.replaceState(history.state, '', location.pathname)
  let id = fragmento
  try {
    id ||= sessionStorage.getItem(key) || ''
    sessionStorage.removeItem(key)
  } catch { etapa.value = 'erro'; aviso.value = 'Abra o link em uma aba com acesso ao armazenamento do navegador.'; return }
  if (!id || !/^[a-zA-Z0-9]{48}$/.test(id)) {
    etapa.value = 'erro'
    aviso.value = 'Abra o botão de pagamento da conversa no WhatsApp.'
    return
  }
  if (!isAuthenticated.value) {
    try { sessionStorage.setItem(key, id) } catch { etapa.value = 'erro'; aviso.value = 'Entre na sua conta e abra o link da conversa novamente.'; return }
    return navigateTo('/login?redirect=/checkout-whatsapp', { replace: true })
  }
  try {
    await $fetch('/api/backend/billing/whatsapp', { method: 'POST', headers: { Authorization: 'Bearer ' + token.value }, body: { id } })
    const resultado = await assinatura.comecar()
    if (resultado === 'dados') {
      etapa.value = 'dados'
      aviso.value = 'Confirme os dados do titular para continuar.'
      quiz.abrirNosDados('continuar')
    } else if (assinatura.erro.value) { etapa.value = 'erro'; aviso.value = assinatura.erro.value }
  } catch {
    etapa.value = 'erro'
    aviso.value = 'Link vencido ou conta diferente. Peça outro botão no WhatsApp e use a conta do mesmo número.'
  }
})
</script>

<template>
  <WhatsappPassagem :titulo="etapa === 'erro' ? 'Vamos tentar de novo?' : 'Sua assinatura'" :texto="aviso" :ocupado="etapa === 'abrindo'">
    <a v-if="etapa === 'erro'" :href="linkDoWhatsapp(undefined, 'Quero assinar') || undefined">Pedir outro link no WhatsApp</a>
    <button v-else-if="etapa === 'dados'" type="button" @click="quiz.abrirNosDados('continuar')">Conferir meus dados</button>
  </WhatsappPassagem>
  <AssinaturaQuiz />
</template>
