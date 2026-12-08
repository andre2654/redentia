<script setup lang="ts">
/**
 * NuBarra: a barrinha de proporção (segunda passada, 08/12/2026): o peso na
 * carteira, a fatia do ranking, o uso do limite. Trilho no fio do painel, raio
 * de pílula. Com `fatias`, a barra segmentada (as classes da carteira, com 3px
 * de vão). Eram seis cópias (K1Tabela, HomeAbertoCartoes, CarteiraProventosContas,
 * VisaoLenteRiscos, VisaoRelatorio, SimAnnualBands) e a .rcm__barra do ranking.
 *
 *   <NuBarra :valor="0.045" :maximo="0.2" rotulo="4,5% da carteira" />
 *   <NuBarra :fatias="[{ valor: 62, cor: 'var(--nu-blue)', rotulo: 'Ações' }, { valor: 38, cor: 'var(--nu-sage)', rotulo: 'Renda fixa' }]" />
 *
 * Props: valor e maximo (padrão 1), tom (carvao · azul · ambar · verde; padrão carvao a 55%),
 * altura (px, padrão 6), largura (CSS, padrão 100%), fatias ({ valor, cor, rotulo }[]),
 * rotulo (o resumo para o leitor de tela; a barra é role="img").
 */
const props = withDefaults(defineProps<{
  valor?: number
  maximo?: number
  tom?: 'carvao' | 'azul' | 'ambar' | 'verde'
  altura?: number
  largura?: string
  fatias?: { valor: number; cor: string; rotulo?: string }[]
  rotulo?: string
}>(), { valor: 0, maximo: 1, tom: 'carvao', altura: 6, largura: '100%' })
const pct = computed(() => Math.max(0, Math.min(100, (props.valor / (props.maximo || 1)) * 100)))
const soma = computed(() => (props.fatias ?? []).reduce((a, f) => a + Math.max(0, f.valor), 0) || 1)
const resumo = computed(() => props.rotulo ?? (props.fatias?.length
  ? props.fatias.map((f) => `${f.rotulo ?? ''} ${Math.round((Math.max(0, f.valor) / soma.value) * 100)}%`.trim()).join(', ')
  : `${Math.round(pct.value)}%`))
</script>

<template>
  <span class="nba" :class="[`nba--${tom}`, { 'nba--fatias': fatias?.length }]" :style="{ '--nba-h': `${altura}px`, '--nba-w': largura }" role="img" :aria-label="resumo">
    <template v-if="fatias?.length">
      <i v-for="(f, i) in fatias" :key="i" class="nba__fatia" :style="{ flexGrow: Math.max(0, f.valor), background: f.cor }" />
    </template>
    <i v-else class="nba__cheio" :style="{ width: `${pct}%` }" />
  </span>
</template>

<style scoped>
:where(.nba) { display: inline-flex; vertical-align: middle; width: var(--nba-w); }
.nba { --nba-cor: color-mix(in srgb, var(--nu-ink) 55%, transparent); height: var(--nba-h); border-radius: var(--nu-r-pill); background: var(--nu-painel-fio); overflow: hidden; }
.nba--azul { --nba-cor: var(--nu-blue); }
.nba--ambar { --nba-cor: var(--nu-azul-aviso); }
.nba--verde { --nba-cor: var(--nu-green); }
.nba__cheio { display: block; height: 100%; border-radius: inherit; background: var(--nba-cor); transition: width var(--nu-dur-lenta) var(--nu-ease-troca); }
.nba--fatias { gap: 3px; background: none; }
.nba__fatia { display: block; flex: 1 1 0; min-width: 3px; height: 100%; border-radius: var(--nu-r-pill); }
</style>
