<script setup lang="ts">
// Resumo dos últimos 12 meses (/dividendos/[ticker]): banda branca 2 colunas
// na anatomia da seção de dividendos do /asset (AcaoDividends), esquerda com
// h2 + subtítulo + NuStatList light, direita com NuDividendBars (reuso).
// Aqui NÃO tem pill de posição (landing 100% pública) e o CTA aponta pra
// calculadora de dividend yield com deep-link do ticker.
// Robustez (11/11/2026): o respiro no ritmo de 8px. Repasse (07/12/2026):
// sai o v-revelar (o conteúdo sai pronto no HTML) e o título de 62px.
import type { AcaoDividendBar, AcaoStatRow } from '~/types/acao'

defineProps<{
  ticker: string
  isFii: boolean
  heading: [string, string]
  subtitle: string
  rows: AcaoStatRow[]
  bars: AcaoDividendBar[]
  /** rodapé das barras (renda por ano, ou amortização quando o papel só devolveu capital) */
  barsNote?: string
  /** fonte e data dos números da coluna */
  fonte?: string
}>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()
</script>

<template>
  <section v-contexto-chat="{ id: `dividendos-resumo:${sobre}`, tipo: 'proventos', rotulo: rotuloComSobre('Proventos', sobre) }" class="dvr">
    <div class="nu-secao__cabeca">
      <div>
        <p class="nu-secao__rotulo">{{ isFii ? 'Rendimentos' : 'Proventos' }}</p>
        <h2 class="nu-secao__titulo">{{ heading[0] }}<br>{{ heading[1] }}</h2>
        <div class="nu-secao__dek">{{ subtitle }}</div>
      </div>
    </div>
    <div class="nu-cartao-b dvr__cartao">
      <div class="dvr__cols">
        <div class="dvr__left">
          <NuStatList :rows="rows" />
          <p v-if="fonte" class="dvr__fonte">{{ fonte }}</p>
          <div class="dvr__cta-row">
            <NuBotaoSeta :to="`/calculadora/dividend-yield?ticker=${ticker}`" variante="contorno" tamanho="p">Calcular o DY de {{ ticker }}</NuBotaoSeta>
          </div>
        </div>
        <div class="dvr__right">
          <NuDividendBars
            v-if="bars.length"
            :bars="bars"
            :footnote="barsNote ?? `${isFii ? 'Rendimentos' : 'Dividendos + JCP'} por ${isFii ? 'cota' : 'ação'}, por ano · ${bars[bars.length - 1]?.year ?? ''} considera os últimos 12 meses`"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Repasse da identidade (07/12/2026): a seção do canvas. Rótulo azul, título
   de 30px (o texto de sempre, nas duas linhas de antes), o
   dek cinza; os números e as barras num cartão branco só. O "Calcular o DY"
   vira a secundária (contorno): o botão forte da página é o Seguir do topo. */
.dvr { padding: var(--nu-respiro-secao) var(--nu-coluna) 0; }
.dvr__cartao { padding: 32px; }
.dvr__cols { display: flex; gap: clamp(32px, 5vw, 64px); align-items: flex-start; flex-wrap: wrap; }
.dvr__left { flex: 1 1 300px; min-width: min(280px, 100%); }
.dvr__fonte { margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; max-width: 46ch; }
.dvr__cta-row { margin-top: 24px; }
/* as barras no tom do /asset: creme de fio as passadas, cobalto a corrente */
.dvr__right { flex: 1.6 1 420px; min-width: min(280px, 100%); --nu-bar-inactive: var(--nu-line); }
.dvr__right :deep(.ndb__bar) { max-width: 120px; border-radius: 12px 12px 4px 4px; }
@media (max-width: 640px) {
  .dvr__cartao { padding: 20px; }
}
</style>
