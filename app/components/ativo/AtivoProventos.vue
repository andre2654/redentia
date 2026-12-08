<script setup lang="ts">
// Os proventos das direções do /asset: as mesmas linhas, barras e links do
// AcaoDividends (os destinos e as condições de cada link são os de lá: ver o
// comentário do DONO DO CLUSTER naquele arquivo). As barras têm altura fixa e
// saem do servidor; a pílula "Suas N cotas" só existe para quem entrou e
// nasce no cliente, no fim do bloco, sem empurrar nada acima dela.
// Robustez (11/11/2026): uma ação principal na dobra (a pílula do histórico);
// as outras duas viraram o link com seta (NuLinkSeta), com o mesmo texto e o
// mesmo destino. As barras crescem do chão quando chegam perto da tela (a
// regra do v-revelar: só no cliente, só o que nasceu abaixo da dobra, nada
// escondido no HTML), em cascata de 60ms; a dica flutua e entra no tempo dos tokens.
import type { AcaoDividendsVM } from '~/types/acao'
import type { AcaoPosition } from '~/composables/useAcao'

const props = withDefaults(defineProps<{
  ticker: string
  dividends: AcaoDividendsVM
  position: AcaoPosition | null
  simuladorHref?: string | null
  quantoRendeHref?: string | null
  dividendosHref?: string | null
  /** 'lado': linhas à esquerda e barras à direita; 'pilha': uma coisa embaixo da outra */
  forma?: 'lado' | 'pilha'
}>(), { simuladorHref: null, quantoRendeHref: null, dividendosHref: null, forma: 'lado' })

const sobre = useSobreDoContexto()
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const contexto = computed(() => ({
  id: `proventos:${props.ticker}`,
  tipo: 'proventos',
  rotulo: `Proventos ${props.ticker}`,
  texto: [
    `Proventos de ${props.ticker}. ${props.dividends.subtitle}`,
    textoDeLinhas(props.dividends.rows),
    props.dividends.bars.length ? `Por ano: ${props.dividends.bars.map((b) => `${b.year} ${b.valFmt}`).join('; ')}` : '',
    props.dividends.barsNote,
  ].filter(Boolean).join('\n'),
}))
const unidade = computed(() => (/por cota/.test(props.dividends.subtitle) ? 'cota' : 'ação'))
const renda = computed(() => {
  if (!props.position || props.dividends.sum12 <= 0) return null
  return `Suas ${nf0.format(props.position.qty)} cotas geraram R$ ${nf0.format(props.position.qty * props.dividends.sum12)} em 12 meses`
})
</script>

<template>
  <div v-contexto-chat="contexto" class="apv" :class="`apv--${forma}`">
    <div class="apv__dados">
      <p class="apv__sub">{{ dividends.subtitle }}</p>
      <dl class="nu-pares apv__linhas">
        <div v-for="r in dividends.rows" :key="r.l">
          <dt>{{ r.l }}</dt>
          <dd>{{ r.v }}</dd>
        </div>
      </dl>
      <div class="apv__ctas">
        <NuxtLink v-if="dividendosHref" :to="dividendosHref" class="nu-secao__mais">Ver histórico de dividendos</NuxtLink>
        <NuxtLink v-if="quantoRendeHref" :to="quantoRendeHref" class="nu-secao__mais">Quanto rende um valor</NuxtLink>
        <NuxtLink v-if="simuladorHref" :to="simuladorHref" class="nu-secao__mais">Simulador de dividendos</NuxtLink>
        <NuxtLink v-else :to="`/calculadora/dividend-yield?ticker=${ticker}`" class="nu-secao__mais">Simular renda com {{ ticker }}</NuxtLink>
      </div>
    </div>

    <!-- as barras: o mesmo gráfico do Histórico de proventos (AtivoBarras) -->
    <AtivoBarras v-if="dividends.bars.length" :barras="dividends.bars" :unidade="unidade" :nota="dividends.barsNote" class="apv__barras" />
    <p v-else class="apv__nota">{{ dividends.barsNote }}</p>
    <NuSelo v-if="renda" tom="azul" class="apv__renda">{{ renda }}</NuSelo>
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): os pares na .nu-pares, os links na .nu-secao__mais
   (uma sanfona não leva botão forte), as barras no AtivoBarras (o gráfico do Histórico),
   a renda de quem tem o papel no NuSelo azul. */
.apv { display: grid; gap: 28px 56px; }
.apv--lado { grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); align-items: end; }
@media (max-width: 860px) { .apv--lado { grid-template-columns: minmax(0, 1fr); } }
.apv__sub { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.5; font-variant-numeric: tabular-nums; }
.apv__linhas { margin-top: 12px; border-top: 1px solid var(--nu-cartao-fio); border-bottom: 1px solid var(--nu-cartao-fio); }
.apv__linhas > div:first-child { border-top: 0; }
.apv__ctas { display: flex; flex-wrap: wrap; align-items: center; gap: 0 24px; margin-top: 16px; }
.apv__nota { margin: 0; color: var(--nu-gray); font-size: 13px; line-height: 1.5; }
.apv__renda { grid-column: 1 / -1; justify-self: start; }
</style>
