<script setup lang="ts">
const props = defineProps<{
  label: string
  modelValue: number
  min: number
  max: number
  step: number
  valueText: string
  deltaText: string
  diferenca?: string
  base: number
  year: number
  years: number[]
}>()
const emit = defineEmits<{ 'update:modelValue': [v: number]; 'update:year': [y: number] }>()

function onInput(e: Event) {
  const input = e.target as HTMLInputElement
  const valor = Number(input.value)
  const passos = Math.round((valor - props.min) / props.step)
  const alvo = Math.abs(valor - props.base) < props.step / 2 ? props.base : props.min + passos * props.step
  emit('update:modelValue', Number(alvo.toFixed(2)))
  nextTick(() => { input.value = String(props.modelValue) })
}
function mover(e: KeyboardEvent) {
  const sentido = ['ArrowUp', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowDown', 'ArrowLeft'].includes(e.key) ? -1 : 0
  if (!sentido) return
  e.preventDefault()
  // A referência pode ficar entre duas marcas. Saia dela sempre na direção escolhida.
  const { modelValue, step, min, max, base } = props
  const inicio = modelValue === base ? base + sentido * step : modelValue
  const alvo = modelValue === base
    ? min + sentido * Math.ceil(sentido * (inicio - min) / step - 1e-8) * step
    : (modelValue - base) * sentido < 0 && Math.abs(modelValue - base) < 2 * step - 1e-8
      ? base : inicio + sentido * step
  emit('update:modelValue', Number(Math.max(min, Math.min(max, alvo)).toFixed(2)))
}
function onYear(e: Event) {
  emit('update:year', Number((e.target as HTMLSelectElement).value))
}

const posicaoBase = computed(() => (props.base - props.min) / (props.max - props.min) * 100)
</script>

<template>
  <div class="sdc">
    <div class="sdc__label">{{ label }}<small>{{ deltaText }}</small></div>
    <span class="sdc__value">{{ valueText }}<small v-if="diferenca">{{ diferenca }}</small></span>
    <label v-if="modelValue !== base" class="sdc__year">
      em
      <select :value="year" :aria-label="`Ano do cenário de ${label}`" @change="onYear">
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>
    </label>
    <div class="sdc__ruler">
      <i v-if="posicaoBase >= 0 && posicaoBase <= 100" :style="{ left: posicaoBase + '%' }" />
      <input type="range" :min="min" :max="max" step="any" :value="modelValue"
        :aria-label="label" :aria-valuetext="valueText + (modelValue !== base ? ' em ' + year : '')"
        @input="onInput" @keydown="mover">
    </div>
  </div>
</template>

<style scoped>
.sdc { display: grid; grid-template-columns: minmax(0, 1fr) clamp(100px, 11vw, 142px); align-items: center; color: white; gap: 0 10px; font-variant-numeric: tabular-nums; }
.sdc__label { display: grid; align-content: center; min-height: clamp(52px, 5vw, 65px); font: 500 16px/1.3 var(--nu-font); }
.sdc small { display: block; font: 400 14px/1.45 var(--nu-font); color: #c1cbdf; }
.sdc__value { text-align: right; font: 300 clamp(30px,3vw,42px)/1 var(--nu-hn-serifa); letter-spacing: -.035em; padding-top: 2px; white-space: nowrap; }
.sdc__value small { letter-spacing: 0; }
.sdc__year { grid-area: 2 / 2; display: flex; justify-content: flex-end; align-items: center; font-size: 14px; }
.sdc select { height: 44px; font: 500 16px var(--nu-font); margin-left: 4px; cursor: pointer; color: white; border: none; background: transparent; }
.sdc option { background: var(--nu-ink); }
.sdc__ruler { grid-area: 2 / 1; position: relative; height: 44px; margin-inline: 6px; }
.sdc__ruler::before { content: ''; position: absolute; inset: 12px 0; background: repeating-linear-gradient(90deg, #99aada 0 2px,transparent 2px 8px); opacity: .64; }
.sdc__ruler i { position: absolute; top: 7px; width: 2px; height: 30px; background: #acc3ff; }
.sdc input { position: absolute; appearance: none; inset: 0 -6px; width: calc(100% + 12px); margin: 0; background: transparent; cursor: ew-resize; }
.sdc input::-webkit-slider-thumb { appearance: none; background: white; width: 12px; height: 30px; border-radius: 6px; box-shadow: 0 0 14px #83aaff; }
.sdc input::-moz-range-thumb { background: white; width: 12px; height: 30px; border: none; border-radius: 6px; }
.sdc :focus-visible { border-radius: 7px; outline: 2px solid #aac4ff; outline-offset: 2px; }
@media(max-width:380px) { .sdc__label { font-size:15px; } .sdc small { font-size:13px; } }
</style>
