<script setup lang="ts">
// Hero das páginas legais/institucionais — banda creme, eyebrow azul, H1
// gigante (escala Nu, par do NuPageHero) e, quando a página tem data, uma
// linha "Atualizado em <data>". Anatomia compartilhada; as 6 páginas legais +
// metodologia usam o mesmo hero. Header/ticker vêm do layout default.
const props = defineProps<{
  eyebrow: string
  title: string
  /** ISO 'YYYY-MM-DD' (formata pra pt-BR) ou texto já pronto. Opcional. */
  updated?: string
}>()

// 'YYYY-MM-DD' → '5 de maio de 2026'. Qualquer outra string passa direto.
const updatedText = computed(() => {
  const v = props.updated
  if (!v) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v)
  if (!m) return v
  const [, y, mo, d] = m
  return `${Number(d)} de ${MONTH_LONG_PT[Number(mo) - 1]} de ${y}`
})
</script>

<template>
  <!-- segunda passada (08/12/2026): o topo de artigo da base (NuArtigoTopo). O
       rótulo de sempre ("Jurídico", "Institucional", "Contato", "Metodologia")
       é a migalha de um item só; o H1 no tamanho de artigo; a data na linha de
       meta; o fio na régua da coluna (antes ia de borda a borda). API igual. -->
  <NuArtigoTopo :migalha="[{ rotulo: eyebrow }]" :titulo="title" :meta="updatedText ? `Atualizado em ${updatedText}` : undefined" />
</template>
