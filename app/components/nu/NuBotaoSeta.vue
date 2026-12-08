<script setup lang="ts">
// O botão da Aportou (identidade nova, 07/12/2026): a pílula do canvas, com o
// rótulo no meio e a seta simples logo depois dele. A bolinha branca com a
// seta dentro, de 11/11, saiu: o canvas não tem. O desenho mora em base.css
// (.nu-botao), o mesmo que um <a> ou <button> local usa; aqui só se monta.
//   variante: azul (o principal, um por tela: degradê cobalto) ·
//             carvao (a ação forte que não é a compra: Avisar, Seguir) ·
//             creme (o principal sobre o azul ou o carvão: branco) ·
//             contorno (a secundária: branco com fio creme)
//   tamanho:  g = 56px (a chamada da tela, formulário) · m = 48px (seção, cartão) · p = 40px (dentro de cartão, linha)
// Hover: o degradê escurece e a seta anda 3px; apertar afunda 2%; foco no anel
// de 3px. Carregando: os três pontos no lugar da seta. Desabilitado: o creme
// apagado, sem sombra. Vira <NuxtLink> com `to`, <a> com `href`, senão <button>.
// A classe `nbs` fica na raiz: quem estica o botão (`:deep(.nbs) { width: 100% }`) segue valendo.
const props = withDefaults(defineProps<{
  to?: string
  href?: string
  variante?: 'azul' | 'carvao' | 'creme' | 'contorno'
  tamanho?: 'g' | 'm' | 'p'
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  largo?: boolean
  /** sem a seta (a ação que não leva a outro lugar: "Copiar", "Salvar") */
  semSeta?: boolean
}>(), { variante: 'azul', tamanho: 'g', type: 'button' })

const TOM = { azul: '', carvao: 'nu-botao--carvao', creme: 'nu-botao--branco', contorno: 'nu-botao--contorno' } as const
const tag = computed(() => (props.to ? resolveComponent('NuxtLink') : props.href ? 'a' : 'button'))
const attrs = computed(() => props.to
  ? { to: props.to, 'aria-disabled': props.disabled || undefined }
  : props.href
    ? { href: props.href, 'aria-disabled': props.disabled || undefined }
    : { type: props.type, disabled: props.disabled || props.loading })
</script>

<template>
  <component
    :is="tag" v-bind="attrs" class="nbs nu-botao"
    :class="[TOM[variante], tamanho !== 'g' && `nu-botao--${tamanho}`, { 'nu-botao--largo': largo, 'nu-botao--off': disabled, 'nu-botao--carregando': loading }]"
    :aria-busy="loading || undefined"
  >
    <!-- `antes`: o que vem antes do rótulo dentro da pílula (os logos dos bancos na chamada da home) -->
    <slot name="antes" />
    <!-- `icone` (segunda passada, 08/12/2026): o ícone de 18px antes do rótulo (Compartilhar, o sino do
         "Avise quando cruzar"); com ícone, a seta costuma sair: passe sem-seta -->
    <span v-if="$slots.icone" class="nbs__icone" aria-hidden="true"><slot name="icone" /></span>
    <span class="nbs__txt"><slot /></span>
    <span v-if="loading" class="nu-botao__pontos" aria-hidden="true"><i /><i /><i /></span>
    <svg v-else-if="!semSeta" class="nu-botao__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  </component>
</template>

<style scoped>
/* num celular estreito a letra desce um ponto e a pílula aperta o respiro */
.nbs__icone { flex: none; display: inline-flex; width: var(--nb-seta); height: var(--nb-seta); }
.nbs__icone :deep(svg) { width: 100%; height: 100%; }
@media (max-width: 420px) { .nbs.nu-botao:not(.nu-botao--p):not(.nu-botao--m) { --nb-fs: 16px; --nb-px: 22px; } }
</style>
