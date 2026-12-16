<script setup lang="ts">
defineProps<{ titulo: string; texto: string; ocupado?: boolean }>()
</script>

<template>
  <main class="passagem">
    <NuxtLink to="/" aria-label="Início da Aportou"><img src="/logo-aportou.svg" width="136" height="38" alt="Aportou"></NuxtLink>
    <section aria-live="polite">
      <span v-if="ocupado" class="espera" aria-hidden="true" />
      <h1>{{ titulo }}</h1>
      <p>{{ texto }}</p>
      <slot />
    </section>
  </main>
</template>

<style scoped>
.passagem {
  min-height: 100svh; padding: clamp(28px, 6vw, 68px) 24px; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  color: var(--nu-ink, #0e0d0b); font-family: var(--nu-font, Figtree, sans-serif);
  background: radial-gradient(ellipse 65% 14% at 50% 100%, #ffd7b0, transparent),
    linear-gradient(180deg, #f7f5f1 0% 68%, #e8edf6 85%, #bacef1);
}
img { object-fit: contain; }
section { margin: auto; max-width: 38rem; padding: 40px 0 12vh; }
h1 { font: 400 clamp(40px, 6vw, 68px)/1.03 Georgia, serif; letter-spacing: -.05em; text-wrap: balance; }
p { max-width: 28rem; margin: 22px auto 28px; line-height: 1.5; font-size: 18px; color: #514f4c; text-wrap: pretty; }
:slotted(button), :slotted(a) { display: inline-block; max-width: 100%; padding: 16px 26px; border: 0; background: #1d4ed8; color: white; text-decoration: none; font: 600 17px/1.3 var(--nu-font); border-radius: 50px; cursor: pointer; }
:slotted(:focus-visible) { outline: 3px solid #162854; outline-offset: 4px; }
.espera { display: inline-block; margin-bottom: 24px; border-radius: 50%; width: 26px; height: 26px; border: 3px solid #cedaf4; border-top-color: #2563eb; animation: giro .9s linear infinite; }
@keyframes giro { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .espera { animation: none; } }
</style>
