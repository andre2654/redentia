<script setup lang="ts">
// Accordion de FAQ single-open (inicia com o 1º aberto; clicar no aberto
// fecha; defaultOpen=-1 = tudo fechado). Ícone '+' rotaciona 45° e a resposta
// entra com nu-fade .3s — comportamento e valores exatos do design. Emite o
// JSON-LD FAQPage (useFaqSchema), pra qualquer tela que use o componente;
// `:schema="false"` desliga, para quem divide um FAQ em vários accordions e
// emite um bloco só, ou para quem não quer um FAQPage a mais (a /assinar).
// variant="compact" (PR4): escala do FAQ do guia (Redentia Guia
// Open Finance.dc.html) — cards 22x24, pergunta 17px, ícone 19, gap 12.
//
// APORTOU (11/11/2026): no site de investidor o FAQ é o do quadro Home: sem
// cartão, perguntas em 600 separadas por fios de 1px (--nu-line), o "+" num
// círculo carvão de 36px que gira 45° ao abrir, e a resposta abre com a altura
// animada (grid-rows 0fr → 1fr) e fade. As respostas continuam TODAS no HTML do
// servidor (a fechada fica com altura 0 e `inert`, não some do DOM).
// ROBUSTEZ (11/11/2026): cada pergunta é um NuAcordeao (a peça da base), com o
// "+" do NuMais; a API, o single-open e o JSON-LD são os de antes.
// `surface="white"` (os cartões brancos de antes) não muda nada no creme da
// Aportou, que não tem cartão; fica a classe para quem já passa a prop. O
// visual antigo das telas de escritório saiu com o B2B (12/11/2026).
// IDENTIDADE NOVA (07/12/2026): o FAQ do canvas (ZPrecoTeto, S1Assinar): um
// cartão branco de raio 24 com o anel e a sombra fria, respiro de 28 dos lados;
// pergunta em 18px/600, linhas de 68px separadas pelo fio creme; o "+" no
// círculo creme de 32px; a resposta em 17px cinza. `compact` segue um passo menor.
// `solto`: só as linhas, sem o cartão (para quem já põe o FAQ dentro de um cartão).
// SEGUNDA PASSADA (08/12/2026): `visiveis` (só as primeiras N à vista; as outras
// ficam no HTML, escondidas, e aparecem com `abertas`), `nivelPergunta` (h3 quando
// a pergunta é título de SEO), e a resposta com um link dentro ({ q, a, link: {
// texto, to } }: o trecho `link.texto` da resposta vira o link). Um "+" só, o do
// NuMais (a variante "seta" pedida para o /asset foi recusada: um desenho por função).
import type { NuFaqItem } from '~/types/market'

const props = withDefaults(
  defineProps<{
    items: NuFaqItem[]
    defaultOpen?: number
    variant?: 'compact'
    /** 'white' = cards brancos (banda creme, design das calculadoras) */
    surface?: 'white'
    /** false = não emite o JSON-LD; quem chama emite um só (useFaqSchema) */
    schema?: boolean
    /** sem o cartão branco: só as linhas (quem chama já desenha o cartão em volta) */
    solto?: boolean
    /** quantas perguntas ficam à vista (as outras ficam no HTML, escondidas) */
    visiveis?: number
    /** com `visiveis`: mostra todas */
    abertas?: boolean
    /** a tag em volta de cada pergunta: div (padrão) · h3 · h4 */
    nivelPergunta?: 'div' | 'h3' | 'h4'
  }>(),
  { defaultOpen: 0, variant: undefined, surface: undefined, schema: true, solto: false, visiveis: undefined, abertas: false, nivelPergunta: 'div' },
)

const open = ref(props.defaultOpen)
function toggle(i: number) {
  open.value = open.value === i ? -1 : i
}

if (props.schema) useFaqSchema(props.items)
</script>

<template>
  <div class="nfa" :class="{ 'nfa--compact': variant === 'compact', 'nfa--white': surface === 'white', 'nfa--solto': solto }">
    <!-- A resposta NUNCA sai do DOM: TODAS precisam existir no HTML SSR
         (paridade SEO com as páginas antigas, que serviam tudo via <details>;
         regra nº1 do PR10). Fechada, fica com altura 0 e inert (NuAcordeao). -->
    <NuAcordeao
      v-for="(f, i) in items" v-show="visiveis == null || abertas || i < visiveis" :key="f.q" class="nfa__item"
      :class="{ 'nfa__item--open': open === i, 'nfa__item--ultimo-visivel': visiveis != null && !abertas && i === visiveis - 1 }"
      :aberto="open === i" fio :como="nivelPergunta" :tamanho-mais="32" @update:aberto="toggle(i)"
    >
      <template #titulo><span class="nfa__q-text">{{ f.q }}</span></template>
      <div class="nfa__a" :class="{ 'nfa__a--open': open === i }">
        <template v-if="f.link && f.a.includes(f.link.texto)">{{ f.a.slice(0, f.a.indexOf(f.link.texto)) }}<NuxtLink :to="f.link.to">{{ f.link.texto }}</NuxtLink>{{ f.a.slice(f.a.indexOf(f.link.texto) + f.link.texto.length) }}</template>
        <template v-else>{{ f.a }}</template>
      </div>
    </NuAcordeao>
  </div>
</template>

<style scoped>
.nfa {
  display: flex; flex-direction: column; padding: 4px 28px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
}
.nfa > .nfa__item:last-child, .nfa > .nfa__item--ultimo-visivel { border-bottom: 0; }
.nfa--solto { padding: 0; background: none; border-radius: 0; box-shadow: none; }
.nfa :deep(.nac__cab) { min-height: 68px; padding: 20px 0; }
.nfa__q-text { display: block; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; }
.nfa__a { max-width: 640px; padding-right: 48px; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6; }
.nfa__a :deep(a) { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 0.15em; }
.nfa__a :deep(a:hover) { color: var(--nu-blue-text); }

/* variante compact (o FAQ do guia): pergunta e resposta um passo menores */
.nfa--compact :deep(.nac__cab) { min-height: 56px; padding: 16px 0; }
.nfa--compact .nfa__q-text { font-size: 16px; }
.nfa--compact .nfa__a { font-size: 15.5px; }
.nfa--compact :deep(.nac__corpo) { padding-bottom: 20px; }
@media (max-width: 640px) {
  .nfa:not(.nfa--solto) { padding: 2px 20px; border-radius: 20px; }
  .nfa :deep(.nac__cab) { min-height: 60px; padding: 16px 0; }
  .nfa__q-text { font-size: 16px; }
  .nfa__a { padding-right: 0; font-size: 15.5px; }
}
</style>
