<script setup lang="ts">
// Corpo das páginas legais — banda branca com COLUNA DE ARTIGO (~820px) que
// estiliza a prosa jurídica com tokens Nu (h2/h3/p/ul/ol/li/strong/a). Renderiza
// a estrutura tipada (LegalSection[] + intro opcional); nada hardcodado.
// Aninhamento de lista fica em 1 nível (ul dentro de li do documento original).
//
// TOC: quando `toc`, mostra o NuTocSidebar sticky à esquerda (some ≤1080px) com
// as seções de 1º nível. Slot default = conteúdo extra abaixo do artigo.
// ROBUSTEZ (11/11/2026): um documento. Coluna de 720px em 17px/1,65 (LegalBlocks),
// títulos com ritmo (56px antes, 16px depois), a coluna do site (--nu-coluna) e
// cada seção abaixo da dobra entra ao chegar (v-revelar). O texto é o mesmo.
import type { LegalBlock, LegalSection } from '~/types/legal'

const props = withDefaults(defineProps<{
  sections: LegalSection[]
  intro?: LegalBlock[]
  toc?: boolean
  tocLabel?: string
}>(), { toc: false, tocLabel: 'Nesta página' })

const tocItems = computed(() =>
  props.sections.map((s) => ({ label: s.title, targetId: s.id })),
)
</script>

<template>
  <div class="lgd">
    <div class="lgd__cols" :class="{ 'lgd__cols--toc': toc }">
      <NuTocSidebar v-if="toc" :items="tocItems" :label="tocLabel" />

      <article class="lgd__article" :class="{ 'lgd__article--narrow': !toc }">
        <!-- celular e tablet: o mesmo sumário, fechado, no topo da leitura -->
        <LegalIndice v-if="toc" :items="tocItems" :rotulo="tocLabel" />

        <!-- lede: parágrafos de abertura antes da 1ª seção -->
        <div v-if="intro?.length" class="lgd__intro">
          <LegalBlocks :blocks="intro" lede />
        </div>

        <section v-for="(sec, si) in sections" :key="sec.id" v-revelar class="lgd__secao">
          <h2 :id="sec.id" class="lgd__h2" :class="{ 'lgd__h2--first': si === 0 && !intro?.length }">{{ sec.title }}</h2>
          <LegalBlocks :blocks="sec.blocks" />
        </section>

        <slot />
      </article>
    </div>
  </div>
</template>

<style scoped>
/* o documento sobre o creme da página (não existe faixa branca de ponta a ponta).
   Segunda passada (08/12/2026): a mesma casca do guia. O índice (250) e o
   artigo (a largura da .nu-prosa, 720) ocupam a coluna inteira: o artigo
   termina na régua da direita; os H2 na escala da seção (56 em cima). */
.lgd {
  background: var(--nu-page);
  padding: clamp(32px, 4.4vw, 48px) var(--nu-coluna) var(--nu-respiro-secao);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both;
}
.lgd__cols { display: flex; gap: 40px; align-items: flex-start; }
.lgd__cols--toc { justify-content: space-between; }
.lgd__article { flex: 0 1 var(--nu-prosa-w); min-width: 0; max-width: var(--nu-prosa-w); }
/* sem índice: a coluna de leitura à esquerda, na régua (como o topo) */
.lgd__article--narrow { flex: 1 1 auto; }

.lgd__intro { margin-bottom: 8px; }

.lgd__h2 {
  margin: 56px 0 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
  /* nada gruda no topo da moldura nova: a âncora para com folga */
  scroll-margin-top: 32px;
}
.lgd__h2--first { margin-top: 0; }
@media (max-width: 640px) { .lgd__h2 { margin-top: 44px; } .lgd__h2--first { margin-top: 0; } }
@media (prefers-reduced-motion: reduce) { .lgd { animation: none; } }
</style>
