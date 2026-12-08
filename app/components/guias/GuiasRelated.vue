<script setup lang="ts">
// segunda passada (08/12/2026): o cartão é o GuiasCard do hub (compacto), na grade da base.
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
      <p class="grl__todos"><NuxtLink to="/guias" class="nu-secao__mais">Ver todos os guias</NuxtLink></p>
    </div>
    <ul v-revelar="{ alvo: 'filhos' }" class="nu-grade-cartoes grl__grid">
      <li v-for="g in items" :key="g.title">
        <GuiasCard :title="g.title" :tema="g.tag" :minutes="g.minutes" :to="g.to" compacto />
      </li>
    </ul>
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
/* a grade sem órfão da base (.nu-grade-cartoes); o cartão é o mesmo do hub (GuiasCard compacto) */
</style>
