<script setup lang="ts">
// 'P&L mês a mês.' (design Carteira Nu): legenda -3%→+3% com 5 swatches
// 22x16 radius 5; matriz overflow-x com min-width 920px, grid 56px + 12×1fr
// + 96px; células 46px radius 10 com alpha por magnitude (função hmCell
// EXATA do design: α = 0.12 + 0.88·min(1,|v|/3.5), ink branco quando α>0.5)
// e coluna 'Ano' com pill sólida verde/vermelha. Cores via var(--nu-hm-*):
// o componente só monta rgba(var(--nu-hm-*-rgb), α).
// A AGREGAÇÃO mensal (com proventos) é portada do produto atual — ver
// buildHeatmap no useCarteira. Percentuais não são mascarados pelo olho
// (a máscara do design cobre valores em R$).
import type { CarteiraHeatmapVM } from '~/types/carteira'

defineProps<{ heatmap: CarteiraHeatmapVM }>()

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

// a escala do calor da base (tokens --nu-escala-*, identidade-nova §11.12): três degraus por lado, a letra
// carvão lê em todos. O degrau sai da mesma intensidade de antes (alpha 0,12 a 1)
function nivel(alpha: number): 1 | 2 | 3 { return alpha < 0.4 ? 1 : alpha < 0.7 ? 2 : 3 }
function cellStyle(c: { alpha: number; neg: boolean } | null) {
  if (!c) return { background: 'var(--nu-escala-zero)' }
  return { background: `var(--nu-escala-${c.neg ? 'queda' : 'alta'}-${nivel(c.alpha)})` }
}
</script>

<template>
  <section v-contexto-chat="{ id: 'carteira:pnl', tipo: 'grafico', rotulo: 'P&L mês a mês' }" class="chm">
    <div class="chm__head">
      <div>
        <h2 class="chm__title">P&amp;L mês a mês.</h2>
        <div class="chm__sub">{{ heatmap.sub }}</div>
      </div>
      <div class="chm__legend">
        <span class="chm__legend-lbl">−3%</span>
        <span class="chm__swatches" aria-hidden="true">
          <span class="chm__swatch" style="background: var(--nu-escala-queda-3)" />
          <span class="chm__swatch" style="background: var(--nu-escala-queda-1)" />
          <span class="chm__swatch" style="background: var(--nu-escala-zero)" />
          <span class="chm__swatch" style="background: var(--nu-escala-alta-1)" />
          <span class="chm__swatch" style="background: var(--nu-escala-alta-3)" />
        </span>
        <span class="chm__legend-lbl">+3%</span>
      </div>
    </div>
    <div class="chm__scroll nu-tabela-rola" tabindex="0" role="region" aria-label="P&amp;L mês a mês">
      <div class="chm__matrix">
        <div class="chm__grid">
          <span />
          <span v-for="m in MESES" :key="m" class="chm__month">{{ m }}</span>
          <span class="chm__month chm__month--ano">Ano</span>
        </div>
        <div v-for="y in heatmap.years" :key="y.y" v-contexto-chat="{ id: `carteira:pnl:${y.y}`, tipo: 'grafico', rotulo: `P&L ${y.y}`, texto: `P&L da carteira em ${y.y}, mês a mês: ${y.cells.map((c) => c?.txt ?? '—').join(' · ')}. Ano: ${y.ano}` }" class="chm__grid chm__grid--row">
          <span class="chm__year">{{ y.y }}</span>
          <span v-for="(c, i) in y.cells" :key="i" class="chm__cell" :style="cellStyle(c)">{{ c?.txt ?? '' }}</span>
          <span class="chm__cell chm__cell--ano" :class="y.anoNeg ? 'chm__cell--ano-neg' : 'chm__cell--ano-pos'">{{ y.ano }}</span>
        </div>
      </div>
    </div>
    <NuPeMeta quieto class="chm__note">{{ heatmap.note }}</NuPeMeta>
  </section>
</template>

<style scoped>
/* A identidade nova (08/12/2026): sem faixa bege nem cartão creme por dentro; título de bloco 20/600, meses em
   13/600 sem caixa alta, células de raio único (--nu-r-tag) na escala da base, o ano em 600 sem fundo cheio */
.chm { padding: 32px 0 0; border-top: 1px solid var(--nu-cartao-fio); margin-top: 24px; }
.chm__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 24px; flex-wrap: wrap; }
.chm__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.chm__sub { margin-top: 8px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }
.chm__legend { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.chm__legend-lbl { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.chm__swatches { display: flex; gap: 4px; }
.chm__swatch { width: 20px; height: 14px; border-radius: 4px; }
.chm__scroll { margin-top: var(--nu-respiro-titulo, 20px); }
.chm__matrix { min-width: 860px; }
.chm__grid { display: grid; grid-template-columns: 56px repeat(12, 1fr) 80px; gap: 4px; }
.chm__grid--row { margin-top: 4px; align-items: stretch; }
.chm__month { text-align: center; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.chm__month--ano { color: var(--nu-ink); }
.chm__year { display: flex; align-items: center; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.chm__cell {
  display: flex; align-items: center; justify-content: center; height: 44px;
  border-radius: var(--nu-r-tag); color: var(--nu-ink); font-size: 13px; font-weight: var(--nu-w-medio);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.chm__cell--ano { background: var(--nu-painel); font-weight: var(--nu-w-medio); }
.chm__cell--ano-pos { color: var(--nu-green-text); }
.chm__cell--ano-neg { color: var(--nu-red-text); }
.chm__note { margin-top: 16px; }
</style>
