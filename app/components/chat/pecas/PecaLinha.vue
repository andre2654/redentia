<script setup lang="ts">
// Gráfico de linha: a série em carvão (o papel dos gráficos no brief 5.4), à
// mão em SVG como o CalcAreaChart: viewBox esticado (preserveAspectRatio none)
// com traço que não escala, área em degradê do cobalto e a bandeirinha
// hasteada no último ponto, desenhada por cima em HTML para não deformar. A
// bandeira é verde quando a série termina acima de onde começou e vermelha
// quando termina abaixo (a mesma bandeira, nunca espelhada). Conversa 11.
import type { GraficoDeLinha } from '~/types/chat-pecas'

const props = defineProps<{ peca: GraficoDeLinha }>()

const L = 1000
const A = 300
const uid = useId()
const gradId = computed(() => `pln-${String(uid).replace(/[^a-zA-Z0-9_-]/g, '')}`)

const unidade = computed(() => props.peca.unidade ?? 'brl')
const ys = computed(() => props.peca.pontos.map((p) => p.y))
const serie = computed(() => caminhoDaSerie(ys.value, L, A, 0.12))
const area = computed(() => (serie.value.d ? `${serie.value.d}L${L},${A}L0,${A}Z` : ''))
const primeiro = computed(() => ys.value[0] ?? 0)
const ultimo = computed(() => ys.value[ys.value.length - 1] ?? 0)
const subiu = computed(() => ultimo.value >= primeiro.value)
const fim = computed(() => serie.value.pontos[serie.value.pontos.length - 1] ?? { x: L, y: A / 2 })
const curto = (v: number) => valorDaPeca(v, unidade.value, { curto: true })
const resumo = computed(() => props.peca.resumo || `${curto(primeiro.value)} → ${curto(ultimo.value)}`)
const eixo = computed(() => {
  const p = props.peca.pontos
  const meio = p[Math.floor((p.length - 1) / 2)]
  return [p[0]?.x ?? '', p.length > 2 ? meio?.x ?? '' : '', p[p.length - 1]?.x ?? '']
})

const rotulo = computed(() => {
  const p = props.peca.pontos
  return `${props.peca.titulo}: de ${valorDaPeca(primeiro.value, unidade.value)} em ${p[0]?.x} a ${valorDaPeca(ultimo.value, unidade.value)} em ${p[p.length - 1]?.x}; mínima ${valorDaPeca(serie.value.min, unidade.value)}, máxima ${valorDaPeca(serie.value.max, unidade.value)}`
})
</script>

<template>
  <PecaMoldura tom="carvao" :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <p class="pln__resumo">{{ resumo }}</p>
    <div class="pln__area">
      <svg :viewBox.attr="`0 0 ${L} ${A}`" preserveAspectRatio="none" class="pln__svg" role="img">
        <title>{{ `Gráfico de linha, ${peca.titulo}: ${resumo}` }}</title>
        <defs>
          <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--nu-blue-on-dark)" stop-opacity="0.38" />
            <stop offset="1" stop-color="var(--nu-blue-on-dark)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <line v-for="f in [0.25, 0.5, 0.75]" :key="f" x1="0" :x2.attr="L" :y1.attr="A * f" :y2.attr="A * f" stroke="var(--nu-cream-text-08)" stroke-width="1" vector-effect="non-scaling-stroke" />
        <path :d="area" :fill="`url(#${gradId})`" />
        <path :d="serie.d" fill="none" stroke="var(--nu-blue-on-dark)" stroke-width="2.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" />
      </svg>
      <!-- o ponto final e a bandeira, em HTML por cima (o SVG esticado deformaria os dois) -->
      <span class="pln__ponto" :style="{ left: `${(fim.x / L) * 100}%`, top: `${(fim.y / A) * 100}%` }" aria-hidden="true" />
      <span class="pln__bandeira" :style="{ left: `${(fim.x / L) * 100}%`, top: `${(fim.y / A) * 100}%` }" aria-hidden="true">
        <ChatBandeira haste :largura="18" :cor="subiu ? 'var(--nu-green-soft)' : 'var(--nu-red-soft)'" />
      </span>
    </div>
    <div class="pln__eixo" aria-hidden="true">
      <span>{{ eixo[0] }}</span><span>{{ eixo[1] }}</span><span>{{ eixo[2] }}</span>
    </div>
  </PecaMoldura>
</template>

<style scoped>
.pln__resumo { margin: 0 0 14px; color: var(--nu-white); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.2; overflow-wrap: anywhere; }
/* a folga à direita deixa o pano da bandeira caber dentro do cartão */
.pln__area { position: relative; height: 132px; margin-right: 18px; margin-top: 22px; }
.pln__svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
/* a linha se desenha da esquerda para a direita (o recorte abre) */
.pln__svg { animation: pln-tracar var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes pln-tracar { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
.pln__ponto {
  position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%;
  background: var(--nu-blue-on-dark); box-shadow: 0 0 0 4px var(--nu-blue-soft-18);
}
.pln__bandeira {
  position: absolute; transform: translate(-4.3%, -100%); transform-origin: bottom left;
  animation: pln-fincar var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--nu-dur-entrada) - 120ms);
}
@keyframes pln-fincar { from { opacity: 0; transform: translate(-4.3%, -80%); } }
.pln__eixo { display: flex; justify-content: space-between; gap: 8px; margin-top: 8px; color: var(--nu-on-dark-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
.pln__eixo span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
