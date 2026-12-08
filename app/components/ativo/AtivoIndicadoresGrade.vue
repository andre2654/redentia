<script setup lang="ts">
// "Indicadores da PETR4" no desenho novo do /asset (A1Ativo, 07/12/2026): um
// cartão branco por indicador, com o rótulo, o número e uma frase que diz o
// que o número mede (utils/ativoA1 → fraseDoIndicador), sem dizer se é bom ou
// ruim. Os números são os mesmos cartões do useAcao (cartoesCoerentes); os
// selos de leitura e as notas da IA continuam na seção de antes, fechada nas
// sanfonas do fim da página.
import type { AcaoFundCard, AcaoMetricCard, AcaoPayload } from '~/types/acao'
import { dataDoProvento, fraseDoIndicador, rotuloDoIndicador } from '~/utils/ativoA1'

const props = defineProps<{ a: AcaoPayload; t: string; cartoes: AcaoFundCard[] }>()

const fundo = computed(() => props.a.kind === 'fii' || props.a.kind === 'etf')
const itens = computed(() => props.cartoes
  .filter((c): c is AcaoMetricCard => c.kind === 'metric')
  .map((c) => ({
    rotulo: rotuloDoIndicador(c.label),
    valor: c.value,
    frase: fraseDoIndicador(c.label, c.value, { unidade: fundo.value ? 'cota' : 'ação', preco: props.a.hero.priceFmt, renda12: props.a.dividends?.sum12 ?? null, fundo: fundo.value }),
  })))
/** colunas pelo total: 3 → 3, 5 → 5, 6 → 3, 9 ou 10 → 5, o resto em 4 */
const colunas = computed(() => {
  const n = itens.value.length
  if (n <= 3) return Math.max(n, 1)
  if (n === 5 || n === 9 || n === 10) return 5
  if (n === 6) return 3
  return 4
})
// cripto mostra 24 horas, 7 e 30 dias: a nota não promete "últimos 12 meses"
const leitura = computed(() => {
  const dia = props.a.dataDate ? dataDoProvento(props.a.dataDate) : null
  if (props.a.kind === 'crypto') return dia ? `Leitura de ${dia}` : ''
  return dia ? `Últimos 12 meses, leitura de ${dia}` : 'Últimos 12 meses'
})
</script>

<template>
  <section v-if="itens.length" id="indicadores-grade" v-contexto-chat="{ id: `fundamentos:${t}`, tipo: 'grafico', rotulo: rotuloComSobre('Fundamentos', t) }" class="aig">
    <div class="nu-secao__cabeca">
      <div>
        <p class="nu-secao__rotulo nu-secao__rotulo--cinza">Indicadores</p>
        <h2 class="nu-secao__titulo">Indicadores da {{ t }}</h2>
      </div>
      <p v-if="leitura" class="aig__nota">{{ leitura }}</p>
    </div>
    <dl class="aig__grade" :style="{ '--aig-n': colunas }">
      <AtivoIndicadorCartao v-for="i in itens" :key="i.rotulo" :rotulo="i.rotulo" :valor="i.valor" :frase="i.frase" dl />
    </dl>
  </section>
</template>

<style scoped>
/* segunda passada (08/12/2026): o cabeçalho e o título são os da base; o
   cartão é o AtivoIndicadorCartao (o mesmo da sanfona "Os números da empresa");
   as colunas seguem o total, para não sobrar órfão (6 → 3, 9 ou 10 → 5). */
.aig__nota { margin: 0; padding-bottom: 4px; font-size: 14px; color: var(--nu-gray); }
.aig__grade { margin: 0; display: grid; grid-template-columns: repeat(var(--aig-n, 4), minmax(0, 1fr)); gap: 12px; }
@media (max-width: 1023px) {
  .aig__nota { font-size: 13px; }
  .aig__grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
