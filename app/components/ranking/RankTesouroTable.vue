<script setup lang="ts">
import type { TesouroRankingRow } from '~/types/rankings'

const props = defineProps<{ rows: TesouroRankingRow[]; posicoes?: Set<number> }>()
const linhas = computed(() => props.rows.map((row, i) => ({ row, i })).filter(({ i }) => !props.posicoes || props.posicoes.has(i)))
const aberto = ref('')
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const nfBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function fmtMaturity(iso: string | null): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return d && m && y ? `${d}/${m}/${y}` : iso
}
</script>

<template>
  <div class="rkt rkt--adaptada">
    <table class="rkt__table" aria-label="Títulos do Tesouro Direto">
      <thead>
        <tr>
          <th class="rkt__th rkt__th--pos" scope="col">#</th>
          <th class="rkt__th rkt__th--asset" scope="col">Título</th>
          <th class="rkt__th rkt__th--num rkt__th--main" scope="col">Taxa</th>
          <th class="rkt__th rkt__th--num" scope="col">Indexador</th>
          <th class="rkt__th rkt__th--num" scope="col">Vencimento</th>
          <th class="rkt__th rkt__th--num" scope="col">Preço</th>
          <th class="rkt__th rkt__mobile rkt__toggle" scope="col"><span>Dados</span></th>
          <td class="rkt__th rkt__th--ir" aria-hidden="true" />
        </tr>
      </thead>
      <tbody>
        <template v-for="{ row, i } in linhas" :key="row.slug">
        <tr
          v-contexto-chat="{ id: `ranking-tesouro:${sobre}:${row.slug}`, tipo: 'ranking', rotulo: rotuloCurto(`${i + 1}º ${row.name}`) }"
          class="rkt__row"
          @click="navigateTo(`/tesouro/${row.slug}`)"
        >
          <td class="rkt__cell rkt__cell--pos">{{ i + 1 }}</td>
          <td class="rkt__cell rkt__cell--asset rkt__cell--titulo">
            <NuxtLink :to="`/tesouro/${row.slug}`" class="rkt__nome" @click.stop>{{ row.name }}</NuxtLink>
          </td>
          <td class="rkt__cell rkt__cell--num rkt__cell--main">{{ row.rate }}</td>
          <td class="rkt__cell rkt__cell--num"><NuSelo>{{ row.indexer }}</NuSelo></td>
          <td class="rkt__cell rkt__cell--num">{{ fmtMaturity(row.maturity) }}</td>
          <td class="rkt__cell rkt__cell--num">{{ row.priceBuy == null ? '—' : nfBrl.format(row.priceBuy) }}</td>
          <td class="rkt__cell rkt__mobile rkt__toggle">
            <button type="button" class="rkt__abrir" :aria-label="'Detalhes de ' + row.name"
              :aria-expanded="aberto === row.slug" @click.stop="aberto = aberto === row.slug ? '' : row.slug">
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
            </button>
          </td>
          <td class="rkt__cell rkt__cell--ir" aria-hidden="true">
            <svg class="rkt__ir" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5" /></svg>
          </td>
        </tr>
        <tr v-if="aberto === row.slug" class="rkt__mobile">
          <td colspan="4">
            <dl class="rkt__mobile rkt__detalhes">
              <div><dt>Indexador</dt><dd>{{ row.indexer }}</dd></div>
              <div><dt>Vencimento</dt><dd>{{ fmtMaturity(row.maturity) }}</dd></div>
              <div><dt>Preço</dt><dd>{{ row.priceBuy == null ? '—' : nfBrl.format(row.priceBuy) }}</dd></div>
            </dl>
          </td>
        </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<style scoped src="./tabela-mercado.css"></style>
<style scoped src="./ranking-compacto.css"></style>
