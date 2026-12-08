<script setup lang="ts">
/**
 * NuMigalha: a migalha do site (segunda passada, 08/12/2026). Uma só, sobre o
 * creme (o topo do artigo: guia, verbete, tese, textos legais) e sobre o azul
 * (o #linha-topo do NuAzul: o ativo, os proventos, as calculadoras, a leitura).
 * Eram quatro desenhos ("Blog › Renda fixa", "Glossário / A", "Teses ·
 * Reindustrialização" sublinhado, o rótulo cinza dos legais) e a trilha branca
 * no azul. O texto e a ordem são os do BreadcrumbList da página.
 *
 *   <NuMigalha :itens="[{ rotulo: 'Guias', to: '/guias' }, { rotulo: 'Renda fixa' }]" />
 *   <NuMigalha sobre="azul" :itens="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: 'Dividend yield' }]" />
 *   <NuMigalha :crumbs="trilha" />        (o formato do NuTrilha: { name, path })
 *
 * Props
 *   itens    { rotulo, to? }[]: o último é a página atual (aria-current, sem link)
 *   crumbs   { name, path }[]: o mesmo, no formato do BreadcrumbList
 *   sobre    creme (padrão): 14px 500 cinza, o atual em tinta · azul: --nu-azul-apoio, o atual em branco
 * Separador: chevron de 14px. Sublinha no hover. Quebra a linha no celular, sem sair da coluna.
 * O alvo de toque tem 44px de altura sem mexer na linha.
 */
const props = withDefaults(defineProps<{
  itens?: { rotulo: string; to?: string }[]
  crumbs?: { name: string; path: string }[]
  sobre?: 'creme' | 'azul'
}>(), { sobre: 'creme' })
const lista = computed(() => props.itens ?? (props.crumbs ?? []).map((c) => ({ rotulo: c.name, to: c.path })))
</script>

<template>
  <nav v-if="lista.length" class="nmg" :class="`nmg--${sobre}`" aria-label="Você está em">
    <ol class="nmg__lista">
      <li v-for="(c, i) in lista" :key="`${c.to ?? c.rotulo}-${i}`" class="nmg__item">
        <NuxtLink v-if="i < lista.length - 1 && c.to" :to="c.to" class="nmg__link">{{ c.rotulo }}</NuxtLink>
        <span v-else class="nmg__aqui" :aria-current="i === lista.length - 1 ? 'page' : undefined">{{ c.rotulo }}</span>
        <svg v-if="i < lista.length - 1" class="nmg__sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.nmg { --nmg-tinta: var(--nu-gray); --nmg-atual: var(--nu-ink); --nmg-sep: var(--nu-botao-contorno-hover); --nmg-foco: var(--nu-blue); max-width: 100%; }
.nmg--azul { --nmg-tinta: var(--nu-azul-apoio); --nmg-atual: var(--nu-white); --nmg-sep: var(--nu-blue-pale); --nmg-foco: var(--nu-white); }
.nmg__lista { display: flex; flex-wrap: wrap; align-items: center; margin: 0; padding: 0; list-style: none; }
.nmg__item { display: inline-flex; align-items: center; min-width: 0; max-width: 100%; }
.nmg__link, .nmg__aqui { position: relative; color: var(--nmg-tinta); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.nmg__aqui { color: var(--nmg-atual); font-weight: var(--nu-w-medio); overflow-wrap: anywhere; }
.nmg__link { text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px; transition: color var(--nu-dur-media) var(--nu-ease-cor), text-decoration-color var(--nu-dur-media) var(--nu-ease-cor); }
.nmg__link::before { content: ''; position: absolute; inset: -12px -4px; }
.nmg__link:hover { color: var(--nmg-atual); text-decoration-color: currentColor; }
.nmg__link:focus-visible { outline: 3px solid var(--nmg-foco); outline-offset: 3px; border-radius: 4px; }
.nmg__sep { flex: none; width: 14px; height: 14px; margin: 0 6px; color: var(--nmg-sep); }
</style>
