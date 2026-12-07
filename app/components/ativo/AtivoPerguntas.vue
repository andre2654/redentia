<script setup lang="ts">
// As perguntas frequentes do ativo no /asset, no idioma do FAQ da /teses
// (03/11/2026, o pedido do dono): à esquerda o título grande, uma frase cinza
// e o botão-pílula que abre o painel do chat com o ativo anexado; à direita a
// pilha de cartões brancos, com o "+" que gira ao abrir. A faixa creme é do
// AtivoNoite (a seção #perguntas fecha a alternância sempre em creme).
// SEO, sem mudança:
//  - em <details>: todas as respostas estão no HTML do servidor (a regra do
//    NuFaqAccordion: nunca v-if);
//  - o título grande da esquerda É o H2 de hoje, com o mesmo texto ("Perguntas
//    frequentes sobre PETR4"); no FAQ do resumo, o H2 `faqTitulo` e um H3 por
//    pergunta, como antes;
//  - o JSON-LD FAQPage sai IGUAL: com FAQ no editorial, um FAQPage com ela (o
//    que o NuFaqAccordion emitia); sem, um FAQPage com a do resumo factual (o
//    que o AcaoResumo emitia).
// Com os dois blocos, cada um é uma linha de duas colunas; a frase e o botão
// ficam só na primeira (a segunda é a continuação).
// Robustez (11/11/2026): o "+" é o NuMais da base (gira sozinho com o
// <details> e fica cobalto sob o ponteiro, como no NuAcordeao); onde o
// navegador anima o <details> (::details-content), a resposta abre e fecha com
// a altura em 520ms na curva de troca, e fora dele entra com fade nos tokens;
// a coluna da esquerda e as perguntas entram em cascata (v-revelar).
// Moldura nova (A1Ativo, 07/12/2026): o desenho do quadro. O título em cima
// (eyebrow "Perguntas" e o H2 de 30px), a lista de <details> entre fios logo
// abaixo, a seta num círculo creme que vira ao abrir; a frase e o "Perguntar à
// IA" descem para o pé da lista. Os títulos, as respostas no HTML e o FAQPage
// são os mesmos; a coluna da direita (setor e "veja também") é do AtivoNoite.
import type { AcaoEditorialVM } from '~/types/acao'
import type { AcaoResumoVM } from '~/utils/assetResumo'

const props = defineProps<{ ticker: string; editorial: AcaoEditorialVM | null; resumo: AcaoResumoVM | null }>()
const emit = defineEmits<{ perguntar: [] }>()
const sobre = useSobreDoContexto()
const doEditorial = computed(() => props.editorial?.faq ?? [])
const doResumo = computed(() => props.resumo?.faq ?? [])
if (props.editorial?.faq.length) useFaqSchema(props.editorial.faq)
else if (props.resumo?.faq.length) useFaqSchema(props.resumo.faq)
</script>

<template>
  <div class="apg">
    <div v-if="doEditorial.length" v-contexto-chat="{ id: `faq:${ticker}`, tipo: 'secao', rotulo: `Perguntas sobre ${ticker}` }" class="apg__linha">
      <div class="apg__esq">
        <p class="apg__eyebrow">Perguntas</p>
        <h2 class="apg__h2">Perguntas frequentes sobre {{ ticker }}</h2>
      </div>
      <div class="apg__dir">
        <details v-for="(f, i) in doEditorial" :key="f.q" class="apg__item" :open="i === 0 || undefined">
          <summary class="apg__q"><span class="apg__q-t">{{ f.q }}</span><span class="apg__mais" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></span></summary>
          <p class="apg__a">{{ f.a }}</p>
        </details>
      </div>
      <div class="apg__pe">
        <p class="apg__frase">Respostas sobre {{ ticker }}, com os números do último pregão.</p>
        <button type="button" class="apg__cta" @click="emit('perguntar')">Perguntar à IA</button>
      </div>
    </div>
    <div v-if="doResumo.length" class="apg__linha">
      <div class="apg__esq">
        <p v-if="!doEditorial.length" class="apg__eyebrow">Perguntas</p>
        <h2 class="apg__h2">{{ resumo!.faqTitulo }}</h2>
      </div>
      <div class="apg__dir">
        <details
          v-for="(f, i) in doResumo" :key="f.q"
          v-contexto-chat="{ id: `pergunta:${sobre}:${f.q}`, tipo: 'secao', rotulo: rotuloCurto(f.q), texto: `${f.q}\n${f.a}` }"
          class="apg__item" :open="(!doEditorial.length && i === 0) || undefined"
        >
          <summary class="apg__q"><h3 class="apg__h3">{{ f.q }}</h3><span class="apg__mais" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></span></summary>
          <p class="apg__a">{{ f.a }}</p>
        </details>
      </div>
      <div v-if="!doEditorial.length" class="apg__pe">
        <p class="apg__frase">Respostas sobre {{ ticker }}, com os números do último pregão.</p>
        <button type="button" class="apg__cta" @click="emit('perguntar')">Perguntar à IA</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* A1Ativo: o eyebrow cinza, o H2 de 30px em peso de texto, e cada pergunta
   num <details> entre fios (58px, 16,5px em 600), a seta num círculo creme de
   30px que vira ao abrir. As respostas ficam no HTML do servidor. */
.apg { interpolate-size: allow-keywords; }
.apg__linha + .apg__linha { margin-top: 48px; }
.apg__eyebrow { margin: 0 0 10px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.apg__h2 { margin: 0 0 22px; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }
.apg__linha + .apg__linha .apg__h2 { font-size: 22px; }
.apg__dir { border-bottom: 1px solid var(--nu-lateral-fio); }
.apg__item { border-top: 1px solid var(--nu-lateral-fio); }
.apg__q {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 58px; padding: 10px 0;
  cursor: pointer; list-style: none; color: var(--nu-ink); font-size: 16.5px; font-weight: var(--nu-w-medio); line-height: 1.35;
  -webkit-tap-highlight-color: transparent;
}
.apg__q::-webkit-details-marker { display: none; }
.apg__q-t, .apg__h3 { margin: 0; font: inherit; color: inherit; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.apg__q:hover .apg__q-t, .apg__q:hover .apg__h3 { color: var(--nu-blue-text); }
.apg__mais { width: 30px; height: 30px; flex: none; border-radius: var(--nu-r-pill); background: var(--nu-lateral-kbd); color: var(--nu-gray); display: flex; align-items: center; justify-content: center; transition: transform var(--nu-dur-media) var(--nu-ease-saida), background-color var(--nu-dur-media) var(--nu-ease-cor); }
.apg__item[open] > .apg__q .apg__mais { transform: rotate(180deg); }
.apg__q:hover .apg__mais { background: var(--nu-cream-2); color: var(--nu-ink); }
/* o anel de foco abraça a pergunta e a seta (a linha não tem respiro dos lados) */
.apg__q:focus-visible { outline: none; }
.apg__q:focus-visible::after { content: ''; position: absolute; inset: 6px -8px; border-radius: var(--nu-r-chip); pointer-events: none; outline: 3px solid var(--nu-blue); }
.apg__a { margin: -2px 0 0; padding: 0 0 22px; max-width: 640px; color: var(--nu-gray); font-size: 15.5px; font-weight: var(--nu-w-texto); line-height: 1.62; }
@supports selector(::details-content) {
  .apg__item::details-content {
    block-size: 0; overflow-y: clip; opacity: 0;
    transition: block-size var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-lenta) var(--nu-ease-troca), content-visibility var(--nu-dur-lenta) allow-discrete;
  }
  .apg__item[open]::details-content { block-size: auto; opacity: 1; }
}
@supports not selector(::details-content) {
  .apg__item[open] .apg__a { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
}
.apg__pe { display: flex; align-items: center; justify-content: space-between; gap: 12px 20px; flex-wrap: wrap; margin-top: 18px; }
.apg__frase { margin: 0; color: var(--nu-gray); font-size: 14px; line-height: 1.45; }
.apg__cta {
  display: inline-flex; align-items: center; height: 40px; padding: 0 18px; border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-ink); font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.apg__cta:hover { background: var(--nu-lateral); }
.apg__cta:active { transform: scale(.97); }
.apg__cta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
@media (max-width: 1023px) {
  .apg__h2 { font-size: 26px; }
  .apg__q { font-size: 15.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .apg__q-t, .apg__h3, .apg__mais, .apg__cta { transition: none; }
  .apg__item[open] .apg__a { animation: none; }
  .apg__item::details-content { transition: none; }
}
</style>
