<script setup lang="ts">
defineProps<{
  itens: {
    rotulo: string
    /** o valor já formatado ("R$ 37,65", "Indisponível") */
    valor: string
    /** a largura da barra em CSS ("84.3%"); sem ela, a linha fica sem barra */
    largura?: string | null
    /** preco: a barra de referência, em branco; sem tom, azul */
    tom?: 'preco'
  }[]
}>()
</script>

<template>
  <div class="cbr">
    <template v-for="i in itens" :key="i.rotulo">
      <div class="cbr__linha">
        <span class="cbr__rotulo">{{ i.rotulo }}</span>
        <span class="cbr__valor">{{ i.valor }}</span>
      </div>
      <div v-if="i.largura" class="cbr__trilho"><span class="cbr__barra" :class="{ 'cbr__barra--preco': i.tom === 'preco' }" :style="{ '--cbr-l': i.largura }" /></div>
    </template>
  </div>
</template>

<style scoped>
.cbr__linha { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 3px 12px; margin-top: 16px; }
.cbr__linha:first-child { margin-top: 0; }

.cbr__rotulo { color: #d5def4; font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); }
.cbr__valor { color: #fff; font-size: 16px; font-weight: 550; font-variant-numeric: tabular-nums; }
/* o trilho recorta o preenchimento nas pontas redondas (isolation: o recorte vale também para a camada do transform) */
.cbr__trilho { position: relative; isolation: isolate; height: 5px; margin-top: 8px; border-radius: var(--nu-r-pill); background: #dce8ff21; overflow: hidden; }
.cbr__barra {
  position: absolute; inset: 0; border-radius: var(--nu-r-pill); background: #a5c1ff;
  transform: translateX(calc(var(--cbr-l, 0%) - 100%));
  transition: transform var(--nu-dur-media) var(--nu-ease-troca);
  animation: cbr-cresce var(--nu-dur-entrada) var(--nu-ease-saida) backwards;
}
.cbr__barra--preco { background: #fff; }
@keyframes cbr-cresce { from { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) { .cbr__barra { animation: none; transition: none; } }
</style>
