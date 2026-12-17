<script setup lang="ts">
// Mesmo índice da página de preço teto. Cada assunto existe no HTML inicial.
const props = defineProps<{ temas: string[]; titulo: string; atualizado?: string; prefixo?: string }>()
const capitulo = ref(0)
const id = useId()
const raiz = ref<HTMLElement>()
const route = useRoute()
const painelId = (i: number) => (props.prefixo ?? id) + '-' + i

async function mostrarDestino() {
  if (!route.hash) return
  const alvo = document.getElementById(route.hash.slice(1))
  const painel = alvo?.closest<HTMLElement>('[data-assunto]')
  if (!painel || !raiz.value?.contains(painel)) return
  capitulo.value = Number(painel.dataset.assunto)
  await nextTick()
  alvo?.scrollIntoView({ block: 'start' })
}
onMounted(mostrarDestino)
watch(() => route.hash, mostrarDestino)
</script>

<template>
  <section ref="raiz" class="cgu" :aria-label="titulo">
    <label class="cgu__seletor">
      {{ titulo }}
      <select v-model="capitulo">
        <option v-for="(tema, i) in temas" :key="tema" :value="i">{{ tema }}</option>
      </select>
    </label>
    <div class="cgu__indice" role="group" :aria-label="titulo">
      <button v-for="(tema, i) in temas" :key="tema" type="button" :aria-pressed="capitulo === i"
        :aria-controls="painelId(i)" @click="capitulo = i">{{ tema }}</button>
    </div>
    <div class="cgu__leitura">
      <div v-for="(tema, i) in temas" v-show="capitulo === i" :id="painelId(i)" :key="tema"
        class="cgu__capitulo" :data-assunto="i" role="region" :aria-label="tema">
        <slot :name="'tema' + i" />
      </div>
      <small v-if="atualizado" class="cgu__edicao">Atualizado em {{ atualizado }}</small>
    </div>
  </section>
</template>

<style scoped>
.cgu {
  margin: clamp(34px, 4vw, 62px) var(--nu-coluna);
  border-block: 1px solid var(--nu-hn-fio-2);
  padding-block: clamp(28px, 3.5vw, 52px);
  display: grid; grid-template-columns: 24% minmax(0, 1fr); gap: 6%;
}
.cgu__indice { display: flex; flex-direction: column; align-items: start; gap: 2px; }
.cgu__indice button {
  font: 500 16px var(--nu-font); background: none; border: 0; color: var(--nu-hn-cinza-2);
  padding: 10px 14px; cursor: pointer; text-align: left; border-radius: 8px; min-height: 44px;
}
.cgu__indice button:hover { color: var(--nu-blue-text); }
.cgu__indice button[aria-pressed="true"] { color: var(--nu-blue-text); background: var(--nu-blue-bg); font-weight: 600; }
.cgu :is(button,select):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.cgu__seletor { display: none; }
.cgu__edicao { display: block; color: var(--nu-hn-cinza-2); font-size: 13px; margin-top: 22px; }
.cgu, .cgu__capitulo, .cgu__leitura :deep([id]) { scroll-margin-top: 88px; }
.cgu__leitura { min-width: 0; overflow-wrap: anywhere; }
.cgu__capitulo :deep(:is(.csp, .cbd)) { background: none; padding: 0; margin: 0; }
.cgu__capitulo :deep(:is(.csp, .cbd) + :is(.csp, .cbd)) { margin-top: 36px; }
.cgu__capitulo :deep(.csp__cols) { display: block; }
.cgu__capitulo :deep(:is(.csp__title, .cbd__title, .cgu__titulo)) {
  font: 300 clamp(26px, 2.6vw, 38px)/1.1 var(--nu-hn-serifa); margin: 0 0 16px; text-align: left; letter-spacing: -.035em;
}
.cgu__capitulo :deep(:is(.cbd__dek, .csp__dek)) { font-size: 16px; margin: 12px 0; text-align: left; max-width: 68ch; }
.cgu__capitulo :deep(:is(.csp__right, .csp__left)) { min-width: 0; }
.cgu__capitulo :deep(:is([class$="__prose"],[class$="__prosa"],.cgu__resumo)) { max-width: 68ch; margin-inline: 0; font-size: clamp(16px, 1.35vw, 18px); line-height: 1.55; color: var(--nu-hn-cinza-2); }
.cgu__capitulo :deep(.ctc) { padding: 0; background: none; }
.cgu__capitulo :deep(.ctc__table th) { white-space: normal; letter-spacing: 0; text-transform: none; font-size: 14px; }
.cgu__capitulo :deep(.ctc__table td) { padding-block: 12px; font-size: 15px; }
/* Tabelas curtas de simulações. Em telas muito estreitas, o scroll fica só na tabela. */
.cgu__capitulo :deep(.ctc--compacta .ctc__table) { min-width: 0; }
.cgu__capitulo :deep(.ctc--compacta .ctc__table td) { white-space: nowrap; }
.cgu__capitulo :deep(.ctc--compacta .ctc__table th) { overflow-wrap: normal; vertical-align: bottom; }
@media (max-width: 600px) {
  .cgu__capitulo :deep(.ctc--compacta .ctc__table :is(th, td)) { font-size: clamp(13px, 3.55vw, 15px); }
  .cgu__capitulo :deep(.ctc--compacta .ctc__table :is(th, td):not(:last-child)) { padding-right: 8px; }
}
@media (max-width: 800px) {
  .cgu { grid-template-columns: minmax(0,1fr); gap: 20px; }
  .cgu__indice { display: none; }
  .cgu__seletor { display: grid; gap: 8px; font-size: 14px; color: var(--nu-hn-cinza-2); }
  .cgu__seletor select {
    width: 100%; min-width: 0; min-height: 46px; font: 550 16px var(--nu-font);
    border-radius: 9px; padding-inline: 12px; background: var(--nu-white); color: var(--nu-ink); border: 1px solid var(--nu-hn-fio-2);
  }
}
</style>
