<script setup lang="ts">
import AtivoIcone from '~/components/carteira/visao/AtivoIcone.vue'
import type { ImpactoDoPregao } from '~/utils/impactosDoPregao'
import { pctComSinal } from '~/utils/diaDaCarteira'

const props = defineProps<{ itens: ImpactoDoPregao[]; visiveis: boolean; data?: string | null }>()
const painel = useChatPainel()
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', signDisplay: 'always' })
const pontos = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3, signDisplay: 'always' })
function emPontos(p: number) {
  if (Math.abs(p) < .0005) return p > 0 ? '<0,001' : '>−0,001'
  return pontos.format(p)
}
function perguntar(i: ImpactoDoPregao) {
  const ativo = /^Tesouro\b/i.test(i.nome) ? i.nome : i.ticker
  const quando = props.data ? 'em ' + props.data.split('-').reverse().join('/') : 'no último pregão'
  painel.sobre({
    id: 'leitura:impacto', tipo: 'posicao', rotulo: ativo + ' · Impacto', rota: '/',
    texto: [
      `Contribuição de ${ativo} para a carteira ${quando}: ${emPontos(i.pontos)} pontos percentuais.`,
      i.variacao != null ? 'Variação do próprio ativo: ' + pctComSinal(i.variacao) : 'Variação do ativo indisponível.',
    ].join(' '),
  }, 'Como o peso de ' + ativo + ' influenciou o resultado da minha carteira ' + quando + '?')
}
// A escala compara as contribuições entre si, inclusive quando se anulam.
const destaques = computed(() => {
  const teto = Math.abs(props.itens[0]?.valor ?? 0)
  return props.itens.slice(0, 3).map(i => ({
    ...i,
    tesouro: /^Tesouro\b/i.test(i.nome),
    rotulo: i.ticker.length > 10 ? i.nome : i.ticker,
    largura: teto ? Math.abs(i.valor) / teto * 50 : 0,
    impacto: props.visiveis ? moeda.format(i.valor).replace('-', '−') : emPontos(i.pontos) + ' p.p.',
  }))
})
// Os pontos e espaços da unidade "p.p." ocupam menos que um algarismo.
const colunaValor = computed(() => Math.max(0, ...destaques.value.map(i => i.impacto.length)) - (props.visiveis ? 0 : 1))
</script>

<template>
  <section class="impactos" :class="{ 'impactos--longo': colunaValor > 12 }" aria-labelledby="impactos-titulo" data-clarity-mask="true" :style="{ '--digitos': colunaValor + 'ch' }">
    <h2 id="impactos-titulo">Maiores impactos do dia</h2>
    <details v-for="i in destaques" :key="i.ticker" name="impacto">
      <summary>
        <AtivoIcone :ticker="i.ticker" :classe="i.tesouro ? 'TREASURY' : ''" :tamanho="26" />
        <span class="impactos__nome"><span v-if="i.tesouro" class="impactos__tesouro">Tesouro </span>{{ i.tesouro ? i.nome.replace(/^Tesouro\s+/i, '') : i.rotulo }}</span>
        <span class="impactos__eixo" aria-hidden="true"><i :class="{ perda: i.valor < 0 }" :style="{ width: i.largura + '%' }" /></span>
        <span class="impactos__numero">{{ i.impacto }}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" /></svg>
      </summary>
      <div class="impactos__detalhe">
        <p v-if="i.variacao != null || i.nome !== i.rotulo">
          <template v-if="i.nome !== i.rotulo">{{ i.nome }}{{ i.variacao != null ? ' · ' : '' }}</template>
          <template v-if="i.variacao != null">Variação do ativo {{ pctComSinal(i.variacao) }}</template>
        </p>
        <button type="button" @click="perguntar(i)">Entender o impacto <HomeNovaSeta /></button>
      </div>
    </details>
    <small v-if="!visiveis">Contribuição de cada ativo em pontos percentuais.</small>
  </section>
</template>

<style scoped>
.impactos {
  position: relative; container: impactos / inline-size; width: min(100%, 620px, 47cqi);
  margin-top: clamp(22px, 2.2cqi, 36px);
}
h2 { font: 500 15px/1.4 var(--nu-font); color: var(--nu-hn-claro-86); margin: 0 0 8px; }
details { scroll-margin-block: 80px 96px; }
summary {
  display: grid; grid-template-columns: 26px 11em 1fr var(--digitos) 16px; align-items: center;
  gap: 10px; min-height: 46px; padding-block: 6px; list-style: none; cursor: pointer; font: 500 15px/1.3 var(--nu-font);
  position: relative;
}
summary::before {
  content: ''; position: absolute; inset: 1px -10px; border-radius: 10px; background: var(--nu-hn-claro-08); opacity: 0;
}
summary::-webkit-details-marker { display: none; }
summary:focus-visible, button:focus-visible { outline: 2px solid var(--nu-white); outline-offset: 2px; }
@media (hover: hover) { summary:hover::before { opacity: 1; } }
details[open] summary::before { opacity: 1; }
summary > svg { width: 16px; color: var(--nu-hn-claro-86); }
details[open] summary > svg { transform: rotate(180deg); }
.impactos__nome { overflow-wrap: anywhere; text-wrap: pretty; }
.impactos__numero { white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
.impactos__eixo { position: relative; height: 22px; display: flex; align-items: center; }
.impactos__eixo::before { content: ''; position: absolute; inset: 0 auto 0 50%; width: 1px; background: var(--nu-hn-claro-45); }
.impactos__eixo i {
  position: absolute; left: 50%; height: 16px; min-width: 2px; border-radius: 2px;
  background: repeating-linear-gradient(90deg, var(--nu-blue-soft) 0 3px,transparent 3px 5px); transform-origin: left;
}
.impactos__eixo .perda {
  inset-inline: auto 50%; background: repeating-linear-gradient(-90deg,var(--nu-hn-sol) 0 3px,transparent 3px 5px); transform-origin: right;
}
.impactos__detalhe { display: flex; align-items: center; flex-wrap: wrap; gap: 0 16px; padding: 6px 0 4px 36px; }
p, small { color: var(--nu-hn-claro-86); font: 400 14px/1.4 var(--nu-font); overflow-wrap: anywhere; margin: 0; }
small { display: block; margin-top: 6px; font-size: 13px; }
button { background: none; color: inherit; border: none; padding: 0; display: flex; align-items: center; gap: 8px; min-height: 44px; font: 500 14px var(--nu-font); cursor: pointer; }
button:hover { text-decoration: underline; text-underline-offset: 4px; }
.impactos :deep(.aic) { box-shadow: 0 0 0 1px var(--nu-hn-claro-45); }
@media (prefers-reduced-motion: no-preference) {
  summary::before { transition: opacity .2s; }
  summary > svg { transition: transform .2s; }
  .impactos__eixo i { animation: peso .6s var(--nu-ease-saida); }
  @keyframes peso { from { transform: scaleX(0); } }
}
@container inicio (max-width: 760px) {
  .impactos { width: 100%; margin-top: 0; }
}
@container impactos (max-width: 510px) {
  h2 { font-size: 14px; margin-bottom: 6px; }
  summary { grid-template-columns: 26px minmax(0, 1fr) 24% calc(var(--digitos) - .65ch) 16px; gap: 7px; font-size: 14px; }
  .impactos__tesouro { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .impactos__detalhe { padding-left: 33px; }
  .impactos__eixo i { height: 14px; }
}
@container impactos (max-width: 315px) {
  summary { gap: 5px; font-size: 13px; grid-template-columns: 26px minmax(0,1fr) 19% calc(var(--digitos) - .65ch) 14px; }
}
@container impactos (max-width: 370px) {
  .impactos--longo summary { grid-template-columns: 26px 1fr auto 16px; row-gap: 4px; }
  .impactos--longo .impactos__eixo { grid-area: 2/2/3/4; height: 14px; }
}
</style>
