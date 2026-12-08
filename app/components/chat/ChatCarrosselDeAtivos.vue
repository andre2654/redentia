<script setup lang="ts">
// O carrossel de cartões de ativo (leva 2, 05/12/2026): o par do carrossel do
// WhatsApp (de 2 a 10 cartões). Rolagem horizontal com encaixe, um cartão por
// vez no celular e um pedaço do próximo à vista; setas só com ponteiro fino
// (no toque, o dedo arrasta); setas do teclado com o foco na faixa; e o
// indicador de posição ("2 de 4" para o leitor de tela, pontos para o olho).
// Todos os cartões com a mesma altura, como no WhatsApp: desde o cartão
// enxuto (06/12/2026) a posição e o "o que vem" são uma legenda embaixo de
// cada cartão, então a faixa é uma grade de duas linhas (cartão, legenda) e
// cada item entra nelas por subgrid; o cartão estica até o mais alto da
// linha e as legendas alinham entre si, curtas ou longas. O cartão que não
// passa no ehCartaoDeAtivo fica de fora; com menos de dois, não é carrossel:
// um só vira o cartão sozinho.
// O "Detalhar" (X1Chat, 07/12/2026): embaixo de cada cartão, a pílula de
// contorno cobalto do quadro, numa terceira linha da grade (alinhada entre os
// cartões). É um link para /asset/<ticker>: o plugin espiar-ativo o pega e abre
// a janelinha do ativo por cima da conversa (o painel e a tela cheia ficam
// onde estão); sem JS, navega. E a posição "1 de 4" fica à vista, na pílula
// creme ao lado das setas, como no quadro.
import type { CartaoDeAtivo } from '~/types/chat-pecas'
import { ehCartaoDeAtivo } from '~/types/chat-pecas'
import PecaAtivo from './pecas/PecaAtivo.vue'

const props = withDefaults(defineProps<{
  cartoes: CartaoDeAtivo[]
  /** o nome do conjunto para o leitor de tela */
  rotulo?: string
}>(), { rotulo: 'Ativos' })

const MAXIMO = 10
const validos = computed(() => props.cartoes.filter(ehCartaoDeAtivo).slice(0, MAXIMO))
const sozinho = computed(() => (validos.value.length === 1 ? validos.value[0]! : null))
const total = computed(() => validos.value.length)

const faixa = ref<HTMLElement | null>(null)
const atual = ref(0)

/** a largura de um passo: um cartão mais o vão */
function passo(): number {
  const el = faixa.value
  const primeiro = el?.querySelector<HTMLElement>('.cca__item')
  if (!el || !primeiro) return 1
  const vao = Number.parseFloat(getComputedStyle(el).columnGap || '0') || 0
  return primeiro.offsetWidth + vao
}

function aoRolar() {
  const el = faixa.value
  if (!el) return
  atual.value = Math.max(0, Math.min(total.value - 1, Math.round(el.scrollLeft / passo())))
}

function irPara(i: number) {
  const el = faixa.value
  if (!el) return
  const alvo = Math.max(0, Math.min(total.value - 1, i))
  const reduzido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollTo({ left: alvo * passo(), behavior: reduzido ? 'auto' : 'smooth' })
  atual.value = alvo
}

function aoTeclar(e: KeyboardEvent) {
  const mapa: Record<string, number> = { ArrowRight: atual.value + 1, ArrowLeft: atual.value - 1, Home: 0, End: total.value - 1 }
  if (!(e.key in mapa)) return
  e.preventDefault()
  irPara(mapa[e.key]!)
}
</script>

<template>
  <PecaAtivo v-if="sozinho" :cartao="sozinho" />
  <section v-else-if="total >= 2" class="cca" role="region" aria-roledescription="carrossel" :aria-label="rotulo">
    <ul
      ref="faixa"
      class="cca__faixa"
      tabindex="0"
      :aria-label="`${rotulo}: ${total} cartões. Use as setas para passar.`"
      @scroll.passive="aoRolar"
      @keydown="aoTeclar"
    >
      <li
        v-for="(c, i) in validos"
        :key="`${c.ticker}-${i}`"
        class="cca__item"
        role="group"
        aria-roledescription="cartão"
        :aria-label="`${i + 1} de ${total}: ${c.ticker}`"
      >
        <PecaAtivo :cartao="c" no-carrossel />
        <NuxtLink :to="`/asset/${c.ticker}`" class="cca__detalhar" :aria-label="`Detalhar ${c.ticker}`">
          Detalhar<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
        </NuxtLink>
      </li>
    </ul>

    <div class="cca__controles">
      <button type="button" class="cca__seta" aria-label="Cartão anterior" :disabled="atual === 0" @click="irPara(atual - 1)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 L7 10 L12.5 15.5" /></svg>
      </button>
      <div class="cca__pontos" role="tablist" aria-label="Posição">
        <button
          v-for="(c, i) in validos"
          :key="`p-${c.ticker}-${i}`"
          type="button"
          role="tab"
          class="cca__ponto"
          :class="{ 'cca__ponto--atual': i === atual }"
          :aria-selected="i === atual"
          :aria-label="`${i + 1} de ${total}, ${c.ticker}`"
          @click="irPara(i)"
        />
      </div>
      <button type="button" class="cca__seta" aria-label="Próximo cartão" :disabled="atual === total - 1" @click="irPara(atual + 1)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 L13 10 L7.5 15.5" /></svg>
      </button>
      <p class="cca__onde" aria-live="polite">{{ atual + 1 }} de {{ total }}</p>
    </div>
  </section>
</template>

<style scoped>
.cca { min-width: 0; }
.cca__faixa {
  display: grid; grid-auto-flow: column; grid-auto-columns: min(300px, 86%); grid-template-rows: 1fr auto auto;
  column-gap: 10px; row-gap: 8px; margin: 0; padding: 4px 2px 10px; list-style: none;
  overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scroll-padding-inline: 2px;
  scrollbar-width: none; border-radius: var(--nu-r-panel);
}
.cca__faixa::-webkit-scrollbar { display: none; }
.cca__faixa:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
/* um cartão por vez, com um pedaço do próximo à vista: convida a passar */
.cca__item { grid-row: span 3; display: grid; grid-template-rows: subgrid; row-gap: inherit; min-width: 0; scroll-snap-align: start; }

/* o "Detalhar" do quadro: pílula branca de 42px com o contorno cobalto */
.cca__detalhar {
  display: flex; align-items: center; justify-content: center; gap: 6px; height: 42px; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: inset 0 0 0 1.5px var(--nu-blue); color: var(--nu-blue-text);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); text-decoration: none;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cca__detalhar svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.cca__detalhar:hover { background: var(--nu-blue); color: var(--nu-white); }
.cca__detalhar:hover svg { transform: translateX(3px); }
.cca__detalhar:active { transform: scale(.98); }
.cca__detalhar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.cca__controles { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 4px; }
.cca__pontos { display: flex; align-items: center; gap: 0; }
/* o ponto é pequeno, o alvo do toque não: 24 px de área em volta */
.cca__ponto {
  position: relative; width: 22px; height: 24px; padding: 0; border: 0; background: none; cursor: pointer;
}
.cca__ponto::after {
  content: ''; position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: var(--nu-r-pill);
  background: var(--nu-sand-3); transition: width var(--nu-dur-media) var(--nu-ease-troca), margin var(--nu-dur-media) var(--nu-ease-troca), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cca__ponto--atual::after { width: 16px; margin-left: -8px; background: var(--nu-blue); }
.cca__ponto:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: -2px; border-radius: var(--nu-r-chip); }

/* as setas só aparecem com ponteiro fino (mouse); no toque, o dedo arrasta */
.cca__seta {
  display: none; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); color: var(--nu-ink); cursor: pointer;
  transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cca__seta svg { width: 16px; height: 16px; }
.cca__seta path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.cca__seta:disabled { opacity: .35; cursor: default; }
.cca__seta:not(:disabled):active { transform: scale(.94); }
.cca__seta:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  .cca__seta { display: grid; }
}

/* a posição à vista, na pílula creme do quadro (base lisa sobre os rabiscos) */
.cca__onde {
  margin: 0 0 0 6px; padding: 3px 10px; border-radius: var(--nu-r-pill); background: var(--nu-painel);
  color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.4; font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .cca__ponto::after, .cca__seta, .cca__detalhar, .cca__detalhar svg { transition: none; }
}
</style>
