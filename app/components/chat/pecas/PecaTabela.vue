<script setup lang="ts">
// Tabela curta: rótulo e valor, duas colunas. Desde a segunda passada
// (08/12/2026) é a tabela da base (.nu-tabela--chave-valor, compacta e rente:
// linhas de 48, o fio do cartão, rótulo cinza, valor 600 à direita; a variação
// em texto colorido); a linha de total é a tr.nu-tabela__total. Conversa 17.
// O ícone do ativo (06/12/2026) só quando TODA linha (fora a de total) cita
// um ativo: tabela que mistura "BOVA11" com "FIIs (taxa de gestão)" fica sem
// ícone, porque meia coluna de ícones desalinha mais do que ajuda. A linha de
// total guarda a casa vazia, para o "Total" alinhar com os rótulos.
import type { TabelaCurta } from '~/types/chat-pecas'

const props = defineProps<{ peca: TabelaCurta }>()

type Linha = TabelaCurta['linhas'][number]
const texto = (l: Linha) => (typeof l.valor === 'number' ? valorDaPeca(l.valor, l.unidade ?? 'numero') : l.valor)
const sentido = (l: Linha) => (typeof l.valor === 'number' && l.unidade === 'pct' ? (l.valor > 0 ? 'alta' : l.valor < 0 ? 'queda' : '') : '')

const tickers = computed(() => props.peca.linhas.map((l) => (l.total ? null : pareceTicker(l.rotulo))))
const comIcone = computed(() => {
  const corpo = props.peca.linhas.filter((l) => !l.total)
  return corpo.length > 0 && tickers.value.every((t, k) => t || props.peca.linhas[k]!.total)
})

const rotulo = computed(() => `${props.peca.titulo}: ${props.peca.linhas.map((l) => `${l.rotulo} ${texto(l)}`).join('; ')}`)
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <table class="ptb nu-tabela nu-tabela--p nu-tabela--chave-valor">
      <tbody>
        <tr v-for="(l, k) in peca.linhas" :key="`${k}-${l.rotulo}`" class="ptb__linha" :class="{ 'nu-tabela__total': l.total }" :style="{ '--k': k }">
          <th scope="row" class="ptb__rot" :class="{ 'ptb__rot--icone': comIcone }" :title="l.rotulo">
            <span v-if="comIcone" class="ptb__icone"><ChatLogoDoAtivo v-if="tickers[k]" :ticker="tickers[k]!" :tamanho="32" :raio="10" :indice="k" /></span>{{ l.rotulo }}
          </th>
          <td class="ptb__val" :class="sentido(l) && `nu-tabela__var--${sentido(l)}`">{{ texto(l) }}</td>
        </tr>
      </tbody>
    </table>
  </PecaMoldura>
</template>

<style scoped>
.ptb { table-layout: fixed; }
.ptb__linha { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata)); }
.ptb__linha:first-child > * { border-top: 0; }
.ptb__rot { width: 58%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 12px; }
/* com o ícone do ativo, o rótulo é o nome do papel: tinta */
.ptb__rot--icone { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
/* a casa do ícone no começo da célula: inline-block para o rótulo seguir na mesma linha (e cortar com reticências) */
.ptb__icone { display: inline-block; width: 32px; height: 32px; margin-right: 12px; vertical-align: middle; }
.ptb__val { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nu-tabela__total .ptb__rot { color: var(--nu-ink); }
</style>
