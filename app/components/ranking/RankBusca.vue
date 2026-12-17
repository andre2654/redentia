<script setup lang="ts">
defineProps<{ rotulo: string }>()
const texto = defineModel<string>({ required: true })
const campo = ref<HTMLInputElement>()
function limpar() {
  texto.value = ''
  campo.value?.focus({ preventScroll: true })
}
defineExpose({ limpar })
</script>

<template>
  <div class="rkb">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
    </svg>
    <input ref="campo" v-model="texto" type="search" :placeholder="rotulo" :aria-label="rotulo"
      enterkeyhint="search" autocomplete="off" spellcheck="false" @keydown.esc="limpar" @keydown.enter="campo?.blur()" />
    <button v-if="texto" type="button" aria-label="Limpar busca" @click="limpar">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m3 3 10 10m0-10L3 13" /></svg>
    </button>
  </div>
</template>

<style scoped>
.rkb { display:flex; align-items:center; position:relative; width:min(100%,310px); min-width:0; }
.rkb > svg { position:absolute; left:14px; pointer-events:none; color:var(--nu-hn-cinza-2); }
input { min-height:46px; width:100%; min-width:0; border-radius:12px; border:1px solid var(--nu-hn-fio-2); font:450 16px var(--nu-font); background:var(--nu-white); color:var(--nu-ink); padding:0 44px 0 40px; }
input::-webkit-search-cancel-button { appearance:none; }
button { position:absolute; right:1px; display:grid; place-items:center; width:44px; height:44px; border:0; border-radius:12px; background:transparent; color:var(--nu-ink); cursor:pointer; }
button:hover { color:var(--nu-blue-text); background:var(--nu-blue-bg); }
input:focus, button:focus-visible { outline:2px solid var(--nu-blue); outline-offset:1px; }
@media(max-width:640px) { .rkb { width:100%; } }
</style>
