<script setup lang="ts">
import type { LinhaDoResultado, ResultadoDaCarteira } from '~/utils/resultadoDaCarteira'
import { reaisComSinal } from '~/utils/resultadoDaCarteira'
import { pctComSinal } from '~/utils/diaDaCarteira'
import DocSecao from '~/components/carteira/doc/DocSecao.vue'
import DocPainel from '~/components/carteira/doc/DocPainel.vue'

const props = defineProps<{ resultado: ResultadoDaCarteira }>()
const { mask } = useHiddenValues()
const linhas = computed(() => [...props.resultado.sobem, ...props.resultado.caem])
const maior = computed(() => Math.max(...linhas.value.map((l) => Math.abs(l.diaPct ?? 0)), 0.01))
const larg = (l: LinhaDoResultado) => `${Math.max(4, (Math.abs(l.diaPct ?? 0) / maior.value) * 100)}%`
const nomeDe = (l: LinhaDoResultado) => (l.ticker.length > 8 ? l.nome : l.ticker)
const hrefDe = (l: LinhaDoResultado) => (l.classe === 'TREASURY' || l.classe === 'FIXED_INCOME' ? null : `/asset/${l.ticker}`)
const Link = resolveComponent('NuxtLink')

const saldo = computed(() => props.resultado.linhas.reduce((s,l) => s + (l.diaValor ?? 0), 0))
</script>

<template>
  <DocSecao titulo="Quem mexeu hoje" id-titulo="vmx-t">

    <DocPainel rotulo="Investimento">
      <template #colunas><span class="vmx__c vmx__c--pct">Hoje</span><span class="vmx__c vmx__c--rs">Em reais</span></template>
      <ul class="vmx__lista">
        <li v-for="l in linhas" :key="l.ticker" class="vmx__linha">
          <component :is="hrefDe(l) ? Link : 'span'" :to="hrefDe(l) ?? undefined" class="vmx__nome">
            <span class="vmx__n">{{ l.nome && l.nome !== l.ticker ? l.nome : nomeDe(l) }}</span>
            <span v-if="l.nome && l.nome !== l.ticker && l.ticker.length <= 8" class="vmx__tk">{{ l.ticker }}</span>
          </component>
          <span class="vmx__eixo" aria-hidden="true">
            <span class="vmx__lado vmx__lado--e"><i v-if="(l.diaPct ?? 0) < 0" class="vmx__b vmx__b--cai" :style="{ width: larg(l) }" /></span>
            <span class="vmx__lado vmx__lado--d"><i v-if="(l.diaPct ?? 0) >= 0" class="vmx__b vmx__b--sobe" :style="{ width: larg(l) }" /></span>
          </span>
          <span class="vmx__pct" :class="(l.diaPct ?? 0) < 0 ? 'vmx__pct--cai' : 'vmx__pct--sobe'">{{ l.diaPct != null ? pctComSinal(l.diaPct) : '' }}</span>
          <span class="vmx__rs">{{ l.diaValor != null ? mask(reaisComSinal(l.diaValor)) : '' }}</span>
        </li>
      </ul>
    </DocPainel>
    <p class="vmx__par">Resultado do dia <b>{{ mask(reaisComSinal(saldo)) }}</b></p>
  </DocSecao>
</template>

<style scoped>
.vmx__par { display: flex; align-items: center; justify-content: space-between; font-size: 16px; line-height: 1.45; margin: 0; color: var(--nu-hn-cinza); }
.vmx__par b { font: 300 clamp(26px,5cqi,34px)/1 var(--nu-hn-serifa); letter-spacing: -.035em; color: var(--nu-hn-tinta); }
.vmx__c { text-align: right; }
.vmx__c--pct { width: 84px; }
.vmx__c--rs { width: 96px; }
.vmx__lista { margin: 0; padding: 0; list-style: none; }
.vmx__linha { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 2fr) 84px 96px; align-items: center; min-height: 50px; font-variant-numeric: tabular-nums; }
.vmx__nome { display: flex; align-items: baseline; gap: 10px; min-width: 0; color: var(--nu-ink); text-decoration: none; }
a.vmx__nome:hover .vmx__n { text-decoration: underline; text-underline-offset: 3px; }
.vmx__n { overflow: hidden; font-size: 16px; text-overflow: ellipsis; white-space: nowrap; }
.vmx__tk { flex: none; color: var(--nu-gray); font-size: 12.5px; }
.vmx__eixo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.vmx__lado { display: flex; align-items: center; height: 22px; }
.vmx__lado--e { justify-content: flex-end; padding-right: 3px; border-right: 1px solid var(--nu-borda-campo, var(--nu-line)); }
.vmx__lado--d { padding-left: 3px; }
.vmx__b { display: block; height: 6px; border-radius: 3px; }
.vmx__b--sobe { background: var(--nu-green); }
.vmx__b--cai { background: var(--nu-red); }
.vmx__pct { font-size: 15.5px; text-align: right; }
.vmx__pct--sobe { color: var(--nu-green-text); }
.vmx__pct--cai { color: var(--nu-red-text); }
.vmx__rs { color: var(--nu-gray); font-size: 14px; text-align: right; }
/* O eixo passa para baixo dos valores nas menores larguras. */
@container secao (max-width: 620px) {
  .vmx__linha { grid-template-columns: minmax(0, 1fr) minmax(54px,24%) 76px 84px; min-height: 54px; }
  .vmx__lado { height: 16px; }
  .vmx__c--pct { width: 76px; }
  .vmx__c--rs { width: 84px; }
  .vmx__tk { display: none; }
  .vmx__n { white-space: normal; font-size: 15px; }
}
@container secao (max-width: 360px) {
  .vmx__c--pct { width: 58px; }
  .vmx__c--rs { width: 68px; }
  .vmx__linha { grid-template-columns: minmax(0,1fr) 58px 68px; padding-block: 7px; }
  .vmx__eixo { grid-area: 2 / 1 / 3 / 4; }
  .vmx__lado { height: 12px; }
  .vmx__b { height: 4px; }
  .vmx__pct, .vmx__rs { font-size: 13px; }
}
</style>
