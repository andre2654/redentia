<script setup lang="ts">
// Campo de formulário de /conta. A identidade nova (07/12/2026): o campo do
// canvas (.nu-campo: pílula de 48px, fio creme, 16px, foco no anel cobalto de
// 3px), rótulo de 14px em 600 em cima, 8px de vão, o porquê em 13px cinza
// embaixo. readonly = campo travado (ex.: e-mail, que muda pela verificação por
// PIN): fica no creme do painel, sem anel. Slot `trailing` = badge/ação à direita.
withDefaults(defineProps<{
  label: string
  modelValue?: string
  type?: string
  placeholder?: string
  readonly?: boolean
  hint?: string
  autocomplete?: string
  inputmode?: 'text' | 'tel' | 'email' | 'numeric' | 'decimal'
}>(), { type: 'text', readonly: false })

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
const id = useId()
</script>

<template>
  <div class="cfl">
    <label :for="id" class="cfl__label">{{ label }}</label>
    <div class="cfl__box" :class="{ 'cfl__box--ro': readonly }">
      <input
        :id="id"
        class="cfl__input nu-campo"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :readonly="readonly"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      >
      <span v-if="$slots.trailing" class="cfl__trailing"><slot name="trailing" /></span>
    </div>
    <span v-if="hint" class="cfl__hint">{{ hint }}</span>
  </div>
</template>

<style scoped>
.cfl { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cfl__label { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }
.cfl__box { position: relative; display: flex; align-items: center; }
.cfl__box:has(.cfl__trailing) .cfl__input { padding-right: 110px; }
.cfl__box--ro .cfl__input { background: var(--nu-painel); border-color: var(--nu-painel-fio); color: var(--nu-gray); cursor: default; }
.cfl__box--ro .cfl__input:hover { border-color: var(--nu-painel-fio); }
.cfl__box--ro .cfl__input:focus { outline-color: var(--nu-painel-fio); border-color: var(--nu-painel-fio); }
.cfl__trailing { position: absolute; right: 16px; display: inline-flex; align-items: center; }
.cfl__hint { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
</style>
