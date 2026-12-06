<script setup lang="ts">
// Calendário de proventos: o total em destaque e os pagamentos por dia. O que
// já caiu na conta leva a bandeirinha verde e o selo "recebido". Branco sobre
// creme. Conversa 9 do brief.
// O ícone do ativo (06/12/2026) entra ao lado do quadrado da data: a data
// segue sendo o que ordena a lista, o ícone diz de quem é o pagamento sem
// precisar ler o ticker. Rótulo que não parece ativo fica só com o texto.
import type { CalendarioDeProventos } from '~/types/chat-pecas'

const props = defineProps<{ peca: CalendarioDeProventos }>()

const brl = (v: number) => valorDaPeca(v, 'brl')
const total = computed(() => brl(props.peca.total))
const recebidos = computed(() => props.peca.itens.filter((i) => i.pago).length)
/** "05/12" vira dia "05" e mês "12"; "05" fica só o dia */
const partesDaData = (d: string) => {
  const [dia, ...resto] = d.split(/[/-]/)
  return { dia: dia ?? d, mes: resto.join('/') }
}

const tickers = computed(() => props.peca.itens.map((i) => pareceTicker(i.ativo)))

const rotulo = computed(() => {
  const p = props.peca
  const itens = p.itens.map((i) => `dia ${i.data}, ${i.ativo}, ${brl(i.valor)}${i.pago ? ', já recebido' : ''}`)
  return `${p.titulo}: total ${total.value}; ${itens.join('; ')}`
})
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <p class="ppr__total">{{ total }}</p>
    <p class="ppr__sub">
      {{ peca.itens.length === 1 ? '1 pagamento' : `${peca.itens.length} pagamentos` }}<template v-if="recebidos"> · {{ recebidos === 1 ? '1 já recebido' : `${recebidos} já recebidos` }}</template>
    </p>
    <ol class="ppr__itens">
      <li v-for="(i, k) in peca.itens" :key="`${k}-${i.data}-${i.ativo}`" class="ppr__item" :class="{ 'ppr__item--pago': i.pago }" :style="{ '--k': k }">
        <span class="ppr__data" aria-hidden="true">
          <span class="ppr__dia">{{ partesDaData(i.data).dia }}</span>
          <span v-if="partesDaData(i.data).mes" class="ppr__mes">{{ partesDaData(i.data).mes }}</span>
        </span>
        <ChatLogoDoAtivo v-if="tickers[k]" :ticker="tickers[k]!" :tamanho="40" :raio="12" :indice="k" />
        <span class="ppr__ativo">{{ i.ativo }}</span>
        <span class="ppr__fim">
          <span v-if="i.pago" class="ppr__pago"><ChatBandeira :largura="12" cor="var(--nu-green)" />recebido</span>
          <span class="ppr__valor">{{ brl(i.valor) }}</span>
        </span>
      </li>
    </ol>
  </PecaMoldura>
</template>

<style scoped>
.ppr__total { margin: 0; color: var(--nu-ink); font-size: 34px; font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-display); line-height: 1.05; overflow-wrap: anywhere; }
.ppr__sub { margin: 6px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); }
.ppr__itens { margin: 14px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; }
.ppr__item {
  display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 12px 6px 6px; border-radius: var(--nu-r-tile);
  background: var(--nu-page);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata));
}
.ppr__item--pago { background: var(--nu-green-bg); }
.ppr__data {
  flex: none; width: 40px; height: 40px; border-radius: var(--nu-r-chip); background: var(--nu-white);
  display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1;
}
.ppr__dia { color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); }
.ppr__mes { margin-top: 2px; color: var(--nu-gray); font-size: 10.5px; font-weight: var(--nu-w-medio); }
.ppr__ativo { flex: 1; min-width: 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); letter-spacing: 0.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ppr__fim { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.ppr__valor { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); white-space: nowrap; }
.ppr__pago { display: inline-flex; align-items: center; gap: 4px; color: var(--nu-green-text); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
</style>
