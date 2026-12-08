<script setup lang="ts">
// Tabela do caso especial tesouro-direto (renda fixa não tem /rankings/* no
// backend — deriva de GET /tesouro ordenado por rate_numeric): título,
// taxa, indexador, vencimento e preço. Linha inteira navega pro detalhe
// /tesouro/{slug}.
// Segunda passada (08/12/2026): é a casca da TesouroTable (a mesma tabela do
// hub /tesouro, na .nu-tabela), com a posição e os rótulos daqui ("Taxa",
// "Preço"). Mora dentro da sanfona: sem o cartão próprio (`solto`).
import type { TesouroRankingRow } from '~/types/rankings'
import type { TesouroRowVM } from '~/types/tesouro'

const props = defineProps<{ rows: TesouroRankingRow[] }>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const nfBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function fmtMaturity(iso: string | null): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return d && m && y ? `${d}/${m}/${y}` : iso
}

const linhas = computed<TesouroRowVM[]>(() => props.rows.map((r) => ({
  slug: r.slug,
  name: r.name,
  indexer: r.indexer,
  rateFmt: r.rate,
  maturityFmt: fmtMaturity(r.maturity),
  priceBuyFmt: r.priceBuy == null ? '—' : nfBrl.format(r.priceBuy),
})))
const contexto = (row: TesouroRowVM, i: number) => ({ id: `ranking-tesouro:${sobre.value}:${row.slug}`, tipo: 'ranking', rotulo: rotuloCurto(`${i + 1}º ${row.name}`) })
</script>

<template>
  <TesouroTable :rows="linhas" posicao rotulo-taxa="Taxa" rotulo-preco="Preço" solto :contexto-da-linha="contexto" />
</template>
