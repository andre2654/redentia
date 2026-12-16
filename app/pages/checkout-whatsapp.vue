<script setup lang="ts">
// O fragmento nunca viaja no pedido HTTP nem concede acesso à conta.
definePageMeta({ layout: false })
useHead({ meta: [{ name: 'robots', content: 'noindex,nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
const { token, isAuthenticated } = useAuthState()
const assinatura = useAssinatura()
const quiz = useQuizAssinatura()
const aviso = ref('Conferindo a conta para abrir o pagamento…')
onMounted(async () => {
  const key = 'checkout-whatsapp'
  const id = location.hash.slice(1) || sessionStorage.getItem(key)
  history.replaceState(history.state, '', location.pathname)
  sessionStorage.removeItem(key)
  if (!id || !/^[a-zA-Z0-9]{48}$/.test(id)) {
    aviso.value = 'Abra o botão de pagamento da conversa no WhatsApp.'
    return
  }
  if (!isAuthenticated.value) {
    sessionStorage.setItem(key, id)
    return navigateTo('/login?redirect=/checkout-whatsapp', { replace: true })
  }
  try {
    await $fetch('/api/backend/billing/whatsapp', { method: 'POST', headers: { Authorization: 'Bearer ' + token.value }, body: { id } })
    const resultado = await assinatura.comecar()
    if (resultado === 'dados') {
      aviso.value = 'Confirme os dados do titular para continuar.'
      quiz.abrirNosDados('continuar')
    } else if (assinatura.erro.value) aviso.value = assinatura.erro.value
  } catch {
    aviso.value = 'Link vencido ou conta diferente. Peça outro botão no WhatsApp e use a conta do mesmo número.'
  }
})
</script>

<template><main aria-live="polite">{{ aviso }}<AssinaturaQuiz /></main></template>
<style scoped>main{padding:20vh 8vw;font:500 1.25rem/1.45 Figtree,sans-serif;color:#101925;background:#f7f5f1;min-height:100svh}</style>
