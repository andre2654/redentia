<script setup lang="ts">
// Os três cartões logo abaixo da conversa no /asset (A1Ativo, 07/12/2026): o
// preço teto com a distância da cotação e o link para a calculadora com o
// papel, os proventos de 12 meses com o próximo pagamento, e os números do dia.
// Sem dado, o cartão some (ETF sem proventos fica só com os números): nada de
// número inventado. O teto é o de Bazin da calculadora (useAcao → precoTeto).
import type { AcaoPayload, AcaoStatRow } from '~/types/acao'
import { diaMesDoProvento, distanciaDoTeto, reais2, reaisDoProvento } from '~/utils/ativoA1'

const props = defineProps<{ a: AcaoPayload; t: string; var12: string | null; linhas: AcaoStatRow[] }>()

const teto = computed(() => props.a.precoTeto ?? null)
const distancia = computed(() => distanciaDoTeto(props.a.currentPrice, teto.value?.valor))
const div = computed(() => props.a.dividends)
const unidade = computed(() => (props.a.kind === 'fii' || props.a.kind === 'etf' ? 'cota' : 'ação'))
const frequencia = computed(() => div.value?.rows.find((r) => r.l === 'Frequência')?.v ?? null)
const pctDoDia = computed(() => pctDaLinhaDoDia(props.a.hero.changeLine))
const negativo = (s: string) => /^[-−]/.test(s.trim())
const quantos = computed(() => [teto.value, div.value].filter(Boolean).length + 1)

/** Preço, variação do dia e de 12 meses, DY; sem DY (ETF), o que o gráfico já trazia */
const numeros = computed(() => {
  const out: { l: string; v: string; tom?: 'alta' | 'queda'; seta?: boolean }[] = [{ l: 'Preço', v: props.a.hero.priceFmt }]
  if (pctDoDia.value) {
    const q = props.a.hero.dir === 'down'
    out.push({ l: 'Variação no dia', v: `${q ? '▼ −' : '▲ +'}${pctDoDia.value}`, tom: q ? 'queda' : 'alta' })
  }
  if (props.var12) {
    const q = negativo(props.var12)
    out.push({ l: 'Variação 12 meses', v: `${q ? '▼ ' : '▲ '}${props.var12.replace(/^-/, '−')}`, tom: q ? 'queda' : 'alta' })
  }
  const dy = props.linhas.find((r) => r.l === 'Dividend Yield')
  if (dy) out.push({ l: 'Dividend yield', v: dy.v })
  // sozinho na fileira (ETF, papel sem proventos), o cartão leva todos os números do gráfico (ISIN, início do fundo…)
  const max = quantos.value === 1 ? (props.a.kind === 'etf' ? Infinity : 6) : 4
  const tem = new Set(out.map((n) => n.l.toLowerCase()))
  for (const r of props.linhas) {
    if (out.length >= max) break
    if (r.l === 'Dividend Yield' || r.l === 'Valor de Mercado' || tem.has(r.l.toLowerCase())) continue
    out.push({ l: r.l, v: r.v })
  }
  return out
})
</script>

<template>
  <div class="aca" :class="`aca--${quantos}`">
    <article v-if="teto" class="aca__cartao" aria-labelledby="aca-teto">
      <div class="aca__cab"><h2 id="aca-teto" class="aca__h">Preço teto</h2><span class="aca__nota">Bazin, {{ teto.yieldPct }}% ao ano</span></div>
      <div class="aca__mola" />
      <p class="aca__valor">
        <span class="aca__grande">{{ reais2(teto.valor) }}</span>
        <span v-if="distancia" class="aca__selo" :class="`aca__selo--${distancia.lado}`">{{ distancia.texto }}</span>
      </p>
      <div class="aca__mola" />
      <p class="aca__pe"><NuxtLink :to="teto.href" class="aca__link">Calcular o preço teto da {{ t }}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></NuxtLink></p>
    </article>

    <article v-if="div" class="aca__cartao" aria-labelledby="aca-prov">
      <div class="aca__cab"><h2 id="aca-prov" class="aca__h">Proventos</h2></div>
      <div class="aca__mola" />
      <p v-if="div.sum12 > 0" class="aca__soma">{{ reais2(div.sum12) }} por {{ unidade }} <span>em 12 meses</span></p>
      <p v-else class="aca__soma aca__soma--sem">{{ div.subtitle }}</p>
      <p v-if="div.proximo" class="aca__caixa">
        <span class="aca__ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg></span>
        <b>Próximo: {{ reaisDoProvento(div.proximo.valor) }} em {{ diaMesDoProvento(div.proximo.pagamento) }}</b>
      </p>
      <p v-else-if="frequencia" class="aca__caixa">
        <span class="aca__ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg></span>
        <b>Frequência: {{ frequencia.toLowerCase() }}</b>
      </p>
      <div class="aca__mola" />
      <p class="aca__pe"><NuxtLink to="/dividendos/agenda" class="aca__link">Ver a agenda de dividendos<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></NuxtLink></p>
    </article>

    <article class="aca__cartao aca__cartao--numeros" aria-labelledby="aca-num">
      <div class="aca__cab"><h2 id="aca-num" class="aca__h">Números da {{ t }}</h2></div>
      <dl class="aca__dl">
        <div v-for="n in numeros" :key="n.l" class="aca__linha">
          <dt>{{ n.l }}</dt>
          <dd :class="n.tom ? `aca__${n.tom}` : ''">{{ n.v }}</dd>
        </div>
      </dl>
    </article>
  </div>
</template>

<style scoped>
/* A1Ativo: três cartões brancos (raio 20, o anel e a sombra dos cartões da moldura), 14px entre eles */
.aca { --aca-fio: color-mix(in srgb, var(--nu-lateral-fio) 62%, var(--nu-white)); display: grid; grid-template-columns: 1fr 1.08fr 1fr; gap: 14px; align-items: stretch; }
.aca--2 { grid-template-columns: 1fr 1fr; }
.aca--1 { grid-template-columns: minmax(0, 1fr); }
/* sozinho, o cartão ocupa a fileira e os números correm em duas colunas */
.aca--1 .aca__dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; border-bottom: 0; }
.aca__cartao { display: flex; flex-direction: column; gap: 14px; padding: 20px; border-radius: 20px; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); min-width: 0; }
.aca__cartao--numeros { gap: 10px; }
.aca__cab { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.aca__h { margin: 0; font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-ink); }
.aca__nota { font-size: 13px; color: var(--nu-gray); }
.aca__mola { flex: 1; }
.aca__valor { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin: 0; }
.aca__grande { font-size: 36px; font-weight: var(--nu-w-texto); letter-spacing: -0.035em; line-height: 1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aca__selo { display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: var(--nu-r-pill); font-size: 13px; font-weight: var(--nu-w-medio); white-space: nowrap; }
.aca__selo--abaixo, .aca__selo--no { background: var(--nu-green-bg); color: var(--nu-green-text); }
.aca__selo--acima { background: var(--nu-red-bg); color: var(--nu-red-text); }
.aca__soma { margin: 0; font-size: 24px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aca__soma span { color: var(--nu-gray); }
.aca__soma--sem { font-size: 17px; letter-spacing: -0.01em; line-height: 1.35; color: var(--nu-gray); }
.aca__caixa { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 12px; border-radius: 14px; background: var(--nu-lateral); font-size: 14px; line-height: 1.3; }
.aca__caixa b { font-weight: var(--nu-w-medio); }
.aca__ic { width: 30px; height: 30px; flex: none; border-radius: 10px; background: var(--nu-green-bg); color: var(--nu-green-text); display: flex; align-items: center; justify-content: center; }
.aca__pe { margin: 0; border-top: 1px solid var(--aca-fio); padding-top: 10px; }
.aca__link { display: inline-flex; align-items: center; gap: 2px; min-height: 28px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-blue); border-radius: 6px; }
.aca__link svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.aca__link:hover { color: var(--nu-blue-text); }
.aca__link:hover svg { transform: translateX(2px); }
.aca__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.aca__dl { margin: 4px 0 0; display: flex; flex-direction: column; border-bottom: 1px solid var(--aca-fio); }
.aca__linha { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; border-top: 1px solid var(--aca-fio); }
.aca__linha dt { font-size: 14px; color: var(--nu-gray); }
.aca__linha dd { margin: 0; font-size: 15.5px; font-weight: var(--nu-w-medio); white-space: nowrap; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aca__linha dd.aca__alta { color: var(--nu-green-text); }
.aca__linha dd.aca__queda { color: var(--nu-red-text); }
@media (max-width: 1023px) {
  .aca, .aca--2 { grid-template-columns: minmax(0, 1fr); }
  .aca--1 .aca__dl { grid-template-columns: minmax(0, 1fr); }
  .aca__cartao { gap: 12px; }
  .aca__mola { display: none; }
  .aca__soma { font-size: 22px; }
  .aca__grande { font-size: 34px; }
}
@media (prefers-reduced-motion: reduce) { .aca__link svg { transition: none; } }
</style>
