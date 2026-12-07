<script setup lang="ts">
/**
 * "Outros rankings" (R1Rankings, 07/12/2026): nove cartões brancos em três
 * colunas (uma no celular, numa lista só), cada um um link de verdade para
 * uma página de ranking. Quem escolhe os nove é irmaosDoRanking (rankingCalmo.ts).
 */
import type { PaginaDeRanking } from '~/utils/rankingCalmo'

withDefaults(defineProps<{ itens: PaginaDeRanking[]; titulo?: string }>(), { titulo: 'Outros rankings' })
const id = useId()
</script>

<template>
  <nav class="rir" :aria-labelledby="id">
    <h2 :id="id" class="rir__titulo">{{ titulo }}</h2>
    <div class="rir__grade">
      <NuxtLink v-for="it in itens" :key="it.to" :to="it.to" class="rir__cartao">
        <span class="rir__textos">
          <span class="rir__nome">{{ it.rotulo }}</span>
          <span class="rir__resumo">{{ it.resumo }}</span>
        </span>
        <svg class="rir__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
    </div>
  </nav>
</template>

<style scoped>
.rir__titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rir__grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.rir__cartao {
  display: flex; align-items: center; justify-content: space-between; gap: 14px; min-width: 0; padding: 18px 20px;
  background: var(--nu-white); border-radius: 16px; box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.rir__cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.rir__cartao:active { transform: scale(.99); }
.rir__textos { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.rir__nome { font-size: 15.5px; font-weight: var(--nu-w-forte); color: var(--nu-ink); transition: color var(--nu-dur-rapida) var(--nu-ease-cor); }
.rir__resumo { font-size: 13.5px; line-height: 1.4; color: var(--nu-gray); }
.rir__seta { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-rapida) var(--nu-ease-cor); }
@media (hover: hover) {
  .rir__cartao:hover { transform: translateY(-2px); }
  .rir__cartao:hover .rir__nome { color: var(--nu-blue-text); }
  .rir__cartao:hover .rir__seta { transform: translateX(3px); color: var(--nu-ink); }
}
@media (max-width: 1023px) { .rir__grade { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* celular: uma lista só, num cartão, separada por fios (R1Rankings_cel) */
@media (max-width: 760px) {
  .rir__titulo { font-size: 22px; margin-bottom: 14px; }
  .rir__grade { grid-template-columns: minmax(0, 1fr); gap: 0; background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
  .rir__cartao { border-radius: 0; box-shadow: none; padding: 14px 16px; min-height: 56px; }
  .rir__cartao + .rir__cartao { border-top: 1px solid var(--nu-cream-2); }
}
@media (prefers-reduced-motion: reduce) { .rir__cartao:hover, .rir__cartao:active, .rir__cartao:hover .rir__seta { transform: none; } }
</style>
