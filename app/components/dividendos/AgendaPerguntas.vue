<script setup lang="ts">
// "Perguntas sobre a agenda" (D1Dividendos, 07/12/2026): cartão branco, uma
// pergunta por linha, a primeira aberta. Repasse da identidade (07/12): a
// linha é a do FAQ de base (NuFaqAccordion): 18px 600 em 68px, o "+" no
// círculo creme de 32px, a resposta em 17px cinza, 28 de respiro no cartão. Todas as respostas ficam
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
    <h2 :id="`${id}-t`" class="nu-secao__titulo agp__h2">{{ titulo }}</h2>
    <div class="agp__cartao">
      <div v-for="(f, i) in itens" :key="f.q" class="agp__item" :class="{ 'agp__item--aberta': aberta === i }">
        <h3 class="agp__q">
          <button
            :id="`${id}-q${i}`" type="button" class="agp__botao" :aria-expanded="aberta === i" :aria-controls="`${id}-a${i}`"
            @click="aberta = aberta === i ? -1 : i"
          >
            <span>{{ f.q }}</span>
            <NuMais :tamanho="32" :aberto="aberta === i" class="agp__mais" />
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
.agp__h2 { margin: 0; }
.agp__cartao { margin-top: var(--nu-respiro-titulo); padding: 4px 28px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.agp__item { border-bottom: 1px solid var(--nu-painel-fio); }
.agp__item:last-child { border-bottom: 0; }
.agp__q { margin: 0; font: inherit; }
.agp__botao {
  position: relative; width: 100%; min-height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 0;
  border: 0; background: transparent; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent;
  font: inherit; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; color: var(--nu-ink);
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.agp__botao:hover { color: var(--nu-blue-text); }
.agp__botao:hover .agp__mais { background-color: var(--nu-band); color: var(--nu-ink); }
.agp__botao:focus-visible { outline: none; }
.agp__botao:focus-visible::after { content: ''; position: absolute; inset: 8px -8px; border-radius: var(--nu-r-chip); pointer-events: none; outline: 3px solid var(--nu-blue); }
.agp__mais { flex: none; }
.agp__resp { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-lenta) var(--nu-ease-troca); }
.agp__item--aberta .agp__resp { grid-template-rows: 1fr; opacity: 1; }
.agp__a { overflow: hidden; min-height: 0; margin: 0; max-width: 640px; padding-right: 48px; font-size: 17px; line-height: 1.6; color: var(--nu-gray); }
.agp__item--aberta .agp__a { padding-bottom: 24px; }
.agp__a a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: .15em; }
.agp__a a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 3px; }

@media (max-width: 640px) {
  .agp__cartao { padding: 2px 20px; border-radius: 20px; }
  .agp__botao { min-height: 60px; padding: 16px 0; font-size: 16px; }
  .agp__a { padding-right: 0; font-size: 15.5px; }
}
@media (prefers-reduced-motion: reduce) { .agp__resp { transition: none; } }
</style>
