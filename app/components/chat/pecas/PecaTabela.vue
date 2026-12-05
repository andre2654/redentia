<script setup lang="ts">
// Tabela curta: rótulo e valor, duas colunas; a linha de total fecha com um
// fio forte e o número maior. Branco sobre creme. Conversa 17 do brief.
import type { TabelaCurta } from '~/types/chat-pecas'

const props = defineProps<{ peca: TabelaCurta }>()

type Linha = TabelaCurta['linhas'][number]
const texto = (l: Linha) => (typeof l.valor === 'number' ? valorDaPeca(l.valor, l.unidade ?? 'numero') : l.valor)
const sentido = (l: Linha) => (typeof l.valor === 'number' && l.unidade === 'pct' ? (l.valor > 0 ? 'sobe' : l.valor < 0 ? 'cai' : '') : '')

const rotulo = computed(() => `${props.peca.titulo}: ${props.peca.linhas.map((l) => `${l.rotulo} ${texto(l)}`).join('; ')}`)
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <table class="ptb">
      <tbody>
        <tr v-for="(l, k) in peca.linhas" :key="`${k}-${l.rotulo}`" class="ptb__linha" :class="{ 'ptb__linha--total': l.total }" :style="{ '--k': k }">
          <th scope="row" class="ptb__rot" :title="l.rotulo">{{ l.rotulo }}</th>
          <td class="ptb__val" :class="sentido(l) && `ptb__val--${sentido(l)}`">{{ texto(l) }}</td>
        </tr>
      </tbody>
    </table>
  </PecaMoldura>
</template>

<style scoped>
.ptb { width: 100%; border-collapse: collapse; table-layout: fixed; }
.ptb__linha { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata)); }
.ptb__rot, .ptb__val { padding: 10px 0; border-top: 1px solid var(--nu-line-2); font-size: var(--nu-fs-sm); line-height: 1.4; vertical-align: baseline; }
.ptb__linha:first-child .ptb__rot, .ptb__linha:first-child .ptb__val { border-top: 0; padding-top: 2px; }
.ptb__rot { width: 64%; text-align: left; color: var(--nu-gray-3); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 12px; }
.ptb__val { text-align: right; color: var(--nu-ink); font-weight: var(--nu-w-forte); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ptb__val--sobe { color: var(--nu-green-text); }
.ptb__val--cai { color: var(--nu-red-text); }
.ptb__linha--total .ptb__rot, .ptb__linha--total .ptb__val { border-top: 1.5px solid var(--nu-ink); padding-top: 12px; color: var(--nu-ink); }
.ptb__linha--total .ptb__val { font-size: var(--nu-fs-lg); }
</style>
