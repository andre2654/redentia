<script setup lang="ts">
/**
 * Tabela viva de custo real de ETFs pro guia (bloco 'etf-costs').
 *
 * Busca o x-ray de cada ticker no SSR (a rota /guias/** cacheia 3600s no
 * routeRules, então o Laravel é tocado no máximo 1x/hora) e mostra o que
 * página nenhuma de gestora mostra junto: taxa de administração E custo
 * efetivo com taxa sobre taxa, calculados da carteira CVM do mês.
 *
 * Degradação honesta: ticker que falhar sai da tabela; todos falharam, o
 * bloco inteiro some — melhor guia sem tabela do que tabela vazia.
 */
import { acaoFetchEtfXray } from '~/services/acao'
import type { EtfXrayApi } from '~/types/acao'

const props = defineProps<{ tickers: string[] }>()

const config = useRuntimeConfig()
const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
const base = import.meta.server ? serverBase : '/api/backend'

const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = (v: number | null) => (v === null ? 'sem dado' : `${nf.format(v)}% a.a.`)

const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const mesAno = (asOf: string) => {
  const [y, m] = asOf.split('-')
  const mi = Number(m) - 1
  return MES[mi] ? `${MES[mi]}/${y}` : asOf
}

interface Row {
  ticker: string
  fee: string
  total: string
  piso: boolean
  asOf: string
}

const { data: rows } = await useAsyncData<Row[]>(
  `guia-etf-costs-${props.tickers.join('-')}`,
  async () => {
    const xs = await Promise.all(
      props.tickers.map((t) => acaoFetchEtfXray(base, t).catch(() => null)),
    )
    return xs
      .filter((x): x is EtfXrayApi => !!x)
      .map((x) => ({
        ticker: x.ticker,
        fee: pct(x.fees.management_fee),
        total: pct(x.fees.total_expense_ratio),
        piso: x.fees.total_expense_ratio !== null && (x.fees.incomplete || x.fees.unmapped_fund_weight > 0.001),
        asOf: x.as_of,
      }))
  },
  { default: () => [] },
)

const asOfLine = computed(() => {
  const first = rows.value[0]?.asOf
  return first ? `Carteira de ${mesAno(first)} reportada à CVM` : ''
})
</script>

<template>
  <!-- segunda passada (08/12/2026): o cartão de tabela da base (NuTabelaCartao):
       título e apoio na cabeça, cabeçalho 44 creme, número à direita, o ticker
       na peça NuTicker, o "piso" no selo, a nota no pé; no celular é linha de
       lista: o custo efetivo à direita, a taxa de administração embaixo. -->
  <NuTabelaCartao
    v-if="rows.length" class="getc" titulo="Custo real, calculado pela Aportou" titulo-tag="p" :apoio="`${asOfLine} · atualiza sozinho todo mês`"
    rotulo-tabela="Custo real dos ETFs"
  >
    <table class="nu-tabela nu-tabela--presa">
      <thead>
        <tr>
          <th scope="col">ETF</th>
          <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Taxa de administração</th>
          <th scope="col" class="nu-tabela__num">Custo efetivo total</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.ticker">
          <th scope="row"><NuTicker :codigo="r.ticker" :to="`/asset/${r.ticker}`" /></th>
          <td class="nu-tabela__num nu-tabela__so-desk">{{ r.fee }}</td>
          <td class="nu-tabela__num nu-tabela__principal"><NuSelo v-if="r.piso" tom="ambar" tamanho="p" class="getc__piso">piso</NuSelo>{{ r.total }}<span class="nu-tabela__sub nu-tabela__so-cel">taxa de adm. {{ r.fee }}</span></td>
        </tr>
      </tbody>
    </table>
    <template #pe>
      O custo efetivo soma a taxa do ETF com as taxas dos fundos que ele carrega dentro
      ("taxa sobre taxa"). Quando parte da carteira está em fundo sem taxa mapeada, o
      número é um piso. Clique no ticker pra ver a carteira aberta.
    </template>
  </NuTabelaCartao>
</template>

<style scoped>
.getc__piso { margin-right: 8px; }
/* dentro da .nu-prosa o link ganha o sublinhado do texto: o ticker não */
.getc :deep(.ntk) { text-decoration: none; }
</style>
