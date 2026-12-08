<script setup lang="ts">
// A régua do topo azul da preço teto (site novo, 07/12/2026, ZPrecoTeto): o
// preço de hoje e o teto na mesma escala, com as etiquetas brancas "Hoje" e
// "Teto", a haste e o trecho entre os dois (verde abaixo do teto, rosa acima).
// Mora no slot padrão do NuAzul. A escala e o lado de cada etiqueta vêm de
// utils/preco-teto-azul.ts (reguaDoTeto); nenhuma conta de preço teto aqui.
// Tudo sai no HTML do servidor; a entrada é a do quadro (t4pop, o risco que
// cresce da esquerda) e para com prefers-reduced-motion.
const props = defineProps<{ preco: number; teto: number }>()
const brl = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
const regua = computed(() => reguaDoTeto(props.preco, props.teto))
</script>

<template>
  <div
    v-if="regua" class="crt"
    :class="{ 'crt--acima': !regua.abaixo, 'crt--pc-separadas': regua.ancoras.pc.separadas, 'crt--cel-separadas': regua.ancoras.cel.separadas }"
    role="img" :aria-label="`Régua: hoje ${brl(preco)}, teto ${brl(teto)}.`"
  >
    <span class="crt__etq crt__etq--hoje" :class="[`crt__etq--pc-${regua.ancoras.pc.hoje}`, `crt__etq--cel-${regua.ancoras.cel.hoje}`]" :style="{ left: `${regua.hoje}%` }"><span class="crt__etq-in nu-t4-pop" style="animation-delay: 1.3s">Hoje <b>{{ brl(preco) }}</b></span></span>
    <span class="crt__etq" :class="[`crt__etq--pc-${regua.ancoras.pc.teto}`, `crt__etq--cel-${regua.ancoras.cel.teto}`]" :style="{ left: `${regua.teto}%` }"><span class="crt__etq-in nu-t4-pop" style="animation-delay: 1.9s">Teto <b class="crt__etq-azul">{{ brl(teto) }}</b></span></span>
    <span class="crt__haste crt__haste--hoje nu-t4-pop" :style="{ left: `${regua.hoje}%`, animationDelay: '1.3s' }" aria-hidden="true" />
    <span class="crt__haste nu-t4-pop" :style="{ left: `${regua.teto}%`, animationDelay: '1.9s' }" aria-hidden="true" />
    <div class="crt__trilho" aria-hidden="true">
      <span class="crt__fundo crt-risca" />
      <span class="crt__trecho crt-risca-seg" :style="{ left: `${Math.min(regua.hoje, regua.teto)}%`, width: `${Math.abs(regua.teto - regua.hoje)}%` }" />
      <span class="crt__ponto nu-t4-pop" :style="{ left: `${regua.hoje}%`, animationDelay: '1.3s' }" />
      <span class="crt__marco nu-t4-pop" :style="{ left: `${regua.teto}%`, animationDelay: '1.9s' }" />
    </div>
  </div>
</template>

<style scoped>
/* a régua: as etiquetas brancas, a haste, o trilho e o trecho entre hoje e o teto */
.crt { position: relative; height: 58px; margin-top: 44px; }
.crt__etq { position: absolute; top: 0; transform: translateX(-50%); }
/* de que lado a etiqueta abre (utils/preco-teto-azul.ts, ancorasDaRegua): perto uma da outra ou da borda */
.crt__etq--pc-e { transform: translateX(calc(-100% + 14px)); }
.crt__etq--pc-d { transform: translateX(-14px); }
.crt__etq-in {
  display: flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px; border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-azul-sombra-etiqueta);
  font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; font-variant-numeric: tabular-nums;
}
.crt__etq-in b { font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.crt__etq-in .crt__etq-azul { font-weight: var(--nu-w-medio); color: var(--nu-blue); }
.crt__haste { position: absolute; top: 30px; width: 1.5px; height: 12px; margin-left: -.75px; background: rgba(255, 255, 255, .75); }
.crt__trilho { position: absolute; left: 0; right: 0; top: 42px; height: 14px; }
.crt__fundo { position: absolute; left: 0; right: 0; top: 4px; height: 6px; border-radius: var(--nu-r-pill); background: rgba(255, 255, 255, .2); }
.crt__trecho {
  position: absolute; top: 3px; height: 8px; border-radius: var(--nu-r-pill);
  background: linear-gradient(90deg, rgba(143, 240, 181, .75), var(--nu-azul-alta)); box-shadow: 0 0 18px rgba(143, 240, 181, .45);
  transition: left var(--nu-dur-lenta) var(--nu-ease-troca), width var(--nu-dur-lenta) var(--nu-ease-troca);
}
.crt--acima .crt__trecho { background: linear-gradient(90deg, var(--nu-azul-queda), rgba(255, 179, 184, .75)); box-shadow: 0 0 18px rgba(255, 179, 184, .45); }
.crt__ponto {
  position: absolute; top: -1px; width: 16px; height: 16px; margin-left: -8px; box-sizing: border-box; border-radius: 50%;
  background: var(--nu-white); border: 3px solid var(--nu-blue-deep); box-shadow: 0 0 0 3px rgba(255, 255, 255, .3);
}
.crt__marco { position: absolute; top: -4px; width: 4px; height: 22px; margin-left: -2px; border-radius: 2px; background: var(--nu-white); box-shadow: 0 0 12px rgba(255, 255, 255, .6); }
.crt__etq, .crt__haste, .crt__ponto, .crt__marco { transition: left var(--nu-dur-lenta) var(--nu-ease-troca); }
.crt-risca { transform-origin: 0 50%; animation: crt-risca 1.3s cubic-bezier(.2, .8, .2, 1) .7s both; }
.crt-risca-seg { transform-origin: 0 50%; animation: crt-risca 1s cubic-bezier(.2, .8, .2, 1) 1.5s both; }
@keyframes crt-risca { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) { .crt-risca, .crt-risca-seg { animation: none; } }

/* perto uma da outra: a etiqueta de hoje desce para baixo do trilho */
.crt--pc-separadas { margin-bottom: 40px; }
.crt--pc-separadas .crt__etq--hoje { top: 70px; }
.crt--pc-separadas .crt__haste--hoje { top: 58px; }
@media (max-width: 1023px) {
  .crt { margin-top: 24px; }
  .crt--pc-separadas { margin-bottom: 0; }
  .crt--pc-separadas .crt__etq--hoje { top: 0; }
  .crt--pc-separadas .crt__haste--hoje { top: 30px; }
  .crt--cel-separadas { margin-bottom: 40px; }
  .crt--cel-separadas .crt__etq--hoje { top: 70px; }
  .crt--cel-separadas .crt__haste--hoje { top: 58px; }
  .crt__etq--cel-c { transform: translateX(-50%); }
  .crt__etq--cel-e { transform: translateX(calc(-100% + 14px)); }
  .crt__etq--cel-d { transform: translateX(-14px); }
}
</style>
