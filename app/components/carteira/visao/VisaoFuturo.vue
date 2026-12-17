<script setup lang="ts">
import type { RendaVisao } from '~/types/carteiraVisao'
import { pctTxt } from '~/utils/carteiraVisao'
import AtivosJanela from './AtivosJanela.vue'
import CarteiraFuturo from '../CarteiraFuturo.vue'
import VisaoRendaFutura from './VisaoRendaFutura.vue'
import FaixaPatrimonio from './FaixaPatrimonio.vue'

const props = defineProps<{ renda: RendaVisao | null; patrimonio: boolean }>()
const futuro = useCarteiraFuturoDaPagina()
const vm = computed(() => futuro?.vm.value)
const dados = computed(() => futuro?.dados.value)
const { hidden } = useHiddenValues()
const aberto = ref(false)
const aba = ref<'patrimonio' | 'renda'>('patrimonio')
const carregando = computed(() => props.patrimonio && futuro?.estado.value === 'carregando')
const verRenda = computed(() => !!props.renda && (!vm.value || aba.value === 'renda'))
const anoRenda = new Date().getFullYear() + 5
// As escolhas pertencem à seção. Trocar de aba ou fechar a janela preserva ambas.
const grupo = ref('')
const cenario = ref(props.renda?.caminhos[0]?.id ?? '')
const caminho = computed(() => props.renda?.caminhos.find(c => c.id === cenario.value) ?? props.renda?.caminhos[0])
const parcela = computed(() => caminho.value?.mediana[60])
const nomeCenario = computed(() => {
  const nome = caminho.value?.nome ?? ''
  return hidden.value ? nome.replace(/R\$\s?\d[\d.,]*(?:\s+(?:milhões|milhão|mil)\b)?/gi, 'R$ ••••') : nome
})
</script>

<template>
  <div class="fut" data-clarity-mask="true">
    <div v-if="patrimonio && !vm" class="fut__espera">
      <div v-if="carregando" class="fut__esqueleto" role="status" aria-label="Calculando a projeção">
        <NuSkeleton width="42%" height="18px" radius="chip" />
        <NuSkeleton width="68%" height="52px" radius="input" />
        <NuSkeleton width="100%" height="66px" radius="card" />
      </div>
      <CarteiraFuturo v-else integrado />
    </div>
    <div v-if="(vm && dados) || (!carregando && parcela != null)" class="fut__resumo">
      <div class="fut__grade">
        <FaixaPatrimonio v-if="vm && dados" :dados="dados" :vm="vm" />
        <div v-if="parcela != null" class="fut__renda">
          <p>Em {{ anoRenda }}, a renda cobriria <b>{{ pctTxt(parcela) }} dos gastos</b>.</p>
          <div class="fut__regua" aria-hidden="true"><i :style="{ width: Math.min(100, parcela) + '%' }" /></div>
          <p v-if="caminho && caminho.id !== 'hoje'" class="fut__cenario">Cenário de renda · {{ nomeCenario }}</p>
        </div>
      </div>
      <footer>
        <p>
          <span v-if="vm?.cobertura">{{ hidden ? 'A simulação cobre parte da carteira.' : vm.cobertura }}</span>
          {{ vm?.disclaimer || 'Os resultados da simulação podem variar.' }}
        </p>
        <button type="button" class="fut__abrir" aria-haspopup="dialog" aria-label="Ver detalhes da projeção" @click="aberto = true">
          Ver detalhes
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3h5v5M17 3l-6 6M8 17H3v-5m6-1-6 6"/>
          </svg>
        </button>
      </footer>
    </div>
    <AtivosJanela v-if="aberto" titulo="Projeção em 5 anos" :pagina="verRenda ? 'renda' : 'patrimonio'" @fechar="aberto = false">
      <template #navegacao>
        <div v-if="vm && renda" class="doc-opcoes fut__abas" role="group" aria-label="Simulação em cinco anos">
          <button type="button" :aria-pressed="!verRenda" @click="aba = 'patrimonio'">Patrimônio</button>
          <button type="button" :aria-pressed="verRenda" @click="aba = 'renda'">Renda mensal</button>
        </div>
      </template>
      <div class="fut__detalhe">
        <VisaoRendaFutura v-if="verRenda && renda" v-model:cenario="cenario" :renda="renda" @conversar="aberto = false" />
        <CarteiraFuturo v-else-if="patrimonio" v-model:grupo="grupo" integrado @conversar="aberto = false" />
      </div>
    </AtivosJanela>
  </div>
</template>

<style scoped>
.fut { font: 400 15px/1.4 var(--nu-font); color: var(--nu-hn-cinza); font-variant-numeric: tabular-nums; }
.fut__resumo, .fut__esqueleto { background: var(--nu-hn-painel); padding: var(--espaco); border-radius: 14px; }
.fut__esqueleto { display: grid; gap: 22px; min-height: 252px; align-content: center; }
.fut__espera + .fut__resumo { margin-top: 16px; }
.fut__grade { display: grid; grid-template-columns: minmax(0,.9fr) minmax(0,1fr); gap: 22px clamp(26px,5cqi,68px); align-items: center; }
.fut__renda { grid-column: 1; align-self: start; }
.fut__renda:only-child { grid-column: 1 / -1; }
.fut__renda p, .fut footer p { margin: 0; }
.fut__renda b { font-weight: 550; color: var(--nu-hn-tinta); }
.fut__regua { margin-top: 9px; height: 14px; background: var(--nu-hn-fio); border-radius: 2px; mask-image: repeating-linear-gradient(90deg, black 0 5px, transparent 5px 8px); }
.fut__regua i { display: block; height: 100%; background: var(--nu-blue); }
.fut__renda .fut__cenario { margin-top: 6px; font-size: 14px; }
.fut footer { display: flex; align-items: center; gap: 14px; margin: 14px 0 -10px; }
.fut footer p { font-size: 13px; max-width: 84ch; text-wrap: pretty; }
.fut footer span { display: block; color: var(--nu-hn-tinta); }
.fut__abrir { display: flex; flex: none; align-items: center; gap: 8px; min-height: 44px; margin-left: auto; padding: 0; border: 0; background: transparent; color: var(--nu-blue-text); cursor: pointer; font: 500 15px/1.4 var(--nu-font); }
.fut__abrir:hover { text-decoration: underline; text-underline-offset: 4px; }
.fut .fut__abas.doc-opcoes { flex: none; width: 100%; flex-wrap: nowrap; }
.fut .fut__abas.doc-opcoes button { flex: 1; padding-inline: 4px; }
.fut__detalhe { margin-top: 14px; container: secao / inline-size; }
@container secao (max-width: 720px) {
  .fut, .fut__abrir { font-size: 14px; }
  .fut__grade { grid-template-columns: minmax(0,1fr); gap: 19px; }
  .fut footer { margin-block: 12px -4px; }
}
@container secao (max-width: 330px) {
  .fut__abrir svg { display: none; }
}
</style>
