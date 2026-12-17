<script setup lang="ts" generic="T extends string">
defineProps<{ rotulo: string; opcoes: readonly { valor: T; rotulo: string }[]; modelValue: T; ocupado?: boolean }>()
defineEmits<{ 'update:modelValue': [valor: T] }>()
</script>

<template>
  <select :aria-label="rotulo" :value="modelValue" :disabled="ocupado" @change="$emit('update:modelValue', ($event.target as HTMLSelectElement).value as T)">
    <option v-for="o in opcoes" :key="o.valor" :value="o.valor">{{ o.rotulo }}</option>
  </select>
</template>

<style scoped>
select { min-height:44px; padding:0 12px; min-width:128px; max-width:100%; cursor:pointer; color:var(--nu-blue-text); background:var(--nu-blue-bg); box-shadow:inset 0 -2px var(--nu-blue); border:0; border-radius:9px; font:550 16px var(--nu-font); }
select:focus-visible { outline:3px solid var(--nu-blue); outline-offset:3px; }
</style>
