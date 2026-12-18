<script setup lang="ts">
// Visitante: conversa no WhatsApp e simulação de exemplo antes do quiz.
// Com sessão: resumo, ativos seguidos e próximos passos conforme a assinatura.
// As informações de busca em index.vue não variam com a sessão.
const { isAuthenticated, clearSession } = useAuthState()

// resumo da carteira (só logado; anônimo não dispara fetch). Token morto
// (401/403) → limpa a sessão AQUI e a página inteira volta para o conteúdo
// do visitante na mesma resposta SSR.
// C3 (laboratório): o módulo da carteira só entra para quem tem sessão; o visitante
// não baixa useCarteira nem os blocos do Início logado.
const resumoData = isAuthenticated.value ? await (await import('~/composables/useCarteira')).useCarteiraResumo() : null
if (resumoData?.data.value?.unauthenticated) {
  clearSession() // Set-Cookie de limpeza sai na própria resposta SSR
}
const resumo = computed(() =>
  resumoData?.data.value && !resumoData.data.value.unauthenticated ? resumoData.data.value : null)
const assinatura = useAssinatura()
const mostrarOferta = computed(() => assinatura.carregado.value && !assinatura.assinante.value)
</script>

<template>
  <div>
    <!-- visitante (14/12/2026): a home nova, uma peça só, que sai pronta no HTML
         do servidor e não busca dado nenhum. O FAQ dela é o mesmo (MERCADO_FAQS). -->
    <HomeNova v-if="!isAuthenticated" />

    <template v-else>
      <LazyHomeAgoraFrase :resumo="resumo" :atualizando="resumoData?.pending.value" @atualizar="resumoData?.refresh()" />

      <!-- os ativos que a pessoa segue (carga no cliente; sem ativo seguido e
           sem o gancho do primeiro uso, a faixa nem aparece) -->
      <LazySeguirFaixa />

      <div v-if="mostrarOferta" class="hct__cenarios">
        <LazyAssinaturaCenarios de="inicio-cenarios" />
      </div>

      <LazyHomeMais />

      <!-- FAQ (id="faq": a CTA da coluna esquerda ancora no próprio accordion).
           O NuFaqAccordion emite o JSON-LD FAQPage com estas perguntas. -->
      <section v-if="mostrarOferta" id="faq" class="mfq">
        <div class="mfq__cols">
          <div v-revelar class="mfq__left">
            <h2>Dúvidas sobre a assinatura</h2>
          </div>
          <div v-revelar class="mfq__right">
            <NuFaqAccordion :items="MERCADO_FAQS" surface="white" />
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
/* ——— FAQ (o mesmo da home anterior; o /benchmark-ia e a /teses copiam).
   Aportou: a faixa quente da marca, com os cartões brancos por cima, no
   contêiner de 1.240 px ——— */
.mfq { background: var(--nu-hn-papel); padding: clamp(32px, 5vw, 72px) var(--nu-coluna); }
.mfq__cols { display: flex; gap: clamp(32px, 5vw, 80px); align-items: flex-start; flex-wrap: wrap; }
.mfq__left { flex: 1 1 300px; min-width: min(280px, 100%); }
.mfq__left h2 { margin: 0; font: 300 clamp(36px,4vw,56px)/1.06 var(--nu-hn-serifa); letter-spacing: -.035em; }
.mfq__right { flex: 1.6 1 480px; min-width: min(340px, 100%); }
.hct__cenarios { padding: clamp(20px, 3vw, 40px) var(--nu-coluna); }
</style>
