<script setup lang="ts">
// Uma peça da resposta da IA (05/12/2026, o motor novo da conversa): escolhe o
// componente pelo `tipo` e põe a legenda embaixo. A legenda é a frase da
// conversa ("Quem puxou o mês foi HGLG11"): sai como texto de balão logo abaixo
// da peça, não como rodapé miúdo. Peça de tipo desconhecido não desenha nada
// (o useNuChat já descartou a malformada com o ehPeca).
import type { Component } from 'vue'
import type { Peca, TipoDePeca } from '~/types/chat-pecas'
import PecaIndicador from './PecaIndicador.vue'
import PecaTabela from './PecaTabela.vue'
import PecaComparativo from './PecaComparativo.vue'
import PecaProventos from './PecaProventos.vue'
import PecaRanking from './PecaRanking.vue'
import PecaCalor from './PecaCalor.vue'
import PecaLinha from './PecaLinha.vue'
import PecaTempo from './PecaTempo.vue'
import PecaNoticia from './PecaNoticia.vue'
import PecaCenario from './PecaCenario.vue'
import PecaMeta from './PecaMeta.vue'
import PecaRetrospectiva from './PecaRetrospectiva.vue'

const props = defineProps<{ peca: Peca }>()

const POR_TIPO: Record<TipoDePeca, Component> = {
  cartao_de_indicador: PecaIndicador,
  tabela_curta: PecaTabela,
  comparativo: PecaComparativo,
  calendario_de_proventos: PecaProventos,
  ranking: PecaRanking,
  mapa_de_calor: PecaCalor,
  grafico_de_linha: PecaLinha,
  linha_do_tempo: PecaTempo,
  cartao_de_noticia: PecaNoticia,
  faixa_de_cenario: PecaCenario,
  barra_de_meta: PecaMeta,
  retrospectiva: PecaRetrospectiva,
}

const componente = computed(() => POR_TIPO[props.peca.tipo] ?? null)
const legenda = computed(() => props.peca.legenda?.trim() ?? '')
</script>

<template>
  <div v-if="componente" class="cpc">
    <component :is="componente" :peca="peca" />
    <p v-if="legenda" class="cpc__legenda">{{ legenda }}</p>
  </div>
</template>

<style scoped>
.cpc { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
/* a legenda é a fala da conversa: o mesmo balão branco das bolhas da IA */
.cpc__legenda {
  align-self: flex-start; max-width: 100%; margin: 0; padding: 11px 16px; border-radius: 5px 20px 20px 20px;
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2);
  color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; overflow-wrap: break-word;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) 160ms both;
}
</style>
