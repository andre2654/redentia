<script setup lang="ts">
// A pílula de largura cheia dos formulários da conta (perfil, segurança). Desde
// 07/12/2026 é o botão principal do canvas (.nu-botao, base.css): o degradê
// cobalto de 56px, sem seta (salvar não leva a outro lugar). Estados:
// disabled (o creme apagado) e loading (os três pontos; o rótulo é do pai).
withDefaults(
  defineProps<{
    disabled?: boolean
    loading?: boolean
    type?: 'button' | 'submit'
  }>(),
  { type: 'button' },
)
</script>

<template>
  <button
    :type="type"
    class="npb nu-botao nu-botao--largo"
    :class="{ 'nu-botao--off': disabled, 'nu-botao--carregando': loading }"
    :disabled="disabled || loading"
  >
    <slot />
    <span v-if="loading" class="nu-botao__pontos" aria-hidden="true"><i /><i /><i /></span>
  </button>
</template>
