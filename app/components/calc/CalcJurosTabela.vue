<script setup lang="ts">
// A tabela da calculadora de juros compostos (10/12/2026): ano a ano, ou mês a
// mês quando o prazo vai até 24 meses. Lê o mesmo estado da conta
// (useJurosCompostos), então sai no HTML do servidor já com o cenário da página.
// As linhas além das dez primeiras ficam no HTML, escondidas (NuTabelaCartao).
import { brl } from './compound-math'
import type { JurosCompostosConta } from '~/composables/useJurosCompostos'

const props = defineProps<{ conta: JurosCompostosConta }>()
const r = computed(() => props.conta.resultado)
const e = computed(() => props.conta.estado)
const curta = computed(() => r.value.meses <= 24)
const comInflacao = computed(() => e.value.inflacao > 0)

const colunas = computed(() => {
  const base = curta.value
    ? ['Mês', 'Aporte', 'Juros do mês', 'Saldo']
    : ['Ano', 'Total investido', 'Juros acumulados', 'Saldo']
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

const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const apoio = computed(() => {
  const ee = e.value
  const taxa = `${num(ee.taxa)}% ao ${ee.unidadeTaxa === 'mes' ? 'mês' : 'ano'}`
  const inicio = ee.inicial > 0 ? `Começando com ${brl(ee.inicial)} e guardando` : 'Guardando'
  const infl = comInflacao.value ? ` A última coluna desconta a inflação de ${num(ee.inflacao)}% ao ano.` : ''
  return `${inicio} ${brl(ee.mensal)} por mês a ${taxa}, com o aporte no fim de cada mês.${infl} Mude a conta acima e a tabela acompanha.`
})
const rotuloMais = computed(() => `Ver os ${linhas.value.length} ${curta.value ? 'meses' : 'períodos'}`)
</script>

<template>
  <section class="cpa-secao jct">
    <h2 class="cpa-h2">Tabela de juros compostos {{ curta ? 'mês a mês' : 'ano a ano' }}</h2>
    <div class="cpa-dek"><p>{{ apoio }}</p></div>
    <NuTabelaCartao
      class="jct__cartao"
      :colunas="colunas" :linhas="linhas" :forte="3" matriz
      :visiveis="10" :rotulo-mais="rotuloMais" rotulo-tabela="Tabela de juros compostos"
    />
  </section>
</template>

<style scoped>
.jct__cartao { margin-top: var(--nu-respiro-titulo); }
</style>
