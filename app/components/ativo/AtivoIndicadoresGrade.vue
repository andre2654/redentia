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
const leitura = computed(() => (props.a.dataDate ? `Últimos 12 meses, leitura de ${dataDoProvento(props.a.dataDate)}` : 'Últimos 12 meses'))
</script>

<template>
  <section v-if="itens.length" id="indicadores-grade" v-contexto-chat="{ id: `fundamentos:${t}`, tipo: 'grafico', rotulo: rotuloComSobre('Fundamentos', t) }" class="aig">
    <div class="aig__cab">
      <div class="aig__tit">
        <p class="aig__eyebrow">Indicadores</p>
        <h2 class="aig__h2">Indicadores da {{ t }}</h2>
      </div>
      <p class="aig__nota">{{ leitura }}</p>
    </div>
    <dl class="aig__grade">
      <div v-for="i in itens" :key="i.rotulo" class="aig__cartao">
        <dt>{{ i.rotulo }}</dt>
        <dd class="aig__valor">{{ i.valor }}</dd>
        <dd v-if="i.frase" class="aig__frase">{{ i.frase }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.aig__cab { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; }
.aig__tit { display: flex; flex-direction: column; gap: 10px; }
.aig__eyebrow { margin: 0; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.aig__h2 { margin: 0; font-size: 30px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.15; color: var(--nu-ink); }
.aig__nota { margin: 0; padding-bottom: 4px; font-size: 14px; color: var(--nu-placeholder); }
.aig__grade { margin: 26px 0 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.aig__cartao { display: flex; flex-direction: column; gap: 6px; padding: 18px 20px 20px; border-radius: 18px; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); min-width: 0; }
.aig__cartao dt { font-size: 14px; color: var(--nu-gray); }
.aig__valor { margin: 0; font-size: 28px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aig__frase { margin: 4px 0 0; font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
@media (max-width: 1023px) {
  .aig__h2 { font-size: 26px; }
  .aig__nota { font-size: 13px; }
  .aig__grade { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 18px; }
  .aig__cartao { padding: 14px 14px 16px; border-radius: 16px; }
  .aig__valor { font-size: 22px; }
  .aig__frase { font-size: 12.5px; }
}
</style>
