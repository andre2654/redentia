<script setup lang="ts">
// Comparativo: dois ativos lado a lado, critério por critério, sem veredito
// (nenhuma coluna ganha destaque). Branco sobre creme. Conversa 8 do brief.
// No painel estreito (320px) o critério fica em cima e os dois valores embaixo,
// alinhados às colunas do cabeçalho; nada rola de lado.
// O ícone do ativo (06/12/2026) encabeça a coluna, em cima do ticker, os dois
// alinhados à direita como os valores. Lado que não é ativo fica só com o nome.
import type { Comparativo } from '~/types/chat-pecas'

const props = defineProps<{ peca: Comparativo }>()

type Linha = Comparativo['linhas'][number]
const texto = (v: number | string, l: Linha) => (typeof v === 'number' ? valorDaPeca(v, l.unidade ?? 'numero') : v)
const sentido = (v: number | string, l: Linha) => (typeof v === 'number' && l.unidade === 'pct' ? (v > 0 ? 'sobe' : v < 0 ? 'cai' : '') : '')

const tickerA = computed(() => pareceTicker(props.peca.a))
const tickerB = computed(() => pareceTicker(props.peca.b))

const rotulo = computed(() => {
  const p = props.peca
  return `${p.titulo}, ${p.a} e ${p.b}: ${p.linhas.map((l) => `${l.rotulo}, ${p.a} ${texto(l.a, l)}, ${p.b} ${texto(l.b, l)}`).join('; ')}`
})
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <div class="pcp__cab" aria-hidden="true">
      <span class="pcp__col">
        <ChatLogoDoAtivo v-if="tickerA" :ticker="tickerA" :tamanho="44" :raio="13" :indice="0" />
        <span class="pcp__ativo">{{ peca.a }}</span>
      </span>
      <span class="pcp__col">
        <ChatLogoDoAtivo v-if="tickerB" :ticker="tickerB" :tamanho="44" :raio="13" :indice="1" />
        <span class="pcp__ativo">{{ peca.b }}</span>
      </span>
    </div>
    <dl class="pcp__linhas">
      <div v-for="(l, k) in peca.linhas" :key="`${k}-${l.rotulo}`" class="pcp__linha" :style="{ '--k': k }">
        <dt class="pcp__rot" :title="l.rotulo">{{ l.rotulo }}</dt>
        <dd class="pcp__val" :class="sentido(l.a, l) && `pcp__val--${sentido(l.a, l)}`" :title="String(texto(l.a, l))">{{ texto(l.a, l) }}</dd>
        <dd class="pcp__val" :class="sentido(l.b, l) && `pcp__val--${sentido(l.b, l)}`" :title="String(texto(l.b, l))">{{ texto(l.b, l) }}</dd>
      </div>
    </dl>
  </PecaMoldura>
</template>

<style scoped>
/* três colunas: o critério e os dois valores; os valores alinham sob os tickers */
.pcp__cab, .pcp__linha { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: baseline; }
.pcp__cab { padding-bottom: 8px; align-items: end; }
.pcp__col { min-width: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.pcp__cab::before { content: ''; }
.pcp__ativo {
  max-width: 100%; padding: 2px 9px; border-radius: var(--nu-r-tag);
  background: var(--nu-cream); color: var(--nu-ink); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-forte); letter-spacing: 0.04em;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pcp__linhas { margin: 0; }
.pcp__linha {
  padding: 10px 0; border-top: 1px solid var(--nu-line-2);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata));
}
.pcp__rot { color: var(--nu-gray-3); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.35; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcp__val {
  margin: 0; text-align: right; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); line-height: 1.35;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pcp__val--sobe { color: var(--nu-green-text); }
.pcp__val--cai { color: var(--nu-red-text); }
</style>
