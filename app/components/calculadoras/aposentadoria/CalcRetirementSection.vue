<script setup lang="ts">
import { jcCentavos } from '~/utils/juros-compostos'
// Acumulação mensal com a taxa anual dividida por 12. A renda desejada
// está em dinheiro de hoje e o INSS em reais da data de aposentadoria.
import { brl } from '~/components/calc/compound-math'
import { patrimonioParaRenda } from '~/utils/aposentadoria'

export interface RetirementSeed {
  age?: number
  retire?: number
  life?: number
  income?: number
  wealth?: number
  monthly?: number
  rate?: number
  withdrawal?: number
  inflation?: number
  inss?: number
}

const props = defineProps<{
  seed?: RetirementSeed
  eyebrow?: string
  bg?: 'white' | 'cream'
  sectionId?: string
}>()

// defaults exatos do Retirement.vue antigo
const currentAge = ref(35)
const retirementAge = ref(60)
const lifeExpectancy = ref(85)
const monthlyIncome = ref(5000)
const currentWealth = ref(50000)
const monthlyContribution = ref(2000)
const returnRate = ref(10)
const withdrawalRate = ref(6)
const inflation = ref(4)
const inss = ref(0)

watch(
  () => props.seed,
  (s) => {
    if (!s) return
    if (Number.isFinite(s.age)) currentAge.value = s.age as number
    if (Number.isFinite(s.retire)) retirementAge.value = s.retire as number
    if (Number.isFinite(s.life)) lifeExpectancy.value = s.life as number
    if (Number.isFinite(s.income)) monthlyIncome.value = s.income as number
    if (Number.isFinite(s.wealth)) currentWealth.value = s.wealth as number
    if (Number.isFinite(s.monthly)) monthlyContribution.value = s.monthly as number
    if (Number.isFinite(s.rate)) returnRate.value = s.rate as number
    if (Number.isFinite(s.withdrawal)) withdrawalRate.value = s.withdrawal as number
    if (Number.isFinite(s.inflation)) inflation.value = s.inflation as number
    if (Number.isFinite(s.inss)) inss.value = s.inss as number
  },
  { immediate: true, deep: true },
)

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value)
}

const ratePresets = [6.17, 10.75, 11.48, 14].map(value => ({
  value, label: `${value.toLocaleString('pt-BR')}%`,
}))

interface Results {
  viable: boolean
  yearsToRetirement: number
  projectedWealth: number
  requiredWealth: number
  totalInvested: number
  adjustedIncome: number
  wealthDuration: number
  series: number[]
  investedSeries: number[]
  scenarios: {
    work3More: number
    increase20Percent: number
    reduce20Percent: number
  }
}

// porte exato de calculateScenario() do Retirement.vue antigo
function calculateScenario(years: number, contribution: number): number {
  const monthlyReturn = returnRate.value / 100 / 12
  const months = years * 12
  let wealth = currentWealth.value
  for (let month = 0; month < months; month++) {
    wealth = wealth * (1 + monthlyReturn) + contribution
  }
  return wealth
}

const problema = computed(() => {
  if (!Number.isInteger(currentAge.value) || currentAge.value < 18 || currentAge.value > 99)
    return 'Informe sua idade atual, de 18 a 99 anos.'
  if (!Number.isInteger(retirementAge.value) || retirementAge.value > 100 || retirementAge.value < 30)
    return 'Escolha uma idade de aposentadoria entre 30 e 100 anos.'
  if (retirementAge.value <= currentAge.value)
    return `Escolha uma idade de aposentadoria acima de ${currentAge.value} anos.`
  if (withdrawalRate.value <= 0) return 'Escolha uma taxa de saque acima de zero em Ajustes.'
  if (monthlyIncome.value < 0 || monthlyContribution.value < 0) return 'Informe renda e aporte a partir de zero.'
  if (currentWealth.value < 0 || inss.value < 0 || returnRate.value < 0 || inflation.value < 0)
    return 'Confira os valores negativos em Ajustes.'
  return ''
})
const results = computed<Results | null>(() => {
  if (problema.value) return null

  const yearsToRetirement = retirementAge.value - currentAge.value
  const monthsToRetirement = yearsToRetirement * 12
  const monthlyReturn = returnRate.value / 100 / 12
  const monthlyInflation = inflation.value / 100 / 12

  let wealth = currentWealth.value
  let totalInvested = currentWealth.value
  const series: number[] = [wealth]
  const investedSeries: number[] = [totalInvested]

  for (let month = 0; month < monthsToRetirement; month++) {
    wealth = wealth * (1 + monthlyReturn) + monthlyContribution.value
    totalInvested += monthlyContribution.value
    if ((month + 1) % 12 === 0) {
      series.push(wealth)
      investedSeries.push(totalInvested)
    }
  }

  const adjustedIncome = monthlyIncome.value * Math.pow(1 + monthlyInflation, monthsToRetirement)
  const netIncome = Math.max(0, adjustedIncome - inss.value)
  // a mesma função da resposta e da tabela "viver de renda" da página (utils/aposentadoria.ts)
  const requiredWealth = patrimonioParaRenda(netIncome, withdrawalRate.value)

  if (![adjustedIncome, requiredWealth, wealth].every(Number.isFinite)) return null
  const viable = wealth >= requiredWealth

  // Duração: meses que o patrimônio dura na fase de fruição
  const monthlyWithdrawal = netIncome
  const fruitionMonths = wealth > 0 && monthlyWithdrawal > 0
    ? Math.floor(Math.log(1 - (wealth * (withdrawalRate.value / 100 / 12)) / -monthlyWithdrawal) / Math.log(1 + withdrawalRate.value / 100 / 12))
    : 0
  const wealthDuration = Math.min(Math.floor(fruitionMonths / 12), lifeExpectancy.value - retirementAge.value)

  return {
    viable,
    yearsToRetirement,
    projectedWealth: wealth,
    requiredWealth,
    totalInvested,
    adjustedIncome,
    wealthDuration,
    series,
    investedSeries,
    scenarios: {
      work3More: calculateScenario(retirementAge.value + 3 - currentAge.value, monthlyContribution.value),
      increase20Percent: calculateScenario(yearsToRetirement, monthlyContribution.value * 1.2),
      reduce20Percent: patrimonioParaRenda(monthlyIncome.value * 0.8, withdrawalRate.value),
    },
  }
})


/* ——— a frase (21/10/2026) ———
   As quatro respostas que mudam a conta ficam na frase; o resto vai para as
   premissas, já preenchido. Nada muda na matemática acima. */
const CAMINHO = '/calculadora/aposentadoria'
const PADRAO = { life: 85, wealth: 50000, rate: 10, withdrawal: 6, inflation: 4, inss: 0 }
const idadesAtalho = [55, 60, 62, 65].map((v) => ({ label: String(v), value: v }))
const rendaAtalho = [3000, 5000, 10000, 20000].map((v) => ({ label: brl(v), value: v }))
const aporteAtalho = [500, 1000, 2000, 5000].map((v) => ({ label: brl(v), value: v }))
const pct = (v: number) => `${String(v).replace('.', ',')}%`

const sobra = computed(() => (results.value ? results.value.projectedWealth - results.value.requiredWealth : 0))
const selo = computed(() => {
  const r = results.value
  if (!r) return ''
  if (monthlyIncome.value === 0) return 'Sem meta de renda'
  if (!r.requiredWealth) return 'INSS cobre a renda simulada'
  if (Math.abs(sobra.value) < 0.5) return 'Na meta'
  if (r.viable) return `${formatCurrency(sobra.value)} acima da meta`
  const falta = r.requiredWealth - r.projectedWealth
  return `Faltam ${formatCurrency(falta)} (${((falta / r.requiredWealth) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)`
})
const explicacao = computed(() => {
  const r = results.value
  if (!r) return ''
  if (!monthlyIncome.value) return 'Informe quanto quer receber por mês para comparar com uma meta.'
  const renda = formatCurrency(r.adjustedIncome)
  if (!r.requiredWealth) return `O INSS informado de ${formatCurrency(inss.value)} cobre os ${renda} mensais projetados para essa idade.`
  const beneficio = inss.value > 0 ? `, incluindo ${formatCurrency(inss.value)} do INSS` : ''
  return `Para receber ${renda} por mês${beneficio}, a meta é ${formatCurrency(r.requiredWealth)} com saque de ${pct(withdrawalRate.value)} ao ano.`
})
const baseDeCalculo = computed(() => {
  if (!results.value) return ''
  const base = [
    `Hoje ${brl(currentWealth.value)}`,
    `retorno de ${pct(returnRate.value)} ao ano`,
  ]
  if (monthlyIncome.value) base.push(`inflação de ${pct(inflation.value)} ao ano`)
  return base.join(' · ')
})
const resumoPremissas = computed(() => [
  `retorno de ${pct(returnRate.value)} ao ano e saque de ${pct(withdrawalRate.value)} ao ano`,
  `inflação de ${pct(inflation.value)}`,
  `patrimônio de hoje ${brlCurto(currentWealth.value)}`,
  `vida até ${lifeExpectancy.value}`,
  `INSS ${brl(inss.value)}`,
].join(' · '))
function restaurar() {
  lifeExpectancy.value = PADRAO.life
  currentWealth.value = PADRAO.wealth
  returnRate.value = PADRAO.rate
  withdrawalRate.value = PADRAO.withdrawal
  inflation.value = PADRAO.inflation
  inss.value = PADRAO.inss
}

/* ——— salvar, compartilhar e reabrir (mesmo vocabulário do deep-link ?age=&retire=…) ——— */
const simParams = computed<Record<string, number>>(() => ({
  age: currentAge.value,
  retire: retirementAge.value,
  life: lifeExpectancy.value,
  income: monthlyIncome.value,
  wealth: currentWealth.value,
  monthly: monthlyContribution.value,
  rate: returnRate.value,
  withdrawal: withdrawalRate.value,
  inflation: inflation.value,
  inss: inss.value,
}))
const simLabel = computed(() => `Aos ${retirementAge.value} · ${brl(monthlyIncome.value)}/mês de renda · guardando ${brl(monthlyContribution.value)}/mês`)
const simResult = computed<Record<string, number> | undefined>(() => (results.value
  ? { total: Math.round(results.value.projectedWealth), necessario: Math.round(results.value.requiredWealth) }
  : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries(simParams.value).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => (results.value
  ? {
      gesto: 'aposentadoria' as const,
      idade: currentAge.value,
      aposentaAos: retirementAge.value,
      total: Math.round(results.value.projectedWealth),
      necessario: Math.round(results.value.requiredWealth),
      serie: results.value.series,
    }
  : undefined))
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.age)) currentAge.value = p.age!
  if (Number.isFinite(p.retire)) retirementAge.value = p.retire!
  if (Number.isFinite(p.life)) lifeExpectancy.value = p.life!
  if (Number.isFinite(p.income)) monthlyIncome.value = p.income!
  if (Number.isFinite(p.wealth)) currentWealth.value = p.wealth!
  if (Number.isFinite(p.monthly)) monthlyContribution.value = p.monthly!
  if (Number.isFinite(p.rate)) returnRate.value = p.rate!
  if (Number.isFinite(p.withdrawal)) withdrawalRate.value = p.withdrawal!
  if (Number.isFinite(p.inflation)) inflation.value = p.inflation!
  if (Number.isFinite(p.inss)) inss.value = p.inss!
}


const inicio = { ...simParams.value }
const alterado = computed(() => Object.entries(inicio).some(([k, v]) => simParams.value[k] !== v))
const ese = computed(() => {
  const r = results.value
  if (!r) return []
  const itens = []
  if (retirementAge.value <= 97)
    itens.push({ texto: `Aposentar aos ${retirementAge.value + 3}`, valor: brlCurto(r.scenarios.work3More) })
  if (monthlyContribution.value > 0)
    itens.push({ texto: `Guardar ${brl(monthlyContribution.value * 1.2)}/mês`, valor: brlCurto(r.scenarios.increase20Percent) })
  if (monthlyIncome.value > 0)
    itens.push({ texto: `${brl(monthlyIncome.value * 0.8)}/mês hoje, sem INSS`, valor: `meta de ${brlCurto(r.scenarios.reduce20Percent)} hoje` })
  itens.push({ texto: 'Sacar 4% ao ano', valor: `${brl(r.projectedWealth * 0.04 / 12)}/mês` })
  return itens
})

// textos das premissas
const lifeTxt = computed(() => `${lifeExpectancy.value} anos`)
const wealthTxt = computed(() => brl(currentWealth.value))
const rateTxt = computed(() => pct(returnRate.value) + ' a.a.')
const withdrawalTxt = computed(() => pct(withdrawalRate.value) + ' a.a.')
const inflationTxt = computed(() => pct(inflation.value) + ' a.a.')
const inssTxt = computed(() => brl(inss.value) + '/mês')
</script>

<template>
  <CalcConta conversa="aposentadoria" :detalhes="results ? 'Ver cenários' : undefined" :section-id="sectionId ?? 'aposentadoria'" :bg="bg">
    <template #title><slot name="title">Aposentadoria<span class="nu-sr">. Quanto preciso ter para viver de renda e me aposentar?</span></slot></template>
    <template v-if="results" #topo>
      <CalcCompartilhar :link="link" titulo="A minha aposentadoria, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="aposentadoria" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #frase>
      <CalcFrase>
        Tenho <CalcFraseCampo
          v-model="currentAge" rotulo="Sua idade hoje" :min="18" :max="99" :passo="1"
          :texto="`${currentAge} anos`" sufixo="anos"
        />, quero me aposentar aos <CalcFraseCampo
          v-model="retirementAge" rotulo="Idade para se aposentar" :min="30" :max="100" :passo="1"
          :texto="String(retirementAge)" sufixo="anos" :atalhos="idadesAtalho"
        /> e receber <CalcFraseCampo
          v-model="monthlyIncome" rotulo="Renda por mês, em valores de hoje" :min="0" :max="30000" :passo="250"
          :texto="brl(monthlyIncome)" prefixo="R$" :atalhos="rendaAtalho"
        /> por mês em reais de hoje. Guardo <CalcFraseCampo
          v-model="monthlyContribution" rotulo="Quanto você guarda por mês" :min="0" :max="20000" :passo="100"
          :texto="brl(monthlyContribution)" prefixo="R$" :atalhos="aporteAtalho"
        /> por mês.
      </CalcFrase>
    </template>

    <template #resultado>
      <CalcNumero
        v-if="results"
        :legenda="`Patrimônio estimado aos ${retirementAge} anos`"
        :valor="jcCentavos(results.projectedWealth)"
        :selo="selo"
        :tom="!monthlyIncome ? 'azul' : results.viable ? 'ok' : 'falta'"
        :explica="explicacao"
      >
        <p class="crs__base">{{ baseDeCalculo }}</p>
      </CalcNumero>
      <p v-else class="crs__invalido">{{ problema || 'A projeção ultrapassa o limite. Revise os valores em Ajustes.' }}</p>
    </template>

    <template #acoes>
      <button v-if="$slots.title && alterado" class="csh-btn" type="button" @click="aplicar(inicio)">Restaurar cenário</button>
      <CalcSimSaves variant="history" calculator="aposentadoria" :format-value="brl" @apply="aplicar" />
    </template>

    <template #grafico>
      <CalcCurva
        v-if="results"
        :valores="results.series"
        :meta="results.requiredWealth || null"
        :rotulo-meta="results.requiredWealth ? `Meta de ${brlCurto(results.requiredWealth)}` : undefined"
        :rotulos-pontos="results.series.map((_, i) => `${currentAge + i} anos`)"
        legenda-principal="Patrimônio"
        :secundaria="results.investedSeries"
        legenda-secundaria="Investido"
        :rotulo-fim="`${brlCurto(results.projectedWealth)} aos ${retirementAge}`"
        :rotulos="[`hoje, ${currentAge} anos`, `${retirementAge} anos`]"
      />
    </template>

    <template #premissas="{ controles }">
      <CalcPremissas v-bind="controles" abrir="Ajustes" fechar="Fechar" :resumo="resumoPremissas" @restaurar="restaurar">
        <div class="cpr-item">
          <CalcSliderField v-model="returnRate" label="Retorno até se aposentar" :min="0" :max="30" :step="0.25" :value-text="rateTxt" :presets="ratePresets" />
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="withdrawalRate" label="Taxa de saque anual" :min="1" :max="20" :step="0.25" :value-text="withdrawalTxt" />
          <p class="crs__dica">Parcela do patrimônio que você pretende retirar por ano ao se aposentar.</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="inflation" label="Inflação" :min="0" :max="20" :step="0.25" :value-text="inflationTxt" />
          <p class="crs__dica">Corrige a renda que você quer até o dia de se aposentar.</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="currentWealth" label="Patrimônio de hoje" :min="0" :max="1000000" :step="5000" :value-text="wealthTxt" />
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="lifeExpectancy" label="Expectativa de vida" :min="50" :max="120" :step="1" :value-text="lifeTxt" />
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="inss" label="INSS por mês ao se aposentar" :min="0" :max="8000" :step="100" :value-text="inssTxt" />
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <CalcEse :itens="ese" aviso="Valores estimados. A meta usa a renda e a taxa de saque. A expectativa de vida não altera essa meta." />
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="aposentadoria" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.crs__base { margin: 6px 0 0; color: #c1d0ec; font: 400 14px/1.45 var(--nu-font); }
.crs__invalido { margin: 0; color: #ffe2c4; font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.crs__dica { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
</style>
