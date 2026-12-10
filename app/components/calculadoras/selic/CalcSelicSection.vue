<script setup lang="ts">
// A conta de /calculadora/selic: quanto rende o Tesouro Selic com valor
// inicial e aporte mensal, líquido de IR, IOF e custódia. A matemática está em
// utils/selic.ts (testada em tests/selic.test.ts); aqui só os campos, o número
// do azul e as tabelas. A Selic, o CDI e a poupança vêm de
// /api/quanto-rende/taxas (SGS do Banco Central, a mesma rota de
// /calculadora/cdi). Sem a série, o campo abre com um número de exemplo, dito
// como exemplo.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi, simularCdi } from '~/utils/cdi'
import { MESES_MAX_SELIC, evolucaoSelic, poupancaComAportes, simularSelic } from '~/utils/selic'

const props = defineProps<{ sectionId?: string; trilha: { name: string; path: string }[] }>()
const route = useRoute()

/** a Selic de exemplo quando o Banco Central não responde (não é dado) */
const SELIC_EXEMPLO = 14

const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)

const nf = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(n)
const dataBr = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

const selicDoBc = computed(() => taxas.value?.selicAnual ?? null)

type Unidade = 'meses' | 'anos'
type Custodia = 'com' | 'sem'

// os campos são texto (aceitam vírgula); a conta lê o número
const inicialTxt = ref('10.000')
const mensalTxt = ref('500')
const prazoTxt = ref('2')
const unidade = ref<Unidade>('anos')
const adicionalTxt = ref('0')
const custodiaSel = ref<Custodia>('com')
const selicTxt = ref(nf(selicDoBc.value ?? SELIC_EXEMPLO))

function txt(v: unknown): string {
  const raw = Array.isArray(v) ? v[0] : v
  return typeof raw === 'string' ? raw.trim() : ''
}
function lerQuery() {
  const q = route.query
  const inicial = numeroBrRf(txt(q.valor), true)
  if (Number.isFinite(inicial) && inicial >= 0) inicialTxt.value = nf(inicial)
  const mensal = numeroBrRf(txt(q.aporte), true)
  if (Number.isFinite(mensal) && mensal >= 0) mensalTxt.value = nf(mensal)
  const prazo = numeroBrRf(txt(q.prazo))
  if (Number.isFinite(prazo) && prazo > 0) prazoTxt.value = nf(prazo)
  const u = txt(q.unidade)
  if (u === 'meses' || u === 'anos') unidade.value = u
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'selic')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})

const inicial = computed(() => numeroBrRf(inicialTxt.value, true))
const mensal = computed(() => numeroBrRf(mensalTxt.value, true))
const meses = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(unidade.value === 'anos' ? n * 12 : n)
})
const adicional = computed(() => {
  const n = numeroBrRf(adicionalTxt.value)
  return Number.isFinite(n) ? n : Number.NaN
})
const selicAnual = computed(() => numeroBrRf(selicTxt.value))

const entrada = computed(() => ({
  inicial: Number.isFinite(inicial.value) ? inicial.value : 0,
  mensal: Number.isFinite(mensal.value) ? mensal.value : 0,
  meses: meses.value,
  selicAnual: selicAnual.value,
  adicional: adicional.value,
  custodia: custodiaSel.value === 'com',
}))
const conta = computed(() => simularSelic(entrada.value))
const evolucao = computed(() => evolucaoSelic(entrada.value))

// para comparar: a poupança e um CDB a 100% do CDI, com o mesmo dinheiro
const poupanca = computed(() => {
  const t = taxas.value?.poupancaMensal
  if (t == null) return null
  return poupancaComAportes(entrada.value.inicial, entrada.value.mensal, meses.value, t)
})
const cdb100 = computed(() => {
  const cdi = taxas.value?.cdiAnual
  if (cdi == null) return null
  return simularCdi({ inicial: entrada.value.inicial, mensal: entrada.value.mensal, meses: meses.value, percentual: 100, cdiAnual: cdi, isento: false })
})

const prazoEscrito = computed(() => mesesPorExtensoCdi(meses.value))
const aplicadoEscrito = computed(() => {
  const partes: string[] = []
  if (entrada.value.inicial > 0) partes.push(reaisRf(entrada.value.inicial))
  if (entrada.value.mensal > 0) partes.push(`${reaisRf(entrada.value.mensal)} por mês`)
  return partes.join(' mais ')
})
const taxaEscrita = computed(() => {
  const a = adicional.value
  if (!Number.isFinite(a) || a === 0) return 'Selic'
  return `Selic ${a > 0 ? 'mais' : 'menos'} ${nf(Math.abs(a), 4)}% ao ano`
})

const opcoesUnidade = [
  { valor: 'meses' as const, rotulo: 'Meses' },
  { valor: 'anos' as const, rotulo: 'Anos' },
]
const opcoesCustodia = [
  { valor: 'com' as const, rotulo: 'Com custódia' },
  { valor: 'sem' as const, rotulo: 'Sem custódia' },
]

// o número do azul
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  const custodia = c.custodia > 0 ? `, mais ${reaisRf(c.custodia)} de taxa de custódia` : ''
  return {
    legenda: `${aplicadoEscrito.value} no Tesouro Selic por ${prazoEscrito.value}, líquido:`,
    valor: reaisRf(c.liquido),
    selo: `${reaisRf(c.investido)} investidos, ${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} de rendimento líquido`,
    tom: 'ok' as const,
    explica: `A ${taxaEscrita.value} dá ${pctRf(c.taxaAnual, true)} ao ano, ou ${pctRf(c.taxaMensal, true)} ao mês. ${reaisRf(c.ir + c.iof)} de imposto, alíquota média de ${pctRf(c.aliquotaMediaIr, false, 1)} sobre o rendimento${custodia}.`,
  }
})

const pergunta = computed(() => (conta.value
  ? `Por que ${aplicadoEscrito.value} no Tesouro Selic viram ${reaisRf(conta.value.liquido)} líquidos em ${prazoEscrito.value}?`
  : 'Como calcular quanto rende o Tesouro Selic?'))
const contexto = computed(() => contextoDaConta(
  `selic-${entrada.value.inicial}-${entrada.value.mensal}-${meses.value}-${selicAnual.value}-${adicional.value}-${custodiaSel.value}`,
  'Calculadora da Selic',
  '/calculadora/selic',
  conta.value
    ? [
        `Calculadora da Selic da Aportou: ${aplicadoEscrito.value} no Tesouro Selic, por ${prazoEscrito.value}.`,
        `Premissa: Selic de ${nf(selicAnual.value)}% ao ano, taxa do título ${nf(adicional.value, 4)}% ao ano acima da Selic. Aporte no fim de cada mês; IR por aplicação, pela tabela regressiva; custódia de 0,20% ao ano sobre o que passa de R$ 10.000${custodiaSel.value === 'com' ? '' : ' (desligada nesta conta)'}.`,
        `Investido ${reaisRf(conta.value.investido)}, bruto ${reaisRf(conta.value.bruto)}, IOF ${reaisRf(conta.value.iof)}, IR ${reaisRf(conta.value.ir)}, custódia ${reaisRf(conta.value.custodia)}, líquido ${reaisRf(conta.value.liquido)}.`,
      ]
    : ['Calculadora da Selic da Aportou, sem números válidos ainda.'],
))
const sugestoes = [
  { texto: 'Qual a diferença entre a Selic e o CDI?' },
  { texto: 'Quando a taxa de custódia do Tesouro Selic é cobrada?' },
  { texto: 'Por que o IR é maior nos aportes mais novos?' },
]

const colunasEvolucao = [
  'Resgate em',
  { rotulo: 'Investido', celular: 'some' as const },
  { rotulo: 'Bruto', celular: 'some' as const },
  { rotulo: 'Imposto e custódia', celular: 'some' as const },
  'Líquido',
]
const linhasEvolucao = computed(() => evolucao.value.map((l) => [
  mesesPorExtensoCdi(l.mes),
  reaisRf(l.investido),
  reaisRf(l.bruto),
  reaisRf(l.descontos),
  reaisRf(l.liquido),
]))

const fonteSelic = computed(() => {
  const t = taxas.value
  if (!t || selicDoBc.value == null) return `${nf(SELIC_EXEMPLO)}% ao ano é um exemplo: o Banco Central não respondeu agora. Troque pela Selic de hoje.`
  return `${nf(t.selicAnual)}% ao ano, série ${t.selicSerie} do SGS do Banco Central, dado de ${dataBr(t.selicData)}. A Selic muda; a conta supõe que ela fica igual no prazo todo.`
})
</script>

<template>
  <CalcPaginaAzul :section-id="sectionId ?? 'selic'"
    :trilha="trilha" :numero="numeroDoAzul"
    :pergunta="pergunta" :contexto="contexto" :sugestoes="sugestoes"
  >
    <template #h1><slot name="h1" /></template>
    <template v-if="$slots.apoio" #apoio><slot name="apoio" /></template>
    <template #title>Calculadora da Selic</template>
    <template #numero-vazio>
      <p role="alert">Informe um valor inicial ou um aporte mensal e um prazo de 1 a {{ MESES_MAX_SELIC / 12 }} anos para ver o líquido.</p>
    </template>

    <template #frase>
      <form class="sel__campos" novalidate @submit.prevent>
        <div class="sel__campo">
          <label for="sel-inicial" class="sel__rotulo">Valor inicial</label>
          <div class="nu-campo-moeda">
            <span class="nu-campo-moeda__prefixo">R$</span>
            <input id="sel-inicial" v-model="inicialTxt" class="nu-campo" inputmode="decimal" autocomplete="off" :aria-invalid="!(inicial >= 0)">
          </div>
        </div>
        <div class="sel__campo">
          <label for="sel-mensal" class="sel__rotulo">Aporte mensal</label>
          <div class="nu-campo-moeda">
            <span class="nu-campo-moeda__prefixo">R$</span>
            <input id="sel-mensal" v-model="mensalTxt" class="nu-campo" inputmode="decimal" autocomplete="off" :aria-invalid="!(mensal >= 0)">
          </div>
          <p class="sel__porque">Entra no fim de cada mês. Deixe 0 para só o valor inicial.</p>
        </div>
        <div class="sel__campo">
          <label for="sel-prazo" class="sel__rotulo">Prazo</label>
          <div class="sel__linha">
            <input id="sel-prazo" v-model="prazoTxt" class="nu-campo sel__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!(meses >= 1 && meses <= MESES_MAX_SELIC)">
            <NuTrilho v-model="unidade" :opcoes="opcoesUnidade" rotulo="Unidade do prazo" />
          </div>
          <p class="sel__porque">{{ nf(meses, 0) }} {{ meses === 1 ? 'mês' : 'meses' }}.</p>
        </div>
        <div class="sel__campo">
          <label for="sel-adicional" class="sel__rotulo">Taxa acima da Selic (% ao ano)</label>
          <input id="sel-adicional" v-model="adicionalTxt" class="nu-campo sel__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!Number.isFinite(adicional)">
          <p class="sel__porque">A taxa que aparece na compra do título, como 0,08. Deixe 0 para só a Selic.</p>
        </div>
        <div class="sel__campo sel__campo--inteiro">
          <span id="sel-custodia" class="sel__rotulo">Taxa de custódia da B3</span>
          <NuTrilho v-model="custodiaSel" :opcoes="opcoesCustodia" aria-labelledby="sel-custodia" />
          <p class="sel__porque">0,20% ao ano só sobre o que passar de R$ 10.000 em Tesouro Selic.</p>
        </div>
      </form>
    </template>

    <template #grafico>
      <div class="sel__quadro">
        <h3 class="sel__quadro-titulo">A conta do Tesouro Selic</h3>
        <table v-if="conta" class="nu-tabela nu-tabela--p nu-tabela--chave-valor sel__tabela">
          <caption class="nu-sr-only">Taxa, valor investido, imposto, custódia e líquido</caption>
          <tbody>
            <tr><th scope="row">Taxa ao ano</th><td class="nu-tabela__num">{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Taxa ao mês</th><td class="nu-tabela__num">{{ pctRf(conta.taxaMensal, true, 3) }}</td></tr>
            <tr><th scope="row">Total investido</th><td class="nu-tabela__num">{{ reaisRf(conta.investido) }}</td></tr>
            <tr><th scope="row">Valor bruto</th><td class="nu-tabela__num">{{ reaisRf(conta.bruto) }}</td></tr>
            <tr v-if="conta.iof > 0"><th scope="row">IOF dos aportes com menos de 30 dias</th><td class="nu-tabela__num">− {{ reaisRf(conta.iof) }}</td></tr>
            <tr><th scope="row">IR</th><td class="nu-tabela__num">− {{ reaisRf(conta.ir) }}</td></tr>
            <tr><th scope="row">Taxa de custódia</th><td class="nu-tabela__num">{{ conta.custodia > 0 ? `− ${reaisRf(conta.custodia)}` : 'Isenta' }}</td></tr>
            <tr class="nu-tabela__total"><th scope="row">Valor líquido</th><td class="nu-tabela__num">{{ reaisRf(conta.liquido) }}</td></tr>
            <tr><th scope="row">Rendimento líquido</th><td class="nu-tabela__num">{{ reaisRf(conta.rendimentoLiquido) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="sel__nota">Sem conta ainda: confira os valores e o prazo.</p>
      </div>
    </template>

    <template #premissas>
      <fieldset class="sel__premissas">
        <legend class="sel__premissas-titulo">O indicador da conta</legend>
        <div class="sel__campo sel__campo--estreito">
          <label for="sel-selic" class="sel__rotulo">Selic (% ao ano)</label>
          <input id="sel-selic" v-model="selicTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
          <p class="sel__porque">{{ fonteSelic }}</p>
        </div>
      </fieldset>
    </template>

    <template #depois>
      <p v-if="conta && (poupanca != null || cdb100)" class="sel__equivale">
        Com o mesmo dinheiro e o mesmo prazo,
        <template v-if="poupanca != null">a poupança chegaria a <strong>{{ reaisRf(poupanca) }}</strong></template><template v-if="poupanca != null && cdb100"> e </template>
        <template v-if="cdb100">um CDB a 100% do CDI, a <strong>{{ reaisRf(cdb100.liquido) }}</strong> líquidos</template>.
      </p>
      <NuTabelaCartao
        v-if="linhasEvolucao.length"
        solto class="sel__evolucao"
        titulo="Quanto você teria se resgatasse antes"
        :apoio="`O resgate em cada ${meses <= 24 ? 'mês' : 'ano'}, com o IR de cada aplicação pela idade dela naquele dia e a custódia até ali.`"
        :colunas="colunasEvolucao" :linhas="linhasEvolucao" :forte="4" :visiveis="12"
      />
      <p class="sel__nota">
        O Tesouro Selic rende a Selic de cada dia útil mais a taxa da compra, e o prazo conta em dias corridos sobre 365.
        Cada aporte tem o próprio prazo: o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação.
        A conta não inclui a variação do preço do título antes do vencimento nem taxa de corretora.
        É uma simulação com a Selic informada, não promessa de rendimento nem recomendação.
      </p>
    </template>
  </CalcPaginaAzul>
</template>

<style scoped>
.sel__campos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px; margin: 0; }
.sel__campo { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.sel__campo--estreito { max-width: 420px; }
.sel__campo--inteiro { grid-column: 1 / -1; }
.sel__rotulo { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.sel__porque { margin: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.sel__linha { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.sel__curto { max-width: 200px; font-variant-numeric: tabular-nums; }
.sel__linha > .sel__curto { flex: 1 1 120px; }
.sel__campo > .sel__curto { flex: none; }
.sel__campo > .nu-campo { font-variant-numeric: tabular-nums; }

.sel__quadro { padding: 4px 2px 0; }
.sel__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.sel__tabela { margin-top: 6px; }
.sel__tabela :is(th, td) { background: transparent; }
.sel__tabela tbody :is(th, td) { border-top-color: var(--nu-painel-fio); }

.sel__premissas { margin: 0; padding: 0; border: 0; min-width: 0; }
.sel__premissas-titulo { padding: 0; margin: 0 0 14px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }

.sel__equivale { margin: 0; color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.sel__equivale strong { font-weight: var(--nu-w-forte); }
.sel__evolucao { margin-top: 20px; }
.sel__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }

@media (max-width: 640px) {
  .sel__campos { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .sel__curto { max-width: none; }
  .sel__quadro { padding: 0; }
  .sel__equivale { font-size: 16px; }
}
</style>
