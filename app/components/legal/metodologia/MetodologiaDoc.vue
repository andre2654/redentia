<script setup lang="ts">
// Renderer da /metodologia — MESMO PADRÃO do shared legal/LegalDoc (banda branca,
// coluna de artigo ~820px, TOC sticky, tokens Nu), especializado só no que o
// contrato genérico não cobre: a TABELA de "Atualização de dados" (§5) e o BOX de
// disclaimer (§7). Toda a prosa (p/list/subsection) passa pelo shared LegalBlocks,
// então o estilo do texto NÃO é duplicado — herda o do gabarito. Página-local por
// design (a única página estática que precisa de tabela). Texto VERBATIM na page.
// ROBUSTEZ (11/11/2026): o mesmo documento do LegalDoc (coluna do site, títulos
// com ritmo, seções que entram ao chegar); a tabela com o cabeçalho em caixa alta
// pequena (--nu-ls-caixa), números tabulares e tudo em token.
// Segunda passada (08/12/2026): a tabela é o NuTabelaCartao (cabeçalho sem caixa
// alta; no celular um cartão por linha, é tabela de texto); o aviso, um cartão branco.
import type { LegalBlock } from '~/types/legal'

/** Tabela simples (cabeçalho + linhas de células string) — só a §5 usa. */
interface MetTable { kind: 'table'; head: string[]; rows: string[][] }
/** Bloco da metodologia: os do contrato legal + a tabela. */
type MetBlock = LegalBlock | MetTable
/** Seção de 1º nível; `callout` embrulha os blocos no box de disclaimer (§7). */
interface MetSection { id: string; title: string; callout?: boolean; blocks: MetBlock[] }

const props = withDefaults(defineProps<{
  sections: MetSection[]
  intro?: LegalBlock[]
  toc?: boolean
  tocLabel?: string
}>(), { toc: false, tocLabel: 'Nesta página' })

const tocItems = computed(() =>
  props.sections.map((s) => ({ label: s.title, targetId: s.id })),
)

// helper de narrowing pro template (b.kind === 'table')
const isTable = (b: MetBlock): b is MetTable => b.kind === 'table'
</script>

<template>
  <div class="met-doc">
    <div class="met-doc__cols" :class="{ 'met-doc__cols--toc': toc }">
      <NuTocSidebar v-if="toc" :items="tocItems" :label="tocLabel" />

      <article class="met-doc__article" :class="{ 'met-doc__article--narrow': !toc }">
        <!-- celular e tablet: o mesmo sumário, fechado, no topo da leitura -->
        <LegalIndice v-if="toc" :items="tocItems" :rotulo="tocLabel" />

        <!-- lede: parágrafo de abertura antes da 1ª seção -->
        <div v-if="intro?.length" class="met-doc__intro">
          <LegalBlocks :blocks="intro" lede />
        </div>

        <section v-for="(sec, si) in sections" :key="sec.id" v-revelar class="met-doc__secao">
          <h2 :id="sec.id" class="met-doc__h2" :class="{ 'met-doc__h2--first': si === 0 && !intro?.length }">{{ sec.title }}</h2>

          <!-- §7: o aviso num cartão branco (era o painel creme solto no creme) -->
          <div v-if="sec.callout" class="nu-cartao-b met-doc__callout">
            <LegalBlocks :blocks="(sec.blocks as LegalBlock[])" />
          </div>

          <!-- demais seções: prosa via shared LegalBlocks, tabela custom no meio -->
          <template v-for="(b, bi) in sec.blocks" v-else :key="bi">
            <!-- a tabela de §5 no cartão de tabela da base: cabeçalho 44, linhas de
                 56, a 1ª coluna presa no celular e o resto rolando dentro do cartão -->
            <NuTabelaCartao
              v-if="isTable(b)" class="met-doc__tabela" :colunas="b.head" :linhas="b.rows" :numeros="false" cartoes-no-celular
              rotulo-tabela="Atualização de dados"
            />
            <LegalBlocks v-else :blocks="[b]" />
          </template>
        </section>

        <slot />
      </article>
    </div>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): a mesma casca do LegalDoc e do guia (índice de
   250 + o artigo na largura da .nu-prosa, terminando na régua da direita); a
   tabela é o NuTabelaCartao; o aviso de §7 é um cartão branco. */
.met-doc {
  background: var(--nu-page);
  padding: clamp(32px, 4.4vw, 48px) var(--nu-coluna) var(--nu-respiro-secao);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both;
}
.met-doc__cols { display: flex; gap: 40px; align-items: flex-start; }
.met-doc__cols--toc { justify-content: space-between; }
.met-doc__article { flex: 0 1 var(--nu-prosa-w); min-width: 0; max-width: var(--nu-prosa-w); }
.met-doc__article--narrow { flex: 1 1 auto; }

.met-doc__intro { margin-bottom: 8px; }

.met-doc__h2 {
  margin: 56px 0 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
  scroll-margin-top: 32px;
}
.met-doc__h2--first { margin-top: 0; }

.met-doc__tabela { margin-top: 28px; }
/* uma tabela de texto (não de números): a célula que quebra em várias linhas
   começa no alto e respira, em vez de centrar espremida nos 56 */
.met-doc__tabela :deep(tbody th), .met-doc__tabela :deep(tbody td) { height: auto; padding-top: 16px; padding-bottom: 16px; vertical-align: top; line-height: 1.5; }

/* o aviso educacional (§7): cartão branco da base, respiro 28 */
.met-doc__callout { margin-top: 20px; padding: 28px; }
.met-doc__callout :deep(.lgb__p:first-child) { margin-top: 0; }

@media (max-width: 640px) {
  .met-doc__h2 { margin-top: 44px; }
  .met-doc__h2--first { margin-top: 0; }
  .met-doc__callout { padding: 20px; }
}
@media (prefers-reduced-motion: reduce) { .met-doc { animation: none; } }
</style>
