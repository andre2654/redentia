<script setup lang="ts">
// Seção interativa da calculadora de juros compostos. Desde 21/10/2026 os
// quatro sliders viraram uma frase ("Começo com R$ 1.000, guardo R$ 500 por
// mês por 20 anos, rendendo 11% a.a."), no cartão CalcConta, com o "Salvar
// esta conta" à vista (sem conta, o convite na página: CadastroNaPagina; nada
// sobe sozinho desde 07/12/2026). Sem premissas escondidas: a conta inteira está na
// frase. Matemática EXATA do design/página antiga (compound-math.ts).
// Reativa, sem botão de calcular. `seed` pré-preenche (cenários e deep-links
// ?initial=&monthly=…).
import { brl, compoundProjection } from './compound-math'

// Site novo (07/12/2026): o cartão virou o CalcPaginaAzul. O total vai grande
// no topo azul (com o H1 da página, que vem pelo slot h1), a frase e a curva
// ficam no cartão encaixado e a conversa logo abaixo, com a pergunta escrita a
// partir do resultado. A conta é a mesma.
const props = defineProps<{
  seed?: { initial?: number; monthly?: number; rate?: number; years?: number }
  eyebrow?: string
  bg?: 'white' | 'cream'
  sectionId?: string
  /** a trilha visível no alto do azul (a mesma do BreadcrumbList da página) */
  trilha: { name: string; path: string }[]
}>()

const CAMINHO = '/calculadora/juros-compostos'

// defaults exatos do design (state = { ji:1000, jm:500, jt:11, jp:20 })
const ji = ref(1000)
const jm = ref(500)
const jt = ref(11)
const jp = ref(20)

watch(
  () => props.seed,
  (s) => {
    if (!s) return
    if (Number.isFinite(s.initial)) ji.value = s.initial as number
    if (Number.isFinite(s.monthly)) jm.value = s.monthly as number
    if (Number.isFinite(s.rate)) jt.value = s.rate as number
    if (Number.isFinite(s.years)) jp.value = Math.max(1, Math.min(40, Math.round(s.years as number)))
  },
  { immediate: true, deep: true },
)

const proj = computed(() => compoundProjection({ ji: ji.value, jm: jm.value, jt: jt.value, jp: jp.value }))

const jtTxt = computed(() => String(jt.value).replace('.', ',') + '% a.a.')
const jpTxt = computed(() => jp.value + (jp.value === 1 ? ' ano' : ' anos'))

// presets exatos do design, agora atalhos do campo do rendimento
const ratePresets = [
  { label: 'Poupança 6,17%', value: 6.17 },
  { label: 'CDI 10,75%', value: 10.75 },
  { label: 'IPCA+ 11,48%', value: 11.48 },
  { label: 'Ações 14%', value: 14 },
]
const inicialAtalho = [0, 1000, 10000, 50000].map((v) => ({ label: brl(v), value: v }))
const mensalAtalho = [200, 500, 1000, 2000].map((v) => ({ label: brl(v), value: v }))
const prazoAtalho = [5, 10, 20, 30].map((v) => ({ label: `${v} anos`, value: v }))

const legenda = computed(() => `Daqui a ${jpTxt.value}, você terá`)
const selo = computed(() => `${brl(proj.value.juros)} só de juros`)
const explicacao = computed(
  () =>
    `Você guarda ${brl(proj.value.aportado)}. Os juros respondem por ${proj.value.pctJ.toFixed(0)}% do total, ${proj.value.razao.toFixed(1).replace('.', ',')}× o que você aportou: é o efeito dos juros compostos no prazo longo.`,
)

// ——— o número do azul e a conversa ———
const numero = computed(() => ({ legenda: legenda.value, valor: brl(proj.value.total), selo: selo.value, explica: explicacao.value }))
const pergunta = computed(() => `Como ${brl(jm.value)} por mês chegam a ${brl(proj.value.total)} em ${jpTxt.value}?`)
const contexto = computed(() => contextoDaConta(
  `juros-compostos-${ji.value}-${jm.value}-${jt.value}-${jp.value}`,
  'Juros compostos',
  CAMINHO,
  [
    `Calculadora de juros compostos da Aportou: começa com ${brl(ji.value)}, guarda ${brl(jm.value)} por mês por ${jpTxt.value}, rendendo ${jtTxt.value} (taxa mensal equivalente).`,
    `Resultado: ${brl(proj.value.total)}; aportado ${brl(proj.value.aportado)}; juros ${brl(proj.value.juros)}.`,
  ],
))
const sugestoes = [
  { texto: 'Qual taxa faz sentido usar na simulação?' },
  { texto: 'Quanto o imposto de renda tira desse total?' },
]

// ——— salvar, compartilhar e reabrir ———
// params no MESMO vocabulário do deep-link (?initial=&monthly=&rate=&years=)
// — salvar/reabrir e o redirect pós-login reusam a hidratação que já existe.
const simParams = computed<Record<string, number>>(() => ({
  initial: ji.value, monthly: jm.value, rate: jt.value, years: jp.value,
}))
const simLabel = computed(() => {
  const parts = []
  if (ji.value > 0) parts.push(`${brl(ji.value)} inicial`)
  parts.push(`${brl(jm.value)}/mês`, jpTxt.value, jtTxt.value)
  return parts.join(' · ')
})
const simResult = computed<Record<string, number>>(() => ({
  total: Math.round(proj.value.total),
  aportado: Math.round(proj.value.aportado),
  juros: Math.round(proj.value.juros),
}))
const link = computed(() => `${CAMINHO}?${Object.entries(simParams.value).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => ({ gesto: 'simulacao' as const, inicial: ji.value, mensal: jm.value, taxa: jt.value, anos: jp.value }))
function applySim(p: Record<string, number>) {
  if (Number.isFinite(p.initial)) ji.value = p.initial!
  if (Number.isFinite(p.monthly)) jm.value = p.monthly!
  if (Number.isFinite(p.rate)) jt.value = p.rate!
  if (Number.isFinite(p.years)) jp.value = Math.max(1, Math.min(40, Math.round(p.years!)))
}

</script>

<template>
  <CalcPaginaAzul
    :section-id="sectionId ?? 'juros'" :trilha="trilha" :numero="numero"
    :pergunta="pergunta" :contexto="contexto" :sugestoes="sugestoes"
  >
    <template #h1><slot name="h1" /></template>
    <template v-if="$slots.apoio" #apoio><slot name="apoio" /></template>
    <template #title><slot name="title">Calculadora de juros compostos</slot></template>
    <template #topo>
      <CalcSimSaves variant="history" calculator="juros-compostos" :format-value="brl" @apply="applySim" />
    </template>
    <template #frase>
      <CalcFrase>
        Começo com <CalcFraseCampo
          v-model="ji" rotulo="Quanto você tem para começar" :min="0" :max="100000" :passo="500"
          :texto="brl(ji)" prefixo="R$" :atalhos="inicialAtalho"
        />, guardo <CalcFraseCampo
          v-model="jm" rotulo="Quanto você guarda por mês" :min="0" :max="10000" :passo="50"
          :texto="brl(jm)" prefixo="R$" :atalhos="mensalAtalho"
        /> por mês por <CalcFraseCampo
          v-model="jp" rotulo="Por quanto tempo" :min="1" :max="40" :passo="1"
          :texto="jpTxt" sufixo="anos" :atalhos="prazoAtalho"
        />, rendendo <CalcFraseCampo
          v-model="jt" rotulo="Rendimento por ano" :min="1" :max="20" :passo="0.25"
          :texto="jtTxt" sufixo="% a.a." :atalhos="ratePresets"
        />
      </CalcFrase>
    </template>

    <template #acoes>
      <CalcSimSaves
        variant="save" calculator="juros-compostos" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      >
        <CalcCompartilhar :link="link" titulo="A minha conta de juros compostos, na Aportou" />
      </CalcSimSaves>
    </template>

    <template #grafico>
      <CalcCurva
        :valores="proj.series"
        :secundaria="proj.aporteSeries"
        :rotulo-fim="`${brlCurto(proj.total)} em ${jpTxt}`"
        :rotulos="['hoje', `daqui a ${jpTxt}`]"
        legenda-secundaria="o que você guardou"
      />
    </template>
  </CalcPaginaAzul>
</template>
