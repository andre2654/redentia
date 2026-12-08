<script setup lang="ts">
/**
 * "Perguntas sobre este ranking" (R1Rankings, 07/12/2026): o FAQ de sempre
 * (o NuFaqAccordion, que emite o FAQPage) num cartão branco, perguntas de
 * 16px separadas por fios, o "+" quieto. O conteúdo vem pelo slot; aqui é só
 * a pele do quadro.
 */
withDefaults(defineProps<{ titulo?: string }>(), { titulo: 'Perguntas sobre este ranking' })
const id = useId()
</script>

<template>
  <section class="rpg" :aria-labelledby="id">
    <h2 :id="id" class="rpg__titulo">{{ titulo }}</h2>
    <div class="rpg__cartao"><slot /></div>
  </section>
</template>

<style scoped>
.rpg__titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rpg__cartao { background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
.rpg__cartao :deep(.nfa) { border-top: 0; padding: 0; background: none; border-radius: 0; box-shadow: none; } /* o cartão é este; o do FAQ (07/12/2026) não dobra */
.rpg__cartao :deep(.nac--fio) { border-bottom: 0; border-top: 1px solid var(--nu-cream-2); }
.rpg__cartao :deep(.nac--fio:first-child) { border-top: 0; }
.rpg__cartao :deep(.nac__cab) { padding: 18px 22px; border-radius: 0; }
.rpg__cartao :deep(.nac__cab:focus-visible::after) { inset: 4px; }
.rpg__cartao :deep(.nfa__q-text) { font-size: 16px; font-weight: var(--nu-w-forte); letter-spacing: 0; line-height: 1.35; }
.rpg__cartao :deep(.nac__mais) { --nmx-fundo: transparent; --nmx-fundo-hover: var(--nu-page); --nmx-traco: var(--nu-gray); }
.rpg__cartao :deep(.nac__corpo) { padding: 0 22px 20px; }
.rpg__cartao :deep(.nfa__a) { max-width: 720px; padding-right: 0; font-size: 15px; line-height: 1.6; color: var(--nu-gray); }
@media (max-width: 760px) {
  .rpg__titulo { font-size: 22px; margin-bottom: 14px; }
  .rpg__cartao :deep(.nac__cab) { padding: 16px; }
  .rpg__cartao :deep(.nac__corpo) { padding: 0 16px 18px; }
}
</style>
