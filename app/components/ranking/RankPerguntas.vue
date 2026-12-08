<script setup lang="ts">
/**
 * "Perguntas sobre este ranking" (R1Rankings): o título de seção (30px, o H2
 * de antes) e o FAQ de sempre pelo slot (o NuFaqAccordion, que emite o único
 * FAQPage da página, no cartão branco dele). Segunda passada (08/12/2026): sem
 * repintar o FAQ por :deep; a pergunta é a de 18px 600 da base.
 */
withDefaults(defineProps<{ titulo?: string }>(), { titulo: 'Perguntas sobre este ranking' })
const id = useId()
</script>

<template>
  <section class="rpg" :aria-labelledby="id">
    <div class="nu-secao__cabeca"><h2 :id="id" class="nu-secao__titulo">{{ titulo }}</h2></div>
    <slot />
  </section>
</template>

<style scoped>
.rpg { min-width: 0; }
</style>
