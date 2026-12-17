<script setup lang="ts">
defineProps<{ rotulo: string; opcoes: { id: string; nome: string; valor?: string }[]; papel?: boolean; permiteLimpar?: boolean }>()
const atual = defineModel<string>({ required: true })
</script>

<template>
  <div class="cenarios" :class="{ papel }" role="group" :aria-label="rotulo">
    <button v-for="op in opcoes" :key="op.id" type="button" :aria-pressed="op.id === atual"
      @click="atual = permiteLimpar && atual === op.id ? '' : op.id">
      <span aria-hidden="true" />{{ op.nome }}<b v-if="op.valor">{{ op.valor }}</b>
    </button>
  </div>
</template>

<style scoped>
.cenarios { display: grid; gap: 2px; margin: 16px -10px 0; }
.cenarios button {
  display: grid; grid-template-columns: 14px minmax(0,1fr); align-items: center; gap: 10px; text-align: left;
  padding: 9px 10px; min-height: 44px; background: transparent; border: 0; border-radius: 9px; color: var(--nu-white-78);
  font: 400 15px/1.35 var(--nu-font); letter-spacing: -.01em; cursor: pointer; overflow-wrap: anywhere;
}
.cenarios span { width: 14px; height: 14px; border: 1.5px solid currentColor; border-radius: 50%; display: grid; place-items: center; }
.cenarios button[aria-pressed=true] { background: var(--nu-white-14); color: var(--nu-white); font-weight: 500; }
.cenarios button[aria-pressed=true] span::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
@media (hover:hover) and (pointer:fine) { .cenarios button:hover { color: var(--nu-white); background: var(--nu-white-14); } }
@media (prefers-reduced-motion: no-preference) { .cenarios button { transition: background .2s, color .2s; } }
.cenarios.papel { margin-top: 0; }
.cenarios.papel button { color: var(--nu-hn-tinta); grid-template-columns: 14px minmax(0,1fr) auto; }
.cenarios.papel button[aria-pressed=true] { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.cenarios.papel b { font-weight: 550; }
@media (hover:hover) and (pointer:fine) { .cenarios.papel button:not([aria-pressed=true]):hover { background: var(--nu-hn-painel); } }
@container leitura (max-width: 400px) { .cenarios.papel button { font-size: 14px; } }
</style>
