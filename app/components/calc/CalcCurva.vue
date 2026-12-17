<script setup lang="ts">
const props = defineProps<{
  valores: number[]
  secundaria?: number[]
  meta?: number | null
  rotuloMeta?: string
  rotuloFim?: string
  rotulos?: [string, string]
  legendaPrincipal?: string
  legendaSecundaria?: string
  rotulosPontos?: string[]
  /** Tempo desde a primeira observação. Os intervalos não precisam ser iguais. */
  posicoes?: number[]
  formatarValor?: (valor: number) => string
}>()

const id = useId()
const W = 540
const H = 152
const eixo = ref<HTMLElement>()
const selecao = ref<number | null>(null)
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const fmt = (v: number) => props.formatarValor?.(v) ?? reais.format(v)
const fim = computed(() => props.valores.length - 1)
const indice = computed(() => Math.min(selecao.value ?? fim.value, fim.value))
const interativo = computed(() => props.rotulosPontos?.length === props.valores.length && fim.value > 0)
const periodo = computed(() => props.rotulosPontos?.[indice.value] ?? props.rotulos?.[1])
const principal = computed(() => props.legendaPrincipal || 'Saldo')
const secundaria = computed(() => {
  const s = props.secundaria
  return s?.length === props.valores.length && s.every(Number.isFinite) ? s : undefined
})
const meta = computed(() => props.meta != null && Number.isFinite(props.meta) ? props.meta : null)
watch(() => props.valores, () => { selecao.value = null })

// Desenho e inspeção partem das mesmas amostras. Uma queda abaixo do
// montante investido não deve cortar a segunda curva no limite superior.
const curva = computed(() => {
  const serie = props.valores
  if (serie.length < 2 || !serie.every(Number.isFinite)) return null
  const valores = [...serie, ...(secundaria.value ?? []), meta.value ?? 0, 0]
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const y = (v: number) => H - H * (v - min) / (max - min || 1)
  const xs = props.posicoes
  const tempos = xs?.length === serie.length && xs.every((v,i) => Number.isFinite(v) && (!i || v >= xs[i-1]!)) && xs.at(-1)! > xs[0]! ? xs : null
  const x = serie.map((_,i) => W * (tempos ? (tempos[i]! - tempos[0]!) / (tempos.at(-1)! - tempos[0]!) : i / fim.value))
  const path = (vs: number[]) => vs.map((v,i) => (i ? 'L' : 'M') + x[i]!.toFixed(2) + ' ' + y(v).toFixed(2)).join(' ')
  return { x, y, linha: path(serie), segunda: secundaria.value ? path(secundaria.value) : null }
})
const ponto = computed(() => {
  const c = curva.value
  if (!c) return
  const i = indice.value
  const pct = (y: number) => y / H * 100 + '%'
  const v = props.valores[i]!
  const s = secundaria.value?.[i]
  return { x: c.x[i]! / W * 100 + '%', y: pct(c.y(v)), y2: s == null ? null : pct(c.y(s)),
    valor: fmt(v), segundo: s == null ? null : fmt(s) }
})
const leitura = computed(() => [periodo.value, principal.value, ponto.value?.valor,
  ponto.value?.segundo && props.legendaSecundaria, ponto.value?.segundo].filter(Boolean).join(', '))

function apontar(e: PointerEvent) {
  if (!interativo.value || !eixo.value || !curva.value || !e.isPrimary) return
  const { left, width } = eixo.value.getBoundingClientRect()
  const alvo = (e.clientX - left) * W / width
  const xs = curva.value.x
  let a = 0
  let b = fim.value
  while (a < b) {
    const m = (a + b) >>> 1
    if (xs[m]! < alvo) a = m + 1
    else b = m
  }
  selecao.value = a > 0 && alvo - xs[a-1]! < xs[a]! - alvo ? a - 1 : a
}
function teclado(e: KeyboardEvent) {
  const i = indice.value
  const destinos: Record<string, number> = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1,
    Home: 0, End: fim.value, PageUp: i + 10, PageDown: i - 10, Escape: fim.value }
  const alvo = destinos[e.key]
  if (typeof alvo !== 'number') return
  e.preventDefault()
  selecao.value = Math.max(0, Math.min(fim.value, alvo))
}
</script>

<template>
  <div v-if="curva && ponto" class="ccv">
    <div class="ccv__chave">
      <span><i />{{ principal }} <b>{{ ponto.valor }}</b></span>
      <span v-if="ponto.segundo"><i class="ccv__tracejado" />{{ legendaSecundaria }} <b>{{ ponto.segundo }}</b></span>
      <span v-if="meta != null"><i class="ccv__meta" />{{ rotuloMeta || fmt(meta) }}</span>
    </div>
    <div ref="eixo" class="ccv__eixo" :class="{ 'ccv__eixo--ativo': interativo }"
      :style="{ '--posicao': ponto.x }" :role="interativo ? 'slider' : 'img'" :tabindex="interativo ? 0 : undefined"
      :aria-label="interativo ? 'Evolução de ' + principal.toLowerCase() : rotuloFim || leitura"
      :aria-valuemin="interativo ? 0 : undefined" :aria-valuemax="interativo ? fim : undefined"
      :aria-valuenow="interativo ? indice : undefined" :aria-valuetext="interativo ? leitura : undefined"
      @keydown="teclado" @pointermove="apontar" @pointerdown="apontar"
      @pointerleave="e => { if (e.pointerType === 'mouse') selecao = null }" @pointercancel="selecao = null" @blur="selecao = null">
      <svg :viewBox="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient :id="id" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#98b9ff" stop-opacity=".36" />
            <stop offset="1" stop-color="#729dfa" stop-opacity=".015" />
          </linearGradient>
        </defs>
        <path :d="curva.linha + ' L540 152 L0 152 Z'" :fill="'url(#' + id + ')'" />
        <line v-if="meta != null" x1="0" :x2="W" :y1.attr="curva.y(meta)" :y2.attr="curva.y(meta)" stroke="#f4d698" stroke-dasharray="2 5" />
        <path v-if="curva.segunda" :d="curva.segunda" stroke="#adc5fc" stroke-dasharray="5 5" stroke-width="1.7" />
        <path :d="curva.linha" stroke="white" stroke-width="2.3" />
      </svg>
      <span v-if="selecao != null" class="ccv__guia" />
      <span v-if="ponto.y2 && selecao != null" class="ccv__ponto ccv__ponto--segundo" :style="{ top: ponto.y2 }" />
      <span class="ccv__ponto" :style="{ top: ponto.y }" />
      <span v-if="selecao != null" class="ccv__data">{{ periodo }}</span>
    </div>
    <div v-if="rotulos" class="ccv__datas"><span>{{ rotulos[0] }}</span><span>{{ rotulos[1] }}</span></div>
  </div>
</template>

<style scoped>
.ccv { container-type: inline-size; font: 450 14px/1.35 var(--nu-font); color: #cedafa; font-variant-numeric: tabular-nums; }
.ccv__chave, .ccv__chave span, .ccv__datas { display: flex; align-items: center; }
.ccv__chave { gap: 5px 22px; flex-wrap: wrap; }
.ccv__chave span { gap: 6px; }
.ccv__chave b { color: white; font-weight: 550; }
.ccv__chave i { width: 17px; border-top: 2px solid white; }
.ccv__chave .ccv__tracejado { border-top: 2px dashed #adc5fc; }
.ccv__chave .ccv__meta { border-top: 2px dotted #f4d698; }
.ccv__eixo { position: relative; margin: 32px 6px 11px; height: clamp(110px,27cqi,175px); user-select: none; }
.ccv__eixo--ativo { cursor: crosshair; touch-action: pan-y pinch-zoom; }
.ccv__eixo:focus-visible { outline: 2px solid #95b5ff; outline-offset: 7px; }
.ccv__eixo svg { width: 100%; height: 100%; overflow: visible; fill: none; }
.ccv__eixo svg * { vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.ccv__guia { position: absolute; inset: -4px auto 0 var(--posicao); border-left: 1px solid #f3f6ff75; }
.ccv__ponto {
  position: absolute; left: var(--posicao); width: 10px; height: 10px; transform: translate(-50%,-50%);
  background: white; border-radius: 50%; box-shadow: 0 0 0 6px #c8d6ff24, 0 0 18px #a2bbffb8;
}
.ccv__ponto--segundo { background: #a8bcf4; box-shadow: none; width: 7px; height: 7px; }
.ccv__data {
  position: absolute; top: -27px; left: clamp(77px,var(--posicao),100% - 77px);
  transform: translateX(-50%); white-space: nowrap; color: #fff; font-weight: 550;
}
.ccv__datas { justify-content: space-between; font-size: 13px; color: #b9c8e6; }
@container (max-width: 420px) {
  .ccv__chave { font-size: 13px; gap: 3px 14px; }
  .ccv__chave i { width: 13px; }
  .ccv__chave span { flex: 1 1 100%; }
  .ccv__chave b { margin-left: auto; }
}
</style>
