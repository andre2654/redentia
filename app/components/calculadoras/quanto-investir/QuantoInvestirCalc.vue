<script setup lang="ts">
// Aporte mensal por meta. A taxa nominal anual é dividida por 12, como
// nos links e simulações salvas. O parâmetro legado inflation não entra na conta.
import { jcCentavos, jcMontante } from '~/utils/juros-compostos'
import { brl } from '~/components/calc/compound-math'

const props = defineProps<{
  seed?: { goal?: number; years?: number; wealth?: number; rate?: number; inflation?: number }
  eyebrow?: string
  bg?: 'white' | 'cream'
  sectionId?: string
}>()

// defaults exatos do form antigo
const goal = ref(500000)
const years = ref(10)
const wealth = ref(50000)
const rate = ref(10)

watch(
  () => props.seed,
  (s) => {
    if (!s) return
    if (Number.isFinite(s.goal)) goal.value = s.goal as number
    if (Number.isFinite(s.years)) years.value = Math.max(1, Math.min(50, Math.round(s.years as number)))
    if (Number.isFinite(s.wealth)) wealth.value = s.wealth as number
    if (Number.isFinite(s.rate)) rate.value = s.rate as number
  },
  { immediate: true, deep: true },
)

const CAMINHO = '/calculadora/quanto-investir'
const invalida = computed(() => {
  if (goal.value <= 0) return 'Informe uma meta maior que zero.'
  if (wealth.value < 0) return 'Informe um valor inicial a partir de zero.'
  if (rate.value < 0 || !Number.isFinite(soOQueTem.value)) return 'Revise a taxa anual para simular esse prazo.'
  return ''
})

function aporte(prazo: number, taxa: number) {
  const meses = prazo * 12
  const i = taxa / 100 / 12
  const fator = Math.pow(1 + i, meses)
  const falta = goal.value - wealth.value * fator
  if (falta <= 0) return 0
  // Sem rendimento, só é preciso dividir o saldo restante pelo prazo.
  return falta / (fator === 1 ? meses : (fator - 1) / i)
}

const taxaMensal = computed(() => rate.value / 100 / 12)
const soOQueTem = computed(() => wealth.value * Math.pow(1 + taxaMensal.value, years.value * 12))
const atingida = computed(() => wealth.value >= goal.value)
const mensal = computed(() => aporte(years.value, rate.value))
const semAporte = computed(() => mensal.value === 0)
const totalInvestido = computed(() => wealth.value + mensal.value * years.value * 12)
const saldo = computed(() => Math.max(goal.value, soOQueTem.value))
const juros = computed(() => Math.max(0, saldo.value - totalInvestido.value))
const curva = computed(() => {
  const periodos = Array.from({ length: years.value + 1 }, (_, k) => k)
  return {
    valores: periodos.map(k => jcMontante(wealth.value, mensal.value, taxaMensal.value, k * 12)),
    aportes: periodos.map(k => wealth.value + mensal.value * k * 12),
    rotulos: periodos.map(k => k === 0 ? 'Hoje' : `${k}º ano`),
  }
})
const pct = (v: number) => `${String(v).replace('.', ',')}%`
const anos = (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'}`
const metaAtalho = [
  { label: 'R$ 100 mil', value: 100000 },
  { label: 'R$ 500 mil', value: 500000 },
  { label: 'R$ 1 milhão', value: 1000000 },
  { label: 'R$ 2 milhões', value: 2000000 },
]
const prazoAtalho = [5, 10, 15, 20].map((v) => ({ label: `${v} anos`, value: v }))
const patrimonioAtalho = [0, 10000, 50000, 100000].map((v) => ({ label: brl(v), value: v }))
const ratePresets = [6.17, 10.75, 11.48, 14].map(value => ({ label: pct(value), value }))

const numero = computed(() => {
  if (invalida.value) return { legenda: 'Aporte mensal', valor: '—', explica: invalida.value }
  if (semAporte.value) {
    return {
      legenda: 'Aporte mensal estimado',
      valor: brl(0),
      unidade: '/mês',
      selo: atingida.value ? 'Meta já alcançada' : 'Sem novos aportes',
      tom: 'ok' as const,
      explica: atingida.value
        ? `Seu saldo inicial já cobre a meta de ${brl(goal.value)}. Você pode testar uma meta maior.`
        : `Com essa taxa, os ${brl(wealth.value)} de hoje chegariam a ${brl(soOQueTem.value)} em ${anos(years.value)}.`,
    }
  }
  return {
    legenda: 'Aporte mensal estimado',
    valor: jcCentavos(mensal.value),
    unidade: '/mês',
    comparar: [{ nome: 'Investido', valor: jcCentavos(totalInvestido.value) }, { nome: 'Juros', valor: jcCentavos(juros.value) }],
    explica: `Em ${years.value * 12} aportes iguais, sem descontar a inflação.`,
  }
})

const ese = computed(() => {
  const itens = [{ texto: `Em ${anos(years.value + 2)}`, valor: `${jcCentavos(aporte(years.value + 2, rate.value))}/mês` }]
  if (rate.value + 2 <= 30) itens.push({ texto: `A ${pct(rate.value + 2)} ao ano`, valor: `${jcCentavos(aporte(years.value, rate.value + 2))}/mês` })
  for (const fator of [1.2, 0.8]) {
    const valor = mensal.value * fator
    itens.push({
      texto: `Guardar ${jcCentavos(valor)}/mês`,
      valor: `chega a ${brlCurto(jcMontante(wealth.value, valor, taxaMensal.value, years.value * 12))}`,
    })
  }
  return itens
})

/* ——— salvar, compartilhar e reabrir (mesmo vocabulário do deep-link ?goal=&years=…) ——— */
const simParams = computed<Record<string, number>>(() => ({
  goal: goal.value,
  years: years.value,
  wealth: wealth.value,
  rate: rate.value,
}))
const simLabel = computed(() => `${brlCurto(goal.value)} em ${anos(years.value)} · já tenho ${brlCurto(wealth.value)} · ${pct(rate.value)} a.a.`)
const simResult = computed<Record<string, number> | undefined>(() => (invalida.value
  ? undefined
  : { total: Math.round(mensal.value), meta: goal.value }))
const link = computed(() => `${CAMINHO}?${Object.entries(simParams.value).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => (invalida.value
  ? undefined
  : {
      gesto: 'conta' as const,
      rotulo: `Meta de ${brlCurto(goal.value)} em ${anos(years.value)}`,
      valor: semAporte.value ? 'Sem aporte por mês' : `${jcCentavos(mensal.value)}/mês`,
      selo: semAporte.value ? '✓ O que você tem já chega lá' : `${((juros.value / goal.value) * 100).toFixed(0)}% da meta vem dos juros`,
      serie: curva.value.valores,
      meta: goal.value,
      rotuloMeta: `a meta, ${brlCurto(goal.value)}`,
      rotulos: ['hoje', anos(years.value)] as [string, string],
      pergunta: `“E se eu esticar para ${anos(years.value + 2)}?”`,
    }))
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.goal)) goal.value = p.goal!
  if (Number.isFinite(p.years)) years.value = Math.min(50, Math.max(1, Math.round(p.years!)))
  if (Number.isFinite(p.wealth)) wealth.value = p.wealth!
  if (Number.isFinite(p.rate)) rate.value = p.rate!
}
const inicio = { ...simParams.value }
const alterado = computed(() => Object.entries(inicio).some(([k, v]) => simParams.value[k] !== v))
const porMes = (v: number) => `${brl(v)}/mês`

</script>

<template>
  <CalcConta conversa="meta" :detalhes="invalida || semAporte ? undefined : 'Ver cenários'" :section-id="sectionId ?? 'aporte'" :bg="bg">
    <template #title><slot name="title">Quanto investir por mês?</slot></template>
    <template v-if="!invalida" #topo>
      <CalcCompartilhar :link="link" titulo="A minha meta, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="quanto-investir" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #frase>
      <CalcFrase>
        Quero juntar <CalcFraseCampo
          v-model="goal" rotulo="A sua meta" :min="0" :max="10000000" :passo="10000"
          :texto="brl(goal)" prefixo="R$" :atalhos="metaAtalho"
        /> em <CalcFraseCampo
          v-model="years" rotulo="Em quanto tempo" :min="1" :max="50" :passo="1"
          :texto="anos(years)" sufixo="anos" :atalhos="prazoAtalho"
        />. Hoje já tenho <CalcFraseCampo
          v-model="wealth" rotulo="Quanto você já tem investido" :min="0" :max="1000000" :passo="5000"
          :texto="brl(wealth)" prefixo="R$" :atalhos="patrimonioAtalho"
        />, rendendo <CalcFraseCampo
          v-model="rate" rotulo="Rendimento por ano" :min="0" :max="30" :passo="0.25"
          :texto="`${pct(rate)} ao ano`" sufixo="% ao ano" :atalhos="ratePresets"
        />
      </CalcFrase>
    </template>

    <template #resultado>
      <CalcNumero v-bind="numero" />
    </template>

    <template #acoes>
      <button v-if="$slots.title && alterado" class="csh-btn" type="button" @click="aplicar(inicio)">Restaurar cenário</button>
      <CalcSimSaves variant="history" calculator="quanto-investir" :format-value="porMes" @apply="aplicar" />
    </template>

    <template #grafico>
      <CalcCurva
        v-if="!invalida"
        :rotulos-pontos="curva.rotulos"
        legenda-principal="Saldo"
        :valores="curva.valores"
        :secundaria="curva.aportes"
        :meta="goal"
        :rotulo-meta="`Meta de ${brlCurto(goal)}`"
        :rotulos="['hoje', `daqui a ${anos(years)}`]"
        legenda-secundaria="Investido"
      />
    </template>

    <template #depois>
      <CalcEse
        :itens="ese"
        :aviso="`A cada mês, a taxa usada é ${pct(rate)} dividida por 12. Os cenários mudam uma condição por vez.`"
      />
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="quanto-investir" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>
