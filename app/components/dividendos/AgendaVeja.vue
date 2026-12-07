<script setup lang="ts">
// "Veja também" (D1Dividendos, 07/12/2026): as páginas irmãs num cartão
// branco, uma por linha, com o título, a frase curta e a seta.
defineProps<{ links: { to: string, titulo: string, texto: string }[] }>()
const id = useId()
</script>

<template>
  <section class="agv" :aria-labelledby="`${id}-t`">
    <h2 :id="`${id}-t`" class="agv__h2">Veja também</h2>
    <nav class="agv__cartao" aria-label="Veja também">
      <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="agv__link">
        <span class="agv__txt">
          <span class="agv__titulo">{{ l.titulo }}</span>
          <span class="agv__frase">{{ l.texto }}</span>
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
    </nav>
  </section>
</template>

<style scoped>
.agv { min-width: 0; }
.agv__h2 { margin: 0; font-size: 26px; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.agv__cartao {
  display: flex; flex-direction: column; margin-top: 18px; padding: 2px 20px; border-radius: 20px; background: var(--nu-white);
  box-shadow: var(--nu-cartao-sombra, 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18));
}
.agv__link {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 0;
  border-bottom: 1px solid var(--nu-band); color: var(--nu-ink); text-decoration: none;
}
.agv__link:last-child { border-bottom: 0; }
.agv__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 8px; }
.agv__txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.agv__titulo { font-size: 15px; font-weight: var(--nu-w-forte); }
.agv__frase { font-size: 13.5px; color: var(--nu-gray-3); }
.agv__link svg { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.agv__link:hover .agv__titulo { color: var(--nu-blue-text); }
.agv__link:hover svg { transform: translateX(2px); color: var(--nu-ink); }
@media (max-width: 1023px) {
  .agv__h2 { font-size: 22px; }
  .agv__cartao { padding: 2px 18px; }
  .agv__link { min-height: 56px; }
}
@media (prefers-reduced-motion: reduce) { .agv__link svg { transition: none; } .agv__link:hover svg { transform: none; } }
</style>
