<script setup lang="ts">
const props = defineProps<{ titulo: string; ampla?: boolean; pagina?: string }>()
const id = useId()
const janela = ref<HTMLDialogElement>()
const emit = defineEmits<{ fechar: [] }>()
const origem = ref<HTMLElement>()
onMounted(() => {
  origem.value = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  janela.value?.showModal()
})
onBeforeUnmount(() => {
  janela.value?.close()
  origem.value?.focus({ preventScroll: true })
})
</script>

<template>
  <dialog ref="janela" class="vaj" :class="{ ampla, filtros: !!$slots.acoes, paginada: !!pagina }" :aria-labelledby="id" data-clarity-mask="true" @click.self="janela?.close()" @close="emit('fechar')">
    <div class="vaj__miolo">
      <header>
        <slot name="icone" />
        <div class="vaj__identidade">
          <h3 :id="id">{{ props.titulo }}</h3>
          <div v-if="$slots.subtitulo" class="vaj__subtitulo"><slot name="subtitulo" /></div>
        </div>
        <button type="button" aria-label="Fechar" @click="janela?.close()">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg>
        </button>
      </header>
      <slot name="navegacao" />
      <div v-if="pagina || $slots.acoes" :key="pagina" class="vaj__corpo"><slot /></div>
      <slot v-else />
      <slot name="acoes" />
    </div>
  </dialog>
</template>

<style scoped>
.vaj { margin: auto; width: min(620px,100% - 28px); max-width: none; padding: 0; border: 0; border-radius: 20px; color: var(--nu-hn-tinta); background: var(--nu-hn-papel); max-height: 88dvh; overscroll-behavior: contain; font: 400 15px/1.45 var(--nu-font); }
.vaj.ampla { width: min(960px,100% - 28px); }
.vaj::backdrop { background: var(--nu-veu); }
:global(body:has(.vaj[open])) { overflow: hidden; }
.vaj__miolo { container: leitura / inline-size; padding: 0 clamp(16px,3vw,30px) 26px; }
.vaj header { display: flex; justify-content: space-between; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 3; padding-block: 16px 12px; background: var(--nu-hn-papel); }
.vaj__identidade { min-width: 0; margin-right: auto; }
.vaj__subtitulo { color: var(--nu-hn-cinza); font-size: 14px; overflow-wrap: anywhere; }
.vaj h3 { margin: 0; font: 300 clamp(28px,6cqi,36px)/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; overflow-wrap: anywhere; }
.vaj header button { display: grid; place-items: center; min-height: 44px; min-width: 44px; color: inherit; background: var(--nu-hn-painel); border-radius: 50%; border: 0; cursor: pointer; }
.vaj :deep(:focus-visible) { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
.vaj :deep(.cmv__sub) { overflow-wrap: anywhere; }
.vaj :deep(.cmv__row) { scroll-margin-top: 84px; }
@media(max-width:600px) {
  .vaj, .vaj.ampla { width: 100%; margin-bottom: 0; border-radius: 20px 20px 0 0; }
  .vaj__miolo { padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
}
.vaj.paginada, .vaj.filtros { overflow: hidden; }
.vaj.paginada:not(.filtros) .vaj__miolo { display: flex; flex-direction: column; max-height: 88dvh; padding-bottom: calc(10px + env(safe-area-inset-bottom,0px)); }
.vaj.paginada header { flex: none; }
.vaj.filtros .vaj__miolo { display: flex; flex-direction: column; height: min(678px,88dvh); padding-bottom: env(safe-area-inset-bottom,0px); }
.vaj__corpo { flex: 1; overflow: auto; overscroll-behavior: contain; margin-inline: -10px; padding: 0 10px 12px; }
.vaj.paginada:not(.filtros) .vaj__corpo { flex: 0 1 auto; }
@media(max-height: 660px) {
  .vaj.filtros { max-height: 96dvh; }
  .vaj.filtros .vaj__miolo { height: 96dvh; }
  .vaj.filtros header { padding-block: 6px; }
}
@media(prefers-reduced-motion:no-preference) { .vaj[open] { animation: nu-fade .22s var(--nu-ease-saida) both; } }
</style>
