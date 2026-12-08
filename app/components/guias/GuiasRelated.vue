<script setup lang="ts">
// Faixa "Continue lendo." do guia: header (H2 + link "Ver todos os guias" com
// hover de gap 12→16px) e grid responsivo de GuiasCard variant related.
// Valores exatos do design (Redentia Guia Open Finance.dc.html).
// ROBUSTEZ (11/11/2026): "Ver todos os guias" é a ação secundária da dobra (os
// cartões são a principal): vira o NuLinkSeta. A faixa e os cartões entram ao
// chegar (v-revelar, os cartões em cascata de 60ms); a coluna é a do site.
import type { GuideTag } from '~/types/guias'

defineProps<{ items: { title: string; tag: GuideTag; minutes: number; to: string }[] }>()
</script>

<template>
  <section class="grl">
    <div v-revelar class="grl__head">
      <div>
        <p class="nu-secao__rotulo">Guias</p>
        <h2 class="nu-secao__titulo">Continue lendo.</h2>
      </div>
      <p class="grl__todos"><NuxtLink to="/guias" class="nu-secao__mais">Ver todos os guias<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg></NuxtLink></p>
    </div>
    <div v-revelar="{ alvo: 'filhos' }" class="grl__grid">
      <GuiasCard
        v-for="(g, i) in items" :key="g.title"
        :title="g.title" :tag="g.tag" :minutes="g.minutes" :to="g.to"
        :gradient="((i % 3) + 1) as 1 | 2 | 3" variant="related"
      />
    </div>
  </section>
</template>

<style scoped>
/* repasse (07/12/2026): sem a faixa bege; o título de seção do canvas com o
   "Ver todos" azul à direita e os cartões brancos, na régua da coluna */
.grl { padding: 0 var(--nu-coluna) var(--nu-respiro-secao); }
.grl__head {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 12px 24px; flex-wrap: wrap; margin-bottom: var(--nu-respiro-titulo);
}
.grl__head > div { display: flex; flex-direction: column; gap: 8px; }
.grl__todos { margin: 0; }
.grl__grid {
  /* auto-fill: um cartão sozinho mantém a largura de coluna, não estica a faixa inteira */
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 16px;
}
</style>
