<script setup lang="ts">
// "A análise completa" (31/10/2026): o que a /carteira mostrava de cara —
// desempenho contra IBOV e CDI, movimentações e P&L mês a mês — agora sob
// pedido, depois do topo calmo. Os componentes são os mesmos de antes, com os
// mesmos números; só deixaram de disputar a primeira olhada. O Raio-X da
// carteira saiu em 07/11/2026 (o relatório da carteira entra no lugar).
// Chegar com âncora de uma dessas seções (#pnl…, os atalhos da home) abre a
// análise sozinho.
import type { CarteiraPayload } from '~/types/carteira'

// enxuta (a /carteira nova, 06/11/2026): sem o banner do MCP
const props = defineProps<{ payload: CarteiraPayload; enxuta?: boolean }>()

const ANCORAS = ['desempenho', 'movimentacoes', 'pnl']
const aberta = ref(false)

const partes = computed(() => {
  const p = props.payload
  const l: string[] = []
  if (p.chart) l.push('desempenho')
  if (p.movements) l.push('movimentações')
  if (p.heatmap) l.push('P&L mês a mês')
  return l
})
const resumo = computed(() => {
  const l = partes.value
  if (!l.length) return ''
  const txt = l.length === 1 ? l[0]! : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`
  return txt.charAt(0).toUpperCase() + txt.slice(1) + '.'
})

onMounted(() => {
  const id = useRoute().hash.slice(1)
  if (id && ANCORAS.includes(id)) {
    aberta.value = true
    nextTick(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
  }
})
</script>

<template>
  <div v-if="partes.length">
    <section class="can" :class="{ 'can--aberta': aberta }">
      <button type="button" class="can__botao" :aria-expanded="aberta" aria-controls="can-conteudo" @click="aberta = !aberta">
        <span class="can__textos">
          <span class="can__titulo">{{ aberta ? 'Esconder a análise completa' : 'Ver a análise completa' }}</span>
          <span class="can__sub">{{ resumo }}</span>
        </span>
        <NuMais :tamanho="32" :aberto="aberta" />
      </button>
    </section>

    <div v-if="aberta" id="can-conteudo" class="can__conteudo">
      <NuPortfolioChart v-if="payload.chart" id="desempenho" class="can__sec" :chart="payload.chart" data-clarity-mask="true" />
      <CarteiraMovements v-if="payload.movements" id="movimentacoes" class="can__sec" :movements="payload.movements" data-clarity-mask="true" />
      <CarteiraHeatmap v-if="payload.heatmap" id="pnl" class="can__sec" :heatmap="payload.heatmap" data-clarity-mask="true" />
      <CarteiraMcpBanner v-if="!enxuta" />
    </div>
  </div>
</template>

<style scoped>
/* A identidade nova (08/12/2026): dentro da sanfona "Rentabilidade" (sem a visão do motor), a linha que abre é o
   painel creme com o "+" da base, como o "Ver o relatório completo" */
.can { padding: 0; }
.can__botao {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 12px;
  padding: 18px 22px; border: 0; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
  cursor: pointer; font-family: inherit; text-align: left;
}
.can__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.can__textos { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.can__titulo { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.can__sub { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }
.can__conteudo { animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards; }
.can__sec { scroll-margin-top: 56px; }
</style>
