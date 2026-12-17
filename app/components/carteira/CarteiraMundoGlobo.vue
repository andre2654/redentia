<script setup lang="ts">
// O filtro e a janela de regiões compartilham a mesma projeção e a mesma
// seleção. A versão pequena dispensa arcos, pulsos e a rotação de entrada.
// O relógio para fora da área visível e respeita a preferência de movimento.
import type { FatiaMundo } from '~/utils/exposicaoNoMundo'
import {
  ancoraNoCanvas,
  desenharGlobo,
  prepararCena,
  vistaEntre,
  type CenaPreparada,
  type QuadroGlobo,
  type VistaGlobo,
} from '~/utils/globoDePontos'

type FatiaCor = FatiaMundo & { cor: string }

const props = defineProps<{ fatias: FatiaCor[]; ativo: string | null; mini?: boolean }>()
const emit = defineEmits<{ (e: 'ativo', chave: string | null): void }>()

const BRASIL: [number, number] = [-51, -12]
const COR_BRASIL = 'var(--nu-blue)'
// o canvas não entende var(): as cores chegam como token ('var(--nu-blue)') e
// são lidas aqui, no elemento (os tokens da marca e os da página, que o .cvi ajusta)
function ler(cor: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(cor.trim())
  if (!m) return cor
  return getComputedStyle(caixa.value ?? document.documentElement).getPropertyValue(m[1]!).trim()
}

const caixa = ref<HTMLDivElement | null>(null)
const tela = ref<HTMLCanvasElement | null>(null)
const lado = ref(0)
const dica = ref<{ x: number; y: number; nome: string; pct: string } | null>(null)

// países e regiões com ponto de chegada (a região de receita tem âncora; a de
// ETF, não). Arco só para os 6 maiores (a lista dá linha própria a até 6
// lugares): com o dado real (05/11/2026) a receita da Irani (RANI3) sozinha espalha o
// dinheiro em 15 países, e 19 arcos viravam um novelo. Os pequenos seguem
// acesos no globo, só sem arco.
const ARCOS_NO_MAXIMO = 6
const destinos = computed(() => props.mini ? [] : props.fatias.filter((f) => f.ancora && f.chave !== 'BR').slice(0, ARCOS_NO_MAXIMO))
const alvo = computed<VistaGlobo>(() => {
  const lugar = props.fatias.find(f => f.chave === props.ativo)
  if (lugar?.ancora && lugar.chave !== 'BR') return vistaEntre(lugar.ancora, null)
  if (props.mini || !destinos.value.length || lugar) return { lon0: -45, lat0: 6 }
  return vistaEntre(BRASIL, destinos.value[0]?.ancora ?? null)
})

let cena: CenaPreparada | null = null
function montarCena() {
  cena = prepararCena({
    camadas: props.fatias
      .filter((f) => f.paises.length || f.todos)
      .map((f) => ({ chave: f.chave, cor: ler(f.cor), paises: f.paises, todos: f.todos, forte: f.tipo === 'pais' })),
    arcos: destinos.value.map((f) => ({ chave: f.chave, cor: ler(f.cor), de: BRASIL, para: f.ancora! })),
    origem: destinos.value.length ? BRASIL : null,
    origemCor: ler(COR_BRASIL),
    tema: {
      papel: ler('var(--nu-hn-papel)'), neutro: ler('var(--nu-ink)'), realce: ler(COR_BRASIL),
    },
    ativo: props.ativo,
  })
}

/* ————— o relógio: só anda enquanto há o que mover ————— */

const quadro: QuadroGlobo = { lon0: 0, lat0: 0, arcos: 0, pulsos: [] }
interface Anim { t0: number; dur: number; passo: (k: number) => void; giro?: boolean }
let anims: Anim[] = []
let raf = 0
let visivel = false
let abaOculta = false
let pausadoEm = 0
let calmo = false
let comecou = false
let arrastando = false

const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

function desenhar() {
  const c = tela.value
  if (!c || !cena || !lado.value) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  const dpr = props.mini ? 3 : 2
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  desenharGlobo(ctx, lado.value, cena, quadro)
}

function tick(agora: number) {
  raf = 0
  anims = anims.filter((a) => {
    const k = Math.min(1, Math.max(0, (agora - a.t0) / a.dur))
    a.passo(k)
    return k < 1
  })
  desenhar()
  if (anims.length && podeAndar()) raf = requestAnimationFrame(tick)
}
const podeAndar = () => visivel && !abaOculta
function acordar() {
  if (!raf && anims.length && podeAndar()) raf = requestAnimationFrame(tick)
}
function pausar() {
  if (raf) { cancelAnimationFrame(raf); raf = 0 }
  pausadoEm = performance.now()
}
function retomar() {
  if (pausadoEm) {
    const d = performance.now() - pausadoEm
    for (const a of anims) a.t0 += d
    pausadoEm = 0
  }
  acordar()
}
function animar(dur: number, passo: (k: number) => void, atraso = 0) {
  anims.push({ t0: performance.now() + atraso, dur, passo })
  acordar()
}

function girarPara(v: VistaGlobo, dur: number) {
  if (calmo) { quadro.lon0 = v.lon0; quadro.lat0 = v.lat0; desenhar(); return }
  anims = anims.filter((a) => !a.giro)
  const de = { lon0: quadro.lon0, lat0: quadro.lat0 }
  // o caminho curto em longitude
  const dl = ((v.lon0 - de.lon0 + 540) % 360) - 180
  if (Math.abs(dl) < 0.01 && Math.abs(v.lat0 - de.lat0) < 0.01) return
  const a: Anim = {
    t0: performance.now(), dur, giro: true,
    passo: (k) => { const e = easeInOut(k); quadro.lon0 = de.lon0 + dl * e; quadro.lat0 = de.lat0 + (v.lat0 - de.lat0) * e },
  }
  anims.push(a)
  acordar()
}

function pulsar(i: number) {
  if (calmo) return
  animar(900, k => { quadro.pulsos[i] = k < 1 ? easeInOut(k) : null })
}

function entrar() {
  if (comecou || !cena) return
  comecou = true
  if (calmo || props.mini) {
    Object.assign(quadro, alvo.value, { arcos: 1 })
    desenhar()
    return
  }
  girarPara(alvo.value, 760)
  if (cena.arcos.length) animar(800, k => { quadro.arcos = easeInOut(k) }, 280)
}

/* ————— tamanho, visibilidade e aba ————— */

function medir() {
  const el = caixa.value
  const c = tela.value
  if (!el || !c) return
  const s = Math.round(el.clientWidth)
  if (!s || s === lado.value) return
  lado.value = s
  const dpr = props.mini ? 3 : 2
  c.width = s * dpr
  c.height = s * dpr
  desenhar()
}

let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null
const aoMudarAba = () => {
  abaOculta = document.visibilityState === 'hidden'
  if (abaOculta) pausar()
  else retomar()
}

onMounted(() => {
  calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  montarCena()
  Object.assign(quadro, alvo.value, { arcos: calmo ? 1 : 0, lon0: alvo.value.lon0 + (calmo || props.mini ? 0 : 24) })
  medir()
  ro = new ResizeObserver(medir)
  if (caixa.value) ro.observe(caixa.value)
  io = new IntersectionObserver(([e]) => {
    visivel = !!e?.isIntersecting
    if (visivel) { entrar(); retomar() } else pausar()
  }, { threshold: 0.25 })
  if (caixa.value) io.observe(caixa.value)
  document.addEventListener('visibilitychange', aoMudarAba)
})
onBeforeUnmount(() => {
  pausar()
  ro?.disconnect()
  io?.disconnect()
  document.removeEventListener('visibilitychange', aoMudarAba)
})

watch(() => props.fatias, () => { montarCena(); desenhar() })
watch(() => props.ativo, (chave) => {
  if (!cena) return
  cena.cena.ativo = chave
  if (comecou && !arrastando) {
    girarPara(alvo.value, props.mini ? 340 : 560)
    const i = cena.arcos.findIndex(a => a.chave === chave)
    if (i >= 0 && quadro.arcos >= 1) pulsar(i)
  }
  desenhar()
})

/* ————— o ponteiro: hover nas chegadas e arrastar para girar ————— */

let ultimo: { x: number; y: number } | null = null
function aoMover(e: PointerEvent) {
  const el = tela.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  if (arrastando && ultimo) {
    quadro.lon0 -= (x - ultimo.x) * 0.38
    quadro.lat0 = Math.max(-60, Math.min(60, quadro.lat0 + (y - ultimo.y) * 0.3))
    ultimo = { x, y }
    desenhar()
    return
  }
  // a chegada mais perto, dentro de 26 px
  let melhor: { f: FatiaCor; d: number; x: number; y: number } | null = null
  const marcos = [...destinos.value, ...props.fatias.filter((f) => f.chave === 'BR')]
  for (const f of marcos) {
    const a = ancoraNoCanvas(lado.value, quadro, f.ancora![0], f.ancora![1])
    if (!a.visivel) continue
    const d = Math.hypot(a.x - x, a.y - y)
    if (d < 26 && (!melhor || d < melhor.d)) melhor = { f, d, x: a.x, y: a.y }
  }
  if (melhor) {
    dica.value = { x: melhor.x, y: melhor.y, nome: melhor.f.nome, pct: melhor.f.pctTxt }
    if (props.ativo !== melhor.f.chave) emit('ativo', melhor.f.chave)
  } else if (dica.value) {
    dica.value = null
    emit('ativo', null)
  }
}
function aoApertar(e: PointerEvent) {
  const el = tela.value
  if (!el || e.button !== 0) return
  arrastando = true
  anims = anims.filter((a) => !a.giro)
  const r = el.getBoundingClientRect()
  ultimo = { x: e.clientX - r.left, y: e.clientY - r.top }
  el.setPointerCapture(e.pointerId)
}
function aoSoltar(e: PointerEvent) {
  arrastando = false
  ultimo = null
  tela.value?.releasePointerCapture?.(e.pointerId)
}
function aoSair() {
  if (arrastando) return
  dica.value = null
  emit('ativo', null)
}
</script>

<template>
  <div ref="caixa" class="cmg" aria-hidden="true">
    <div class="cmg__esfera" />
    <canvas
      ref="tela" class="cmg__tela"
      @pointermove="aoMover" @pointerdown="aoApertar" @pointerup="aoSoltar" @pointercancel="aoSoltar" @pointerleave="aoSair"
    />
    <div v-if="dica" class="cmg__dica" :style="{ left: `${dica.x}px`, top: `${dica.y}px` }">
      <strong>{{ dica.nome }}</strong> {{ dica.pct }}
    </div>
  </div>
</template>

<style scoped>
.cmg { position: relative; width: 100%; aspect-ratio: 1 / 1; }
.cmg__esfera { position: absolute; inset: 10%; border-radius: 50%; background: var(--nu-hn-painel); }
.cmg__tela { position: absolute; inset: 0; width: 100%; height: 100%; cursor: grab; touch-action: pan-y; }
.cmg__tela:active { cursor: grabbing; }
.cmg__dica {
  position: absolute; transform: translate(-50%, calc(-100% - 14px)); pointer-events: none; white-space: nowrap;
  background: var(--nu-hn-tinta); color: var(--nu-hn-papel); border-radius: 8px;
  padding: 7px 12px; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
  box-shadow: 0 18px 40px -18px color-mix(in srgb, var(--nu-ink) 50%, transparent);
  animation: cmg-dica var(--nu-dur-media) var(--nu-ease-saida) both;
}
.cmg__dica strong { font-weight: var(--nu-w-forte); margin-right: 4px; }
@keyframes cmg-dica { from { opacity: 0; transform: translate(-50%, calc(-100% - 8px)); } }
</style>
