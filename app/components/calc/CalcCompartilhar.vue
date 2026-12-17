<script setup lang="ts">
const props = defineProps<{ link: string; titulo: string; ranking?: boolean }>()
const rotulo = computed(() => props.ranking ? 'Compartilhar ranking' : 'Compartilhar simulação')
const copiado = ref(false)
const manual = ref<HTMLDialogElement>()
const campo = ref<HTMLInputElement>()
const endereco = ref('')
let volta: ReturnType<typeof setTimeout> | undefined

async function compartilhar() {
  const url = new URL(props.link, window.location.origin).href
  if (window.matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: props.titulo, url })
      return
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    copiado.value = true
    clearTimeout(volta)
    volta = setTimeout(() => { copiado.value = false }, 2200)
  } catch {
    // A URL na barra de endereço pode estar desatualizada depois da edição.
    endereco.value = url
    await nextTick()
    manual.value?.showModal()
    campo.value?.select()
  }
}
watch(() => props.link, () => { copiado.value = false })
onBeforeUnmount(() => clearTimeout(volta))
</script>

<template>
  <button type="button" class="ccp" :title="copiado ? 'Link copiado' : rotulo"
    :aria-label="copiado ? 'Link copiado' : rotulo" :class="{ 'ccp--feito': copiado }" @click="compartilhar">
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path v-if="copiado" d="M5 12.5l4.5 4.5L19 7.5" />
      <path v-else d="M12 15V3M7 8l5-5 5 5M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
    </svg>
    <span role="status" :class="copiado ? 'ccp__status' : 'nu-sr'">{{ copiado ? 'Link copiado' : '' }}</span>
  </button>
  <Teleport v-if="endereco" to="body">
    <dialog ref="manual" class="ccp-manual" :aria-label="rotulo" @close="endereco = ''">
      <form method="dialog">
        <label>{{ ranking ? 'Copie o link do ranking' : 'Copie o link da simulação' }}
          <input ref="campo" :value="endereco" readonly @click="campo?.select()" />
        </label>
        <button type="submit">Fechar</button>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.ccp { position: relative; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid var(--nu-hn-fio-2); background: var(--nu-white); color: var(--nu-ink); cursor: pointer; }
.ccp:hover, .ccp--feito { color: var(--nu-blue-text); background: var(--nu-blue-bg); }
.ccp__status { position: absolute; top: calc(100% + 6px); right: 0; padding: 6px 10px; font: 500 14px var(--nu-font); background: var(--nu-ink); color: var(--nu-white); border-radius: 8px; white-space: nowrap; pointer-events: none; }
.ccp:focus-visible, .ccp-manual :focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ccp-manual { width: min(90vw, 410px); border: 0; border-radius: 18px; padding: 22px; background: var(--nu-white); color: var(--nu-ink); }
.ccp-manual::backdrop { background: var(--nu-navy-55); }
.ccp-manual input, .ccp-manual button { font: inherit; padding: 10px 14px; min-height: 44px; margin-top: 12px; border-radius: 9px; }
.ccp-manual input { width: 100%; border: 1px solid var(--nu-hn-fio-2); }
.ccp-manual button { color: white; background: var(--nu-ink); border: 0; cursor: pointer; }
</style>
