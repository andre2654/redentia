<script setup lang="ts">
// PR10 — card de detalhamento por ativo do simulador de ações (porte funcional
// do bloco "Resultado, {ticker}" do Calculator/Stock.vue antigo, no visual Nu):
// valor final + KPIs, composição da carteira (preço médio / qtd de ações),
// gráfico de evolução (CalcAreaChart do kit) e histórico de proventos com a
// MESMA tabela de colunas da página antiga.
// Robustez (11/11/2026): fio, não caixa. Os números ficam numa ficha com o fio
// de 1px em cima de cada um (em vez de caixinhas creme dentro do cartão), a
// tabela tem o cabeçalho em caixa alta, os números alinhados pela direita e o
// fio de 1px entre as linhas, e o tipo do provento é o NuSelo pequeno.
import { brl } from '~/components/calc/compound-math'
import type { StockSimulation } from './stock-math'

const props = defineProps<{
  result: StockSimulation & { name?: string }
  reinvest: boolean
  /** com um ativo só, o cartão da conta já mostra o valor e a curva: aqui ficam a composição e os proventos (21/10/2026) */
  resumido?: boolean
  /** em cima do creme da seção, o cartão fica branco */
  branco?: boolean
}>()

const cur = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const rateFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})

// os números no jeito brasileiro (vírgula nas casas): "804,67", "+48,20%" (antes saíam "804.67")
const duasCasas = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const returnFmt = computed(
  () => `${props.result.returnPercentage >= 0 ? '+' : ''}${duasCasas.format(props.result.returnPercentage)}%`,
)

const chartValues = computed(() => props.result.chartData.map((p) => p.value))
const xLabels = computed<[string, string, string]>(() => {
  const pts = props.result.chartData
  const first = pts[0]?.date ?? ''
  const mid = pts[Math.floor((pts.length - 1) / 2)]?.date ?? ''
  const last = pts[pts.length - 1]?.date ?? ''
  return [first, mid, last]
})

/* a tabela mostra 12 pagamentos; o resto abre no "Ver os N" (segue no HTML, escondido) */
const VISIVEIS = 12
const todos = ref(false)
const avgPerPayment = computed(() =>
  props.result.dividendsHistory.length
    ? props.result.totalDividends / props.result.dividendsHistory.length
    : 0,
)
</script>

<template>
  <div class="car" :class="{ 'car--branco': branco }">
    <h3 class="car__title">Resultado, {{ result.ticker }}</h3>
    <p v-if="result.name" class="car__name">{{ result.name }}</p>

    <template v-if="!resumido">
    <p class="car__eyebrow">Valor final</p>
    <div class="car__value">{{ cur.format(result.finalValue) }}</div>

    <div class="car__kpis">
      <div class="car__kpi">
        <span class="car__kpi-label">Total investido</span>
        <span class="car__kpi-value">{{ cur.format(result.totalInvested) }}</span>
      </div>
      <div class="car__kpi">
        <span class="car__kpi-label">Rentabilidade</span>
        <span class="car__kpi-value" :class="result.returnPercentage >= 0 ? 'car__pos' : 'car__neg'">{{ returnFmt }}</span>
      </div>
      <div class="car__kpi">
        <span class="car__kpi-label">Total de proventos</span>
        <span class="car__kpi-value car__pos">{{ cur.format(result.totalDividends) }}</span>
      </div>
    </div>
    </template>

    <div class="car__sub">
      <h4 class="car__sub-title">Composição da carteira</h4>
      <div class="car__kpis car__kpis--2">
        <div class="car__kpi">
          <span class="car__kpi-label">Preço médio de compra</span>
          <span class="car__kpi-value">{{ cur.format(result.averagePrice) }}</span>
        </div>
        <div class="car__kpi">
          <span class="car__kpi-label">Quantidade de ações</span>
          <span class="car__kpi-value">{{ duasCasas.format(result.totalShares) }}</span>
        </div>
      </div>
    </div>

    <div v-if="!resumido" class="car__chart">
      <p class="car__chart-label">Evolução do investimento</p>
      <CalcAreaChart :values="chartValues" :x-labels="xLabels" :format-y="brl" />
    </div>

    <div v-if="reinvest && result.dividendsHistory.length > 0" class="car__sub">
      <h4 class="car__sub-title">Histórico de Proventos</h4>
      <div class="car__kpis">
        <div class="car__kpi">
          <span class="car__kpi-label">Total de pagamentos</span>
          <span class="car__kpi-value">{{ result.dividendsHistory.length }}</span>
        </div>
        <div class="car__kpi">
          <span class="car__kpi-label">Total recebido</span>
          <span class="car__kpi-value car__pos">{{ cur.format(result.totalDividends) }}</span>
        </div>
        <div class="car__kpi">
          <span class="car__kpi-label">Média por pagamento</span>
          <span class="car__kpi-value">{{ cur.format(avgPerPayment) }}</span>
        </div>
      </div>
      <!-- segunda passada (08/12/2026): a .nu-tabela da base (cabeçalho 44, linhas 48,
           número à direita); o tipo é texto, não selo; 12 à vista e o resto no "Ver os N" -->
      <div class="car__tabela nu-tabela-rola" tabindex="0" role="region" :aria-label="`Proventos de ${result.ticker}`">
        <table class="nu-tabela nu-tabela--densa nu-tabela--rente">
          <thead>
            <tr>
              <th scope="col">Data de pagamento</th>
              <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Valor por ação</th>
              <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Qtd. ações</th>
              <th scope="col" class="nu-tabela__num">Total recebido</th>
              <th scope="col" class="nu-tabela__so-desk">Tipo</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(dividend, index) in result.dividendsHistory" v-show="todos || index < VISIVEIS" :key="`${result.ticker}-${index}`">
              <td class="nu-tabela__elastica">{{ new Date(dividend.payment_date).toLocaleDateString('pt-BR') }}<span v-if="dividend.label" class="nu-tabela__sub nu-tabela__so-cel">{{ dividend.label }}</span></td>
              <td class="nu-tabela__num nu-tabela__fraco nu-tabela__so-desk">{{ rateFmt.format(dividend.rate) }}</td>
              <td class="nu-tabela__num nu-tabela__fraco nu-tabela__so-desk">{{ duasCasas.format(dividend.sharesAtTime || 0) }}</td>
              <td class="nu-tabela__num">{{ cur.format(dividend.totalReceived || 0) }}<span class="nu-tabela__sub nu-tabela__so-cel">{{ rateFmt.format(dividend.rate) }} por ação</span></td>
              <td class="nu-tabela__fraco nu-tabela__so-desk">{{ dividend.label }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        v-if="result.dividendsHistory.length > VISIVEIS" type="button" class="nu-secao__mais car__mais"
        :aria-expanded="todos" @click="todos = !todos"
      >{{ todos ? 'Ver menos pagamentos' : `Ver os ${result.dividendsHistory.length} pagamentos` }}</button>
    </div>
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): o resultado não é mais um cartão dentro do cartão
   da conta. É um bloco depois do fio; com mais de um ativo, as colunas lado a
   lado, cada uma com o seu fio. Os números numa linha só (rótulo 13 cinza, valor
   20/500 tabular), sem fio por cima de cada um. */
.car { padding-top: 24px; border-top: 1px solid var(--nu-cartao-fio); min-width: 0; }
.car__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.car__name { margin: 4px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }
.car__eyebrow { margin: 20px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.car__value {
  margin-top: 4px; color: var(--nu-ink);
  font-size: var(--nu-fs-h3); font-weight: var(--nu-w-display);
  letter-spacing: var(--nu-ls-titulo); line-height: 1.05; font-variant-numeric: tabular-nums;
}
.car__kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px 24px; margin-top: 12px; }
.car__kpis--2 { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.car__kpi { display: flex; flex-direction: column; gap: 2px; }
.car__kpi-label { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.car__kpi-value { color: var(--nu-ink); font-size: 20px; font-weight: var(--nu-w-display); font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.car__pos { color: var(--nu-green-text); }
.car__neg { color: var(--nu-red-text); }
.car__sub { margin-top: 28px; }
.car__sub-title { margin: 0; color: var(--nu-ink); font-size: 16px; font-weight: var(--nu-w-medio); }
.car__chart { margin-top: 28px; }
.car__chart-label { margin: 0 0 12px; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.car__tabela { margin-top: 16px; }
.car__mais { margin-top: 4px; }
</style>
