<script setup lang="ts">
// Leão: o acerto de cada modelo em cada tema. Segunda passada (08/12/2026):
// era uma grade de 80 ladrilhos saturados (verde, âmbar, vermelho, raio 12);
// agora é a tabela do site (NuTabelaCartao + .nu-tabela) com a escala de calor
// dos tokens (--nu-escala-alta-1/2/3, --nu-escala-queda-1/3) no fundo da
// célula e o número em tinta: a cor nunca carrega o dado sozinha. A coluna
// "Nota" é a nota oficial do índice (questão a questão), não a média dos
// temas, e sai forte. O hover ainda acende a linha e a coluna.
const props = defineProps<{
  topics: string[]
  shortTopics?: string[]
  rows: { id: string; name: string; rank: number; cells: number[]; value?: number }[]
  footnote?: string
}>()

const hover = ref<{ r: number; c: number } | null>(null)
const nota = (row: { cells: number[]; value?: number }) =>
  Math.round(row.value ?? row.cells.reduce((a, c) => a + c, 0) / (row.cells.length || 1))
// faixa de acerto: 95+, 85+, 70+, 50+, abaixo
const tom = (v: number) => (v >= 95 ? 'alta-3' : v >= 85 ? 'alta-2' : v >= 70 ? 'alta-1' : v >= 50 ? 'queda-1' : 'queda-3')
const FAIXAS = [
  { rotulo: '95 ou mais', cor: 'var(--nu-escala-alta-3)' },
  { rotulo: '85', cor: 'var(--nu-escala-alta-2)' },
  { rotulo: '70', cor: 'var(--nu-escala-alta-1)' },
  { rotulo: '50', cor: 'var(--nu-escala-queda-1)' },
  { rotulo: 'abaixo de 50', cor: 'var(--nu-escala-queda-3)' },
]
const total = computed(() => props.rows.length)
</script>

<template>
  <div class="btl">
    <NuLegenda class="btl__legenda" :itens="FAIXAS" />
    <NuTabelaCartao :total="total" :mais="false" matriz rotulo-tabela="Acerto por tema" :nota="footnote">
      <table class="nu-tabela nu-tabela--presa nu-tabela--matriz nu-tabela--densa btl__tabela" @mouseleave="hover = null">
        <thead>
          <tr>
            <th scope="col">Modelo</th>
            <th v-for="(t, c) in topics" :key="t" scope="col" class="nu-tabela__num" :class="{ 'btl__th--on': hover?.c === c }">
              <span class="btl__long">{{ t }}</span><span class="btl__short">{{ shortTopics?.[c] ?? t }}</span>
            </th>
            <th scope="col" class="nu-tabela__num btl__nota">Nota</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, r) in rows" :key="row.id" :class="{ 'btl__linha--on': hover?.r === r }">
            <th scope="row" class="btl__nome">{{ row.rank }}º {{ row.name }}</th>
            <td
              v-for="(v, c) in row.cells" :key="c" class="nu-tabela__num btl__cel" :class="`nu-tabela__tom--${tom(v)}`"
              :aria-label="`${row.name} em ${topics[c]}: ${v}% de acerto`" @mouseenter="hover = { r, c }"
            >{{ v }}</td>
            <td class="nu-tabela__num btl__nota btl__cel" :class="`nu-tabela__tom--${tom(nota(row))}`" @mouseenter="hover = null">{{ nota(row) }}</td>
          </tr>
        </tbody>
      </table>
    </NuTabelaCartao>
  </div>
</template>

<style scoped>
.btl__legenda { margin-bottom: 16px; }
/* o cabeçalho da tabela de calor quebra em duas linhas nos temas longos */
.btl__tabela thead th { white-space: normal; line-height: 1.25; vertical-align: bottom; padding-block: 10px; }
.btl__tabela .btl__th--on { color: var(--nu-ink); }
.btl__nome { white-space: nowrap; }
.btl__linha--on .btl__nome { color: var(--nu-blue-text); }
.btl__cel { color: var(--nu-ink); transition: filter var(--nu-dur-rapida) var(--nu-ease-cor); }
.btl__cel:hover { filter: brightness(.96); }
.btl__nota { font-weight: var(--nu-w-medio); }
.btl__tabela td + td.btl__nota, .btl__tabela th + th.btl__nota { border-left: 1px solid var(--nu-cartao-fio); }
.btl__short { display: none; }
@media (max-width: 760px) {
  .btl__long { display: none; }
  .btl__short { display: inline; }
}
</style>
