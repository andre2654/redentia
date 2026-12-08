<script setup lang="ts">
// "Histórico de proventos" no desenho novo do /asset (A1Ativo, 07/12/2026): à
// esquerda as barras por ano (a mesma conta do /dividendos, useAcao →
// dividends.bars; a última é a janela de 12 meses) e o link para todos os
// proventos; à direita a tabela "Os últimos 12 meses" (um provento de renda por
// linha, pela data com, utils/ativoA1 → eventosDe12Meses) e a conta do teto de
// Bazin, que é a da calculadora. Amortização fica de fora da soma e do DY,
// como em todo o site.
import type { AcaoPayload, AcaoStatRow } from '~/types/acao'
import { dataDoProvento, reais2, reaisDoProvento } from '~/utils/ativoA1'

const props = defineProps<{ a: AcaoPayload; t: string; nome: string; linhas: AcaoStatRow[]; dividendosHref: string | null }>()

const div = computed(() => props.a.dividends!)
const fii = computed(() => props.a.kind === 'fii')
const unidade = computed(() => (fii.value || props.a.kind === 'etf' ? 'cota' : 'ação'))
// o valor em cima da barra sem o "R$" (o quadro: "16,78"); o leitor de tela ouve com ele
const maior = computed(() => [...div.value.bars].filter((b) => !b.current).sort((x, y) => (y.valor ?? 0) - (x.valor ?? 0))[0] ?? null)
const frase = computed(() => {
  const base = fii.value ? 'Rendimentos por cota, somados pela data com.' : `Dividendos e JCP por ${unidade.value}, somados pela data com.`
  const partes: string[] = [base]
  if (maior.value?.valor && div.value.sum12 > 0) {
    partes.push(`Em ${maior.value.year} ${fii.value ? 'o fundo' : `a ${props.nome}`} pagou ${reais2(maior.value.valor)} por ${unidade.value}; nos últimos 12 meses, ${reais2(div.value.sum12)}.`)
  }
  return partes.join(' ')
})
const eventos = computed(() => div.value.eventos12 ?? [])
const semData = computed(() => eventos.value.some((e) => !e.comData))
const dy = computed(() => props.linhas.find((r) => r.l === 'Dividend Yield')?.v ?? null)
const teto = computed(() => props.a.precoTeto ?? null)
</script>

<template>
  <section id="historico" v-contexto-chat="{ id: `proventos:${t}`, tipo: 'secao', rotulo: `Proventos de ${t}` }" class="ahi">
    <div class="ahi__esq">
      <div class="nu-secao__cabeca ahi__cabeca">
        <div>
          <p class="nu-secao__rotulo nu-secao__rotulo--cinza">Proventos</p>
          <h2 class="nu-secao__titulo">Histórico de proventos da {{ t }}</h2>
          <p class="nu-secao__dek ahi__p">{{ frase }}</p>
        </div>
      </div>
      <AtivoBarras :barras="div.bars" :unidade="unidade" :nota="div.barsNote" class="ahi__barras" />
      <NuxtLink v-if="dividendosHref" :to="dividendosHref" class="nu-secao__mais ahi__link">Ver todos os proventos da {{ t }}</NuxtLink>
    </div>

    <div class="ahi__dir">
      <NuTabelaCartao v-if="eventos.length" titulo="Os últimos 12 meses" :total="eventos.length" :presa="false">
        <table class="nu-tabela ahi__tabela">
          <thead><tr><th scope="col">{{ semData ? 'Data com ou pagamento' : 'Data com' }}</th><th scope="col" class="nu-tabela__num">Valor por {{ unidade }}</th></tr></thead>
          <tbody>
            <tr v-for="(e, i) in eventos" :key="`${e.data}-${e.pagamento}-${i}`">
              <td><span class="ahi__data">{{ dataDoProvento(e.data) }}<NuSelo v-if="e.aReceber" tom="verde" tamanho="p">A receber</NuSelo></span></td>
              <td class="nu-tabela__num">{{ reaisDoProvento(e.valor) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="nu-tabela__total"><th scope="row">Soma em 12 meses</th><td class="nu-tabela__num">{{ reais2(div.sum12) }}<span v-if="dy" class="ahi__dy"> · {{ dy }}</span></td></tr>
          </tfoot>
        </table>
      </NuTabelaCartao>
      <div v-if="teto" class="nu-painel ahi__conta">
        <span class="ahi__conta-r">Do provento ao preço teto</span>
        <span class="ahi__conta-v">{{ reais2(teto.dividendo) }} ÷ {{ teto.yieldPct }}% = {{ reais2(teto.valor) }}</span>
        <span class="ahi__conta-t">{{ teto.fonte === 'soma'
          ? `Pelo método de Bazin, que pede ${teto.yieldPct}% ao ano em proventos.`
          : `Pelo método de Bazin, com o dividend yield de 12 meses sobre a cotação (a soma dos proventos não fecha com ele, como num desdobramento).` }}</span>
      </div>
      <NuxtLink v-if="teto" :to="teto.href" class="nu-secao__mais ahi__link">Ver o preço teto da {{ t }} por cinco métodos</NuxtLink>
    </div>
  </section>
</template>

<style scoped>
/* A1Ativo: as barras e o link à esquerda; a tabela no cartão de tabela da base
   (NuTabelaCartao) e a conta do teto no painel creme à direita. O título, o
   rótulo e o "Ver" são as classes de base (segunda passada, 08/12/2026). */
.ahi { display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 64px; align-items: start; }
.ahi__esq { display: flex; flex-direction: column; min-width: 0; }
.ahi__p { max-width: 520px; }
.ahi__barras { margin-top: 14px; }
.ahi__link { align-self: flex-start; margin-top: 8px; }
.ahi__dir { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.ahi__dir .ahi__link { margin-top: 0; }
/* duas colunas cabem no cartão de 440: sem a largura mínima de rolagem da peça */
.ahi__dir .nu-tabela.ahi__tabela { min-width: 0; }
.ahi__data { display: inline-flex; align-items: center; gap: 8px; }
.ahi__dy { font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.ahi__conta { display: flex; flex-direction: column; gap: 4px; padding: 16px 20px; }
.ahi__conta-r { font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.ahi__conta-v { font-size: 22px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.ahi__conta-t { font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
@media (max-width: 1023px) {
  .ahi { grid-template-columns: minmax(0, 1fr); gap: 28px; }
}
</style>
