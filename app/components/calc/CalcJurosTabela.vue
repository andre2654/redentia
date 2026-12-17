<script setup lang="ts">
// A tabela da calculadora de juros compostos (10/12/2026): ano a ano, ou mês a
// mês quando o prazo vai até 24 meses. Lê o mesmo estado da conta
// (useJurosCompostos), então sai no HTML do servidor já com o cenário da página.
// O resumo mostra marcos do prazo. A tabela completa mantém todos os períodos no HTML.
import { brl } from './compound-math'
import type { JurosCompostosConta } from '~/composables/useJurosCompostos'

const props = withDefaults(defineProps<{ conta: JurosCompostosConta; tone?: 'cream' | 'white' }>(), { tone: 'white' })
const r = computed(() => props.conta.resultado)
const e = computed(() => props.conta.estado)
const curta = computed(() => r.value.meses <= 24)
const comInflacao = computed(() => e.value.inflacao > 0)

const colunas = computed(() => {
  const base = curta.value
    ? ['Mês', 'Aporte', 'Juros do mês', 'Saldo']
    : ['Período', 'Total investido', 'Juros acumulados', 'Saldo']
  return comInflacao.value ? [...base, 'Em dinheiro de hoje'] : base
})

const linhas = computed(() => {
  if (curta.value) {
    return r.value.porMes.map((l) => {
      const linha = [`${l.mes}º mês`, brl(l.aportePeriodo), brl(l.jurosPeriodo), brl(l.saldo)]
      return comInflacao.value ? [...linha, brl(l.saldoHoje)] : linha
    })
  }
  return r.value.porAno.map((l) => {
    const rotulo = l.mes % 12 === 0 ? `${l.mes / 12}º ano` : `${l.mes}º mês`
    const linha = [rotulo, brl(l.investido), brl(l.juros), brl(l.saldo)]
    return comInflacao.value ? [...linha, brl(l.saldoHoje)] : linha
  })
})

const completa = ref(false)
const tabelaId = useId()
const topo = ref<HTMLButtonElement>()
function recolher() {
  completa.value = false
  nextTick(() => {
    topo.value?.focus({ preventScroll: true })
    topo.value?.scrollIntoView({ block: 'center' })
  })
}
const marcos = computed(() => {
  const fim = linhas.value.length - 1
  return linhas.value.filter((_, i) => fim < 4 || [0, Math.max(1, Math.round((fim + 1) / 4) - 1), Math.floor(fim / 2), fim].includes(i))
})
const linhaCurta = computed(() => linhas.value.length < 5)
const titulo = computed(() => `Seu saldo ${curta.value ? 'mês a mês' : 'ano a ano'}`)
</script>

<template>
  <CalcBand v-revelar :tone="tone" :title="titulo">
    <p v-if="!Number.isFinite(r.total)" role="status">Revise os valores da simulação para ver a evolução do saldo.</p>
    <div v-else class="jct">
      <button v-if="!linhaCurta" ref="topo" type="button" :aria-expanded="completa" :aria-controls="tabelaId"
        @click="completa = !completa">
        {{ completa ? 'Voltar ao resumo' : 'Ver tabela completa' }}
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
      </button>
      <div v-show="!completa && !linhaCurta" class="jct__resumo">
        <table :aria-label="`Resumo · ${titulo}`">
          <thead>
            <tr>
              <th scope="col">{{ colunas[0] }}</th>
              <th scope="col">{{ curta ? 'Aporte' : 'Investido' }}</th>
              <th scope="col" class="jct__juros">{{ colunas[2] }}</th>
              <th scope="col">Saldo</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linha in marcos" :key="linha[0]">
              <th scope="row">{{ linha[0] }}</th>
              <td>{{ linha[1] }}</td>
              <td class="jct__juros">{{ linha[2] }}</td>
              <td>{{ linha[3] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-show="completa || linhaCurta" :id="tabelaId" class="jct__tabela">
        <CalcTableCard
          alinhar-numeros cards-mobile
          :tone="tone === 'white' ? 'cream' : 'white'"
          :columns="colunas"
          :rows="linhas"
          :accent-col="3"
        />
        <button v-if="!linhaCurta" type="button" @click="recolher">Voltar ao resumo</button>
      </div>
    </div>
  </CalcBand>
</template>

<style scoped>
.jct { container-type: inline-size; }
.jct__resumo { min-width: 0; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: clamp(14px, 1.2vw, 17px); }
td, th { text-align: right; font-weight: 500; padding: 12px 0; border-bottom: 1px solid var(--nu-hn-fio); overflow-wrap: anywhere; }
th:first-child { text-align: left; white-space: nowrap; }
thead th { font-size: 14px; color: var(--nu-hn-cinza-2); }
td:last-child { color: var(--nu-blue-text); font-weight: 600; }
td { padding-left: 8px; }
button { display: inline-flex; align-items: center; gap: 5px; min-height: 44px; color: var(--nu-blue-text); background: none; padding: 0; border: none; font: 550 15px var(--nu-font); cursor: pointer; }
button svg { stroke: currentColor; stroke-width: 1.5; fill: none; stroke-linecap: round; stroke-linejoin: round; }
button[aria-expanded="true"] svg { transform: rotate(180deg); }
button:hover { text-decoration: underline; }
button:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
@container (max-width: 490px) {
  .jct__juros { display: none; }
}
@media (max-width: 600px) {
  .jct__tabela :deep(.ctc__cards) { gap: 0; }
  .jct__tabela :deep(.ctc__card) { padding: 14px 0; border-radius: 0; background: none; border-bottom: 1px solid var(--nu-hn-fio); }
  .jct__tabela :deep(.ctc__card-kicker) { display: none; }
  .jct__tabela :deep(.ctc__card-head) { font-weight: 600; font-size: 16px; margin-bottom: 8px; }
  .jct__tabela :deep(.ctc__card-grid) { gap: 8px; }
  .jct__tabela :deep(.ctc__card-item dt) { font: 450 13px/1.35 var(--nu-font); letter-spacing: 0; text-transform: none; color: var(--nu-hn-cinza-2); }
  .jct__tabela :deep(.ctc__card-item dd) { font-size: 15px; font-weight: 550; }
}
</style>
