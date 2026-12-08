<script setup lang="ts">
// PROTÓTIPO /simulacao — dial-card v4 (referência do dono, 25/08: card escuro
// com número gigante, chip de delta e RÉGUA de ticks; o fundo ganha vida
// conforme o slider sai de "hoje"). Cada card tem PERSONALIDADE de cor:
//   dolar → aurora verde · selic → calor âmbar · bolsa → verde/vermelho pela
//   direção · petroleo → energia laranja-vermelha.
// Intensidade (0..1) = distância de hoje → opacidade/ritmo dos glows.
const props = withDefaults(defineProps<{
  label: string
  modelValue: number
  min: number
  max: number
  step: number
  valueText: string
  deltaText: string
  personality: 'dolar' | 'selic' | 'bolsa' | 'petroleo'
  intensity: number
  direction?: -1 | 0 | 1
  /** "acontece em" POR VARIÁVEL (dono 25/08) — aparece quando o dial sai de hoje */
  year?: number
  years?: number[]
  /** honestidade de escopo (ex.: petróleo afeta as posições mas não desenha linha) */
  note?: string
}>(), { direction: 0, year: undefined, years: undefined, note: undefined })
const emit = defineEmits<{ 'update:modelValue': [v: number]; 'update:year': [y: number] }>()

function onInput(e: Event) {
  emit('update:modelValue', Number((e.target as HTMLInputElement).value))
}
function onYear(e: Event) {
  emit('update:year', Number((e.target as HTMLSelectElement).value))
}

// a segunda passada (08/12/2026): o cartão branco do canvas. O "fundo vivo"
// (aurora, calor, glow) saiu: quem diz que o dial saiu de hoje é o selo do
// delta (azul) e o trilho preenchido do slider. `personality` e `direction`
// seguem aceitos (o painel ainda manda).
/** onde o polegar está, em % do curso: o trilho cobalto vai até ele */
const pos = computed(() => {
  const span = props.max - props.min || 1
  return `${Math.max(0, Math.min(100, ((props.modelValue - props.min) / span) * 100))}%`
})
</script>

<template>
  <div class="sdc nu-cartao-b">
    <span class="sdc__label">{{ label }}</span>
    <span class="sdc__value">{{ valueText }}</span>
    <NuSelo :tom="intensity > 0.02 ? 'azul' : 'neutro'" class="sdc__delta">{{ deltaText }}</NuSelo>

    <span v-if="note && intensity > 0.02" class="sdc__note">{{ note }}</span>

    <input
      class="sdc__range nu-slider" type="range"
      :min="min" :max="max" :step="step" :value="modelValue"
      :style="{ '--nu-slider-p': pos }"
      :aria-label="label"
      @input="onInput"
    >

    <label v-if="years && intensity > 0.02" class="sdc__year">
      <span>Acontece em</span>
      <select class="nu-campo nu-campo--p nu-campo--select sdc__year-select" :value="year" :aria-label="`Ano do cenário de ${label}`" @change="onYear">
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
/* o cartão branco do canvas (raio 24, a sombra do token); o número na escala do cartão de resultado */
.sdc { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 24px; }
.sdc__label { color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.sdc__value {
  color: var(--nu-ink); font-size: clamp(36px, 3.4vw, 44px); font-weight: var(--nu-w-display);
  letter-spacing: -0.035em; line-height: 1; font-variant-numeric: tabular-nums;
}
.sdc__delta { font-variant-numeric: tabular-nums; }
.sdc__note { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.4; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards; }
.sdc__range { width: 100%; margin: 14px 0 4px; }
/* "acontece em [ano]": só quando o dial saiu de hoje */
.sdc__year {
  display: flex; align-items: center; gap: 12px; width: 100%; padding-top: 14px; border-top: 1px solid var(--nu-cartao-fio);
  color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio);
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards;
}
.sdc__year-select { width: auto; min-width: 112px; margin-left: auto; }
</style>
