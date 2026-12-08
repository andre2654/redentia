<script setup lang="ts">
// Switch iOS-like reutilizável (Nu). Off = trilho sand; on = trilho verde.
// role=switch + aria-checked pra acessibilidade. Usado no opt-in do resumo
// diário (NuBriefingModal) e na central de notificações (/conta).
// APORTOU (11/11/2026): desligado, o trilho usa o fio da marca (o areia de antes
// sumia no creme da página).
// SEGUNDA PASSADA (08/12/2026): o interruptor único do site (o NuInterruptor
// pedido pelas áreas é este). Só token: trilho no fio do botão de contorno,
// ligado no verde, o botão branco com a sombra do cartão, o anel de foco de 3px.
const props = withDefaults(defineProps<{
  modelValue: boolean
  ariaLabel?: string
  disabled?: boolean
}>(), { disabled: false })

const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

function toggle() {
  if (props.disabled) return
  emit('update:modelValue', !props.modelValue)
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="ariaLabel"
    :disabled="disabled"
    class="ntg"
    :class="{ 'ntg--on': modelValue }"
    @click="toggle"
  >
    <span class="ntg__knob" />
  </button>
</template>

<style scoped>
.ntg {
  width: 52px; height: 30px; flex-shrink: 0; border: none; cursor: pointer;
  border-radius: var(--nu-r-pill); padding: 3px; background: var(--nu-botao-contorno);
  display: inline-flex; align-items: center; transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ntg--on { background: var(--nu-green); }
.ntg:disabled { opacity: .5; cursor: default; }
.ntg__knob {
  width: 24px; height: 24px; border-radius: 50%; background: var(--nu-white);
  box-shadow: var(--nu-cartao-sombra-folha); transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.ntg--on .ntg__knob { transform: translateX(22px); }
.ntg:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ntg:active:not(:disabled) .ntg__knob { width: 28px; }
.ntg--on:active:not(:disabled) .ntg__knob { transform: translateX(18px); }
</style>
