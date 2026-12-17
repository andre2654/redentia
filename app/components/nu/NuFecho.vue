<script setup lang="ts">
// Última seção de main. O fundo termina na mesma cor do NuFooterAportou.
defineProps<{ titulo: string }>()
const id = useId()
</script>

<template>
  <section class="nfe" :aria-labelledby="id">
    <svg class="nfe__ondas" aria-hidden="true" viewBox="0 0 1440 320" preserveAspectRatio="none">
      <path v-for="i in 15" :key="i" :d="`M-20 ${50 + i * 13} C380 ${395 - i * 16} 920 ${454 - i * 9} 1460 ${26 + i * 16}`" />
    </svg>
    <h2 :id="id" class="nfe__titulo">{{ titulo }}</h2>
    <div class="nfe__acao"><slot /></div>
  </section>
</template>

<style scoped>
.nfe { position: relative; isolation: isolate; display: grid; justify-items: center; gap: 26px; padding: clamp(60px,6.6vw,96px) 22px; background: radial-gradient(ellipse 73% 120% at 50% -28%, var(--nu-hn-azul), transparent 90%), var(--nu-navy); color: var(--nu-hn-branco); text-align: center; }
.nfe__ondas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; fill: none; stroke: var(--nu-hn-claro-16); stroke-width: 1; mask-image: linear-gradient(to right, black, transparent 38%, transparent 62%, black); }
.nfe .nfe__titulo {
  margin: 0; text-wrap: balance; overflow-wrap: anywhere; color: inherit;
  font: 300 clamp(40px, 5vw, 72px)/1.04 var(--nu-hn-serifa); letter-spacing: -.02em;
}
.nfe__acao { display: flex; }
.nfe__acao :deep(:is(a, button)) {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 20px;
  border: 0; border-radius: 6px; background: var(--nu-hn-branco); color: var(--nu-hn-tinta);
  box-shadow: inset 0 0 0 1px var(--nu-hn-fio); font: 500 15px var(--nu-font); text-decoration: none;
  cursor: pointer; transition: transform .25s var(--nu-ease-saida), box-shadow .25s;
}
.nfe__acao :deep(svg) { flex: none; transition: transform .25s var(--nu-ease-saida); }
.nfe__acao :deep(:focus-visible) { outline: 2px solid var(--nu-hn-sol); outline-offset: 3px; }
@media (hover: hover) and (pointer: fine) {
  .nfe__acao :deep(:is(a, button):hover) { transform: translateY(-1px); box-shadow: var(--nu-hn-sombra-botao); }
  .nfe__acao :deep(:hover svg) { transform: translateX(3px); }
}
.nfe__acao :deep(:is(a, button):active) { transform: scale(.985); }
@media (prefers-reduced-motion: reduce) {
  .nfe__acao :deep(:is(a, button, svg)) { transition: none; }
}
</style>
