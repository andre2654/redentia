<script setup lang="ts">
import { REPLAYS, DIAL_DEFAULTS, shocksFromDials, type SimDials } from './simMock'
import type { MacroNow } from '~/composables/useMacroNow'
import type { SimCatalogItem } from '~/composables/useSimulacao'

const props = defineProps<{ base: SimDials; macro: MacroNow | null; loading: boolean }>()
const catalogo = ref<SimCatalogItem[]>([])
const { publicFetch } = useApi()
onMounted(async () => {
  try {
    const r = await publicFetch<{ data: SimCatalogItem[] }>('/simulations/scenarios')
    catalogo.value = (r?.data ?? []).filter((c) => c.dials && Object.keys(c.dials).length > 0)
  }
  catch { catalogo.value = [] }
})

/** Chips exibidos: biblioteca quando houver, senão os replays locais. */
const chips = computed(() => {
  if (catalogo.value.length) {
    return catalogo.value.slice(0, 4).map((c) => ({
      label: c.title,
      sub: c.eyebrow ?? '',
      dials: dialsFromCatalog(c),
      year: (c.dials as { year?: number })?.year ?? null,
    }))
  }
  return REPLAYS.map((r) => ({ label: r.label, sub: r.sub, dials: { ...r.dials, selic: r.dials.selic === DIAL_DEFAULTS.selic ? props.base.selic : r.dials.selic }, year: null }))
})

/** Preset do catálogo → SimDials. Ausente vira o valor de hoje, não zero. */
function dialsFromCatalog(c: SimCatalogItem): SimDials {
  const d = (c.dials ?? {}) as Record<string, number>
  return {
    dolar: typeof d.dolar === 'number' ? d.dolar : props.base.dolar,
    selic: typeof d.selic === 'number' ? d.selic : props.base.selic,
    bolsa: typeof d.bolsa === 'number' ? d.bolsa : 0,
    petroleo: typeof d.petroleo === 'number' ? d.petroleo : 0,
  }
}

const model = defineModel<SimDials>({ required: true })
/** ano de CADA variável ("acontece em", dono 25/08) */
const years = defineModel<Record<keyof SimDials, number>>('years', { required: true })
const DECADE_YEARS = Array.from({ length: 9 }, (_, i) => new Date().getFullYear() + i + 1)
function setYear(key: keyof SimDials, y: number) {
  years.value = { ...years.value, [key]: y }
}

function set(key: keyof SimDials, value: number) {
  // Valores dentro da tolerância do motor voltam à referência visível.
  const next = { ...model.value, [key]: value }
  model.value = { ...next, [key]: shocksFromDials(next, props.base)[key] ?? props.base[key] }
}
function applyReplay(d: SimDials) {
  model.value = { ...props.base, ...shocksFromDials(d, props.base) }
}
const changes = computed(() => shocksFromDials(model.value, props.base))
const isBase = computed(() => !Object.keys(changes.value).length)
function matches(d: SimDials) {
  return !isBase.value && JSON.stringify(changes.value) === JSON.stringify(shocksFromDials(d, props.base))
}
const fmt = (v: number, dec = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })
const signPct = (v: number) => v ? `${v > 0 ? '+' : ''}${Math.round(v)}%` : '0%'
function diferenca(valor: number, unidade: string) {
  return (valor > 0 ? '+' : '−') + fmt(Math.abs(valor), 2) + unidade
}
function origin(value?: number | null, date?: string | null) {
  if (value == null) return 'Base ilustrativa'
  return date ? 'Em ' + date.slice(0, 10).split('-').reverse().join('/') : 'Base sem data'
}
const dolarTxt = computed(() => changes.value.dolar == null
  ? origin(props.macro?.dolar, props.macro?.dolarEm) : 'Base de R$ ' + fmt(props.base.dolar))
const selicTxt = computed(() => changes.value.selic == null
  ? origin(props.macro?.selic, props.macro?.selicEm) : 'Base de ' + fmt(props.base.selic) + '%')
</script>

<template>
  <div class="ssp" :inert="loading" :aria-busy="loading">
    <p class="ssp__intro" role="status">{{ loading ? 'Consultando o dólar e a Selic…' : 'Ajuste os indicadores ou experimente um cenário inspirado em uma crise.' }}</p>
    <div class="ssp__replays">
      <button v-for="r in chips" :key="r.label" type="button" class="ssp__replay"
        :aria-pressed="matches(r.dials)" @click="applyReplay(r.dials)">
        {{ r.label }} <span>{{ r.sub }}</span>
      </button>
      <button :disabled="isBase" type="button" class="ssp__reset" @click="applyReplay(base)">Restaurar valores</button>
    </div>
    <div v-if="loading" class="ssp__cards" aria-hidden="true">
      <div v-for="i in 4" :key="i" class="ssp__aguarde" />
    </div>
    <div v-else class="ssp__cards">
      <SimDialCard label="Dólar" :model-value="model.dolar" :min="4.4" :max="7" :step="0.05"
        :value-text="`R$ ${fmt(model.dolar)}`" :delta-text="dolarTxt" :base="base.dolar"
        :diferenca="changes.dolar != null ? diferenca((model.dolar / base.dolar - 1) * 100, '%') : undefined"
        :year="years.dolar" :years="DECADE_YEARS"
        @update:model-value="set('dolar', $event)" @update:year="setYear('dolar', $event)" />
      <SimDialCard label="Selic ao ano" :model-value="model.selic" :min="6" :max="20" :step="0.25"
        :value-text="fmt(model.selic) + '%'" :delta-text="selicTxt" :base="base.selic"
        :diferenca="changes.selic != null ? diferenca(model.selic - base.selic, ' p.p.') : undefined"
        :year="years.selic" :years="DECADE_YEARS"
        @update:model-value="set('selic', $event)" @update:year="setYear('selic', $event)" />
      <SimDialCard label="Bolsa (Ibovespa)" :model-value="model.bolsa" :min="-45" :max="45" :step="1"
        :value-text="signPct(model.bolsa)" delta-text="Variação" :base="0"
        :year="years.bolsa" :years="DECADE_YEARS"
        @update:model-value="set('bolsa', $event)" @update:year="setYear('bolsa', $event)" />
      <SimDialCard label="Petróleo" :model-value="model.petroleo" :min="-60" :max="60" :step="2"
        :value-text="signPct(model.petroleo)" delta-text="Variação" :base="0"
        :year="years.petroleo" :years="DECADE_YEARS"
        @update:model-value="set('petroleo', $event)" @update:year="setYear('petroleo', $event)" />
    </div>
    <p v-if="!loading && (macro?.dolar == null || macro?.selic == null)" class="ssp__note">
      {{ macro?.dolar == null && macro?.selic == null ? 'Dólar e Selic sem atualização. Os valores de referência são ilustrativos.' : (macro?.dolar == null ? 'Dólar' : 'Selic') + ' sem atualização. O valor de referência é ilustrativo.' }}
    </p>
  </div>
</template>

<style scoped>
.ssp__intro, .ssp__note { font: 400 16px/1.45 var(--nu-font); color: var(--nu-hn-cinza-2); margin: 0; text-wrap: pretty; }
.ssp__note { margin-top: 12px; font-size: 14px; }
.ssp__replays { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 10px 0 16px; }
.ssp__replay, .ssp__reset { border: none; border-radius: 10px; background: var(--nu-hn-painel); color: var(--nu-hn-tinta); padding: 0 14px; min-height: 44px; font: 500 15px/1.2 var(--nu-font); cursor: pointer; }
.ssp__replay span { font-weight: 400; margin-left: 3px; }
.ssp__replay[aria-pressed="true"] { color: white; background: var(--nu-ink); }
.ssp__reset { color: var(--nu-blue-text); background: transparent; }
.ssp__cards { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px 44px; background: radial-gradient(ellipse at 100% -50%, #304aa8, transparent 68%), #0b1123; border-radius: 16px; padding: 24px 30px 14px; }
@media (hover:hover) { .ssp__replay[aria-pressed="false"]:hover { background: var(--nu-blue-tint); } .ssp__reset:hover { text-decoration: underline; } }
@media (max-width:740px) {
  .ssp__cards { grid-template-columns: 1fr; padding: 16px 18px 8px; gap: 12px; }
  .ssp__replay, .ssp__reset { font-size: 14px; padding: 0 10px; }
}
.ssp__reset:disabled { color: var(--nu-hn-cinza); opacity: .7; cursor: default; }
.ssp__aguarde { height: calc(clamp(52px, 5vw, 65px) + 44px); border-radius: 10px; background: linear-gradient(110deg, #ffffff0a,#ffffff17,#ffffff0a); }
</style>
