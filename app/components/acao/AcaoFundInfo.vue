<script setup lang="ts">
// Seção "O fundo" (ETFs): dados cadastrais da B3 no lugar dos fundamentos de
// empresa (ETF não tem DRE/valuation próprios — o bloco scrape_extras.etf é a
// única fonte). Mesma linguagem das outras seções claras: H2 2 linhas +
// subtítulo + NuStatList light. O pai só renderiza com payload presente.
// Robustez (11/11/2026): abre com o eyebrow da seção (o mesmo rótulo da barra,
// "Por dentro"), como as outras do /asset; entra com o v-revelar ao chegar
// perto da tela (não mais com nu-fade no mount, que rodava fora da vista).
import type { AcaoFundInfoVM } from '~/types/acao'

defineProps<{ info: AcaoFundInfoVM; eyebrow?: string; embutido?: boolean }>()
const sobre = useSobreDoContexto()
</script>

<template>
  <section v-contexto-chat="{ id: `fundo:${sobre}`, tipo: 'grafico', rotulo: rotuloComSobre('O fundo', sobre) }" class="afi" :class="{ 'afi--embutido': embutido }">
    <div class="afi__cols">
      <div v-revelar class="afi__left">
        <NuEyebrow v-if="eyebrow" como="p" class="afi__eyebrow">{{ eyebrow }}</NuEyebrow>
        <h2 class="afi__title">{{ info.heading[0] }}<br class="afi__quebra"> {{ info.heading[1] }}</h2>
        <div class="afi__sub">{{ info.sub }}</div>
      </div>
      <div v-revelar class="afi__rows">
        <NuStatList :rows="info.rows" />
      </div>
    </div>
  </section>
</template>

<style scoped>
/* segunda passada (08/12/2026): sem faixa; título de bloco (20/600) numa linha */
.afi { padding: var(--nu-respiro-bloco) var(--nu-coluna); }
.afi--embutido { padding: 8px 0 32px; }
.afi__cols { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 24px 64px; align-items: start; }
.afi__eyebrow { margin-bottom: 12px; }
.afi__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.afi__quebra { display: none; }
.afi__sub { margin-top: 12px; color: var(--nu-gray); font-size: var(--nu-fs-md); line-height: 1.5; }
.afi__rows { min-width: 0; }
@media (max-width: 1023px) { .afi__cols { grid-template-columns: minmax(0, 1fr); } }
</style>
