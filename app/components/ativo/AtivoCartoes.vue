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
    <article v-if="teto" class="nu-cartao-b aca__cartao" aria-labelledby="aca-teto">
      <div class="aca__cab"><h2 id="aca-teto" class="aca__h">Preço teto</h2><span class="aca__nota">Bazin, {{ teto.yieldPct }}% ao ano</span></div>
      <div class="aca__mola" />
      <p class="aca__valor">
        <span class="aca__grande">{{ reais2(teto.valor) }}</span>
        <NuSelo v-if="distancia" :tom="distancia.lado === 'acima' ? 'vermelho' : 'verde'">{{ distancia.texto }}</NuSelo>
      </p>
      <div class="aca__mola" />
      <p class="aca__pe"><NuxtLink :to="teto.href" class="nu-secao__mais nu-secao__mais--p">Calcular o preço teto da {{ t }}</NuxtLink></p>
    </article>

    <article v-if="div" class="nu-cartao-b aca__cartao" aria-labelledby="aca-prov">
      <div class="aca__cab"><h2 id="aca-prov" class="aca__h">Proventos</h2></div>
      <div class="aca__mola" />
      <p v-if="div.sum12 > 0" class="aca__soma">{{ reais2(div.sum12) }} por {{ unidade }} <span>em 12 meses</span></p>
      <p v-else class="aca__soma aca__soma--sem">{{ div.subtitle }}</p>
      <p v-if="div.proximo" class="nu-painel aca__caixa">
        <span class="aca__ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg></span>
        <b>Próximo: {{ reaisDoProvento(div.proximo.valor) }} em {{ diaMesDoProvento(div.proximo.pagamento) }}</b>
      </p>
      <p v-else-if="frequencia" class="nu-painel aca__caixa">
        <span class="aca__ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg></span>
        <b>Frequência: {{ frequencia.toLowerCase() }}</b>
      </p>
      <div class="aca__mola" />
      <p class="aca__pe"><NuxtLink to="/dividendos/agenda" class="nu-secao__mais nu-secao__mais--p">Ver a agenda de dividendos</NuxtLink></p>
    </article>

    <article class="nu-cartao-b aca__cartao aca__cartao--numeros" aria-labelledby="aca-num">
      <div class="aca__cab"><h2 id="aca-num" class="aca__h">Números da {{ t }}</h2></div>
      <dl class="nu-pares nu-pares--compacta aca__dl" :class="{ 'nu-pares--2': quantos === 1 }">
        <div v-for="n in numeros" :key="n.l">
          <dt>{{ n.l }}</dt>
          <dd :class="n.tom ? `aca__${n.tom}` : ''">{{ n.v }}</dd>
        </div>
      </dl>
    </article>
  </div>
</template>

<style scoped>
/* A1Ativo, na língua da base (segunda passada, 08/12/2026): três cartões brancos
   (.nu-cartao-b, raio 24, respiro 24, 12 entre eles), o selo é o NuSelo, a caixa
   do próximo provento é o .nu-painel, os números são a .nu-pares e o "Ver" é a
   .nu-secao__mais (o chevron é da classe). */
.aca { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr) minmax(0, 1fr); gap: 12px; align-items: stretch; }
.aca--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.aca--1 { grid-template-columns: minmax(0, 1fr); }
.aca__cartao { display: flex; flex-direction: column; gap: 14px; padding: 24px; min-width: 0; }
.aca__cartao--numeros { gap: 8px; }
.aca__cab { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.aca__h { margin: 0; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; color: var(--nu-ink); }
.aca__nota { font-size: 13px; color: var(--nu-gray); }
.aca__mola { flex: 1; }
.aca__valor { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin: 0; }
.aca__grande { font-size: 36px; font-weight: var(--nu-w-texto); letter-spacing: -0.035em; line-height: 1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aca__soma { margin: 0; font-size: 24px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; color: var(--nu-ink); font-variant-numeric: tabular-nums; }
.aca__soma span { color: var(--nu-gray); }
.aca__soma--sem { font-size: 17px; letter-spacing: -0.01em; line-height: 1.35; color: var(--nu-gray); }
.aca__caixa { display: flex; align-items: center; gap: 10px; margin: 0; padding: 12px 16px; font-size: 14px; line-height: 1.3; }
.aca__caixa b { font-weight: var(--nu-w-medio); }
.aca__ic { flex: none; display: flex; color: var(--nu-gray); }
.aca__pe { margin: 0; border-top: 1px solid var(--nu-cartao-fio); padding-top: 6px; }
.aca__dl { border-bottom: 1px solid var(--nu-cartao-fio); }
.aca__dl > div:first-child { border-top: 1px solid var(--nu-cartao-fio); }
.aca--1 .aca__dl > div:nth-child(2) { border-top: 1px solid var(--nu-cartao-fio); }
.aca__dl dd { white-space: nowrap; }
.aca__dl dd.aca__alta { color: var(--nu-green-text); }
.aca__dl dd.aca__queda { color: var(--nu-red-text); }
@media (max-width: 1023px) {
  .aca, .aca--2 { grid-template-columns: minmax(0, 1fr); }
  .aca--1 .aca__dl { grid-template-columns: minmax(0, 1fr); }
  .aca__cartao { gap: 12px; padding: 20px; }
  .aca__mola { display: none; }
  .aca__soma { font-size: 22px; }
  .aca__grande { font-size: 34px; }
}
</style>
