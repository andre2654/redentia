<script setup lang="ts">
defineProps<{ total: number }>()
const todas = ref(false)
const id = useId()
</script>

<template>
  <section class="cdu" :aria-labelledby="id + '-titulo'">
    <h2 :id="id + '-titulo'">Perguntas frequentes</h2>
    <div>
      <div :id="id" :class="{ 'cdu__curta': !todas }"><slot /></div>
      <button v-if="total > 4" type="button" :aria-expanded="todas" :aria-controls="id" @click="todas = !todas">
        {{ todas ? 'Ver menos' : 'Ver todas as perguntas' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.cdu { display: grid; grid-template-columns: 24% minmax(0, 1fr); gap: 6%; scroll-margin-top: 84px; margin: clamp(34px, 4vw, 62px) var(--nu-coluna); }
h2 { margin: 0; font: 300 clamp(26px, 3.2vw, 42px)/1.06 var(--nu-hn-serifa); letter-spacing: -.035em; }
.cdu__curta :deep(.nfa__item:nth-child(n+5)) { display: none; }
.cdu :deep(.nfa__q-text) { font-size: clamp(16px, 1.35vw, 19px); }
button { margin-top: 12px; min-height: 44px; background: none; color: var(--nu-blue-text); border: 0; cursor: pointer; font: 550 15px var(--nu-font); padding: 0; }
button:hover { text-decoration: underline; }
button:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
@media (max-width: 800px) { .cdu { grid-template-columns: minmax(0,1fr); gap: 20px; } }
</style>
