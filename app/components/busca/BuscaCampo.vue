<script setup lang="ts">
import { BUSCA_TIPOS, type BuscaType } from '~/composables/useBuscaIndex'

const props = defineProps<{
  modelValue: string
  tipo: BuscaType
  ativoId: string | null
  comLista: boolean
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'update:tipo', v: BuscaType): void
  (e: 'tecla', ev: KeyboardEvent): void
}>()

const input = ref<HTMLInputElement>()
const trilho = ref<HTMLElement>()
const painel = ref<HTMLElement>()
const nomes: Record<BuscaType, string> = {
  todos: 'Ativo, calculadora ou guia', acoes: 'Empresa ou código da ação',
  fiis: 'Nome ou código do fundo', bdrs: 'Empresa ou código do BDR',
  etfs: 'Nome ou código do ETF', eua: 'Ação ou ETF dos EUA',
  cripto: 'Nome ou sigla da moeda', tesouro: 'Título, índice ou ano',
}

function limpar() {
  emit('update:modelValue', '')
  input.value?.focus({ preventScroll: true })
}

// Mantém o filtro escolhido à vista sem deslocar a página ou abrir o teclado.
function revelarTipo() {
  const faixa = trilho.value
  const item = faixa?.querySelector<HTMLElement>('input:checked')?.parentElement
  if (!faixa || !item) return
  const inicio = item.offsetLeft - 20
  const fim = item.offsetLeft + item.offsetWidth + 22
  if (inicio < faixa.scrollLeft) faixa.scrollLeft = Math.max(0, inicio)
  else if (fim > faixa.scrollLeft + faixa.clientWidth) faixa.scrollLeft = fim - faixa.clientWidth
}
watch(() => props.tipo, revelarTipo, { flush: 'post' })
onMounted(() => {
  revelarTipo()
  window.addEventListener('resize', revelarTipo)
})
onBeforeUnmount(() => window.removeEventListener('resize', revelarTipo))

function aoDigitar(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).value)
  if (!painel.value || !matchMedia('(max-width: 760px)').matches) return
  // Aproveita o espaço do título quando o teclado ocupa a metade da tela.
  const delta = painel.value.getBoundingClientRect().top - parseFloat(getComputedStyle(painel.value).top)
  if (delta > 1) window.scrollBy({ top: delta, behavior: 'instant' })
}
defineExpose({ focus: () => input.value?.focus({ preventScroll: true }) })
</script>

<template>
  <section ref="painel" class="bc" aria-label="Busca">
    <div class="bc__topo">
      <h1>Busca</h1>
      <div class="bc__dicas" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> Navegar</span>
        <span><kbd>Enter</kbd> Abrir</span>
        <span><kbd>Esc</kbd> Limpar</span>
      </div>
    </div>
    <div class="bc__campo" @click.self="input?.focus()">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.2" /><path d="m16 16 5 5" /></svg>
      <input
        ref="input" type="search" class="bc__input" :value="modelValue"
        :placeholder="nomes[tipo]" aria-label="Buscar ativos, calculadoras, teses e guias"
        role="combobox" aria-autocomplete="list" aria-controls="busca-lista"
        :aria-expanded="comLista" :aria-activedescendant="ativoId ?? undefined"
        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"
        @input="aoDigitar" @keydown="emit('tecla', $event)"
      >
      <button v-if="modelValue" type="button" class="bc__limpar" aria-label="Limpar a busca" @mousedown.prevent @click="limpar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <kbd v-else class="bc__atalho" aria-hidden="true">/</kbd>
    </div>
    <div ref="trilho" class="bc__tipos" role="radiogroup" aria-label="Tipo de ativo">
      <label v-for="t in BUSCA_TIPOS" :key="t.key">
        <input type="radio" name="busca-tipo" :checked="tipo === t.key" :value="t.key" @change="emit('update:tipo', t.key)">
        <span>{{ t.label }}</span>
      </label>
    </div>
  </section>
</template>

<style scoped>
.bc {
  --titulo: 64px;
  --margem: max(16px, calc(var(--nu-coluna) - 8px));
  position: sticky; top: calc(var(--nuh-h, 72px) - var(--titulo)); z-index: 5;
  margin: 0 8px; padding: 14px var(--margem) 13px; border-radius: 16px;
  background: radial-gradient(ellipse 74% 145% at 94% -12%, #365aca, #1c327c 35%, transparent 82%),
    radial-gradient(ellipse 72% 115% at 55% 0%, #192658, transparent 94%), #080c1b;
  color: #fafaff;
}
.bc__topo, .bc__dicas, .bc__campo, .bc__tipos, .bc__tipos label, .bc__tipos span { display: flex; align-items: center; }
.bc__topo { justify-content: space-between; height: var(--titulo); padding-bottom: 6px; }
.bc h1 { margin: 0; color: inherit; font: 300 clamp(32px, 3.25vw, 46px)/1.04 var(--nu-hn-serifa); letter-spacing: -.035em; }
.bc__dicas { gap: 18px; color: #e3e9ff; font-size: 13px; }
.bc kbd { display: inline-grid; place-content: center; height: 23px; min-width: 23px; padding: 0 5px; border-radius: 6px; border: 1px solid #ffffff40; margin-right: 2px; font: 500 13px var(--nu-font); }
.bc__campo > svg, .bc__atalho { pointer-events: none; }
.bc__campo {
  cursor: text; gap: 12px; height: 57px; border-radius: 15px; padding: 0 12px 0 19px;
  background: #ffffff12; box-shadow: inset 0 0 0 1px #ffffff45; transition: background .16s, box-shadow .16s;
}
.bc__campo:focus-within { background: #ffffff1c; box-shadow: inset 0 0 0 1.5px #ccdaff, 0 0 0 4px #7da3ff25; }
.bc__input {
  flex: 1; width: 0; min-width: 0; height: 100%; appearance: none; border: none; outline: none !important;
  background: none; padding: 0; color: white; font: 500 19px/1.25 var(--nu-font); letter-spacing: -.012em;
}
.bc__input::placeholder { color: #dbe1f4; opacity: 1; font-weight: 400; }
.bc__input::-webkit-search-cancel-button { display: none; }
.bc__limpar { display: grid; place-items: center; color: white; padding: 0; width: 44px; height: 44px; margin-right: -6px; border: none; border-radius: 50%; background: transparent; cursor: pointer; }
.bc__limpar svg { background: #ffffff20; padding: 6px; box-sizing: content-box; border-radius: inherit; transition: background .15s, transform .15s; }
.bc__limpar:active svg { transform: scale(.9); }
.bc__limpar:focus-visible { outline: 2px solid white; }
.bc__tipos {
  position: relative; gap: 4px; margin: 10px calc(-1 * var(--margem)) 0; padding: 0 var(--margem);
  overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain;
}
.bc__tipos::-webkit-scrollbar { display: none; }
.bc__tipos label { cursor: pointer; flex: none; position: relative; min-height: 44px; }
.bc__tipos input { position: absolute; inset: 0; width: 100%; height: 100%; cursor: pointer; opacity: 0; margin: 0; }
.bc__tipos span {
  border-radius: 30px; padding: 0 17px; height: 36px; font: 500 15px/1 var(--nu-font); white-space: nowrap;
  color: #eef1ff; background: #ffffff0e; transition: background .14s, color .14s;
}
.bc__tipos input:focus-visible + span { outline: 2px solid white; outline-offset: 2px; }
@media (hover: hover) {
  .bc__tipos label:hover span, .bc__limpar:hover svg { background: #ffffff26; }
  .bc__campo:hover:not(:focus-within) { background: #ffffff1b; }
}
.bc__tipos input:checked + span { background: #f6f7ff; color: #101932; font-weight: 600; }
@media (max-width: 760px) {
  .bc { --titulo: 44px; --margem: 16px; margin: 0 5px; padding-block: 10px 7px; border-radius: 14px; }
  .bc__topo { padding-bottom: 3px; }
  .bc__dicas, .bc__atalho { display: none !important; }
  .bc__campo { gap: 9px; height: 49px; padding-inline: 13px 8px; border-radius: 12px; }
  .bc__campo > svg { width: 20px; }
  .bc__input { font-size: 16px; }
  .bc__tipos { margin-top: 6px; mask-image: linear-gradient(to right, transparent, black 14px, black calc(100% - 16px), transparent); }
  .bc__tipos span { font-size: 14px; height: 34px; padding-inline: 15px; }
}
@media (pointer: coarse) { .bc__dicas, .bc__atalho { display: none !important; } }
@media (prefers-reduced-motion: reduce) { .bc * { transition: none; } }
</style>
