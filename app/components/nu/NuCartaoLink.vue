<script setup lang="ts">
/**
 * NuCartaoLink: o cartão branco que é link (segunda passada, 08/12/2026). O
 * "Continue a análise", "Outras calculadoras", "Rankings relacionados",
 * "Outros rankings", os cenários: o cartão inteiro é o clique. Substitui as
 * cópias locais (.cpa-ficha, .cpa-cartao, ptz__card, RankIrmaos, rkh__card,
 * sts/tsh/tsd__card-link, fiis__card, jcp__card, sob__link…). Em grade:
 * `<div class="nu-grade-cartoes">` (não deixa órfão).
 *
 *   <NuCartaoLink to="/calculadora/juros-compostos" titulo="Juros compostos" texto="Quanto um aporte mensal vira no tempo." />
 *   <NuCartaoLink :to="`/dividendos/${t}`" titulo="Dividendos de PETR4" texto="Histórico, datas e o DY." acao="Abrir" tag="h3" tamanho="m" />
 *
 * Props
 *   to / href    destino (NuxtLink com `to`; <a> com `href`; `externo` abre em outra aba)
 *   titulo       o título (15/600 no p, 17/600 no m)
 *   texto        o apoio em cinza (aceita também `sub`)
 *   tag          a tag do título: span (padrão: não soma título à página) · h2 · h3 · h4.
 *                Quem já tinha H3 ali passa tag="h3" (SEO: o nível não muda)
 *   tamanho      p (raio 16, respiro 16x18: cenários, atalhos) · m (padrão; raio 16, respiro 20x22)
 *   acao         o rótulo azul com a seta no pé do cartão ("Abrir"); sem ele, o chevron à direita
 *   externo      outra aba, com noopener
 * Slots: `icone` (à esquerda do título: logo, quadradinho .nu-icone), default (depois do texto).
 * Hover: sobe 2px com --nu-cartao-sombra-hover e a seta anda 3px; foco no anel de 3px (.nu-cartao-b--link).
 */
const props = withDefaults(defineProps<{
  to?: string
  href?: string
  titulo: string
  texto?: string
  sub?: string
  tag?: 'span' | 'h2' | 'h3' | 'h4' | 'p'
  tamanho?: 'p' | 'm'
  acao?: string
  externo?: boolean
}>(), { tag: 'span', tamanho: 'm' })

const tagRaiz = computed(() => (props.to ? resolveComponent('NuxtLink') : 'a'))
const attrs = computed(() => props.to
  ? { to: props.to, ...(props.externo ? { target: '_blank', rel: 'noopener' } : {}) }
  : { href: props.href, ...(props.externo ? { target: '_blank', rel: 'noopener' } : {}) })
const apoio = computed(() => props.texto ?? props.sub)
</script>

<template>
  <component :is="tagRaiz" v-bind="attrs" class="ncl nu-cartao-b nu-cartao-b--p nu-cartao-b--link" :class="[`ncl--${tamanho}`, { 'ncl--acao': acao }]">
    <span v-if="$slots.icone" class="ncl__icone"><slot name="icone" /></span>
    <span class="ncl__corpo">
      <component :is="tag" class="ncl__titulo">{{ titulo }}</component>
      <span v-if="apoio" class="ncl__texto">{{ apoio }}</span>
      <slot />
      <span v-if="acao" class="ncl__acao">{{ acao }}<svg class="nu-cartao-b__seta ncl__seta-acao" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
    </span>
    <svg v-if="!acao" class="nu-cartao-b__seta ncl__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="externo ? 'M7 17 17 7M8 7h9v9' : 'm9 6 6 6-6 6'" /></svg>
    <span v-if="externo" class="nu-sr-only">(abre em outra aba)</span>
  </component>
</template>

<style scoped>
.ncl { display: flex; align-items: center; gap: 14px; min-width: 0; padding: 20px 22px; }
.ncl--p { padding: 16px 18px; gap: 12px; }
.ncl--acao { align-items: stretch; }
.ncl__icone { flex: none; display: flex; }
.ncl__corpo { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ncl__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance; }
.ncl--p .ncl__titulo { font-size: 15px; }
.ncl__texto { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.ncl--p .ncl__texto { font-size: 13.5px; }
.ncl__seta { width: 16px; height: 16px; color: var(--nu-gray); }
.ncl__acao { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 12px; color: var(--nu-blue-text); font-size: 14px; font-weight: var(--nu-w-medio); }
.ncl__seta-acao { width: 16px; height: 16px; }
@media (hover: hover) { .ncl:hover .ncl__titulo { color: var(--nu-ink); } }
@media (max-width: 640px) { .ncl { padding: 18px 20px; } .ncl--p { padding: 14px 16px; } }
</style>
