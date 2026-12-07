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
const barras = computed(() => div.value.bars.map((b) => ({ ...b, rotulo: b.current ? '12 meses' : b.year, curto: b.valFmt.replace(/^R\$\s*/, '') })))
const maior = computed(() => [...div.value.bars].filter((b) => !b.current).sort((x, y) => (y.valor ?? 0) - (x.valor ?? 0))[0] ?? null)
const frase = computed(() => {
  const base = fii.value ? 'Rendimentos por cota, somados pela data com.' : `Dividendos e JCP por ${unidade.value}, somados pela data com.`
  const partes: string[] = [base]
  if (maior.value?.valor && div.value.sum12 > 0) {
    partes.push(`Em ${maior.value.year} ${fii.value ? 'o fundo' : `a ${props.nome}`} pagou ${reais2(maior.value.valor)} por ${unidade.value}; nos últimos 12 meses, ${reais2(div.value.sum12)}.`)
  }
  return partes.join(' ')
})
const rotuloBarras = computed(() => `Proventos por ${unidade.value}, por ano: ${barras.value.map((b) => `${b.rotulo} R$ ${b.curto}`).join('; ')}.`)
const eventos = computed(() => div.value.eventos12 ?? [])
const semData = computed(() => eventos.value.some((e) => !e.comData))
const dy = computed(() => props.linhas.find((r) => r.l === 'Dividend Yield')?.v ?? null)
const teto = computed(() => props.a.precoTeto ?? null)
</script>

<template>
  <section id="historico" v-contexto-chat="{ id: `proventos:${t}`, tipo: 'secao', rotulo: `Proventos de ${t}` }" class="ahi">
    <div class="ahi__esq">
      <p class="ahi__eyebrow">Proventos</p>
      <h2 class="ahi__h2">Histórico de proventos da {{ t }}</h2>
      <p class="ahi__p">{{ frase }}</p>
      <div class="ahi__barras" role="img" :aria-label="rotuloBarras">
        <div v-for="(b, i) in barras" :key="b.year" class="ahi__coluna" :class="{ 'ahi__coluna--atual': b.current }">
          <span class="ahi__v">{{ b.curto }}</span>
          <span class="ahi__barra" :style="{ height: `${Math.max(2, (b.hPct / 100) * 170)}px`, animationDelay: `${0.1 + i * 0.08}s` }" />
          <span class="ahi__ano">{{ b.rotulo }}</span>
        </div>
      </div>
      <p class="ahi__nota-barras">{{ div.barsNote }}</p>
      <NuxtLink v-if="dividendosHref" :to="dividendosHref" class="ahi__link">Ver todos os proventos da {{ t }}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></NuxtLink>
    </div>

    <div class="ahi__dir">
      <div v-if="eventos.length" class="ahi__tabela">
        <h3 class="ahi__h3">Os últimos 12 meses</h3>
        <table>
          <thead><tr><th scope="col">{{ semData ? 'Data com ou pagamento' : 'Data com' }}</th><th scope="col">Valor por {{ unidade }}</th></tr></thead>
          <tbody>
            <tr v-for="(e, i) in eventos" :key="`${e.data}-${e.pagamento}-${i}`">
              <td>
                <span class="ahi__data">{{ dataDoProvento(e.data) }}<span v-if="e.aReceber" class="ahi__receber">A receber</span></span>
              </td>
              <td class="ahi__num">{{ reaisDoProvento(e.valor) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr><td>Soma em 12 meses</td><td class="ahi__num">{{ reais2(div.sum12) }}<span v-if="dy" class="ahi__dy"> · {{ dy }}</span></td></tr>
          </tfoot>
        </table>
      </div>
      <div v-if="teto" class="ahi__conta">
        <span class="ahi__conta-r">Do provento ao preço teto</span>
        <span class="ahi__conta-v">{{ reais2(teto.dividendo) }} ÷ {{ teto.yieldPct }}% = {{ reais2(teto.valor) }}</span>
        <span class="ahi__conta-t">{{ teto.fonte === 'soma'
          ? `Pelo método de Bazin, que pede ${teto.yieldPct}% ao ano em proventos.`
          : `Pelo método de Bazin, com o dividend yield de 12 meses sobre a cotação (a soma dos proventos não fecha com ele, como num desdobramento).` }}</span>
      </div>
      <NuxtLink v-if="teto" :to="teto.href" class="ahi__link">Ver o preço teto da {{ t }} por cinco métodos<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.ahi { --ahi-fio: color-mix(in srgb, var(--nu-lateral-fio) 62%, var(--nu-white)); display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 64px; align-items: start; }
.ahi__esq { display: flex; flex-direction: column; min-width: 0; }
.ahi__eyebrow { margin: 0 0 10px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.ahi__h2 { margin: 0; font-size: 30px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; color: var(--nu-ink); }
.ahi__p { margin: 14px 0 0; max-width: 520px; font-size: 16.5px; line-height: 1.62; color: var(--nu-gray); text-wrap: pretty; }
.ahi__barras { display: flex; align-items: flex-end; gap: 14px; margin-top: 34px; border-bottom: 1px solid var(--nu-line); }
.ahi__coluna { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.ahi__v, .ahi__ano { font-size: 13px; text-align: center; white-space: nowrap; color: var(--nu-gray); font-variant-numeric: tabular-nums; }
.ahi__v { font-weight: var(--nu-w-medio); }
.ahi__barra { display: block; border-radius: 8px 8px 3px 3px; background: var(--nu-line); transform-origin: 50% 100%; animation: ahi-barra .6s cubic-bezier(.2, .8, .2, 1) both; }
.ahi__coluna--atual .ahi__v { color: var(--nu-ink); }
.ahi__coluna--atual .ahi__barra { background: var(--nu-ink); }
.ahi__coluna--atual .ahi__ano { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
/* o ano embaixo da barra, sobre o fio */
.ahi__ano { padding-bottom: 6px; }
@keyframes ahi-barra { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.ahi__nota-barras { margin: 10px 0 0; font-size: 13px; color: var(--nu-placeholder); }
.ahi__link { display: inline-flex; align-items: center; gap: 2px; min-height: 32px; margin-top: 12px; align-self: flex-start; font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-blue); border-radius: 6px; }
.ahi__link svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.ahi__link:hover { color: var(--nu-blue-text); }
.ahi__link:hover svg { transform: translateX(2px); }
.ahi__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.ahi__dir { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.ahi__tabela { padding: 18px 22px 8px; border-radius: 20px; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.ahi__h3 { margin: 0 0 6px; font-size: 17px; font-weight: var(--nu-w-medio); color: var(--nu-ink); }
.ahi__tabela table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
.ahi__tabela th { height: 34px; padding: 0; text-align: left; font-size: 13.5px; font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.ahi__tabela th:last-child, .ahi__num { text-align: right; }
.ahi__tabela td { height: 46px; padding: 0; color: var(--nu-ink); }
.ahi__tabela tbody tr { border-top: 1px solid var(--ahi-fio); }
.ahi__num { font-weight: var(--nu-w-medio); white-space: nowrap; }
.ahi__data { display: inline-flex; align-items: center; gap: 8px; }
.ahi__receber { display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: var(--nu-r-pill); background: var(--nu-green-bg); color: var(--nu-green-text); font-size: 12.5px; font-weight: var(--nu-w-medio); }
.ahi__tabela tfoot tr { border-top: 1px solid var(--nu-line); }
.ahi__tabela tfoot td { height: 50px; font-weight: var(--nu-w-medio); }
.ahi__dy { font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.ahi__conta { display: flex; flex-direction: column; gap: 4px; padding: 16px 18px; border-radius: 16px; background: var(--nu-lateral); }
.ahi__conta-r { font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.ahi__conta-v { font-size: 22px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.ahi__conta-t { font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
.ahi__dir .ahi__link { margin-top: 0; }
@media (max-width: 1023px) {
  .ahi { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .ahi__h2 { font-size: 26px; }
  .ahi__p { font-size: 16px; }
  .ahi__barras { gap: 6px; margin-top: 24px; }
  .ahi__v, .ahi__ano { font-size: 11.5px; }
  .ahi__tabela { padding: 16px 18px 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .ahi__barra { animation: none; }
  .ahi__link svg { transition: none; }
}
</style>
