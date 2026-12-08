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

        <section v-for="(sec, si) in sections" :key="sec.id" v-revelar>
          <h2 :id="sec.id" class="met-doc__h2" :class="{ 'met-doc__h2--first': si === 0 && !intro?.length }">{{ sec.title }}</h2>

          <!-- §7: disclaimer no box com borda azul -->
          <div v-if="sec.callout" class="met-doc__callout">
            <LegalBlocks :blocks="(sec.blocks as LegalBlock[])" />
          </div>

          <!-- demais seções: prosa via shared LegalBlocks, tabela custom no meio -->
          <template v-for="(b, bi) in sec.blocks" v-else :key="bi">
            <div v-if="isTable(b)" class="met-doc__tablewrap">
              <table class="met-doc__table">
                <thead>
                  <tr>
                    <th v-for="(h, hi) in b.head" :key="hi" scope="col">{{ h }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, ri) in b.rows" :key="ri">
                    <td v-for="(cell, ci) in row" :key="ci">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <LegalBlocks v-else :blocks="[b]" />
          </template>
        </section>

        <slot />
      </article>
    </div>
  </div>
</template>

<style scoped>
/* espelha a casca do shared legal/LegalDoc.vue: o creme da página + coluna 820px */
.met-doc {
  background: var(--nu-page);
  padding: clamp(32px, 4.4vw, 56px) var(--nu-coluna) var(--nu-respiro-secao);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both;
}
.met-doc__cols { display: flex; gap: clamp(40px, 5vw, 72px); align-items: flex-start; }
.met-doc__cols--toc { justify-content: flex-start; }
/* documento de leitura: coluna de ~720px (a tabela e o box usam a mesma) */
.met-doc__article { flex: 1; min-width: 0; max-width: 720px; }
.met-doc__article--narrow { margin-left: auto; margin-right: auto; }

.met-doc__intro { margin-bottom: clamp(12px, 2vw, 20px); }

.met-doc__h2 {
  margin: clamp(40px, 4.5vw, 56px) 0 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
  scroll-margin-top: 32px;
}
.met-doc__h2--first { margin-top: 0; }

/* tabela de atualização (§5): a tabela calma do canvas no cartão branco */
.met-doc__tablewrap {
  margin: 22px 0 0; overflow-x: auto; background: var(--nu-white);
  border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
}
.met-doc__table {
  width: 100%; border-collapse: collapse; font-size: var(--nu-fs-md);
  min-width: 520px;
}
.met-doc__table th,
.met-doc__table td {
  padding: 16px 20px; text-align: left; vertical-align: top;
  border-bottom: 1px solid var(--nu-cartao-fio);
}
.met-doc__table tbody tr:last-child td { border-bottom: 0; }
.met-doc__table th {
  height: 44px; padding-top: 12px; padding-bottom: 12px; vertical-align: middle;
  background: var(--nu-tabela-cabeca); border-bottom-color: var(--nu-painel-fio);
  color: var(--nu-gray); font-weight: var(--nu-w-medio); font-size: 13px;
}
.met-doc__table td {
  color: var(--nu-gray-3); font-weight: var(--nu-w-texto); line-height: 1.55;
  font-variant-numeric: tabular-nums;
}
.met-doc__table td:first-child { color: var(--nu-ink); font-weight: var(--nu-w-medio); }

/* box de disclaimer educacional (§7): o painel creme do canvas */
.met-doc__callout {
  margin-top: 20px; padding: clamp(20px, 2.6vw, 24px);
  background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
  border-radius: var(--nu-r-cartao-p);
}
.met-doc__callout :deep(.lgb__p:first-child) { margin-top: 0; }

@media (max-width: 760px) {
  .met-doc__table { font-size: var(--nu-fs-sm); }
  .met-doc__table th,
  .met-doc__table td { padding: 11px 13px; }
}
@media (prefers-reduced-motion: reduce) { .met-doc { animation: none; } }
</style>
