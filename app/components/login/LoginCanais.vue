<script setup lang="ts">
defineProps<{ modelValue: 'whatsapp' | 'email'; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [canal: 'whatsapp' | 'email'] }>()
</script>

<template>
  <div class="canais" role="group" aria-label="Onde receber o código" :class="{ 'canais--email': modelValue === 'email' }">
    <button type="button" :aria-pressed="modelValue === 'whatsapp'" :disabled="disabled" @click="emit('update:modelValue', 'whatsapp')">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21.5 12a9.5 9.5 0 0 1-14 8.4L2 22l1.5-5.4A9.5 9.5 0 1 1 21.5 12Z"/>
        <path fill="currentColor" stroke="none" d="M8.3 6.8c.6-.1.9 0 1.1.5l1 2.2c.2.5-.2.9-.9 1.6.8 1.6 2 2.6 3.6 3.3l1-1.2c.2-.3.5-.3.9-.2l2.1 1c.5.2.5.6.4 1.1-.2 1.5-1.8 2.4-3.6 1.9-3.1-.8-6.1-3.5-7-6.4-.6-1.6.1-3.3 1.4-3.8Z"/>
      </svg>
      WhatsApp
    </button>
    <button type="button" :aria-pressed="modelValue === 'email'" :disabled="disabled" @click="emit('update:modelValue', 'email')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <rect x="2" y="4.5" width="20" height="15" rx="3" /><path d="m3 6 9 7 9-7" />
      </svg>
      E-mail
    </button>
  </div>
</template>

<style scoped>
.canais { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 14px; background: var(--nu-line-2); }
.canais::before { content: ''; grid-area: 1/1; background: var(--nu-white); border-radius: 10px; box-shadow: 0 1px 4px var(--nu-line); }
.canais--email::before { transform: translateX(100%); }
.canais button { grid-row: 1; position: relative; border: 0; background: none; font: 500 15px var(--nu-font); color: var(--nu-hn-cinza-2); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; border-radius: 10px; }
.canais button:first-child { grid-column: 1; }
.canais button[aria-pressed=true] { color: var(--nu-blue-text); font-weight: 600; }
.canais button:hover { color: var(--nu-blue-text); }
.canais button:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 1px; }
.canais button:disabled { cursor: wait; }
@media (prefers-reduced-motion: no-preference) {
  .canais::before { transition: transform .2s var(--nu-ease-saida); }
}
</style>
