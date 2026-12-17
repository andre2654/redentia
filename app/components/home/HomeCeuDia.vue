<script setup lang="ts">
// Um horizonte decorativo. Os reflexos seguem a perspectiva da água, sem série financeira.
const reflexos = Array.from({ length: 72 }, (_, i) => {
  const d = i / 72
  const x = Math.sin(i * 35) * (20 + 68 * d)
  const y = Math.round(3 + 217 * d ** 1.6)
  const largura = (4 + (1 + Math.cos(i * 4)) * 18) * (1 + d)
  return 'M' + Math.round(300 + x - largura / 2) + ' ' + y + 'h' + Math.round(largura)
}).join('')
</script>

<template>
  <div class="ceu-dia" aria-hidden="true">
    <div class="ceu-dia__sol" />
    <svg class="ceu-dia__agua" viewBox="0 0 600 220" preserveAspectRatio="none">
      <path :d="reflexos" stroke="currentColor" stroke-linecap="round" stroke-width="1.4" />
      <path v-for="i in 12" :key="i" :d="'M-650 ' + (i * 21) + ' Q220 ' + i ** 1.5 + ' 880 ' + i * 26" stroke="currentColor" opacity=".22" fill="none" />
    </svg>
    <svg class="ceu-dia__barco" viewBox="0 0 100 122" fill="currentColor">
      <path d="M8 104Q44 108 93 100L81 110H19Z M50 12V98L14 101Q34 74 50 12Z M54 35L89 96L54 98Q65 74 54 35Z" />
      <path d="M51 10C42 5 32 16 23 9Q25 22 51 17Z" fill="var(--nu-hn-sol)" />
      <path d="M4 115H95M29 119H68" stroke="currentColor" opacity=".5" />
    </svg>
  </div>
</template>

<style scoped>
.ceu-dia {
  position: absolute; inset: 0; overflow: hidden; pointer-events: none;
  background: var(--nu-hn-ceu-manha); background-size: 150% 100%; background-position: 0 0;
  color: var(--nu-hn-sol);
}
.ceu-dia::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(98deg, rgb(6 11 35 / .98) 0%, rgb(9 20 60 / .9) 30%, rgb(12 30 78 / .33) 56%, transparent 73%);
}
.ceu-dia__sol {
  position: absolute; left: 75%; top: 62%; width: clamp(62px, 9vw, 148px); aspect-ratio: 1;
  transform: translate(-50%,-68%); border-radius: 50%; clip-path: inset(0 0 32%);
  background: linear-gradient(var(--nu-white),var(--nu-hn-sol));
}
.ceu-dia__agua { position: absolute; left: 50%; width: 50%; top: 62%; height: 38%; overflow: visible; mask-image: linear-gradient(black,transparent), linear-gradient(to right, transparent, black 28%); mask-composite: intersect; }
.ceu-dia__barco { position: absolute; top: 71%; left: 85%; width: clamp(24px, 3vw, 52px); color: var(--nu-hn-claro-86); transform: translateY(-90%); }
@media (prefers-reduced-motion: no-preference) {
  .ceu-dia__sol { animation: amanhecer 1.3s var(--nu-ease-saida); }
  .ceu-dia__agua { animation: reflexo 2.2s ease-in-out alternate 2; }
  @keyframes amanhecer { from { opacity: .2; translate: 0 20%; clip-path: inset(0 0 52%); } }
  @keyframes reflexo { from { opacity: .45; translate: 1% 0; } }
}
@container inicio (max-width: 680px) {
  .ceu-dia::after { background: linear-gradient(105deg,rgb(5 12 43 / .96),rgb(8 20 64 / .82) 42%, transparent 82%), linear-gradient(transparent 60%,rgb(6 11 35 / .84)); }
  .ceu-dia { background-size: 165% 100%; }
  .ceu-dia__sol { left: 82.5%; width: 50px; }
  .ceu-dia__agua { left: 50%; width: 65%; }
  .ceu-dia__barco { left: 91%; top: 69%; width: 18px; }
}
</style>
