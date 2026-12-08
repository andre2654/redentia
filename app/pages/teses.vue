<script setup lang="ts">
// /teses — o hub das teses de investimento. Desde 02/11/2026 é "A grade"
// (TesesGrade), escolhida pelo dono entre três direções ("gostei da 3, pode
// manter nela"): cartões ricos com filtros que grudam embaixo da régua do
// mercado e o FAQ no fim. Os carrosséis, o banner da Redentia AI e as
// vantagens saíram.
//
// SEO: a lista de /theses vem no SSR (useTesesPage), então o HTML da 1ª
// resposta já leva as 10 teses com link para /tese/{slug}; a convicção dia a
// dia (/api/teses-painel) só enriquece depois do mount. O FAQ emite o FAQPage
// (NuFaqAccordion). Um H1 só, o da grade.
// Robustez (11/11/2026): o FAQ, abaixo da dobra, entra ao rolar (v-revelar:
// o título e o acordeão), no ritmo de seção da base e na coluna de 1240.
const { cards, favoritos, loading, dataDate } = await useTesesPage()
// o chat saiu da /busca (02/11/2026): o botão do FAQ abre o painel do chat
const painel = useChatPainel()
// repasse (07/12/2026): o topo é o azul curto; no celular o topo fino vai por cima
definePageMeta({ azul: true })

usePageSeo({
  title: 'Teses de investimento',
  description: 'Cada tese é uma leitura do mundo transformada em ações: estudada a fundo em centenas de fontes, montada como carteira e revalidada por IA quando os fatos mudam.',
  path: '/teses',
  dateModified: dataDate, // estudo mais recente entre as teses (não o calendário)
  breadcrumbs: [{ name: 'Teses', path: '/teses' }],
})
</script>

<template>
  <div class="tsp">
    <TesesGrade :cards="cards" :favoritos="favoritos" :carregando="loading" />

    <!-- FAQ: o título de seção à esquerda e o cartão do canvas (R1Rankings),
         sem a faixa bege; os textos são os de antes -->
    <section class="tsf">
      <div v-revelar class="tsf__cabeca">
        <div>
          <p class="nu-secao__rotulo">Perguntas</p>
          <h2 class="nu-secao__titulo tsf__titulo">Ficou com alguma<br> dúvida?</h2>
          <p class="nu-secao__dek">Respostas para as principais dúvidas sobre teses de investimento na Aportou.</p>
        </div>
        <NuBotaoSeta variante="contorno" tamanho="p" class="tsf__cta" @click="painel.abrir()">Perguntar à IA</NuBotaoSeta>
      </div>
      <div v-revelar>
        <NuFaqAccordion :items="TESES_FAQS" :default-open="-1" surface="white" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.tsp { background: var(--nu-page); }
/* o FAQ na régua da coluna, no ritmo de seção da identidade nova */
.tsf { padding: 0 var(--nu-coluna) var(--nu-respiro-secao); }
.tsf__cabeca {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap;
  margin-bottom: var(--nu-respiro-titulo);
}
.tsf__cabeca > div { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.tsf__titulo br { display: none; }
.tsf__cta { flex: none; }
</style>
