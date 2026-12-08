<script setup lang="ts">
// O cartão de um indicador do papel (segunda passada, 08/12/2026): o MESMO
// desenho nas duas aparições do /asset (a grade "Indicadores da PETR4" e a
// sanfona "Os números da empresa"). Cartão pequeno da base (raio 16, a sombra
// do token), o rótulo 14px cinza, o número 28px 500 tabular, e embaixo a frase
// que diz o que o número mede (a grade) ou o selo da leitura (a sanfona).
// `tag`: div (padrão) ou li; `dl`: o rótulo e o número saem como dt/dd (o pai é um <dl>).
withDefaults(defineProps<{ rotulo: string; valor: string; frase?: string | null; tag?: 'div' | 'li'; dl?: boolean }>(), {
  frase: null, tag: 'div', dl: false,
})
</script>

<template>
  <component :is="tag" class="aic nu-cartao-b nu-cartao-b--p">
    <component :is="dl ? 'dt' : 'span'" class="aic__r">{{ rotulo }}</component>
    <component :is="dl ? 'dd' : 'span'" class="aic__v">{{ valor }}</component>
    <component :is="dl ? 'dd' : 'span'" v-if="frase" class="aic__frase">{{ frase }}</component>
    <span v-if="$slots.default" class="aic__pe"><slot /></span>
  </component>
</template>

<style scoped>
.aic { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; padding: 20px; }
.aic__r { font-size: 14px; color: var(--nu-gray); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.aic__v { margin: 0; font-size: 28px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aic__frase { margin: 4px 0 0; font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
.aic__pe { margin-top: 6px; display: flex; }
@media (max-width: 1023px) {
  .aic { padding: 16px; }
  .aic__v { font-size: 22px; }
  .aic__frase { font-size: 13px; }
}
@media (prefers-reduced-motion: reduce) { .aic__r { transition: none; } }
</style>
