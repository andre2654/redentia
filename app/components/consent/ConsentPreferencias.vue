<script setup lang="ts">
// Reabre o aviso para quem já escolheu. Mesmo controle do rodapé.
const { reabrir } = useConsent()
</script>

<template>
  <div class="ckp">
    <button type="button" class="ckp__btn" @click="reabrir">Preferências de cookies</button>
  </div>
</template>

<style scoped>
.ckp {
  background: var(--nu-page);
  /* folga em cima: a pílula encostava no fio do bloco anterior */
  padding: clamp(16px, 2.4vw, 24px) var(--nu-coluna) clamp(8px, 2vw, 16px);
}
.ckp__btn {
  margin: 0;
  min-height: 44px;
  padding: 0 20px;
  border-radius: var(--nu-r-pill);
  border: 0;
  /* o botão de contorno da base (segunda passada) */
  box-shadow: inset 0 0 0 1px var(--nu-botao-contorno);
  background: var(--nu-white);
  color: var(--nu-ink);
  font-family: inherit;
  font-size: 15px;
  font-weight: var(--nu-w-medio);
  line-height: 1.2;
  cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ckp__btn:hover { background: var(--nu-row-hover); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno-hover); }
.ckp__btn:active { transform: scale(.98); }
@media (prefers-reduced-motion: reduce) { .ckp__btn { transition: none; } }
</style>
