<script setup lang="ts">
// "Perguntas sobre a agenda" (D1Dividendos, 07/12/2026): cartão branco, uma
// pergunta por linha com a seta, a primeira aberta. Todas as respostas ficam
// no HTML do servidor (a fechada só tem altura 0), e o FAQPage sai daqui,
// com o mesmo texto que a página mostra (useFaqSchema).
import type { FaqAgenda } from '~/utils/agendaDividendos'

const props = withDefaults(defineProps<{ itens: FaqAgenda[], titulo?: string }>(), { titulo: 'Perguntas sobre a agenda' })

const aberta = ref(0)
useFaqSchema(props.itens)
const id = useId()
</script>

<template>
  <section class="agp" :aria-labelledby="`${id}-t`">
    <h2 :id="`${id}-t`" class="agp__h2">{{ titulo }}</h2>
    <div class="agp__cartao">
      <div v-for="(f, i) in itens" :key="f.q" class="agp__item" :class="{ 'agp__item--aberta': aberta === i }">
        <h3 class="agp__q">
          <button
            :id="`${id}-q${i}`" type="button" class="agp__botao" :aria-expanded="aberta === i" :aria-controls="`${id}-a${i}`"
            @click="aberta = aberta === i ? -1 : i"
          >
            <span>{{ f.q }}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>
          </button>
        </h3>
        <div :id="`${id}-a${i}`" class="agp__resp" role="region" :aria-labelledby="`${id}-q${i}`" :inert="aberta !== i || undefined">
          <p class="agp__a">
            <template v-if="f.link && f.a.includes(f.link.texto)">{{ f.a.slice(0, f.a.indexOf(f.link.texto)) }}<NuxtLink :to="f.link.to">{{ f.link.texto }}</NuxtLink>{{ f.a.slice(f.a.indexOf(f.link.texto) + f.link.texto.length) }}</template>
            <template v-else>{{ f.a }}</template>
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.agp { min-width: 0; }
.agp__h2 { margin: 0; font-size: 26px; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.agp__cartao {
  margin-top: 18px; padding: 2px 22px; border-radius: 20px; background: var(--nu-white);
  box-shadow: var(--nu-cartao-sombra, 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18));
}
.agp__item { padding: 14px 0; border-bottom: 1px solid var(--nu-band); }
.agp__item:last-child { border-bottom: 0; }
.agp__item--aberta { padding: 16px 0 18px; }
.agp__q { margin: 0; font: inherit; }
.agp__botao {
  width: 100%; min-height: 28px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0;
  border: 0; background: transparent; border-radius: 6px; text-align: left; cursor: pointer;
  font: inherit; font-size: 15.5px; font-weight: var(--nu-w-forte); color: var(--nu-ink);
}
.agp__botao:hover { color: var(--nu-blue-text); }
.agp__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.agp__botao svg { flex: none; color: var(--nu-gray-3); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.agp__item--aberta .agp__botao svg { transform: rotate(180deg); }
.agp__resp { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--nu-dur-media) var(--nu-ease-saida); }
.agp__item--aberta .agp__resp { grid-template-rows: 1fr; }
.agp__a { overflow: hidden; min-height: 0; margin: 0; max-width: 620px; font-size: 15px; line-height: 1.6; color: var(--nu-gray-3); }
.agp__item--aberta .agp__a { margin-top: 8px; }
.agp__a a { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: .15em; }
.agp__a a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 3px; }

@media (max-width: 1023px) {
  .agp__h2 { font-size: 22px; }
  .agp__cartao { padding: 2px 18px; }
  .agp__item, .agp__item--aberta { padding: 16px 0; }
  .agp__botao { min-height: 32px; font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) { .agp__resp, .agp__botao svg { transition: none; } }
</style>
