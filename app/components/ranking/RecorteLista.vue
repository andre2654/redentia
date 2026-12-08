<script setup lang="ts">
// Lista de um recorte (FIIs ou small caps). Cada linha leva a dividendos,
// quanto rende e o ativo. O número e a data já vêm formatados do recorte.
// Segunda passada (08/12/2026): era uma pilha de cartões creme com o rótulo
// de cada número repetido em cada linha; virou a tabela do site (a mesma do
// ranking): o rótulo uma vez no cabeçalho, número à direita, os três links na
// última coluna. Mora dentro da sanfona: `solto` (sem cartão dentro do cartão).
// No celular (≤ 640) é linha de lista: o 1º número à direita, o 2º embaixo dele;
// os outros e os links ficam no HTML, só no computador.
import type { LinhaPublicada } from '~/utils/rankingsRecorte'

const props = defineProps<{
  itens: LinhaPublicada[]
}>()
/** os rótulos dos números (os mesmos em toda linha do recorte) */
const rotulos = computed(() => props.itens[0]?.numeros.map((n) => n.rotulo) ?? [])
</script>

<template>
  <NuTabelaCartao v-if="itens.length" solto rotulo-tabela="A lista completa do recorte" class="rcl">
    <table class="nu-tabela rcl__tabela">
      <thead>
        <tr>
          <th scope="col">Ativo</th>
          <th v-for="(r, j) in rotulos" :key="r" scope="col" class="nu-tabela__num" :class="{ 'nu-tabela__so-desk': j > 0 }">{{ r }}</th>
          <th scope="col" class="nu-tabela__so-desk">Páginas</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in itens" :key="item.ticker">
          <th scope="row" class="rcl__ativo">
            <NuxtLink :to="`/asset/${item.ticker}`" class="nu-tabela__ativo">
              <NuAssetLogo :ticker="item.ticker" :letter="item.ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="10" />
              <span class="nu-tabela__ativo-texto">
                <span class="nu-tabela__ativo-nome">{{ item.nome || item.ticker }}</span>
                <span class="nu-tabela__ativo-codigo">{{ item.ticker }}</span>
              </span>
            </NuxtLink>
          </th>
          <td v-for="(n, j) in item.numeros" :key="n.rotulo" class="nu-tabela__num" :class="j > 0 ? 'nu-tabela__so-desk' : 'nu-tabela__principal'">{{ n.valor }}<span v-if="j === 0 && item.numeros[1]" class="nu-tabela__sub nu-tabela__so-cel">{{ item.numeros[1].valor }}</span></td>
          <td class="nu-tabela__so-desk">
            <nav class="nu-tabela__links" :aria-label="`Páginas de ${item.ticker}`">
              <NuxtLink :to="`/dividendos/${item.ticker}`">Dividendos</NuxtLink>
              <NuxtLink :to="`/quanto-rende/${item.ticker}`">Quanto rende</NuxtLink>
              <NuxtLink :to="`/asset/${item.ticker}`">Ativo</NuxtLink>
            </nav>
          </td>
        </tr>
      </tbody>
    </table>
  </NuTabelaCartao>
</template>

<style scoped>
.rcl { margin-top: 20px; }
.rcl__tabela { min-width: 640px; }
.rcl__tabela .nu-tabela__links { flex-wrap: nowrap; white-space: nowrap; }
.rcl__tabela .nu-tabela__ativo-nome { max-width: 220px; }
</style>
