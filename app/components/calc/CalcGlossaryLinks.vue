<script setup lang="ts">
// Termos do glossário citados por uma calculadora (20/08/2026).
//
// POR QUE EXISTE: o glossário são 80 URLs no sitemap com backlink de SAÍDA
// obrigatório (ver app/content/glossario/grupo-1.ts) e ZERO link de ENTRADA.
// Medido no Search Console (92 dias até 03/08): 13 páginas de /glossario/*
// com impressão, 1.914 impressões, posição média 19,6 e **zero clique**.
// Página órfã não recebe sinal de nenhuma das URLs que fazem 73% dos cliques
// do site, e é exatamente o perfil que vira "Rastreada, mas não indexada".
//
// Os slugs são passados a dedo por cada calculadora, não gerados: link
// interno só vale quando o termo é de fato usado no cálculo daquela página.
// Slug inexistente é ignorado em silêncio (getTerm devolve null) — o registry
// é a fonte única e um termo removido não pode derrubar a página.
import { getTerm } from '~/content/glossario'

const props = defineProps<{ slugs: string[] }>()

const terms = computed(() =>
  props.slugs.map((s) => getTerm(s)).filter((t): t is NonNullable<typeof t> => t !== null),
)
</script>

<template>
  <!-- segunda passada (08/12/2026): o cartão de link da base, na grade sem órfão -->
  <ul v-if="terms.length" class="cgl nu-grade-cartoes">
    <li v-for="t in terms" :key="t.slug">
      <NuCartaoLink :to="`/glossario/${t.slug}`" :titulo="t.term" :texto="t.short" tamanho="p" />
    </li>
  </ul>
</template>

<style scoped>
.cgl { list-style: none; padding: 0; }
</style>
