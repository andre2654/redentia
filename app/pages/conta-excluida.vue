<script setup lang="ts">
// A última tela de quem excluiu a conta (23/12/2026). Usa a mesma moldura simples das passagens do WhatsApp:
// sem layout, sem menu e sem nenhum pedido à API. Quem chega aqui já não tem sessão. A frase diz só o que o 200
// garante; a lista do que é apagado e a do que fica a pessoa já leu, antes de confirmar.
definePageMeta({
  layout: false,
  middleware: [
    // Com a sessão de pé, a conta existe, e a frase desta tela seria mentira. Só o servidor confere: no
    // navegador, logo depois da exclusão, o cookie ainda pode estar sendo apagado.
    () => {
      if (import.meta.server && useCookie<string | null>('nu:token').value) return navigateTo('/conta')
    },
  ],
})
useHead({ title: 'Conta excluída', meta: [{ name: 'robots', content: 'noindex,nofollow' }] })
</script>

<template>
  <WhatsappPassagem
    etapa="Sua conta" titulo="Sua conta foi excluída."
    texto="O seu cadastro foi apagado. A sessão terminou em todos os aparelhos."
    :ocupado="false" feito
  >
    <NuBotaoSeta variante="carvao" largo to="/">Ir para a página inicial</NuBotaoSeta>
  </WhatsappPassagem>
</template>
