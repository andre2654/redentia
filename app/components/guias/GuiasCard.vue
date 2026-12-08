<script setup lang="ts">
// O cartão de guia (segunda passada, 08/12/2026): UM desenho para o hub
// (/guias) e para o "Continue lendo." do guia. Eram dois (o .ggr__cartao do hub
// com selos de raio 8 e o sumário num painel creme; o .gdc do "Continue lendo"
// com o tema numa pílula local). Agora: o cartão-link da base
// (.nu-cartao-b--link: sobe 2px, sombra de hover, anel de foco, seta que anda),
// a linha de meta em texto (tema · tempo), o título, a frase em até duas linhas,
// o começo do sumário como lista quieta (sem painel, sem fio) e o pé com a seta.
// `compacto` (o "Continue lendo"): só meta, título e pé.
// `to` ausente = guia sem página escrita: "Em breve", sem link.
const props = withDefaults(defineProps<{
  title: string
  /** o tema do guia ("Renda fixa", "Ações e ETFs") */
  tema: string
  minutes: number
  to?: string | null
  /** a frase do guia (hub) */
  frase?: string
  /** os títulos das primeiras seções (hub, só no computador) */
  sumario?: string[]
  /** o pé à esquerda ("7 seções · jul 2026"); sem ele, o tempo de leitura */
  pe?: string
  novo?: boolean
  compacto?: boolean
}>(), { to: null, frase: undefined, sumario: () => [], pe: undefined, novo: false, compacto: false })

const tagName = computed(() => (props.to ? resolveComponent('NuxtLink') : 'div'))
</script>

<template>
  <component
    :is="tagName" :to="to ?? undefined"
    class="gdc nu-cartao-b" :class="{ 'nu-cartao-b--link': !!to, 'gdc--compacto': compacto, 'gdc--breve': !to }"
  >
    <span class="gdc__meta">
      <span class="gdc__meta-t">{{ tema }} · {{ minutes }} min<span class="gdc__meta-l"> de leitura</span></span>
      <NuSelo v-if="novo" tom="azul" tamanho="p">Mais novo</NuSelo>
    </span>
    <span class="gdc__titulo">{{ title }}</span>
    <span v-if="frase && !compacto" class="gdc__frase">{{ frase }}</span>
    <span v-if="sumario.length && !compacto" class="gdc__sumario">
      <span v-for="(s, i) in sumario" :key="s" class="gdc__sumario-i"><span class="gdc__sumario-n">{{ i + 1 }}</span><span class="gdc__sumario-s">{{ s }}</span></span>
    </span>
    <span class="gdc__pe">
      <span>{{ pe ?? `${minutes} min de leitura` }}</span>
      <svg v-if="to" class="nu-cartao-b__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      <NuSelo v-else tamanho="p">Em breve</NuSelo>
    </span>
  </component>
</template>

<style scoped>
.gdc { display: flex; flex-direction: column; height: 100%; padding: 24px 24px 20px; -webkit-tap-highlight-color: transparent; }
.gdc__meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 22px; }
.gdc__meta-t { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gdc__titulo { margin-top: 12px; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.gdc--compacto .gdc__titulo { font-size: var(--nu-fs-cartao); }
.nu-cartao-b--link:hover .gdc__titulo { color: var(--nu-blue-text); }
.gdc__frase {
  margin-top: 8px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
/* o começo do sumário: lista quieta, o número em azul, sem painel e sem fio */
.gdc__sumario { display: flex; flex-direction: column; gap: 6px; margin-top: 16px; }
.gdc__sumario-i { display: flex; gap: 10px; color: var(--nu-gray-3); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.gdc__sumario-n { flex: none; width: 10px; color: var(--nu-blue-text); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.gdc__sumario-s { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.gdc__pe {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 20px;
  color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums;
}
@media (max-width: 560px) {
  .gdc { padding: 20px 20px 18px; }
  .gdc__sumario, .gdc__meta-l { display: none; }
  .gdc__titulo { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { .gdc__titulo { transition: none; } }
</style>
