<script setup lang="ts">
import type { RankingColumnKey } from '~/types/rankings'
import type { DestaqueRanking } from '~/utils/podioRanking'
const props = defineProps<{ itens: DestaqueRanking[]; rotulo: string; metrica?: RankingColumnKey }>()
const col = computed(() => props.metrica ? RANKING_COLUMNS[props.metrica] : { signed: false })
function tom(item: DestaqueRanking) {
  if (!col.value.signed) return ''
  if (!item.numero || Math.abs(item.numero) < 0.05) return ''
  return item.numero < 0 ? 'rkl__value--down' : 'rkl__value--up'
}
</script>

<template>
  <ol class="rkl" :aria-label="rotulo">
    <li v-for="(item, i) in itens" :key="item.to">
      <NuxtLink :to="item.to" class="rkl__linha"
        v-contexto-chat="{ id: 'ranking:' + rotulo + ':' + item.to, tipo: 'ranking', rotulo: rotuloCurto((i+1) + 'º ' + (item.ticker || item.nome) + ' · ' + rotulo), texto: item.valor }">
        <span class="rkl__pos">{{ i + 1 }}º</span>
        <NuAssetLogo decorativo v-if="item.ticker" :ticker="item.ticker" :letter="item.ticker.charAt(0)" :size="i ? 30 : 40" :radius="10" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" />
        <span class="rkl__id">
          <strong>{{ item.ticker || item.nome }}</strong>
          <span v-if="item.ticker && item.nome" class="rkl__nome">{{ item.nome }}</span>
        </span>
        <span class="rkl__valor" :class="tom(item)">{{ item.valor }}</span>
        <span v-if="!i && item.preco" class="rkl__preco">Cotação <b>{{ item.preco }}</b></span>
        <HomeNovaSeta />
      </NuxtLink>
    </li>
  </ol>
</template>

<style scoped>
.rkl { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); column-gap:7%; padding:0; margin:0; list-style:none; }
.rkl li:first-child { grid-row:span 2; align-self:center; }
.rkl li:nth-child(3) { border-top:1px solid var(--nu-line-2); }
.rkl__linha { display:flex; gap:12px; align-items:center; color:var(--nu-ink); min-height:64px; text-decoration:none; border-radius:8px; }
.rkl__linha:focus-visible { outline:3px solid var(--nu-blue); outline-offset:3px; }
.rkl__pos,.rkl__nome,.rkl__preco { color:var(--nu-hn-cinza-2); font-size:14px; }
.rkl__id { min-width:0; flex:1; }
.rkl__id strong { font:600 17px/1.2 var(--nu-font); }
.rkl__nome { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.rkl__valor { font:600 18px/1.05 var(--nu-font); letter-spacing:-.025em; font-variant-numeric:tabular-nums; }
.rkl__value--down { color:var(--nu-red-text); }
.rkl__value--up { color:var(--nu-green-text); }
.rkl__linha :deep(.hn-seta) { color:var(--nu-blue-text); flex:none; }
.rkl__linha:hover strong { text-decoration:underline; text-underline-offset:3px; color:var(--nu-blue-text); }
li:first-child .rkl__linha { flex-wrap:wrap; gap:6px 12px; }
li:first-child strong { font-size:20px; }
li:first-child .rkl__valor { order:1; width:100%; font-size:clamp(36px,4.1vw,56px); letter-spacing:-.05em; margin-top:5px; overflow-wrap:anywhere; }
.rkl__preco { order:2; font-size:15px; }
.rkl__preco b { color:var(--nu-ink); font-weight:550; }
@media(max-width:850px) {
  .rkl { grid-template-columns:1fr; }
  .rkl li:first-child { padding-bottom:14px; }
  .rkl li:nth-child(2) { border-top:1px solid var(--nu-line-2); }
  .rkl__linha { min-height:50px; gap:8px; }
  li:not(:first-child) .rkl__nome { display:none; }
  .rkl__id strong,.rkl__valor { font-size:16px; }
  li:first-child .rkl__valor { font-size:clamp(31px,9vw,44px); }
}
@media(max-width:395px) {
  li:not(:first-child) .rkl__linha { flex-wrap:wrap; gap:4px 7px; padding:6px 0; }
  li:not(:first-child) .rkl__id { flex-basis:64px; }
  li:not(:first-child) .rkl__valor { margin-left:auto; }
  li:not(:first-child) .rkl__id strong,li:not(:first-child) .rkl__valor { font-size:14px; }
}
</style>
