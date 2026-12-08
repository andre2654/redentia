<script setup lang="ts">
// /guias/[slug] — página de guia completo (PR4; exemplar = open-finance).
// Contrato de UX: docs/redentia-nu/designs/Redentia Guia Open Finance.dc.html.
// O layout default já renderiza NuHeader + NuMarketTicker + NuFooter; aqui
// vive o miolo na ordem do design: barra de progresso → hero do artigo →
// corpo 2 colunas (TOC sticky com scrollspy + conteúdo em seções ancoradas,
// CTA azul antes do FAQ) → "Continue lendo." → (footer do layout).
//
// Conteúdo 100% do doc tipado (app/content/guias) — títulos, parágrafos,
// stats, passos, checklist, CTA e FAQ; nada hardcodado em componente.
//
// ROBUSTEZ (11/11/2026): um documento. A coluna de 720px em 18px/1,65, os
// títulos com ritmo (64px antes, 18px depois), o sumário lateral que acompanha
// (o traço que desliza, NuTocSidebar) e cada seção abaixo da dobra entra ao
// chegar (v-revelar). Texto, âncoras e ordem iguais.
//
// SEO: SSR com o artigo inteiro no HTML, canonical /guias/{slug}, JSON-LD
// Article + BreadcrumbList (FAQPage vem do NuFaqAccordion). Slug inexistente
// → 404. routeRules '/guias/**' cacheia 3600s no nuxt.config.
import { getGuideDoc, relatedGuideCards } from '~/content/guias'

const slug = String(useRoute().params.slug ?? '')
const doc = getGuideDoc(slug)

if (!doc) {
  throw createError({ statusCode: 404, statusMessage: 'Guia não encontrado', fatal: true })
}

const faqId = `sec-${doc.sections.length + 1}`
const tocItems = [
  ...doc.sections.map((s) => ({ label: s.title, targetId: s.id })),
  { label: doc.faqTitle, targetId: faqId },
]
const related = relatedGuideCards(doc)

usePageSeo({
  title: doc.title,
  description: doc.description,
  path: `/guias/${doc.slug}`,
  structuredData: [
    {
      '@type': 'Article',
      headline: doc.title,
      description: doc.description,
      datePublished: doc.datePublished,
      dateModified: doc.dateModified,
      author: { '@type': 'Organization', name: MARCA.nome },
      articleSection: doc.tag,
      inLanguage: 'pt-BR',
    },
    ...(doc.howTo
      ? [{
          '@type': 'HowTo',
          name: doc.howTo.name,
          description: doc.howTo.description,
          inLanguage: 'pt-BR',
          step: doc.howTo.steps.map((step, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            name: step.name,
            text: step.text,
          })),
        }]
      : []),
  ],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Guias', path: '/guias' },
    { name: doc.title, path: `/guias/${doc.slug}` },
  ],
})

// segunda passada (08/12/2026): a conversa dentro da página saiu (o cartão "IA
// da Aportou" do índice, regra 7c): o lançador do canto leva o guia junto (o
// chip no campo) e oferece as perguntas de partida no vazio do painel.
const anexoDoGuia = {
  id: `guia:${doc!.slug}`, tipo: 'guia', rotulo: rotuloCurto(`Guia · ${doc!.title}`),
  texto: `Guia ${doc!.title}: ${doc!.dek}`, rota: `/guias/${doc!.slug}`,
}
useChatDaPagina(() => ({
  contexto: { rotulo: 'Este guia', icone: 'guias', chat: anexoDoGuia },
  sugestoes: doc!.faq.slice(0, 3).map((f) => f.q),
}))

// o contexto de chat de cada número (era o NuStatCard): "Número · rótulo"
const sobre = useSobreDoContexto()
const chipDoNumero = (st: { label: string; value: string }) => ({
  id: `numero:${sobre.value}:${st.label}`, tipo: 'grafico', rotulo: rotuloComSobre(st.label, sobre.value), texto: `${st.label}: ${st.value}`,
})
</script>

<template>
  <div>
    <!-- o topo de artigo da base: a migalha (os rótulos de sempre), o H1 no
         tamanho de artigo, o dek, a assinatura e o fio na régua -->
    <NuArtigoTopo
      :migalha="[{ rotulo: 'Blog', to: '/guias' }, { rotulo: doc.tag }]"
      :titulo="doc.title" :dek="doc.dek" :meta="doc.updatedLine"
    >
      <template #autor>
        <span class="gdp__autor"><MarcaIcone :tamanho="36" /><span class="gdp__autor-nome">{{ doc.author }}</span></span>
      </template>
    </NuArtigoTopo>

    <div class="gdp">
      <div class="gdp__cols">
        <NuTocSidebar :items="tocItems" />

        <article class="gdp__article">
          <!-- o índice lateral some abaixo de 1080px: no celular e no tablet o
               mesmo sumário (mesmas âncoras) abre aqui, fechado -->
          <LegalIndice :items="tocItems" rotulo="Neste guia" />
          <section v-for="(sec, si) in doc.sections" :key="sec.id" v-revelar class="nu-prosa gdp__secao">
            <h2 :id="sec.id" class="gdp__h2" :class="{ 'gdp__h2--first': si === 0 }">{{ sec.title }}</h2>
            <template v-for="(b, bi) in sec.blocks" :key="`${sec.id}-${bi}`">
              <!-- eslint-disable-next-line vue/no-v-html -->
              <p v-if="b.kind === 'p'" v-html="b.html" />
              <!-- os números: um cartão, três colunas com fio entre elas (linhas no celular) -->
              <dl v-else-if="b.kind === 'stats'" class="nu-cartao-b gdp__numeros">
                <div v-for="st in b.items" :key="st.label" v-contexto-chat="chipDoNumero(st)" class="gdp__numero">
                  <dt class="gdp__numero-r">{{ st.label }}</dt>
                  <dd class="gdp__numero-v">{{ st.value }}</dd>
                </div>
              </dl>
              <div v-else-if="b.kind === 'steps'" class="nu-cartao-b gdp__passos">
                <NuPassos :passos="b.items.map((t) => ({ texto: t }))" html />
              </div>
              <NuCheckList v-else-if="b.kind === 'checks'" :items="b.items" />
              <GuiasEtfCostTable v-else-if="b.kind === 'etf-costs'" :tickers="b.tickers" />
              <GuiasPrecoTetoExemplo v-else-if="b.kind === 'preco-teto-vivo'" :ticker="b.ticker" />
            </template>
          </section>

          <NuCtaBanner v-revelar :title="doc.cta.title" :subtitle="doc.cta.subtitle" :to="doc.cta.to" class="gdp__cta" />

          <div v-revelar class="nu-prosa gdp__secao">
            <h2 :id="faqId" class="gdp__h2">{{ doc.faqTitle }}</h2>
            <NuFaqAccordion :items="doc.faq" :default-open="-1" variant="compact" class="gdp__faq" />
          </div>
        </article>
      </div>
    </div>

    <GuiasRelated :items="related" />
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): o artigo na língua única da leitura. O topo é o
   NuArtigoTopo (o fio na régua); a coluna de leitura é a .nu-prosa (720, 17px
   cinza, os H2 na escala da seção); o índice e o artigo ocupam a coluna inteira
   (250 + o vão + 720 = 1080: o artigo termina na régua da direita, alinhado com
   o "Continue lendo"); os números, os passos e as tabelas são cartões brancos da
   base dentro da coluna. Saíram a barra de progresso e o cartão "IA da Aportou". */
.gdp { background: var(--nu-page); padding: clamp(32px, 4.4vw, 48px) var(--nu-coluna) var(--nu-respiro-secao); }
.gdp__cols { display: flex; justify-content: space-between; gap: 40px; align-items: flex-start; }
.gdp__article { flex: 0 1 var(--nu-prosa-w); min-width: 0; max-width: var(--nu-prosa-w); animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both; }
.gdp__secao { max-width: none; }
.gdp__h2--first { margin-top: 0; }

/* a assinatura: a marca e o nome, antes da linha "Atualizado em…" */
.gdp__autor { display: inline-flex; align-items: center; gap: 10px; }
.gdp__autor-nome { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }

/* os números do guia: um cartão, três colunas separadas pelo fio; linhas no celular */
.gdp__numeros { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); margin-bottom: 0; padding: 8px 0; }
.gdp__numero { display: flex; flex-direction: column-reverse; justify-content: flex-end; gap: 8px; padding: 16px 24px; }
.gdp__numero + .gdp__numero { box-shadow: inset 1px 0 0 var(--nu-cartao-fio); }
.gdp__numero-v { margin: 0; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }
.gdp__numero-r { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.gdp__passos { padding: 28px; }

.gdp__cta { margin-top: 56px; }
.gdp__faq { margin-top: 20px; }

@media (max-width: 640px) {
  .gdp__numeros { grid-auto-flow: row; padding: 0 20px; }
  .gdp__numero { flex-direction: row; align-items: baseline; gap: 16px; padding: 16px 0; }
  .gdp__numero + .gdp__numero { box-shadow: inset 0 1px 0 var(--nu-cartao-fio); }
  .gdp__numero-v { flex: none; min-width: 56px; font-size: 26px; }
  .gdp__passos { padding: 20px; }
}
@media (prefers-reduced-motion: reduce) { .gdp__article { animation: none; } }
</style>
