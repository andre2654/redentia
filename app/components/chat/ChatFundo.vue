<script setup lang="ts">
// O fundo da conversa (07/12/2026, aprovado pelo dono: "agora ficou
// fantastico"): a trama densa de rabiscos em contorno, como o papel de parede
// do WhatsApp, com o repertório da marca (bandeira, moeda, cifrão, gráfico,
// carteira, calendário, cofrinho). O bloco de 480px emenda nas bordas e mora
// em public/img/rabiscos-da-conversa.svg (o mesmo dos quadros X1Chat*), cacheado
// como qualquer imagem estática.
//
// A microinteração do quadro: de vez em quando uma bandeira fica cobalto, dá
// um aceno de menos de um segundo e volta. Cada uma acena seis vezes e para
// (animação sem fim custa CPU); com "reduzir movimento", nenhuma acena.
// Fica atrás de tudo (z-index -1 dentro de quem a usa, que faz o isolate).
const BANDEIRAS = [
  { x: '3%', y: '22%', lado: 42.7, giro: -2, ciclo: 17, atraso: 2 },
  { x: '86%', y: '33%', lado: 34.4, giro: 6, ciclo: 29, atraso: 11 },
  { x: '14%', y: '48%', lado: 38.8, giro: 12, ciclo: 41, atraso: 24 },
  { x: '72%', y: '70%', lado: 39.8, giro: -8, ciclo: 37, atraso: 20 },
  { x: '10%', y: '78%', lado: 37.7, giro: 4, ciclo: 23, atraso: 6 },
]
</script>

<template>
  <div class="cfu" aria-hidden="true">
    <svg
      v-for="(b, k) in BANDEIRAS" :key="k" class="cfu__bandeira" :width.attr="b.lado" :height.attr="b.lado" :viewBox.attr="`0 0 ${b.lado} ${b.lado}`"
      :style="{ left: b.x, top: b.y, '--cfu-ciclo': `${b.ciclo}s`, '--cfu-atraso': `${b.atraso}s` }"
    >
      <circle :cx.attr="b.lado / 2" :cy.attr="b.lado / 2" :r.attr="b.lado / 2 - 3" class="cfu__base" />
      <g :transform.attr="`translate(${b.lado / 2} ${b.lado / 2}) rotate(${b.giro}) scale(${(b.lado / 25).toFixed(2)}) translate(-12 -12)`" class="cfu__traco">
        <g class="cfu__aceno">
          <path d="M5 3v19" />
          <path class="cfu__pano" d="M6 17.4L6 6.9L14.6 6.9C17.5 6.9 19.9 6.4 21.3 5C21.8 8.8 19.9 12.4 15.6 12.4L12 12.4C8.6 12.4 6.4 14.3 6 17.4Z" />
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.cfu {
  position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden;
  background-color: var(--nu-page); background-image: url('/img/rabiscos-da-conversa.svg'); background-size: 480px 480px;
}
.cfu__bandeira {
  position: absolute; overflow: visible; opacity: 0;
  animation: cfu-acorda var(--cfu-ciclo) linear var(--cfu-atraso) 6 both;
}
.cfu__base { fill: var(--nu-page); }
.cfu__traco { fill: none; stroke: var(--nu-blue); stroke-width: .91; stroke-linecap: round; stroke-linejoin: round; }
.cfu__pano { fill: color-mix(in srgb, var(--nu-blue) 16%, transparent); }
.cfu__aceno {
  transform-origin: 4px 20px;
  animation: cfu-aceno var(--cfu-ciclo) linear var(--cfu-atraso) 6 both;
}
/* acende, acena por menos de um segundo e apaga; o resto do ciclo fica quieta */
@keyframes cfu-acorda { 0% { opacity: 0; } 0.7% { opacity: 1; } 4.4% { opacity: 1; } 5.6% { opacity: 0; } 100% { opacity: 0; } }
@keyframes cfu-aceno {
  0% { transform: none; }
  0.8% { transform: translateY(-2.5px) rotate(-13deg); }
  1.8% { transform: translateY(0) rotate(10deg); }
  2.7% { transform: translateY(-1.5px) rotate(-8deg); }
  3.6% { transform: rotate(5deg); }
  4.6%, 100% { transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .cfu__bandeira { display: none; }
}
</style>
