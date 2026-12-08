<script setup lang="ts">
// /glossario/[slug] — página de termo do glossário (KIT 2026-07-14).
// SEO IMPRESSIONANTE: hero (termo grande + short + eyebrow com a letra) →
// corpo → termos relacionados (chips) → CARD de backlink forte (rota real) →
// FAQ (NuFaqAccordion, FAQPage) → nav anterior/próximo alfabética + volta pro
// hub. Internal linking (related + backlink) é a alma da página.
//
// Slug inexistente → 404. JSON-LD DefinedTerm + BreadcrumbList + FAQPage (o
// FAQPage sai do NuFaqAccordion). routeRules '/glossario/**' cacheia 86400s.
import { getTerm, relatedTerms, neighbors } from '~/content/glossario'

const slug = String(useRoute().params.slug ?? '')
const term = getTerm(slug)

if (!term) {
  throw createError({ statusCode: 404, statusMessage: 'Termo não encontrado', fatal: true })
}

const related = relatedTerms(term)
const { prev, next } = neighbors(slug)

// Só apresentação: o parágrafo que o conteúdo já marca como "Exemplo
// ilustrativo:" vira o cartão creme com o corte, e a "Ressalva honesta:" ganha
// o fio âmbar de atenção. O texto é o mesmo, palavra por palavra.
const ehExemplo = (html: string) => html.startsWith('<strong>Exemplo ilustrativo:</strong>')
const ehRessalva = (html: string) => html.startsWith('Ressalva honesta:')
// ROBUSTEZ (11/11/2026): a leitura como documento (720px, 18px/1,65), o resto
// abaixo da dobra entra ao chegar (v-revelar); anterior/próximo com a seta que
// anda para o lado dela; "Ver todos os termos" é o NuLinkSeta; tudo em token.

usePageSeo({
  title: term.seoTitle ?? `O que é ${term.term}? Significado e como usar na B3`,
  description: term.short,
  path: `/glossario/${term.slug}`,
  structuredData: [{
    '@type': 'DefinedTerm',
    name: term.term,
    description: term.short,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: `Glossário do investidor ${MARCA.nome}`,
      url: `${useSiteOrigin()}/glossario`,
    },
    inLanguage: 'pt-BR',
  }],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Glossário', path: '/glossario' },
    { name: term.term, path: `/glossario/${term.slug}` },
  ],
})
</script>

<template>
  <div class="gt">
    <!-- o topo de artigo da base (segunda passada, 08/12/2026): a migalha
         "Glossário › A", o H1 no tamanho de artigo, a definição como dek e o fio na régua -->
    <NuArtigoTopo :migalha="[{ rotulo: 'Glossário', to: '/glossario' }, { rotulo: term.letter }]" :titulo="term.term">
      <template #dek><p class="gt__short">{{ term.short }}</p></template>
    </NuArtigoTopo>

    <div class="gt__body">
      <article v-contexto-chat="{ id: `glossario:${slug}`, tipo: 'secao', rotulo: rotuloCurto(term.term), texto: [`${term.term}: ${term.short}`, ...term.body.map((p) => p.replace(/<[^>]+>/g, ''))].join('\n') }" class="gt__article nu-prosa">
        <template v-for="(para, i) in term.body" :key="i">
          <div v-if="ehExemplo(para)" class="gt__exemplo nu-cartao-b">
            <!-- eslint-disable-next-line vue/no-v-html -->
            <p class="gt__p" v-html="para" />
          </div>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <p v-else class="gt__p" :class="{ 'gt__p--ressalva': ehRessalva(para) }" v-html="para" />
        </template>
      </article>

      <!-- no computador os relacionados e o atalho da plataforma sobem para a
           coluna da direita (a ordem no HTML é a mesma de sempre) -->
      <aside class="gt__lado">
      <!-- termos relacionados -->
      <section v-if="related.length" class="gt__block gt__block--rel">
        <h2 class="gt__h2">Termos relacionados</h2>
        <div class="gt__chips">
          <NuxtLink
            v-for="r in related"
            :key="r.slug"
            :to="`/glossario/${r.slug}`"
            class="nu-pilula nu-pilula--contorno gt__chip"
          >{{ r.term }}</NuxtLink>
        </div>
      </section>

      <!-- backlink forte pra plataforma -->
      <NuxtLink :to="term.backlink.to" class="gt__cta">
        <div class="gt__cta-text">
          <span class="gt__cta-kicker">Na plataforma</span>
          <span class="gt__cta-label">{{ term.backlink.label }}</span>
        </div>
        <span class="gt__cta-arrow">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      </NuxtLink>
      </aside>

      <!-- FAQ -->
      <section v-if="term.faq.length" v-revelar class="gt__block gt__block--faq">
        <h2 class="gt__h2">Perguntas frequentes</h2>
        <NuFaqAccordion :items="term.faq" :default-open="-1" variant="compact" class="gt__faq" />
      </section>

      <!-- nav alfabética anterior/próximo -->
      <nav v-revelar class="gt__nav" aria-label="Navegação alfabética">
        <NuxtLink v-if="prev" :to="`/glossario/${prev.slug}`" class="nu-cartao-b nu-cartao-b--p nu-cartao-b--link gt__nav-item gt__nav-item--prev">
          <span class="gt__nav-dir"><svg class="gt__nav-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M10.5 6.5 5 12l5.5 5.5" /></svg>Anterior</span>
          <span class="gt__nav-term">{{ prev.term }}</span>
        </NuxtLink>
        <span v-else class="gt__nav-spacer" />
        <NuxtLink v-if="next" :to="`/glossario/${next.slug}`" class="nu-cartao-b nu-cartao-b--p nu-cartao-b--link gt__nav-item gt__nav-item--next">
          <span class="gt__nav-dir">Próximo<svg class="gt__nav-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5" /></svg></span>
          <span class="gt__nav-term">{{ next.term }}</span>
        </NuxtLink>
      </nav>

      <p class="gt__back"><NuLinkSeta to="/glossario" tom="tinta">Ver todos os termos do glossário</NuLinkSeta></p>
    </div>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): o verbete na língua única da leitura. O topo é o
   NuArtigoTopo (migalha, H1 de artigo, a definição como dek, o fio na régua);
   a leitura é a .nu-prosa na mesma largura do guia e dos legais (720); o lado
   (relacionados e o atalho da plataforma) tem 300 e fecha a coluna na régua da
   direita; o exemplo é um cartão branco (sem a bandeirinha, sem painel solto);
   os relacionados são a pílula de filtro da base; anterior e próximo são o
   cartão-link pequeno da base. Conteúdo e ordem iguais. */
.gt { background: var(--nu-page); }
.gt__short { margin: 0; color: var(--nu-gray-3); font-size: clamp(18px, 1.6vw, 20px); font-weight: var(--nu-w-texto); line-height: 1.5; max-width: 36em; text-wrap: pretty; }

.gt__body {
  padding: clamp(32px, 4.4vw, 48px) var(--nu-coluna) var(--nu-respiro-secao);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both;
}
.gt__body > * { max-width: var(--nu-prosa-w); }
.gt__p { margin: 0; text-wrap: pretty; }
/* o ritmo da prosa entre parágrafos (o margin 0 acima vence o da .nu-prosa) */
.gt__article > * + * { margin-top: 18px; }
/* o exemplo que o texto já marca: um cartão branco dentro da prosa */
.gt__exemplo { padding: 20px 24px; }
.gt__article > .gt__exemplo, .gt__article > .gt__exemplo + * { margin-top: 28px; }
.gt__exemplo .gt__p { font-size: 16px; line-height: 1.6; }
/* a ressalva: fio âmbar de atenção à esquerda */
.gt__p--ressalva { padding-left: 20px; border-left: 3px solid var(--nu-amber); }

.gt__block { margin-top: 56px; }
.gt__h2 {
  margin: 0 0 var(--nu-respiro-titulo); color: var(--nu-ink); font-size: var(--nu-fs-secao);
  font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15;
}
.gt__chips { display: flex; flex-wrap: wrap; gap: 8px; }

/* o atalho da plataforma: o próximo passo do termo, no painel creme dentro do lado */
.gt__cta {
  position: relative;
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  margin-top: 56px; color: var(--nu-ink); -webkit-tap-highlight-color: transparent;
  border-radius: var(--nu-r-cartao-p); padding: 18px 20px;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
@media (hover: hover) { .gt__cta:hover { color: var(--nu-ink); transform: translateY(-2px); box-shadow: var(--nu-cartao-sombra-hover); } }
.gt__cta:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.gt__cta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.gt__cta-text { position: relative; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.gt__cta-kicker { color: var(--nu-blue-text); font-size: 13px; font-weight: var(--nu-w-medio); }
.gt__cta-label { font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; text-wrap: balance; }
.gt__cta-arrow { position: relative; flex-shrink: 0; display: flex; color: var(--nu-blue-text); }
.gt__cta-arrow svg { width: 18px; height: 18px; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.gt__cta:hover .gt__cta-arrow svg { transform: translateX(3px); }

.gt__faq { margin-top: 0; }

/* nav anterior/próximo: o cartão-link pequeno da base */
.gt__nav {
  display: flex; gap: 12px; margin-top: 56px;
  padding-top: 32px; border-top: 1px solid var(--nu-cartao-fio);
}
.gt__nav-item { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding: 18px 22px; }
.gt__nav-item--next { text-align: right; align-items: flex-end; }
.gt__nav-spacer { flex: 1; }
.gt__nav-dir {
  display: inline-flex; align-items: center; gap: 6px;
  color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio);
}
/* a seta anda para o lado dela */
.gt__nav-seta { width: 14px; height: 14px; flex: none; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.gt__nav-item--prev:hover .gt__nav-seta { transform: translateX(-3px); }
.gt__nav-item--next:hover .gt__nav-seta { transform: translateX(3px); }
.gt__nav-term { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }

.gt__back { margin: 32px 0 0; font-size: var(--nu-fs-md); }

/* ——— computador: a leitura (720) à esquerda e o lado (300) à direita, fechando a coluna ——— */
@media (min-width: 1080px) {
  .gt__body {
    display: grid; grid-template-columns: minmax(0, var(--nu-prosa-w)) minmax(260px, 300px);
    justify-content: space-between; column-gap: 40px; align-items: start;
  }
  .gt__body > * { grid-column: 1; }
  .gt__lado {
    grid-column: 2; grid-row: 1 / span 5; position: sticky; top: 32px; max-width: none;
    padding: 24px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  }
  .gt__lado .gt__block--rel { margin-top: 0; }
  .gt__lado .gt__h2 { margin-bottom: 14px; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
  .gt__lado .gt__cta { margin-top: 24px; background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
  .gt__lado .gt__cta:hover { transform: none; background: var(--nu-row-hover); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
  .gt__lado > .gt__cta:first-child { margin-top: 0; }
}
@media (max-width: 640px) {
  .gt__nav { flex-direction: column; }
  .gt__nav-item--next { text-align: left; align-items: flex-start; }
  .gt__nav-spacer { display: none; }
  .gt__block, .gt__cta, .gt__nav { margin-top: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .gt__body { animation: none; }
  .gt__cta, .gt__cta-arrow svg, .gt__nav-seta { transition: none; }
}
</style>
