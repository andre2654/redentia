<script setup lang="ts">
// Seção interativa da calculadora de juros compostos. Desde 21/10/2026 os
// quatro sliders viraram uma frase ("Começo com R$ 1.000, guardo R$ 500 por
// mês por 20 anos, rendendo 11% ao ano"), no cartão CalcConta, com o "Salvar
// esta conta" à vista (sem conta, o convite na página: CadastroNaPagina; nada
// sobe sozinho desde 07/12/2026).
// 10/12/2026 (#246): o estado mora no useJurosCompostos (a página lê o mesmo
// resultado no servidor para a tabela ano a ano); a matemática é
// utils/juros-compostos.ts. Ganhou: taxa ao ano OU ao mês, prazo em anos OU
// meses, inflação (padrão 3% ao ano, a meta do CMN) para o valor em dinheiro de
// hoje, e a correção anual do aporte pela inflação. Convenção: juros mensais
// compostos, aporte no fim do mês. Os ajustes ficam nas premissas do cartão.
// Visual de antes (13/12/2026): o cartão CalcConta e o CalcNumero, como nas
// outras calculadoras; o H1 fica no CalcTopo da página.
import { brl } from './compound-math'
import type { JurosCompostosConta } from '~/composables/useJurosCompostos'
import { INFLACAO_PADRAO } from '~/composables/useJurosCompostos'
import { jcPct } from '~/utils/juros-compostos'

const props = defineProps<{
  conta: JurosCompostosConta
  eyebrow?: string
  bg?: 'white' | 'cream'
  sectionId?: string
}>()

const CAMINHO = '/calculadora/juros-compostos'

// o estado é da página (reactive): os campos escrevem nele
// eslint-disable-next-line vue/no-mutating-props
const e = props.conta.estado
const r = computed(() => props.conta.resultado)

const ehMes = computed(() => e.unidadeTaxa === 'mes')
const ehMeses = computed(() => e.unidadePrazo === 'meses')

const num = (v: number, casas = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas })
const taxaTxt = computed(() => `${num(e.taxa)}% ao ${ehMes.value ? 'mês' : 'ano'}`)
const prazoTxt = computed(() => {
  if (ehMeses.value) return `${e.prazo} ${e.prazo === 1 ? 'mês' : 'meses'}`
  return `${e.prazo} ${e.prazo === 1 ? 'ano' : 'anos'}`
})
const inflTxt = computed(() => `${num(e.inflacao)}% ao ano`)
/** a outra ponta da taxa ("= 0,87% ao mês") */
const equivalente = computed(() => ehMes.value
  ? `${jcPct(r.value.taxaAnual)} ao ano`
  : `${jcPct(r.value.taxaMensal)} ao mês`)

// atalhos neutros: valores redondos, sem nome de produto (a taxa é a pessoa quem informa)
const taxaAtalhos = computed(() => ehMes.value
  ? [0.5, 0.75, 1, 1.25].map((v) => ({ label: `${num(v)}%`, value: v }))
  : [6, 8, 10, 12].map((v) => ({ label: `${v}%`, value: v })))
const inicialAtalho = [0, 1000, 10000, 50000].map((v) => ({ label: brl(v), value: v }))
const mensalAtalho = [200, 500, 1000, 2000].map((v) => ({ label: brl(v), value: v }))
const prazoAtalhos = computed(() => ehMeses.value
  ? [6, 12, 24, 60].map((v) => ({ label: `${v} meses`, value: v }))
  : [5, 10, 20, 30].map((v) => ({ label: `${v} anos`, value: v })))

const unidadeTaxa = computed({ get: () => e.unidadeTaxa, set: (u) => props.conta.trocarTaxa(u) })
const unidadePrazo = computed({ get: () => e.unidadePrazo, set: (u) => props.conta.trocarPrazo(u) })
const opcoesTaxa = [{ valor: 'ano' as const, rotulo: 'Ao ano' }, { valor: 'mes' as const, rotulo: 'Ao mês' }]
const opcoesPrazo = [{ valor: 'anos' as const, rotulo: 'Em anos' }, { valor: 'meses' as const, rotulo: 'Em meses' }]

const resumoAjustes = computed(() => [
  `taxa ${ehMes.value ? 'ao mês' : 'ao ano'}`,
  `prazo em ${ehMeses.value ? 'meses' : 'anos'}`,
  e.inflacao > 0 ? `inflação de ${inflTxt.value}` : 'sem inflação',
  e.corrigirAporte ? 'aporte corrigido todo ano' : 'aporte fixo',
].join(' · '))

// ——— o número ———
const legenda = computed(() => `Daqui a ${prazoTxt.value}, você terá`)
const selo = computed(() => `${brl(r.value.juros)} só de juros`)
const explicacao = computed(() => {
  const base = `Você investe ${brl(r.value.investido)}.`
  if (e.inflacao > 0) return `${base} Em dinheiro de hoje, com inflação de ${inflTxt.value}, o total vale ${brl(r.value.totalHoje)}.`
  const parte = r.value.total > 0 ? (r.value.juros / r.value.total) * 100 : 0
  return `${base} Os juros respondem por ${parte.toFixed(0)}% do total.`
})

// ——— salvar, compartilhar e reabrir ———
const simLabel = computed(() => {
  const parts = []
  if (e.inicial > 0) parts.push(`${brl(e.inicial)} inicial`)
  parts.push(`${brl(e.mensal)}/mês`, prazoTxt.value, taxaTxt.value)
  return parts.join(' · ')
})
const simResult = computed<Record<string, number>>(() => ({
  total: Math.round(r.value.total),
  aportado: Math.round(r.value.investido),
  juros: Math.round(r.value.juros),
}))
const link = computed(() => `${CAMINHO}?${Object.entries(props.conta.params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => ({
  gesto: 'simulacao' as const,
  inicial: e.inicial,
  mensal: e.mensal,
  taxa: Number((r.value.taxaAnual * 100).toFixed(2)),
  anos: r.value.meses / 12,
}))

// ——— a curva: ano a ano; mês a mês até 24 meses ———
const curta = computed(() => r.value.meses <= 24)
const serie = computed(() => {
  const linhas = curta.value ? r.value.porMes : r.value.porAno
  return {
    valores: [e.inicial, ...linhas.map((l) => l.saldo)],
    investido: [e.inicial, ...linhas.map((l) => l.investido)],
  }
})
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'juros'" :bg="bg">
    <template #title><slot name="title">Calculadora de juros compostos</slot></template>
    <template #topo>
      <CalcSimSaves variant="history" calculator="juros-compostos" :format-value="brl" @apply="conta.aplicarParams" />
    </template>
    <template #frase>
      <CalcFrase>
        Começo com <CalcFraseCampo
          v-model="e.inicial" rotulo="Quanto você tem para começar" :min="0" :max="100000" :passo="500" livre
          :texto="brl(e.inicial)" prefixo="R$" :atalhos="inicialAtalho"
        />, guardo <CalcFraseCampo
          v-model="e.mensal" rotulo="Quanto você guarda por mês" :min="0" :max="10000" :passo="50" livre
          :texto="brl(e.mensal)" prefixo="R$" :atalhos="mensalAtalho"
        /> por mês por <CalcFraseCampo
          v-if="ehMeses"
          v-model="e.prazo" rotulo="Por quantos meses" :min="1" :max="480" :passo="1"
          :texto="prazoTxt" sufixo="meses" :atalhos="prazoAtalhos"
        /><CalcFraseCampo
          v-else
          v-model="e.prazo" rotulo="Por quantos anos" :min="1" :max="40" :passo="1"
          :texto="prazoTxt" sufixo="anos" :atalhos="prazoAtalhos"
        />, rendendo <CalcFraseCampo
          v-if="ehMes"
          v-model="e.taxa" rotulo="Rendimento por mês" :min="0" :max="3" :passo="0.05" :casas="2" livre
          :texto="taxaTxt" sufixo="% ao mês" :atalhos="taxaAtalhos"
        /><CalcFraseCampo
          v-else
          v-model="e.taxa" rotulo="Rendimento por ano" :min="0" :max="30" :passo="0.25" :casas="2" livre
          :texto="taxaTxt" sufixo="% ao ano" :atalhos="taxaAtalhos"
        />
      </CalcFrase>
    </template>

    <template #resultado>
      <CalcNumero :legenda="legenda" :valor="brl(r.total)" :selo="selo" :explica="explicacao" />
    </template>

    <template #acoes>
      <CalcSimSaves
        variant="save" calculator="juros-compostos" :caminho="CAMINHO"
        :params="conta.params" :label="simLabel" :result="simResult" :folha="folhaConta"
      >
        <CalcCompartilhar :link="link" titulo="A minha conta de juros compostos, na Aportou" />
      </CalcSimSaves>
    </template>

    <template #grafico>
      <CalcCurva
        :valores="serie.valores"
        :secundaria="serie.investido"
        :rotulo-fim="`${brlCurto(r.total)} em ${prazoTxt}`"
        :rotulos="['hoje', `daqui a ${prazoTxt}`]"
        legenda-secundaria="o que você investiu"
      />
    </template>

    <template #premissas>
      <CalcPremissas nome="Ajustes" :resumo="resumoAjustes" abrir="Taxa ao mês, prazo em meses e inflação" fechar="Fechar ajustes" @restaurar="conta.restaurar">
        <div class="cpr-item">
          <p class="jcc__rotulo">A taxa é</p>
          <NuTrilho v-model="unidadeTaxa" :opcoes="opcoesTaxa" rotulo="A taxa é ao ano ou ao mês" tamanho="p" />
          <p class="jcc__dica">{{ taxaTxt }} equivale a {{ equivalente }}.</p>
        </div>
        <div class="cpr-item">
          <p class="jcc__rotulo">O prazo é</p>
          <NuTrilho v-model="unidadePrazo" :opcoes="opcoesPrazo" rotulo="O prazo é em anos ou em meses" tamanho="p" />
          <p class="jcc__dica">Até 24 meses, a tabela mostra mês a mês.</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="e.inflacao" label="Inflação" :min="0" :max="15" :step="0.25" :value-text="inflTxt" />
          <p class="jcc__dica">Padrão: {{ INFLACAO_PADRAO }}% ao ano, a meta de inflação do Conselho Monetário Nacional. Só muda o valor em dinheiro de hoje e a correção do aporte.</p>
        </div>
        <div class="cpr-item">
          <div class="jcc__linha">
            <p class="jcc__rotulo">Corrigir o aporte pela inflação</p>
            <NuToggle v-model="e.corrigirAporte" aria-label="Corrigir o aporte pela inflação uma vez por ano" />
          </div>
          <p class="jcc__dica">O aporte sobe pela inflação uma vez por ano, do 13º mês em diante.</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <dl class="jcc__pares" aria-live="polite">
        <div><dt>Valor final</dt><dd>{{ brl(r.total) }}</dd></div>
        <div><dt>Total investido</dt><dd>{{ brl(r.investido) }}</dd></div>
        <div><dt>Total em juros</dt><dd>{{ brl(r.juros) }}</dd></div>
        <div><dt>Valor final em dinheiro de hoje</dt><dd>{{ e.inflacao > 0 ? brl(r.totalHoje) : 'sem inflação' }}</dd></div>
      </dl>
      <p class="jcc__nota">Juros compostos todo mês; o aporte entra no fim de cada mês. {{ taxaTxt }} equivale a {{ equivalente }}.</p>
    </template>
  </CalcConta>
</template>

<style scoped>
.jcc__rotulo { margin: 0 0 10px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.4; }
.jcc__dica { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.jcc__linha { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; }
.jcc__linha .jcc__rotulo { margin: 0; }
/* os quatro números da conta, em dois por linha (um por linha no celular) */
.jcc__pares { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; }
.jcc__pares > div { padding: 14px 16px; border-radius: var(--nu-r-tile); background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
.jcc__pares dt { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }
.jcc__pares dd { margin: 4px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.jcc__nota { margin: 12px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
@media (max-width: 560px) {
  .jcc__pares { grid-template-columns: minmax(0, 1fr); }
}
</style>
