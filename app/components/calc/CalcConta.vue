<script setup lang="ts">
import type { TemaCalculadora } from '~/utils/conversasCalculadoras'

const props = defineProps<{
  conversa?: TemaCalculadora
  papeis?: string
  detalhes?: string
  sectionId?: string
  bg?: 'white' | 'cream'
}>()
const route = useRoute()
const aberto = ref(false)
const ajustes = ref(false)
const painel = useId()
const cartao = ref<HTMLElement>()
const convite = ref<HTMLElement>()
const ocupaRodape = ref(false)

// Mantém a pergunta acessível após o simulador, sem encobrir controles,
// inclusive ao mudar de modo, expandir os ajustes ou abrir o teclado.
let tamanho: ResizeObserver | undefined
function medir() {
  if (!cartao.value) return
  const { bottom, top } = cartao.value.getBoundingClientRect()
  // o campo do convite também não pode ficar debaixo da barra (vazio, ele mede zero)
  const fim = Math.max(bottom, convite.value?.getBoundingClientRect().bottom ?? 0)
  const limite = window.innerHeight - (window.innerWidth <= 760 ? 76 : 94)
  ocupaRodape.value = fim > limite && top < window.innerHeight
}
onMounted(() => {
  medir()
  tamanho = new ResizeObserver(medir)
  tamanho.observe(cartao.value!)
  if (convite.value) tamanho.observe(convite.value)
  window.addEventListener('scroll', medir, { passive: true })
  window.addEventListener('resize', medir)
})
onBeforeUnmount(() => {
  tamanho?.disconnect()
  window.removeEventListener('scroll', medir)
  window.removeEventListener('resize', medir)
})
const acoes = ref<HTMLElement>()
const voltar = ref<HTMLButtonElement>()

watch(() => props.detalhes, () => { aberto.value = false })

function alternar() {
  ajustes.value = false
  aberto.value = !aberto.value
}
function ajustar(v: boolean) {
  aberto.value = false
  ajustes.value = v
}

watch([aberto, ajustes], () => {
  const el = acoes.value
  // Depois de consultar um detalhe, volte à resposta, não ao guia que vem abaixo.
  if (!(aberto.value || ajustes.value) && cartao.value && cartao.value.getBoundingClientRect().top < 0) {
    cartao.value.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  } else if ((aberto.value || ajustes.value) && el && el.getBoundingClientRect().top > window.innerHeight - 350) {
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
}, { flush: 'post' })

function fechar() {
  if (!aberto.value) return
  aberto.value = false
  voltar.value?.focus()
}
</script>

<template>
  <section :id="sectionId" class="cco">
    <div ref="cartao" class="cco__cartao" :class="{ 'cco__cartao--na-base': ocupaRodape }">
      <div class="cco__cabeca" :class="{ 'cco__cabeca--cenario': route.params.scenario }">
        <NuxtLink to="/calculadoras" class="cco__voltar" aria-label="Voltar às calculadoras">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m13 4-6 6 6 6" /></svg>
        </NuxtLink>
        <h1><slot name="title" /></h1>
        <div v-if="$slots.topo" class="cco__topo" role="group" aria-label="Ações da simulação"><slot name="topo" /></div>
      </div>
      <div class="cco__frase"><slot name="frase" /></div>
      <div class="cco__leitura">
        <div class="cco__resultado" aria-live="polite" aria-atomic="true"><slot name="resultado" /></div>
        <div v-if="$slots.grafico" class="cco__grafico"><slot name="grafico" /></div>
      </div>
      <div ref="acoes" class="cco__acoes">
        <button v-if="detalhes" ref="voltar" type="button" class="cco__ver" :aria-expanded="aberto" :aria-controls="painel" @click="alternar" @keydown.esc="fechar">
          {{ aberto ? 'Fechar detalhes' : detalhes }}
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
        </button>
        <slot name="acoes" />
        <slot name="premissas" :controles="{ aberto: ajustes, 'onUpdate:aberto': ajustar }" />
      </div>
      <div v-if="$slots.depois" v-show="!conversa || (detalhes && aberto)" :id="painel" class="cco__depois" @keydown.esc="fechar">
        <slot name="depois" />
      </div>
    </div>
    <div v-if="$slots.convite" ref="convite" class="cco__convite"><slot name="convite" /></div>
    <NuWhatsApp v-if="conversa" faixa :calculadora="conversa" :papeis="papeis" />
  </section>
</template>

<style scoped>
.cco, .cco__cartao { scroll-margin-top: 80px; }
@media (max-width: 760px) { .cco, .cco__cartao { scroll-margin-top: 58px; } }
.cco__cartao {
  --lateral: max(16px, calc(var(--nu-coluna) - 8px));
  margin: 8px; padding: 22px var(--lateral) 28px; border-radius: 16px; color: #fafaff;
  background: radial-gradient(ellipse 74% 110% at 94% -12%, #365aca 0%, #1c327c 35%, transparent 82%),
              radial-gradient(ellipse 72% 110% at 55% 0%, #192658, transparent 94%), #080c1b;
}
.cco__cabeca { display: grid; grid-template-columns: auto minmax(0,1fr) auto; align-items: center; gap: 4px; }
.cco__cabeca h1 {
  font: 300 clamp(30px, 3.25vw, 48px)/1.04 var(--nu-hn-serifa); margin: 5px 0 0;
  letter-spacing: -.035em; text-wrap: balance; overflow-wrap: normal; word-break: normal; hyphens: none;
}
.cco__voltar { display: grid; place-items: center; width: 42px; height: 44px; margin-left: -14px; color: #c9d4ee; }
.cco__voltar svg, .cco__ver svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.cco__voltar:hover { color: white; }
.cco__topo { display: flex; gap: 8px; align-items: center; margin-left: 6px; }
.cco__topo :deep(.csv) { display: contents; }
.cco__topo :deep(:is(.ccp,.csv__btn)) {
  width: 44px; height: 44px; margin: 0; background: #e2eaff17; color: white; border: 1px solid #f2f6ff24;
}
.cco__topo :deep(:is(.ccp--feito,.csv__btn--saved,button:hover)) { background: #deebff30; }
.cco__frase { margin-top: clamp(16px,1.8vw,28px); }
.cco__frase :deep(.cfr) {
  font: 450 clamp(18px,1.6vw,23px)/1.95 var(--nu-font); color: #e1e8ff; letter-spacing: -.016em; text-wrap: pretty;
}
.cco__frase :deep(:is(.cfc__valor,.cfo__valor,.cfa__valor)) {
  color: white; font-weight: 550; padding-inline: .4em; border-radius: .38em; background: #dbe7ff19;
  box-shadow: inset 0 -1px 0 #bcd2ff6b; transition: background .16s;
}
.cco__frase :deep(:is(.cfc__valor:hover,.cfc__valor--on,.cfo:hover .cfo__valor,.cfa__valor:hover,.cfa__valor--on)) { background: #cedfff38; }
.cco__frase :deep(.ntr) {
  --ntr-fundo: #d3e2ff19; --ntr-fio: #d3e2ff30; --ntr-pilula: #f2f5ff;
  --ntr-tinta: #d3def8; --ntr-tinta-hover: white; --ntr-tinta-on: #0b1125;
  --ntr-hover: #c5d8ff19; --ntr-aperto: #c5d8ff30; --ntr-foco: #adcbff;
}
.cco__leitura {
  display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.1fr);
  align-items: center; gap: clamp(32px,5.5vw,90px); margin-top: clamp(24px,2.2vw,34px);
}
.cco__resultado, .cco__grafico { min-width: 0; }
.cco__grafico:empty, .cco__acoes:empty { display: none; }
.cco__leitura:not(:has(.cco__grafico:not(:empty))) { grid-template-columns: minmax(0,1fr); }
.cco__acoes {
  margin-top: 20px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
  scroll-margin-top: 94px;
}
.cco__acoes :deep(.cpr), .cco__acoes :deep(.cpr__linha) { display: contents; }
.cco__ver, .cco__acoes :deep(:is(.cpr__botao,.csh-btn)) {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0 14px;
  min-height: 44px; border-radius: 9px; border: 1px solid #dae4ff12;
  background: #e2eaff14; color: white; font: 550 15px var(--nu-font);
  cursor: pointer; transition: background .18s;
}
.cco__ver svg { transition: transform .2s; }
.cco__ver[aria-expanded=true] svg { transform: rotate(180deg); }
.cco__ver:is(:hover,[aria-expanded=true]), .cco__acoes :deep(:is(.cpr__botao,.csh-btn):is(:hover,[aria-expanded=true])) { background: #d3e0ff2e; color: white; }
.cco__acoes :deep(.cpr__resumo) { order: 2; flex: 1 0 100%; color: #c6d7ff; }
.cco__acoes :deep(.cpr__nome) { color: #f2f5ff; }
.cco__acoes :deep(.cpr__linha:has([aria-expanded=false]) .cpr__resumo), .cco__acoes :deep(.cpr__dobra:not(.cpr__dobra--aberta)) { display: none; }
.cco__acoes :deep(.cpr__dobra) { order: 3; flex: 1 0 100%; min-width: 0; color: var(--nu-ink); }
.cco__acoes :deep(.cpr__painel) { margin-top: 0; background: var(--nu-page); }
.cco__acoes :deep(.cpr__grade:has(> :only-child)) { grid-template-columns: minmax(0,1fr); }
.cco__acoes :deep(.cpr__grade:has(> :nth-child(4):last-child)) { grid-template-columns: repeat(auto-fit,minmax(min(100%,360px),1fr)); }
.cco__acoes :deep(.cpr__cabeca) { flex-wrap: wrap; }
.cco__depois { margin-top: 18px; border-radius: 13px; padding: clamp(15px,2vw,26px); background: var(--nu-page); color: var(--nu-ink); }
.cco__cartao :deep(button:focus-visible), .cco__voltar:focus-visible { outline: 2px solid #90b9ff; outline-offset: 2px; }
.cco__convite { margin: 26px var(--nu-coluna) 0; }
.cco__convite:empty { display: none; }
.cco > :deep(.nwa) { margin: 26px var(--nu-coluna) 0; width: calc(100% - 2 * var(--nu-coluna)); }
@media (max-width: 840px) {
  .cco__cartao { --lateral: clamp(16px,5vw,46px); padding-block: 14px 20px; }
  .cco__cabeca { gap: 0; }
  .cco__frase { margin-top: 14px; }
  .cco__leitura { grid-template-columns: minmax(0,1fr); gap: 22px; margin-top: 20px; }
  .cco__acoes { margin-top: 16px; gap: 8px; }
  .cco__ver, .cco__acoes :deep(:is(.cpr__botao,.csh-btn)) { font-size: 14px; padding: 0 10px; }
  .cco__convite { margin-top: 22px; }
  .cco > :deep(.nwa) { margin-top: 18px; }
}
@media (max-width: 480px) {
  .cco__cartao { margin: 5px; --lateral: 16px; border-radius: 14px; }
  .cco__topo { gap: 5px; }
  .cco__cabeca h1 { font-size: clamp(25px,7.5vw,30px); }
  .cco__frase :deep(.cfr) { font-size: clamp(16px,4.6vw,18px); line-height: 2.1; }
}
@media (max-width: 350px) {
  .cco__cabeca h1 { font-size: 23px; }
  .cco__topo { gap: 3px; margin-left: 4px; }
}
@media (max-width: 480px) {
  .cco__cabeca--cenario h1 { grid-row: 2; grid-column: 1 / -1; margin-top: 10px; font-size: clamp(26px,7.7vw,34px); }
  .cco__cabeca--cenario .cco__topo { grid-column: 3; }
}
@media (max-width: 540px) and (max-height: 760px) {
  .cco__cartao { padding-block: 9px 14px; }
  .cco__leitura { margin-top: 15px; gap: 15px; }
  .cco__frase { margin-top: 10px; }
}
@media (prefers-reduced-motion: no-preference) {
  .cco__depois { animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida); }
}
</style>

<style>
body:has(.cco__cartao--na-base) .cba:not(:focus-within,.cba--ao-lado) {
  visibility: hidden; opacity: 0; pointer-events: none;
}
</style>
