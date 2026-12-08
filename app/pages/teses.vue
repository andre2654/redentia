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
// a conversa é o lançador do canto (identidade-nova §7c): as perguntas prontas vão para ele
useChatDaPagina(() => ({ contexto: { rotulo: 'As teses', icone: 'teses' }, sugestoes: ['O que é uma tese de investimento?', 'Como a Aportou monta cada tese?', 'Com que frequência as teses são revisadas?'] }))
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

    <!-- FAQ: a seção de perguntas da base (NuSecaoFaq, segunda passada): título à
         esquerda, o cartão embaixo, sem botão de conversa (a conversa mora no canto);
         os textos e o FAQPage são os de antes -->
    <NuSecaoFaq
      rotulo="Perguntas" titulo="Ficou com alguma dúvida?" regua class="tsf"
      dek="Respostas para as principais dúvidas sobre teses de investimento na Aportou."
      :itens="TESES_FAQS"
    />
  </div>
</template>

<style scoped>
.tsp { background: var(--nu-page); }
/* o FAQ na régua da coluna (a NuSecaoFaq já traz o respiro de seção em cima); embaixo, o fim do corpo */
.tsf { padding-bottom: var(--nu-respiro-pe); }
</style>
