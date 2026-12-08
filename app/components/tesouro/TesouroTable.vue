<script setup lang="ts">
// A tabela dos títulos do Tesouro: o hub /tesouro e o ranking do Tesouro Direto
// (RankTesouroTable é a casca dela, com a posição e os rótulos de lá).
// Segunda passada (08/12/2026): é a tabela do site (NuTabelaCartao + .nu-tabela):
// cabeçalho de 44 no creme quase branco, linhas de 56, números à direita, a
// taxa como a métrica principal, o indexador em texto (era um selo creme em
// cada uma das 59 linhas) e a linha inteira levando ao /tesouro/{slug}. No
// celular (≤ 640) é linha de lista: o título (até duas linhas) e o vencimento
// embaixo; à direita a taxa e o preço embaixo. Indexador e as colunas ficam no
// HTML, só no computador. Entre 641 e 760 o título fica preso e o resto rola.
// `visiveis` mostra as primeiras linhas; as outras ficam no HTML (v-show).
import type { TesouroRowVM } from '~/types/tesouro'

const props = withDefaults(defineProps<{
  rows: TesouroRowVM[]
  /** o filtro novo está chegando: a lista de agora fica, esmaecida */
  ocupada?: boolean
  /** a coluna da posição (o ranking do Tesouro Direto) */
  posicao?: boolean
  /** os rótulos das colunas de taxa e de preço (cada página tem os seus) */
  rotuloTaxa?: string
  rotuloPreco?: string
  /** quantas linhas aparecem; o resto abre no "Ver os N títulos" */
  visiveis?: number
  /** sem o cartão (dentro de uma sanfona) */
  solto?: boolean
  /** o chip do chat de cada linha */
  contextoDaLinha?: (row: TesouroRowVM, i: number) => Record<string, unknown>
}>(), { ocupada: false, posicao: false, rotuloTaxa: 'Taxa (a.a.)', rotuloPreco: 'Preço de compra', visiveis: undefined, solto: false, contextoDaLinha: undefined })

const aberta = ref(false)
const contexto = (row: TesouroRowVM, i: number) => props.contextoDaLinha?.(row, i) ?? { id: `tesouro:${row.slug}`, tipo: 'ativo', rotulo: rotuloCurto(row.name) }
</script>

<template>
  <NuTabelaCartao
    v-model:aberta="aberta" :visiveis="visiveis" :total="rows.length" :ocupada="ocupada" :solto="solto"
    :rotulo-mais="`Ver os ${rows.length} títulos`" rotulo-tabela="Títulos do Tesouro Direto"
  >
    <template #default="{ escondida }">
      <table class="nu-tabela tst" :class="posicao ? 'tst--pos' : 'nu-tabela--presa'">
        <thead>
          <tr>
            <th v-if="posicao" scope="col" class="nu-tabela__pos">#</th>
            <th scope="col" class="tst__titulo-th">Título</th>
            <th scope="col" class="nu-tabela__num">{{ rotuloTaxa }}</th>
            <th scope="col" class="nu-tabela__so-desk">Indexador</th>
            <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Vencimento</th>
            <th scope="col" class="nu-tabela__num nu-tabela__so-desk">{{ rotuloPreco }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in rows" v-show="!escondida(i)" :key="row.slug"
            v-contexto-chat="contexto(row, i)"
            class="nu-tabela__clicavel"
          >
            <td v-if="posicao" class="nu-tabela__pos">{{ i + 1 }}</td>
            <th scope="row" class="tst__titulo">
              <NuxtLink :to="`/tesouro/${row.slug}`" class="nu-tabela__esticado tst__nome">{{ row.name }}</NuxtLink>
              <span v-if="row.maturityFmt && row.maturityFmt !== '—'" class="nu-tabela__sub nu-tabela__so-cel">Vence em {{ row.maturityFmt }}</span>
            </th>
            <td class="nu-tabela__num nu-tabela__principal">{{ row.rateFmt }}<span v-if="row.priceBuyFmt !== '—'" class="nu-tabela__sub nu-tabela__so-cel">{{ row.priceBuyFmt }}</span></td>
            <td class="nu-tabela__fraco nu-tabela__so-desk">{{ row.indexer }}</td>
            <td class="nu-tabela__num nu-tabela__so-desk">{{ row.maturityFmt }}</td>
            <td class="nu-tabela__num nu-tabela__so-desk">{{ row.priceBuyFmt }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </NuTabelaCartao>
</template>

<style scoped>
/* o nome do título: tinta 500, quebra em até duas linhas no celular (presa à esquerda) */
.tst__nome { color: var(--nu-ink); font-weight: var(--nu-w-medio); text-decoration: none; }
@media (hover: hover) { .tst tr:hover .tst__nome { color: var(--nu-blue-text); } }
@media (min-width: 641px) and (max-width: 760px) {
  .tst__titulo, .tst__titulo-th { min-width: 180px; max-width: 200px; white-space: normal; line-height: 1.3; }
  .tst td { white-space: nowrap; }
  /* com a posição, a posição e o título ficam presos juntos */
  .tst--pos .nu-tabela__pos, .tst--pos .tst__titulo, .tst--pos .tst__titulo-th {
    position: sticky; z-index: 1; background-color: var(--nu-white);
  }
  .tst--pos .nu-tabela__pos { left: 0; }
  .tst--pos .tst__titulo, .tst--pos .tst__titulo-th { left: 32px; box-shadow: inset -1px 0 0 var(--nu-cartao-fio); }
  .tst--pos thead th { background-color: var(--nu-tabela-cabeca); }
}
/* celular: o nome do título em no máximo duas linhas, 15px */
@media (max-width: 640px) {
  .tst__nome { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 15px; line-height: 1.3; }
  .tst .nu-tabela__principal { font-size: 15px; }
}
</style>
