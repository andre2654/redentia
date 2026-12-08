<script setup lang="ts">
// PROTÓTIPO /simulacao — a régua do tempo 2026→2036: eventos (cenários
// choque do cenário) e cursor ARRASTÁVEL sincronizado com o fan chart
// (v-model:cursor compartilhado). Pointer events puros, sem lib.
import type { SimEvent } from './simMock'

const props = defineProps<{ months: number; dates: string[]; events: SimEvent[] }>()
const cursor = defineModel<number | null>('cursor', { default: null })

const track = ref<HTMLElement | null>(null)
const dragging = ref(false)
function setFromClientX(cx: number) {
  const el = track.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const f = Math.min(1, Math.max(0, (cx - r.left) / r.width))
  cursor.value = Math.round(f * (props.months - 1))
}
function onDown(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  setFromClientX(e.clientX)
}
function onMove(e: PointerEvent) {
  if (dragging.value) setFromClientX(e.clientX)
}
function onUp() {
  dragging.value = false
}

const years = computed(() => {
  const out: { f: number; label: string }[] = []
  props.dates.forEach((d, i) => {
    if (d.startsWith('01/')) out.push({ f: i / (props.months - 1), label: d.slice(3) })
  })
  return out
})
const cursorF = computed(() => (cursor.value === null ? null : cursor.value / (props.months - 1)))
const cursorLabel = computed(() => (cursor.value === null ? null : props.dates[cursor.value]))
</script>

<template>
  <div class="stl">
    <div ref="track" class="stl__track" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
      <div class="stl__rail" />
      <span v-for="y in years" :key="y.label" class="stl__year" :style="{ left: `${y.f * 100}%` }">
        <i class="stl__tick" /><span><span class="stl__sec">{{ y.label.slice(0, 2) }}</span>{{ y.label.slice(2) }}</span>
      </span>
      <span
        v-for="ev in events" :key="ev.label + ev.at" class="stl__event"
        :class="{ 'stl__event--choque': ev.kind === 'choque' }"
        :style="{ left: `${(ev.at / (months - 1)) * 100}%` }"
        :title="ev.label"
      />
      <span v-if="cursorF !== null" class="stl__cursor" :style="{ left: `${cursorF * 100}%` }">
        <i class="stl__knob" />
        <em class="stl__cursor-label">{{ cursorLabel }}</em>
      </span>
    </div>
  </div>
</template>

<style scoped>
/* a régua da década sobre o cartão branco (segunda passada, 08/12/2026): trilho no fio creme, anos 13px cinza,
   o choque no âmbar, o cursor no cobalto com o halo da linha do tempo */
.stl { margin-top: 28px; }
.stl__track { position: relative; height: 58px; cursor: ew-resize; touch-action: none; }
.stl__rail { position: absolute; left: 0; right: 0; top: 18px; height: 2px; border-radius: 999px; background: var(--nu-painel-fio); }
.stl__year { position: absolute; top: 26px; transform: translateX(-50%); color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); display: flex; flex-direction: column; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
.stl__tick { width: 1px; height: 8px; background: var(--nu-botao-contorno); display: block; margin-top: -12px; }
.stl__event {
  position: absolute; top: 13px; transform: translateX(-50%);
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--nu-white); box-shadow: inset 0 0 0 2px var(--nu-botao-contorno);
}
.stl__event--choque { background: var(--nu-amber-fill); box-shadow: 0 0 0 3px var(--nu-white); width: 14px; height: 14px; top: 12px; }
.stl__cursor { position: absolute; top: 0; bottom: 0; transform: translateX(-50%); }
.stl__knob {
  position: absolute; top: 11px; left: 50%; transform: translateX(-50%);
  width: 16px; height: 16px; border-radius: 50%; background: var(--nu-tempo-ponto, var(--nu-blue)); box-shadow: 0 0 0 4px var(--nu-tempo-halo, var(--nu-blue-soft));
}
.stl__cursor-label {
  position: absolute; top: -16px; left: 50%; transform: translateX(-50%);
  color: var(--nu-ink); font-size: 13px; font-weight: var(--nu-w-medio); font-style: normal; white-space: nowrap; font-variant-numeric: tabular-nums;
}
/* no celular dez anos de quatro dígitos encostavam um no outro: ficam os dois últimos, como no "ano a ano" */
@media (max-width: 560px) {
  .stl__sec { display: none; }
}
</style>
