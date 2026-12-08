<script setup lang="ts">
// Card de guia do hub e do "Continue lendo." (PR4). NÃO é o NuGuideCard: o do
// /mercado é um poster 450px full-gradient com pill "Leia aqui"; este é OUTRA
// anatomia (banner gradient + corpo claro + rodapé read-time/seta) — por isso
// componente próprio no domínio guias. Valores exatos dos designs:
//  - variant hub     (Redentia Guias Nu):        banner 120px, título 20px,
//                    descrição, card creme sobre faixa branca
//  - variant related (Redentia Guia Open Finance): banner 104px, título 19px,
//                    sem descrição, card branco sobre faixa creme
// `to` ausente = guia sem página escrita → estado "Em breve" (sem link/lift).
// ROBUSTEZ (11/11/2026): a seta é a mesma dos cartões do hub (→ no círculo
// carvão, que vira cobalto e anda 2px); sobe 2px no hover, afunda ao apertar,
// anel de foco de 3px; tudo em token.
import type { GuideTag } from '~/types/guias'

const props = withDefaults(defineProps<{
  title: string
  tag: GuideTag
  minutes: number
  description?: string
  to?: string | null
  gradient: 1 | 2 | 3
  variant?: 'hub' | 'related'
}>(), { variant: 'hub', description: undefined, to: null })

const tagName = computed(() => (props.to ? resolveComponent('NuxtLink') : 'div'))
</script>

<template>
  <component
    :is="tagName" :to="to ?? undefined"
    class="gdc" :class="[`gdc--${variant}`, { 'gdc--soon': !to }]"
  >
    <span class="gdc__banner" :class="`gdc__banner--g${gradient}`">
      <span class="gdc__tag">{{ tag }}</span>
    </span>
    <span class="gdc__body">
      <span class="gdc__title">{{ title }}</span>
      <span v-if="description && variant === 'hub'" class="gdc__desc">{{ description }}</span>
      <span class="gdc__foot">
        <span class="gdc__min">{{ minutes }} min de leitura</span>
        <span v-if="to" class="gdc__arrow">
          <!-- tamanho via CSS (.gdc__arrow svg), não :width/:height — binding
               dinâmico de width em <svg> vira DOM prop na hidratação e
               SVGSVGElement.width é getter-only (warn no console) -->
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
        <span v-else class="gdc__soon">Em breve</span>
      </span>
    </span>
  </component>
</template>

<style scoped>
/* repasse (07/12/2026): o cartão branco do canvas (raio 24, a sombra de base),
   sem o bloco de cor no topo: o tema vira a pílula clara (.nu-pilula--claro),
   o título 17px 600 e a seta simples em azul (sem a bolinha). Texto e link iguais. */
.gdc {
  border-radius: var(--nu-r-cartao-g); overflow: hidden; -webkit-tap-highlight-color: transparent;
  display: flex; flex-direction: column; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
@media (hover: hover) { .gdc:not(.gdc--soon):hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); } }
.gdc:not(.gdc--soon):active { transform: scale(.995); transition-duration: var(--nu-dur-rapida); }
.gdc:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }

.gdc__banner { display: flex; align-items: flex-start; padding: 24px 24px 0; }
.gdc__tag {
  display: inline-flex; align-items: center; height: 26px; padding: 0 11px; border-radius: var(--nu-r-pill);
  background: var(--nu-band); color: var(--nu-ink); font-size: 13px; font-weight: var(--nu-w-medio); white-space: nowrap;
}

.gdc__body { display: flex; flex-direction: column; flex: 1; padding: 14px 24px 22px; }
.gdc__title { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance; }
.gdc__desc { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; margin-top: 8px; }
.gdc__foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 18px; }
.gdc__min { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.gdc__arrow { display: flex; align-items: center; color: var(--nu-blue-text); }
.gdc__arrow svg { width: 18px; height: 18px; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.gdc:hover .gdc__arrow svg { transform: translateX(3px); }
/* estado "em breve": a pílula neutra */
.gdc__soon {
  display: inline-flex; align-items: center; height: 26px; padding: 0 11px; border-radius: var(--nu-r-pill);
  background: var(--nu-band); color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio);
}
@media (prefers-reduced-motion: reduce) { .gdc, .gdc__arrow svg { transition: none; } }
</style>
