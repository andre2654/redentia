<script setup lang="ts">
import type { LinhaPublicada } from '~/utils/rankingsRecorte'

const props = defineProps<{ itens: Pick<LinhaPublicada, 'ticker' | 'nome' | 'numeros'>[]; rotulo: string; posicoes?: Set<number> }>()
const linhas = computed(() => props.itens.map((item, i) => ({ item, i })).filter(({ i }) => !props.posicoes || props.posicoes.has(i)))
</script>

<template>
  <ol v-if="linhas.length" class="rcl" :aria-label="rotulo">
    <li v-for="{ item, i } in linhas" :key="item.ticker" :value="i + 1">
      <NuxtLink :to="`/asset/${item.ticker}`" class="rcl__nome">
        <span>{{ i + 1 }}º</span>
        <NuAssetLogo decorativo :ticker="item.ticker" :letter="item.ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="30" :radius="8" />
        <strong>{{ item.ticker }}<small>{{ item.nome }}</small></strong>
      </NuxtLink>
      <details>
        <summary :aria-label="`${item.ticker}, ${item.numeros[0]?.rotulo} ${item.numeros[0]?.valor}. Mais dados`">
          {{ item.numeros[0]?.valor }}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
        </summary>
        <dl>
          <div v-for="n in item.numeros" :key="n.rotulo">
            <dt>{{ n.rotulo }}</dt>
            <dd>{{ n.valor }}</dd>
          </div>
        </dl>
        <nav :aria-label="`Páginas de ${item.ticker}`">
          <slot name="links" :item="item">
            <NuxtLink :to="`/dividendos/${item.ticker}`">Dividendos</NuxtLink>
            <NuxtLink :to="`/quanto-rende/${item.ticker}`">Quanto rende</NuxtLink>
          </slot>
        </nav>
      </details>
    </li>
  </ol>
  <p v-else role="status">Nenhum ativo encontrado nesta lista.</p>
</template>

<style scoped>
.rcl { list-style:none; padding:0; margin:0; background:var(--nu-white); border-radius:18px; box-shadow:var(--nu-shadow-branco); }
.rcl li { position:relative; padding:0 clamp(10px,2vw,24px); font-variant-numeric:tabular-nums; }
.rcl li + li { border-top:1px solid var(--nu-hn-fio); }
.rcl__nome { position:absolute; inset:0 48% auto clamp(10px,2vw,24px); display:flex; gap:10px; align-items:center; height:64px; color:var(--nu-ink); text-decoration:none; }
.rcl__nome span,.rcl small,dt { font-weight:450; font-size:14px; color:var(--nu-hn-cinza-2); }
.rcl__nome span { min-width:24px; }
strong { min-width:0; font-weight:600; }
small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
summary { cursor:pointer; margin-left:52%; min-height:64px; display:flex; align-items:center; justify-content:flex-end; gap:16px; font-weight:600; }
summary::-webkit-details-marker { display:none; }
svg,nav :deep(a),.rcl__nome:hover { color:var(--nu-blue-text); }
details[open] svg { transform:rotate(180deg); }
dl,nav { display:flex; flex-wrap:wrap; gap:12px 24px; font-size:15px; margin:8px 0; }
dd { margin:4px 0 0; }
nav :deep(a) { display:flex; align-items:center; min-height:44px; }
@media(max-width:480px) {
  .rcl__nome,summary { gap:6px; font-size:14px; }
  .rcl__nome span,.rcl small { font-size:12px; }
}
</style>
