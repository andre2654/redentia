<script setup lang="ts">
/**
 * A tabela calma do ranking (R1Rankings, 07/12/2026): o cartão branco com
 * dez linhas (posição, logo, nome e ticker, a barrinha e o número, o preço) e
 * "Ver os 50" no pé. TODAS as linhas saem no HTML do servidor; as que passam
 * de dez ficam escondidas até a pessoa abrir (o Google lê a lista inteira).
 *
 * Segunda passada (08/12/2026): é o NuTabelaCartao com a `.nu-tabela` da
 * base (cabeçalho 44 no creme, linhas 56, `#` à direita, nome em cima e
 * código embaixo, como o R1). A mesma tabela da sanfona (RankTable). No
 * celular a barrinha sai e a linha é de lista (não rola): o número à direita
 * e o preço embaixo dele, em cinza.
 *
 * Quem assina vê, em cada papel que tem, a marca "Na carteira" (os tickers do
 * GET /portfolio/today, useCarteiraNoTopo): só no cliente e depois de montar,
 * igual em servidor e cliente na hidratação.
 *
 * O cabeçalho do cartão (slot #topo) é opcional: o DY põe ali a pergunta
 * "Quer saber quando eles pagam?" com a agenda de dividendos.
 *
 * Props
 *   linhas      as linhas, na ordem do ranking (LinhaCalma)
 *   rotulo      o nome da coluna do número ("DY em 12 meses")
 *   rotuloPreco o nome da coluna do preço ("Preço"); vazio tira a coluna
 *   visiveis    quantas linhas aparecem fechada (10)
 *   pe          o texto do pé ("Ações e BDRs. Atualizado depois do pregão…")
 *   titulo      o aria-label do cartão
 *   ocupada     o dado novo está chegando: a lista fica esmaecida
 */
import type { LinhaCalma } from '~/utils/rankingCalmo'

const props = withDefaults(defineProps<{
  linhas: LinhaCalma[]
  rotulo: string
  rotuloPreco?: string
  visiveis?: number
  pe?: string | null
  titulo?: string
  ocupada?: boolean
}>(), { rotuloPreco: 'Preço', visiveis: 10, pe: null, titulo: 'O ranking', ocupada: false })

const aberta = ref(false)
const id = useId()
const maior = computed(() => Math.max(0, ...props.linhas.map((l) => Math.abs(l.bruto ?? 0))))
const largura = (l: LinhaCalma) => (l.bruto == null || maior.value <= 0 ? 0 : Math.max(2, (Math.abs(l.bruto) / maior.value) * 100))

/* quem assina: a marca dos papéis que ele tem (no cliente, depois de montar) */
const { perfil } = useMoldura()
const { carteira, carregar } = useCarteiraNoTopo()
const montado = ref(false)
onMounted(() => { montado.value = true })
watch(perfil, (p) => { if (p === 'assinante') void carregar() }, { immediate: import.meta.client })
const meus = computed(() => (montado.value && perfil.value === 'assinante' ? new Set(carteira.value?.tickers ?? []) : new Set<string>()))

// fechou: a pessoa volta para o pé da lista curta, não fica perdida lá embaixo
watch(aberta, (v) => { if (!v) nextTick(() => document.getElementById(`${id}-pe`)?.scrollIntoView({ block: 'nearest' })) })
</script>

<template>
  <section :id="`${id}-pe`" class="rcm" :aria-label="titulo">
    <NuTabelaCartao
      :visiveis="visiveis" :total="linhas.length" v-model:aberta="aberta" :ocupada="ocupada"
      :rotulo-mais="`Ver os ${linhas.length}`" :rotulo-menos="`Ver só os ${visiveis}`" :rotulo-tabela="titulo"
    >
      <template v-if="$slots.topo" #topo><slot name="topo" /></template>
      <template #default>
        <table class="nu-tabela rcm__tabela">
          <thead>
            <tr>
              <th scope="col" class="nu-tabela__pos rcm__pos">#</th>
              <th scope="col" class="rcm__ativo-col">Ativo</th>
              <th scope="col" class="nu-tabela__num">{{ rotulo }}</th>
              <th v-if="rotuloPreco" scope="col" class="nu-tabela__num nu-tabela__so-desk">{{ rotuloPreco }}</th>
            </tr>
          </thead>
          <tbody :id="`${id}-linhas`">
            <tr
              v-for="(l, i) in linhas" v-show="aberta || i < visiveis" :key="`${l.ticker}-${i}`"
              class="nu-tabela__clicavel" :class="{ 'rcm__linha--minha': meus.has(l.ticker) }"
            >
              <td class="nu-tabela__pos rcm__pos">{{ i + 1 }}</td>
              <th scope="row" class="rcm__ativo-col">
                <NuxtLink :to="l.href" class="nu-tabela__ativo nu-tabela__esticado" :title="`Página de ${l.nome}`">
                  <NuAssetLogo v-if="l.logo" :ticker="l.ticker" :letter="l.ticker.charAt(0) || '?'" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="10" />
                  <span class="nu-tabela__ativo-texto">
                    <span class="nu-tabela__ativo-nome">{{ l.nome }}</span>
                    <span class="nu-tabela__ativo-codigo">{{ l.sub }}<NuSelo v-if="meus.has(l.ticker)" tom="azul" tamanho="p" class="rcm__minha">Na sua carteira</NuSelo></span>
                  </span>
                </NuxtLink>
              </th>
              <td class="nu-tabela__num nu-tabela__principal">
                <span class="rcm__num">
                  <span class="nu-tabela__barra rcm__barra" aria-hidden="true"><i :style="{ width: `${largura(l)}%` }" /></span>
                  <span>{{ l.valor }}</span>
                </span>
                <span v-if="rotuloPreco && l.preco" class="nu-tabela__sub nu-tabela__so-cel">{{ l.preco }}</span>
              </td>
              <td v-if="rotuloPreco" class="nu-tabela__num nu-tabela__so-desk">{{ l.preco }}</td>
            </tr>
          </tbody>
        </table>
      </template>
      <template v-if="pe || $slots.pe" #pe>{{ pe }}<slot name="pe" /></template>
    </NuTabelaCartao>
  </section>
</template>

<style scoped>
/* a tabela é a da base; aqui só a barrinha ao lado do número e as colunas presas no celular */
.rcm { min-width: 0; }
/* o topo (a pergunta e o botão) quebra a linha quando não cabe */
.rcm :deep(.ntc__topo) { flex-wrap: wrap; }
.rcm__tabela .nu-tabela__num { white-space: nowrap; }
.rcm__num { display: inline-flex; align-items: center; justify-content: flex-end; gap: 16px; }
.rcm__minha { margin-left: 8px; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida); }
.rcm__linha--minha .rcm__pos { color: var(--nu-blue-text); }
@media (max-width: 760px) {
  .rcm__barra { display: none; }
  .rcm :deep(.ntc__slot .nu-tabela) { min-width: 0; }
}
/* celular: a linha de lista da base (o ativo à esquerda; o número e, embaixo, o preço à direita) */
</style>
