<script setup lang="ts">
import type { ContaCdi } from '~/utils/cdi'
import type { ContaSelic } from '~/utils/selic'
import { pctRf, reaisRf, type ContaRf } from '~/utils/rendaFixa'

defineProps<{ conta: ContaCdi | ContaSelic | ContaRf; isento?: boolean; semCustodia?: boolean }>()
</script>

<template>
  <div class="resgate">
    <div>
      <h2>Do bruto ao líquido</h2>
      <p class="resgate__taxa">
        Taxa bruta de {{ pctRf(conta.taxaAnual, true) }} ao ano<template v-if="'taxaMensal' in conta">, equivalente a {{ pctRf(conta.taxaMensal, true, 3) }} ao mês</template>.
      </p>
      <slot />
    </div>
    <dl>
      <div><dt>Total investido</dt><dd>{{ reaisRf('investido' in conta ? conta.investido : conta.valor) }}</dd></div>
      <div><dt>Rendimento bruto</dt><dd>{{ reaisRf(conta.rendimentoBruto) }}</dd></div>
      <div class="resgate__total"><dt>Saldo bruto</dt><dd>{{ reaisRf(conta.bruto) }}</dd></div>
      <div v-if="conta.iof > 0">
        <dt>IOF{{ 'aliquotaIof' in conta ? ' · ' + pctRf(conta.aliquotaIof, false, 0) : ' em aportes com menos de 30 dias' }}</dt>
        <dd>− {{ reaisRf(conta.iof) }}</dd>
      </div>
      <div>
        <dt>Imposto de renda<template v-if="!isento && 'aliquotaIr' in conta"> · {{ pctRf(conta.aliquotaIr, false, 1) }}</template></dt>
        <dd>{{ isento ? 'Isento' : (conta.ir > 0 ? '− ' : '') + reaisRf(conta.ir) }}</dd>
      </div>
      <div v-if="'custodia' in conta">
        <dt>Taxa de custódia</dt>
        <dd>{{ semCustodia ? 'Desativada' : conta.custodia > 0 ? '− ' + reaisRf(conta.custodia) : 'Isento' }}</dd>
      </div>
      <div class="resgate__total"><dt>Resgate líquido</dt><dd>{{ reaisRf(conta.liquido) }}</dd></div>
      <div><dt>Rendimento líquido</dt><dd>{{ reaisRf(conta.rendimentoLiquido) }}</dd></div>
      <template v-if="'rentabilidadeLiquidaPeriodo' in conta">
        <div><dt>Taxa líquida no período</dt><dd>{{ pctRf(conta.rentabilidadeLiquidaPeriodo) }}</dd></div>
        <div><dt>Taxa líquida ao ano</dt><dd>{{ pctRf(conta.rentabilidadeLiquidaAno) }}</dd></div>
      </template>
    </dl>
  </div>
</template>

<style scoped>
.resgate { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px clamp(24px, 6vw, 96px); color: var(--nu-ink); }
.resgate h2 { margin: 0 0 12px; font: 300 clamp(26px, 2.6vw, 36px)/1.1 var(--nu-hn-serifa); letter-spacing: -.025em; }
.resgate__taxa { margin: 0 0 8px; font-size: 16px; line-height: 1.5; }
.resgate dl { margin: 0; line-height: 1.4; font-size: 15px; font-variant-numeric: tabular-nums; }
.resgate dl div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; padding: 7px 0; }
.resgate dd { margin: 0 0 0 auto; overflow-wrap: anywhere; text-align: end; }
.resgate__total { border-top: 1px solid var(--nu-line-2); margin-top: 5px; font-weight: 600; }
@media (max-width: 760px) { .resgate { grid-template-columns: minmax(0, 1fr); } }
</style>
