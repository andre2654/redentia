<script setup lang="ts">
import type { ItemDeBusca } from '~/utils/rankings'
const props = defineProps<{ itens: readonly ItemDeBusca[]; tesouro?: boolean; titulo?: string }>()
const campo = ref<{ limpar: () => void }>()
const busca = ref('')
const comparar = ref(false)
const achados = computed(() => posicoesRanking(props.itens, busca.value))
const podeComparar = computed(() => !!achados.value?.size && !achados.value.has(0))
const posicoes = computed(() => comparar.value && podeComparar.value
  ? new Set(achados.value).add(0)
  : achados.value)
const contagem = computed(() => {
  const total = props.itens.length
  if (posicoes.value) return posicoes.value.size + ' de ' + total
  const unidade = props.tesouro ? 'título' : 'ativo'
  return total + ' ' + unidade + (total === 1 ? '' : 's')
})
watch(busca, () => { comparar.value = false })
</script>

<template>
  <section id="lista" class="rks__body" aria-labelledby="rks-lista">
    <header class="rks__toolbar">
      <h2 id="rks-lista">{{ posicoes ? (comparar ? 'Comparação' : 'Resultado da busca') : titulo || 'Lista completa' }} <small v-if="itens.length" role="status" aria-atomic="true">{{ contagem }}</small></h2>
      <RankBusca ref="campo" v-if="itens.length > 1" v-model="busca" :rotulo="tesouro ? 'Buscar título ou ano' : 'Buscar nome ou código'" />
    </header>
    <div v-if="podeComparar" class="rks__comparar">
      <button type="button" :aria-pressed="comparar" @click="comparar = !comparar">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path :d="comparar ? 'M2 8h12' : 'M2 8h12M8 2v12'" />
        </svg>
        {{ comparar ? 'Ver só a busca' : 'Comparar com o 1º lugar' }}
      </button>
    </div>
    <slot v-if="posicoes?.size !== 0" :posicoes="posicoes" />
    <div v-else class="rks__vazio">
      <p>{{ tesouro ? 'Nenhum título encontrado nesta lista.' : 'Nenhum ativo encontrado nesta lista.' }}</p>
      <button type="button" @click="campo?.limpar()">Mostrar todos</button>
    </div>
  </section>
</template>

<style scoped>
.rks__body { margin:0 var(--nu-coluna); scroll-margin-top:90px; }
.rks__toolbar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px; margin-bottom:18px; }
.rks__toolbar h2 { margin:0; font:300 clamp(29px,3vw,42px)/1.1 var(--nu-hn-serifa); letter-spacing:-.03em; }
.rks__toolbar small { font:500 15px var(--nu-font); letter-spacing:0; color:var(--nu-hn-cinza-2); margin-left:8px; white-space:nowrap; }
.rks__comparar { margin:-6px 0 12px; display:flex; justify-content:flex-end; }
.rks__vazio { padding:24px 16px; border-radius:var(--nu-r-card); background:var(--nu-white); text-align:center; }
.rks__vazio p { margin:0 0 12px; }
button { display:inline-flex; gap:8px; align-items:center; justify-content:center; min-height:44px; padding:0 14px; border:0; border-radius:10px; font:550 15px var(--nu-font); background:var(--nu-blue-bg); color:var(--nu-blue-text); cursor:pointer; }
button:hover,button[aria-pressed=true] { color:var(--nu-white); background:var(--nu-ink); }
button:focus-visible { outline:3px solid var(--nu-blue); outline-offset:3px; }
.rks__body :deep(.rks__seguir) { margin-top:24px; }
@media(max-width:640px) {
  .rks__body { margin-inline:12px; }
  .rks__comparar button { flex:1; }
}
</style>
