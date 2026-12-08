<script setup lang="ts">
// Lista de ações com dividendos. Cada linha leva a /dividendos/{T} e /asset/{T}.
// O número já vem formatado. Sem dado, o slot não chama este componente.
//
// Repasse da identidade (07/12/2026): a lista é a tabela calma do canvas, um
// cartão branco só com uma linha por ação e o fio creme entre elas (no lugar
// de cem cartões creme empilhados). Todas as linhas saem no HTML do servidor;
// a tela mostra as 20 primeiras e abre o resto num toque, como o RankCalma.
import type { LinhaAcaoDividendo } from '~/utils/acoesDividendos'

const props = defineProps<{
  itens: LinhaAcaoDividendo[]
}>()

const VISIVEIS = 20
const aberta = ref(false)
const temMais = computed(() => props.itens.length > VISIVEIS)
const id = useId()
</script>

<template>
  <NuTabelaCartao
    v-if="itens.length" class="adl-cartao" :visiveis="VISIVEIS" :total="itens.length" v-model:aberta="aberta"
    :rotulo-mais="`Ver as ${itens.length} ações`" :rotulo-menos="`Ver só as ${VISIVEIS} primeiras`" rotulo-tabela="Ações que pagam dividendos"
  >
    <template #default="{ escondida }">
      <table :id="`${id}-lista`" class="nu-tabela nu-tabela--presa adl">
        <thead>
          <tr>
            <th scope="col" class="adl__ativo-col">Ativo</th>
            <th scope="col" class="nu-tabela__num">DY 12 meses</th>
            <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Último pagamento</th>
            <th scope="col" class="nu-tabela__num adl__quebra nu-tabela__so-desk">Meses com pagamento</th>
            <th scope="col" class="nu-tabela__so-desk">Setor</th>
            <th scope="col" class="nu-tabela__so-desk">Páginas</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, i) in itens" v-show="!escondida(i)" :key="item.ticker">
            <th scope="row" class="adl__ativo-col">
              <span class="adl__quem">
                <span class="adl__pos">{{ item.pos }}</span>
                <NuxtLink :to="`/asset/${item.ticker}`" class="nu-tabela__ativo adl__nome">
                  <NuAssetLogo :ticker="item.ticker" :letter="item.ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="10" />
                  <span class="nu-tabela__ativo-texto">
                    <span class="nu-tabela__ativo-nome">{{ item.nome || item.ticker }}</span>
                    <span class="nu-tabela__ativo-codigo">{{ item.ticker }}</span>
                  </span>
                </NuxtLink>
              </span>
            </th>
            <td class="nu-tabela__num nu-tabela__principal">{{ item.dyTexto ?? '—' }}<span v-if="item.pregao" class="nu-tabela__sub">Pregão {{ item.pregao }}</span></td>
            <td class="nu-tabela__num adl__ultimo nu-tabela__so-desk">{{ item.ultimoTexto ?? '—' }}</td>
            <td class="nu-tabela__num nu-tabela__so-desk">{{ item.mesesTexto }}</td>
            <td class="nu-tabela__fraco adl__setor nu-tabela__so-desk">{{ item.setor ?? '—' }}</td>
            <td class="nu-tabela__so-desk">
              <span class="nu-tabela__links" :aria-label="`Páginas de ${item.ticker}`">
                <NuxtLink :to="`/dividendos/${item.ticker}`">Dividendos</NuxtLink>
                <NuxtLink :to="`/asset/${item.ticker}`">Ativo</NuxtLink>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </template>
  </NuTabelaCartao>
</template>

<style scoped>
/* Segunda passada (08/12/2026): a tabela do site (NuTabelaCartao +
   .nu-tabela), no lugar das linhas de 120px com os rótulos repetidos: os
   rótulos viram o cabeçalho, os números vão à direita, a data do pregão é a
   segunda linha do DY. As linhas além das 20 primeiras ficam no HTML. */
.adl-cartao { margin-top: var(--nu-respiro-titulo); width: 100%; }
.adl-cartao :deep(.nu-tabela.adl) { min-width: 760px; }
.adl td { white-space: nowrap; }
.adl th, .adl td { padding-left: 16px; padding-right: 16px; }
.adl th:first-child, .adl td:first-child { padding-left: 24px; }
.adl th:last-child, .adl td:last-child { padding-right: 24px; }
/* o último pagamento ("30 dez 2025 · R$ 2,15") quebra em duas linhas, o cabeçalho longo também */
.adl td.adl__ultimo { width: 120px; white-space: normal; line-height: 1.35; }
.adl thead th.adl__quebra { width: 96px; white-space: normal; line-height: 1.25; }
.adl__quem { display: inline-flex; align-items: center; gap: 12px; min-width: 0; }
.adl__pos { flex: none; width: 2ch; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); text-align: right; font-variant-numeric: tabular-nums; }
.adl__nome .nu-tabela__ativo-nome { max-width: 200px; }
.adl__nome:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.adl td.adl__setor { max-width: 150px; white-space: normal; line-height: 1.35; }
@media (max-width: 760px) {
  .adl__nome .nu-tabela__ativo-nome { max-width: 112px; }
}
/* celular (≤ 640): a linha de lista da base. Posição, logo, nome e código à
   esquerda; o DY e o pregão embaixo à direita. As outras colunas ficam no HTML. */
@media (max-width: 640px) {
  .adl th:first-child, .adl td:first-child { padding-left: 16px; }
  .adl th:last-child, .adl td:last-child, .adl .nu-tabela__principal { padding-right: 16px; }
  .adl__quem { display: flex; gap: 10px; max-width: 100%; }
  .adl__nome { min-width: 0; }
  .adl__nome .nu-tabela__ativo-nome { max-width: 100%; }
}
</style>
