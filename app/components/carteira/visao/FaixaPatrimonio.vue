<script setup lang="ts">
import type { FuturoDadosApi } from '~/types/assinatura'
import { brlDoLeque, desenharLeque, type FuturoVM } from '~/utils/futuro'

const props = defineProps<{ dados: FuturoDadosApi; vm: FuturoVM }>()
const { hidden, mask } = useHiddenValues()
const serie = computed(() => [...props.dados.series].sort((a, b) => a.year - b.year))
const ultimo = computed(() => serie.value.length - 1)
const desenho = computed(() => desenharLeque(
  // No resumo o traço representa a mediana, inclusive quando há um exemplo individual.
  { ...props.dados, sample_paths: null },
  { w: 620, h: 152, pad: 0, xFim: 610, sino: 0 },
))
const indice = ref<number | null>(null)
const mesAno = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const leitura = computed(() => {
  const i = Math.min(indice.value ?? ultimo.value, ultimo.value)
  const ponto = serie.value[i]!
  const meses = ponto.month ?? Math.round(ponto.year * 12)
  const data = new Date(String(props.dados.as_of).slice(0, 7) + '-01T00:00:00Z')
  const fim = i === ultimo.value
  const valores = fim ? props.dados.end : ponto
  let rotulo = 'em ' + props.vm.anoFinal
  if (!fim) {
    data.setUTCMonth(data.getUTCMonth() + meses)
    rotulo = i === 0 ? 'hoje' : Number.isFinite(data.getTime()) ? 'em ' + mesAno.format(data).replace('.', '') : 'no mês ' + meses
  }
  return {
    rotulo, valor: mask(brlDoLeque(valores.p50)),
    faixa: mask(brlDoLeque(valores.p10) + ' a ' + brlDoLeque(valores.p90)),
    x: (10 + 600 * ponto.year / (serie.value[ultimo.value]!.year || 1)) / 620 * 100,
  }
})
function mover(e: PointerEvent) {
  const caixa = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ano = ((e.clientX - caixa.left) / caixa.width * 620 - 10) / 600 * serie.value[ultimo.value]!.year
  indice.value = serie.value.reduce((a, p, i) => Math.abs(p.year - ano) < Math.abs(serie.value[a]!.year - ano) ? i : a, 0)
}
function teclado(e: KeyboardEvent) {
  const i = Math.min(indice.value ?? ultimo.value, ultimo.value)
  const teclas: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, ArrowDown: i - 1, Home: 0, End: ultimo.value }
  if (e.key === 'Escape') indice.value = null
  const destino = teclas[e.key]
  if (destino == null) return
  e.preventDefault()
  indice.value = Math.max(0, Math.min(ultimo.value, destino))
}
</script>

<template>
  <div class="faixa__resposta">
    Patrimônio estimado {{ leitura.rotulo }}
    <strong :style="{ '--digitos': leitura.valor.length }">{{ leitura.valor }}</strong>
    Em valores de hoje.
  </div>
  <figure class="faixa" v-contexto-chat="{ id: 'carteira:futuro', tipo: 'grafico', rotulo: 'Patrimônio projetado', texto: hidden ? 'Projeção de patrimônio.' : [vm.frase, vm.cenarios, vm.cobertura, vm.disclaimer].filter(Boolean).join(' ') }">
    <figcaption>Em 8 de 10 simulações <b>{{ leitura.faixa }}</b></figcaption>
    <div class="faixa__curva" role="slider" tabindex="0" aria-label="Patrimônio ao longo da projeção"
      aria-valuemin="0" :aria-valuemax="ultimo" :aria-valuenow="indice ?? ultimo"
      :aria-valuetext="leitura.rotulo + ', ' + leitura.valor + ', faixa de ' + leitura.faixa"
      @pointerdown="mover" @pointermove="mover" @pointerleave="$event.pointerType === 'mouse' && (indice = null)"
      @pointercancel="indice = null" @blur="indice = null" @keydown="teclado">
      <svg viewBox="0 0 620 152" preserveAspectRatio="none" aria-hidden="true">
        <path :d="desenho.faixa80" class="faixa__fora" />
        <path :d="desenho.faixa50" class="faixa__dentro" />
        <path :d="desenho.meio" class="faixa__linha" vector-effect="non-scaling-stroke" />
      </svg>
      <i class="faixa__fim" :style="{ top: desenho.y.meio / 152 * 100 + '%' }" />
      <i v-if="indice != null" class="faixa__mira" :style="{ left: leitura.x + '%' }" />
    </div>
    <div class="faixa__datas"><span>Hoje · {{ mask(vm.hoje) }}</span><span>{{ vm.anoFinal }}</span></div>
  </figure>
</template>

<style scoped>
.faixa__resposta { container: estimativa / inline-size; align-self: end; }
.faixa__resposta strong { display: block; margin: 8px 0; color: var(--nu-hn-tinta); font: 300 min(clamp(36px,12cqi,60px),calc(171cqi / var(--digitos)))/1.05 var(--nu-hn-serifa); letter-spacing: -.04em; white-space: nowrap; }
.faixa { min-width: 0; margin: 0; grid-column: 2; grid-row: 1 / span 2; align-self: center; }
.faixa:last-child { grid-row: 1; }
.faixa__resposta:has(+ .faixa:last-child) { align-self: center; }
.faixa figcaption, .faixa__datas { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 3px 8px; }
.faixa b { color: var(--nu-hn-tinta); font-weight: 550; }
.faixa__curva { position: relative; margin-block: 8px 4px; height: clamp(112px,12cqi,146px); cursor: crosshair; touch-action: pan-y; }
.faixa__curva svg { width: 100%; height: 100%; display: block; }
.faixa__fora { fill: var(--nu-blue); fill-opacity: .12; }
.faixa__dentro { fill: var(--nu-blue); fill-opacity: .19; }
.faixa__linha { fill: none; stroke: var(--nu-blue); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.faixa__fim { position: absolute; left: 98.387%; transform: translate(-50%,-50%); width: 9px; height: 9px; background: var(--nu-blue); box-shadow: 0 0 0 5px var(--nu-blue-16); border-radius: 50%; }
.faixa__mira { position: absolute; top: 0; bottom: 0; border-left: 1px dashed var(--nu-blue); pointer-events: none; }
.faixa__datas { font-size: 14px; }
@container secao (width < 430px) or (720px < width < 920px) {
  .faixa figcaption { flex-direction: column; }
}
@container secao (max-width: 720px) {
  .faixa, .faixa:last-child { grid-area: auto; }
  .faixa__curva { height: clamp(84px,24cqi,120px); margin-block: 4px; }
  .faixa__datas { font-size: 13px; }
}
@media (prefers-reduced-motion: no-preference) {
  .faixa__curva { animation: revelar .6s var(--nu-ease-saida) both; }
}
@keyframes revelar { from { clip-path: inset(-12px 100% -12px -12px); } to { clip-path: inset(-12px); } }
</style>
