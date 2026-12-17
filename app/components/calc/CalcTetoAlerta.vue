<script setup lang="ts">
const props = defineProps<{ ticker: string; alvo: number | null }>()
const route = useRoute()
const retorno = route.query.alerta != null
const montado = ref(false)
const painel = ref<HTMLDialogElement>()
const marcado = ref(false)
const rotulo = computed(() => (marcado.value ? 'Ver alerta de ' : 'Criar alerta de preço para ') + props.ticker)
// O retorno do login precisa montar a captura mesmo sem clique no sino.
onMounted(async () => {
  montado.value = true
  await nextTick()
  if (retorno) painel.value?.showModal()
})
watch(() => props.ticker, () => { painel.value?.close(); marcado.value = false })
</script>

<template>
  <button v-if="alvo" type="button" class="cta-sino" :aria-label="rotulo" :title="rotulo"
    aria-haspopup="dialog" @click="painel?.showModal()">
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18.5 10a6.5 6.5 0 1 0-13 0c0 5-2.5 5-2.5 7a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1c0-2-2.5-2-2.5-7ZM10 21a3 3 0 0 0 4 0M12 2v1"/>
      <circle v-if="marcado" cx="18" cy="5" r="4" fill="var(--nu-blue)" stroke="white"/>
    </svg>
  </button>
  <Teleport v-if="montado" to="body">
    <dialog ref="painel" class="cta-aviso" aria-labelledby="titulo-alerta" @click.self="painel?.close()">
      <div class="cta-aviso__corpo">
        <div class="cta-aviso__topo">
          <h2 id="titulo-alerta">Alerta de {{ ticker }}</h2>
          <button type="button" aria-label="Fechar" @click="painel?.close()">×</button>
        </div>
        <CalcCapturaTeto :key="ticker" :ticker="ticker" :alvo="alvo" @ativo="marcado = $event" />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.cta-sino, .cta-aviso button {
  display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 1px solid var(--nu-hn-fio-2);
  border-radius: 50%; background: var(--nu-white); color: var(--nu-ink); font-size: 23px; cursor: pointer;
}
.cta-sino:hover, .cta-aviso button:hover { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.cta-sino:focus-visible, .cta-aviso button:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cta-aviso { padding: 0; width: min(410px, 92vw); border: none; border-radius: 18px; color: var(--nu-ink); background: var(--nu-white); }
.cta-aviso::backdrop { background: var(--nu-navy-55); }
.cta-aviso__corpo { padding: 22px; }
.cta-aviso__topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cta-aviso h2 { margin: 0; font: 300 clamp(24px, 7vw, 32px)/1.08 var(--nu-hn-serifa); letter-spacing: -.03em; }
.cta-aviso :deep(.cct__btn) { width: 100%; margin-top: 16px; min-height: 46px; }
:global(html:has(.cta-aviso[open])) { overflow: hidden; }
</style>
