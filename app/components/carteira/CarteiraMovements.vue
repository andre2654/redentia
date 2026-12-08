<script setup lang="ts">
// 'Movimentações.' (design Carteira Nu): tabs pill Tudo/Compras/Vendas/
// Proventos (NuFilterPills — mesmo padrão do design: ativa preta sólida),
// subtítulo 'Mês Ano · saldo do mês +R$ X · N operações' (contagem reage ao
// filtro; saldo fixo, como no design), linhas com tile de data 48px, logo do
// ativo (NuAssetLogo 48px), ticker + badge do tipo, sub descritiva e valor
// com sinal (positivo verde, negativo ink). CTA 'Ver extrato completo' com
// círculo azul 52px e gap 14→19px no hover — aqui ele é FUNCIONAL: expande
// a lista pros últimos 12 meses buscados (não existe página de extrato).
import type { CarteiraMovementsVM, CarteiraMovementVM } from '~/types/carteira'
import type { SeloImposto } from '~/types/carteiraVisao'
import { SELO } from '~/utils/impostoVisao'

// selos (a /carteira nova, 07/11/2026): o selo do imposto do mês de cada venda,
// pela chave 'AAAA-MM|TICKER' do histórico do imposto; venda fora dele fica sem
const props = defineProps<{ movements: CarteiraMovementsVM; selos?: Record<string, SeloImposto> }>()
const { hidden } = useHiddenValues()
const seloDe = (e: CarteiraMovementVM): SeloImposto | null =>
  (e.badge === 'Venda' && e.mes ? props.selos?.[`${e.mes}|${e.ticker}`] ?? null : null)

const TABS = ['Tudo', 'Compras', 'Vendas', 'Proventos'] as const
const tab = ref<string>('Tudo')
const expanded = ref(false)

const BADGE_OF: Record<string, CarteiraMovementVM['badge'] | null> = {
  Tudo: null, Compras: 'Compra', Vendas: 'Venda', Proventos: 'Provento',
}

const pool = computed(() => (expanded.value ? props.movements.allEvents : props.movements.monthEvents))
const rows = computed(() => {
  const want = BADGE_OF[tab.value]
  return want ? pool.value.filter((e) => e.badge === want) : pool.value
})
const countLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'operação' : 'operações'}`)
const periodLabel = computed(() => (expanded.value ? 'Últimos 12 meses' : props.movements.monthLabel))
const saldoLabel = computed(() => (expanded.value ? 'saldo do período' : 'saldo do mês'))

const maskVal = (e: CarteiraMovementVM) => (hidden.value ? (e.valRaw < 0 ? '-R$ ••' : '+R$ ••') : e.val)
const saldoMasked = computed(() => (hidden.value ? (props.movements.saldoDir === 'down' ? '-R$ ••' : '+R$ ••') : props.movements.saldo))

const hasMore = computed(() => props.movements.allEvents.length > props.movements.monthEvents.length)

// o filtro no trilho da base (NuTrilho, robustez 11/11): cada opção com a contagem do que ela mostra
const opcoesDoFiltro = computed(() => TABS.map((t) => {
  const want = BADGE_OF[t]
  return { valor: t as string, rotulo: t, contagem: want ? pool.value.filter((e) => e.badge === want).length : pool.value.length }
}))
// o tipo de cada operação no selo da base: provento verde, compra azul, venda âmbar
// o selo do imposto da venda (o único selo da linha; o tipo vai em texto)
const TOM_DO_SELO: Record<SeloImposto, 'verde' | 'azul' | 'ambar' | 'neutro'> = { isento: 'verde', pago: 'azul', a_conferir: 'ambar', custo_desconhecido: 'neutro', sem_venda: 'neutro' }
</script>

<template>
  <!-- A identidade nova (08/12/2026): a tabela da base (.nu-tabela) no lugar da lista em faixa bege. Cabeçalho
       "Data · Operação · Valor" sem caixa alta; o tipo vai em texto na linha de baixo; selo só para o imposto
       da venda (NuSelo âmbar); o filtro no trilho da base; "Ver extrato completo" no link de seção. -->
  <section v-contexto-chat="{ id: 'carteira:movimentacoes', tipo: 'carteira', rotulo: 'Movimentações' }" class="cmv" aria-labelledby="cmv-t">
    <div class="cmv__head">
      <div>
        <h2 id="cmv-t" class="cmv__title">Movimentações.</h2>
        <p class="cmv__sub">
          {{ periodLabel }} · {{ saldoLabel }}
          <span class="cmv__saldo" :class="`cmv__saldo--${movements.saldoDir}`">{{ saldoMasked }}</span>
          · {{ countLabel }}
        </p>
      </div>
      <NuTrilho v-model="tab" :opcoes="opcoesDoFiltro" rotulo="Filtrar as movimentações" tamanho="p" largo="celular" class="cmv__filtro" />
    </div>
    <div v-if="rows.length" class="nu-tabela-rola cmv__rola" tabindex="0" role="region" aria-label="Movimentações">
      <table class="nu-tabela nu-tabela--rente cmv__tabela">
        <thead>
          <tr><th scope="col" class="cmv__c-data nu-tabela__so-desk">Data</th><th scope="col">Operação</th><th scope="col" class="nu-tabela__num">Valor</th></tr>
        </thead>
        <tbody>
          <tr v-for="e in rows" :key="e.key" v-contexto-chat="{ id: `carteira:mov:${e.key}`, tipo: 'posicao', rotulo: `${e.badge} ${e.ticker} ${e.d}/${e.m}` }">
            <td class="cmv__c-data nu-tabela__so-desk">{{ e.d }} {{ e.m.toLowerCase() }}</td>
            <th scope="row">
              <span class="nu-tabela__ativo">
                <NuAssetLogo :ticker="e.ticker" :letter="e.letter" tile-bg="var(--nu-painel)" tile-fg="var(--nu-ink)" :size="32" :radius="8" decorativo />
                <span class="nu-tabela__ativo-texto">
                  <span class="nu-tabela__ativo-nome cmv__ticker-row">
                    {{ e.ticker }}
                    <NuSelo v-if="seloDe(e)" :tom="TOM_DO_SELO[seloDe(e)!]" tamanho="p" class="cmv__selo">{{ SELO[seloDe(e)!] }}</NuSelo>
                  </span>
                  <span class="nu-tabela__ativo-codigo">{{ e.badge }} · {{ e.sub }}</span>
                </span>
              </span>
            </th>
            <td class="nu-tabela__num cmv__val" :class="{ 'nu-tabela__var--alta': e.valRaw >= 0 }">{{ maskVal(e) }}<span class="nu-tabela__sub nu-tabela__so-cel">{{ e.d }} {{ e.m.toLowerCase() }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="cmv__empty">Nenhuma operação nesse filtro em {{ periodLabel.toLowerCase() }}.</p>
    <button v-if="hasMore && !expanded" type="button" class="nu-secao__mais nu-secao__mais--p cmv__more" :aria-expanded="false" @click="expanded = true">Ver extrato completo</button>
  </section>
</template>

<style scoped>
.cmv { padding: 32px 0 0; border-top: 1px solid var(--nu-cartao-fio); margin-top: 24px; }
.cmv__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 24px; flex-wrap: wrap; }
.cmv__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.cmv__sub { margin: 8px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.cmv__saldo { font-weight: var(--nu-w-medio); color: var(--nu-ink); }
.cmv__saldo--up { color: var(--nu-green-text); }
.cmv__saldo--down { color: var(--nu-red-text); }
.cmv__filtro { flex: none; }
.cmv__rola { margin-top: var(--nu-respiro-titulo, 20px); }
.cmv__c-data { width: 88px; color: var(--nu-gray); white-space: nowrap; font-variant-numeric: tabular-nums; }
.cmv__ticker-row { display: inline-flex; align-items: center; gap: 8px; }
.cmv__val { white-space: nowrap; font-weight: var(--nu-w-medio); }
.cmv__empty { margin: 20px 0 0; color: var(--nu-gray); font-size: 15px; }
.cmv__more { margin-top: 16px; }
/* celular (≤ 640): linha de lista; a data desce para baixo do valor */
</style>
