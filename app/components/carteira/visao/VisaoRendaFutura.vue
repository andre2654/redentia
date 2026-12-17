<script setup lang="ts">
import DocCenarios from '../doc/DocCenarios.vue'
import type { RendaVisao } from '~/types/carteiraVisao'
import { brl2, pctTxt } from '~/utils/carteiraVisao'

const props = defineProps<{ renda: RendaVisao }>()
const r = computed(() => props.renda)
const { mask, hidden } = useHiddenValues()
// As descrições dos cenários também podem trazer aportes e saldos.
const semValores = (texto: string) => hidden.value
  ? texto.replace(/R\$\s?\d[\d.,]*(?:\s+(?:milhões|milhão|mil)\b)?/gi, 'R$ ••••')
  : texto
const emit = defineEmits<{ conversar: [] }>()
const escolhido = defineModel<string>('cenario', { required: true })
const caminho = computed(() => r.value.caminhos.find((c) => c.id === escolhido.value) ?? r.value.caminhos[0]!)
const opcoes = computed(() => r.value.caminhos.map(c => ({ id: c.id, nome: semValores(c.nome), valor: pctTxt(c.mediana[60]!) })))
watch(escolhido, () => { mira.value = null })
const yMax = computed(() => Math.max(10, Math.ceil((Math.max(0, ...caminho.value.p90) * 1.08) / 10) * 10))
// o viewBox do gráfico é literal no template (0 0 600 240): mudou aqui, muda lá
const W = 600
const H = 240
const xDe = (i: number) => (i / 60) * W
const yDe = (v: number) => H - (v / yMax.value) * H
const linha = (s: number[]) => s.map((v, i) => `${i ? 'L' : 'M'}${xDe(i).toFixed(1)},${yDe(v).toFixed(1)}`).join('')
const banda = computed(() => {
  const c = caminho.value
  return `${linha(c.p90)}${c.p10.map((v, i) => [i, v] as const).reverse().map(([i, v]) => `L${xDe(i).toFixed(1)},${yDe(v).toFixed(1)}`).join('')}Z`
})
const grades = computed(() => {
  const passo = Math.max(10, Math.ceil(yMax.value / 50) * 10)
  return Array.from({ length: Math.floor(yMax.value / passo) + 1 }, (_, i) => i * passo)
})
const anoFim = new Date().getFullYear() + 5
const fim = computed(() => {
  const c = caminho.value
  return { med: c.mediana[60]!, p10: c.p10[60]!, p90: c.p90[60]! }
})
/* a mira */
const mira = ref<number | null>(null)
const grafico = ref<HTMLElement | null>(null)
function mover(e: PointerEvent) {
  const el = grafico.value
  if (!el) return
  const b = el.getBoundingClientRect()
  mira.value = Math.max(0, Math.min(60, Math.round(((e.clientX - b.left) / b.width) * 60)))
}
function teclado(e: KeyboardEvent) {
  const i = mira.value ?? 60
  const destinos: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowDown: i - 1, ArrowUp: i + 1, Home: 0, End: 60 }
  if (e.key === 'Escape') { mira.value = null; return }
  const destino = destinos[e.key]
  if (destino == null) return
  e.preventDefault()
  mira.value = Math.max(0, Math.min(60, destino))
}
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
function mesDe(i: number) {
  const d = new Date()
  d.setMonth(d.getMonth() + i, 1)
  return `${MES[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`
}
const leitura = computed(() => {
  const i = mira.value
  if (i == null) return null
  const c = caminho.value
  return { i, x: (i / 60) * 100, y: (c.mediana[i]! / yMax.value) * 100, mes: mesDe(i), med: pctTxt(c.mediana[i]!), faixa: `${pctTxt(c.p10[i]!)} a ${pctTxt(c.p90[i]!)}` }
})

const painel = useChatPainel()
function simular() {
  emit('conversar')
  const c = caminho.value
  painel.anexar({ id: 'carteira:renda', tipo: 'carteira', rotulo: 'Renda da carteira', texto: `Em ${r.value.mesFechado}, recebi ${mask(brl2(r.value.caiu))}.\nCaminho: ${semValores(c.nome)}. ${semValores(c.detalhe)} Lado ruim: ${semValores(c.custo)}\nEm 5 anos: ${pctTxt(fim.value.med)} (entre ${pctTxt(fim.value.p10)} e ${pctTxt(fim.value.p90)}).` })
  painel.preencher('Quanto dos meus gastos eu cobriria se reinvestisse tudo o que receber?')
}
</script>

<template>
  <div class="vrd__futuro">
    <div class="vrd__painel">
      <p class="vrd__valor" aria-live="polite">
        Gastos cobertos pela renda em {{ leitura?.mes ?? anoFim }}
        <strong>{{ leitura?.med ?? pctTxt(fim.med) }}</strong>
      </p>
      <p class="vrd__nota">Em 8 de 10 simulações, de {{ leitura?.faixa ?? (pctTxt(fim.p10) + ' a ' + pctTxt(fim.p90)) }}.</p>
      <div
        ref="grafico" class="vrd__graf" role="slider" tabindex="0" aria-label="Gastos cobertos pela renda, mês a mês"
        aria-valuemin="0" aria-valuemax="60" :aria-valuenow="mira ?? 60"
        :aria-valuetext="leitura ? leitura.mes + ', ' + leitura.med + ', faixa de ' + leitura.faixa : anoFim + ', ' + pctTxt(fim.med) + ', faixa de ' + pctTxt(fim.p10) + ' a ' + pctTxt(fim.p90)"
        @keydown="teclado" @blur="mira = null" @pointerdown="mover" @pointercancel="mira = null"
        @pointermove="mover" @pointerleave="$event.pointerType === 'mouse' && (mira = null)"
      >
        <span v-for="g in grades" :key="g" class="vrd__gl" :style="{ bottom: `${(g / yMax) * 100}%` }"><span>{{ g }}%</span></span>
        <!-- viewBox literal (W × H): o :viewBox vira prop do DOM e o Vue reclama, como no AtivoGrafico -->
        <svg viewBox="0 0 600 240" preserveAspectRatio="none" class="vrd__svg" aria-hidden="true">
          <path :d="banda" class="vrd__banda" />
          <path :d="linha(caminho.mediana)" class="vrd__med" vector-effect="non-scaling-stroke" />
        </svg>
        <span class="vrd__ponto" :style="{ bottom: `${(fim.med / yMax) * 100}%` }" aria-hidden="true" />
        <template v-if="leitura">
          <span class="vrd__mira" :style="{ left: `${leitura.x}%` }" />
          <span class="vrd__mira-p" :style="{ left: `${leitura.x}%`, bottom: `${leitura.y}%` }" />
        </template>
        <span class="vrd__x vrd__x--ini">hoje</span><span class="vrd__x vrd__x--fim">{{ anoFim }}</span>
      </div>
    </div>
    <div class="vrd__alternativas">
      <p class="vrd__unico">{{ opcoes.length > 1 ? 'Comparar cenários' : semValores(caminho.nome) }}</p>
      <DocCenarios v-if="opcoes.length > 1" v-model="escolhido" papel rotulo="Cenários de renda" :opcoes="opcoes" />
      <p class="vrd__explica">{{ semValores(caminho.detalhe) }} {{ semValores(caminho.custo) }}</p>
      <NuLinkSeta class="vrd__simular" @click="simular">Simular outro cenário</NuLinkSeta>
    </div>
  </div>
</template>

<style scoped>
.vrd__painel { background: var(--luz), var(--noite); color: var(--nu-white); padding: clamp(14px,4cqi,22px); border-radius: 14px; }
.vrd__valor { margin: 0; font: 400 15px/1.4 var(--nu-font); }
.vrd__valor strong { display: block; margin-top: 5px; font: 300 clamp(33px,8cqi,44px)/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; }
.vrd__unico { margin: 16px 0 6px; font-weight: 550; }
.vrd__simular { margin-top: 6px; }
.vrd__explica, .vrd__nota { margin: 8px 0 0; color: var(--nu-white-78); font: 400 14px/1.4 var(--nu-font); }
.vrd__explica { color: var(--nu-hn-cinza); margin-top: 12px; }
.vrd__graf { position: relative; height: clamp(124px,33cqi,178px); margin: 24px 6px 30px 43px; touch-action: pan-y; cursor: crosshair; }
.vrd__gl { position: absolute; left: 0; right: 0; border-top: 1px solid var(--nu-white-18); }
.vrd__gl span { position: absolute; left: -44px; top: -9px; width: 36px; text-align: right; }
.vrd__gl, .vrd__x { color: var(--nu-white-75); font: 400 13px/1.3 var(--nu-font); }
.vrd__svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.vrd__banda { fill: var(--nu-white-18); }
.vrd__med { fill: none; stroke: var(--nu-white); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
.vrd__x { position: absolute; top: calc(100% + 10px); }
.vrd__x--ini { left: 0; }
.vrd__x--fim { right: 0; }
.vrd__mira { position: absolute; top: 0; bottom: 0; border-left: 1px dashed var(--nu-white-60); pointer-events: none; }
.vrd__mira-p, .vrd__ponto { position: absolute; width: 10px; height: 10px; margin: 0 0 -5px -5px; border-radius: 50%; background: var(--nu-white); box-shadow: 0 0 0 5px var(--nu-white-18); pointer-events: none; }
.vrd__ponto { left: 100%; }
.vrd__graf:focus-visible { outline: 2px solid var(--nu-white-75); outline-offset: 8px; }
.vrd__med { filter: drop-shadow(0 0 4px #ffffff80); }
@media (prefers-reduced-motion: no-preference) {
  .vrd__svg { animation: abrir .65s var(--nu-ease-saida); }
  @keyframes abrir { from { clip-path: inset(-8px 100% -8px -8px); } to { clip-path: inset(-8px); } }
}
</style>
