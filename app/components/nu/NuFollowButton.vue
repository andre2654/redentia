<script setup lang="ts">
// Botão toggle de seguir (teses e ativos). Quem decide o que o clique faz é o
// pai (useSeguirAtivo: anônimo → /login com a intenção; logado → otimista com
// rollback).
//
// Identidade nova (07/12/2026, docs/aportou/identidade-nova.md): a pílula do
// canvas, com as classes de base (.nu-botao), em três variantes:
//  - `branco`: sobre o azul do topo (.nu-botao--branco, a sombra fria);
//  - `carvao` (padrão): a ação forte que não é compra, sobre o branco ("Seguir
//    a PETR4" do canvas, .nu-botao--carvao);
//  - `contorno`: a secundária sobre o branco (.nu-botao--contorno).
// Seguindo, todas viram o mesmo estado: o azul claro com a estrela cheia (ou o
// check, no marcador de tese), sem sombra. Tamanhos m (48px) e p (40px).
const props = withDefaults(defineProps<{
  following: boolean
  labelOff?: string
  labelOn?: string
  icon?: 'bookmark' | 'star' | 'sino'
  variante?: 'branco' | 'carvao' | 'contorno'
  tamanho?: 'm' | 'p'
  /** request em voo: cursor de progresso, botão continua clicável (nunca botão morto) */
  pending?: boolean
}>(), { icon: 'bookmark', variante: 'carvao', tamanho: 'm', pending: false })

defineEmits<{ toggle: [] }>()

const label = computed(() => {
  if (props.following) return props.labelOn ?? (props.icon === 'bookmark' ? 'Acompanhando' : 'Seguindo')
  return props.labelOff ?? (props.icon === 'bookmark' ? 'Acompanhar tese' : 'Seguir')
})
</script>

<template>
  <button
    type="button" class="nfb nu-botao" :class="[`nu-botao--${tamanho}`, `nu-botao--${variante}`, `nfb--${variante}`, { 'nfb--on': following }]"
    :aria-pressed="following" :aria-busy="pending || undefined" @click="$emit('toggle')"
  >
    <svg v-if="icon === 'star'" class="nfb__ico" viewBox="0 0 24 24" :fill="following ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.3l2.63 5.52 6.07.77-4.45 4.2 1.13 6.02L12 16.9l-5.38 2.91 1.13-6.02-4.45-4.2 6.07-.77z" /></svg>
    <svg v-else-if="icon === 'sino'" class="nfb__ico nfb__ico--sino" viewBox="0 0 24 24" :fill="following ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
    <svg v-else-if="!following" class="nfb__ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-4.5L5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
    <svg v-else class="nfb__ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
    {{ label }}
  </button>
</template>

<style scoped>
/* o ícone vem antes do rótulo, do tamanho da seta do botão */
.nfb { gap: 8px; letter-spacing: -0.01em; }
.nfb__ico { flex: none; display: block; width: var(--nb-seta); height: var(--nb-seta); }
.nfb--branco:focus-visible { outline-color: var(--nu-white); }
/* o sino do topo do ativo: azul sobre a pílula branca */
.nfb--branco:not(.nfb--on) .nfb__ico--sino { color: var(--nu-blue); }
/* seguindo: o azul claro, igual nas três variantes (a classe dobrada vence o hover da base) */
.nfb.nfb--on, .nfb.nfb--on:hover { background: var(--nu-blue-bg); color: var(--nu-blue-text); box-shadow: none; }
.nfb--branco.nfb--on, .nfb--branco.nfb--on:hover { background: var(--nu-white); color: var(--nu-blue-text); box-shadow: var(--nu-botao-sombra-branco); }
.nfb[aria-busy='true'] { cursor: progress; }
</style>
