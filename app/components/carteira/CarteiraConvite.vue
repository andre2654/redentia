<script setup lang="ts">
// Os pontos ilustram instituições compatíveis. Nenhum valor de exemplo.
const bancos = ['nubank', 'itau', 'inter', 'bradesco', 'santander']
</script>

<template>
  <div class="convite">
    <div class="convite__texto"><slot /></div>
    <div class="convite__cena" aria-hidden="true">
      <svg viewBox="0 0 400 256" fill="none">
        <g v-for="(b, i) in bancos" :key="b">
          <path v-for="j in 5" :key="j" :d="'M42 ' + (24 + i * 52) + ' C190 ' + (20 + i * 52 + j * 2) + ' 188 ' + (96 + j * 10) + ' 328 128'" />
          <path class="convite__pulso" pathLength="100" :style="{ animationDelay: i * .24 + 's' }" :d="'M42 ' + (24 + i * 52) + ' C190 ' + (24 + i * 52) + ' 188 128 328 128'" />
        </g>
      </svg>
      <img v-for="(b,i) in bancos" :key="b" :src="'/icons/logo-' + b + '.webp'" :style="{ top: (24 + i * 52) / 2.56 + '%' }" alt="">
      <span><MarcaCorte :largura="44" cor="var(--nu-white)" /></span>
    </div>
  </div>
</template>

<style scoped>
.convite { display: grid; grid-template-columns: 1.2fr 1fr; align-items: center; gap: 24px; background: radial-gradient(ellipse 90% 120% at 96% -22%, #335ee8, #101e52 50%, transparent), #050712; color: var(--nu-white); padding: clamp(28px, 5vw, 64px); border-radius: 14px; overflow: hidden; }
.convite__texto { min-width: 0; }
.convite__texto :deep(h1) { font: 300 clamp(44px, 5.1vw, 74px)/1.02 var(--nu-hn-serifa); color: inherit; letter-spacing: -.035em; margin: 0; text-wrap: balance; }
.convite__texto :deep(p) { max-width: 40ch; margin: 14px 0 0; color: var(--nu-white); font: 400 clamp(16px, 1.5vw, 19px)/1.45 var(--nu-font); }
.convite__cena { position: relative; width: min(100%, 440px); margin: auto; }
.convite__cena > svg { display: block; width: 100%; stroke: var(--nu-hn-claro-16); }
.convite__pulso { stroke: var(--nu-blue-soft); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 8 105; stroke-dashoffset: -65; }
.convite__cena img, .convite__cena span { position: absolute; transform: translate(-50%, -50%); border-radius: 50%; aspect-ratio: 1; }
.convite__cena img { left: 10.5%; width: 10%; background: var(--nu-white); filter: grayscale(1); }
.convite__cena span { left: 82%; top: 50%; display: grid; place-items: center; width: 22%; background: var(--nu-blue); box-shadow: 0 0 0 8px var(--nu-hn-claro-08), 0 0 65px var(--nu-blue); }
.convite__cena span :deep(svg) { width: 55%; height: auto; }
@media (prefers-reduced-motion: no-preference) {
  .convite__pulso { animation: unir 2.1s var(--nu-ease-saida) 2 backwards; }
  @keyframes unir { from { stroke-dashoffset: 10; } to { stroke-dashoffset: -101; } }
}
@media (max-width: 760px) {
  .convite { grid-template-columns: minmax(0, 1fr); gap: 0; padding: 26px 20px; border-radius: 14px; }
  .convite__texto :deep(h1) { font-size: clamp(36px, 10vw, 46px); }
  .convite__cena { width: 100%; height: 50px; margin: 0 auto 16px; order: -1; display: flex; align-items: center; padding-inline: 3px; }
  .convite__cena > svg { display: none; }
  .convite__cena img, .convite__cena span { position: static; transform: none; }
  .convite__cena img { width: clamp(31px, 9vw, 39px); margin-left: -4px; border: 2px solid var(--nu-hn-tinta); }
  .convite__cena::after { content: ''; order: 1; flex: 1; height: 1px; margin: 0 12px; background: var(--nu-blue-soft); }
  .convite__cena span { order: 2; width: 42px; }
}
</style>
