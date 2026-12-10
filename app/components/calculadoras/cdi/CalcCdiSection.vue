<script setup lang="ts">
// A conta de /calculadora/cdi: quanto rende X% do CDI com valor inicial e
// aporte mensal, líquido de IR. A matemática está em utils/cdi.ts (testada em
// tests/cdi.test.ts); aqui só os campos, o número do azul e as tabelas.
// O CDI vem de /api/quanto-rende/taxas (SGS do Banco Central, a mesma rota de
// /calculadora/cdb, /quanto-rende e do Tesouro Reserva). Sem a série, o campo
// abre com um número de exemplo, dito como exemplo.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisRf } from '~/utils/rendaFixa'
import { MESES_MAX_CDI, evolucaoCdi, mesesPorExtensoCdi, simularCdi } from '~/utils/cdi'

const props = defineProps<{ sectionId?: string; trilha: { name: string; path: string }[] }>()
const route = useRoute()

/** o CDI de exemplo quando o Banco Central não responde (não é dado) */
const CDI_EXEMPLO = 14

const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)

const nf = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(n)
const dataBr = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

const cdiDoBc = computed(() => taxas.value?.cdiAnual ?? null)

type Unidade = 'meses' | 'anos'
type Titulo = 'cdb' | 'lci'

// os campos são texto (aceitam vírgula); a conta lê o número
const inicialTxt = ref('10.000')
const mensalTxt = ref('500')
const prazoTxt = ref('2')
const unidade = ref<Unidade>('anos')
const percentualTxt = ref('100')
const titulo = ref<Titulo>('cdb')
const cdiTxt = ref(nf(cdiDoBc.value ?? CDI_EXEMPLO))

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
  const p = numeroBrRf(txt(q.taxa))
  if (Number.isFinite(p) && p >= 0) percentualTxt.value = nf(p)
  const t = txt(q.titulo)
  if (t === 'cdb' || t === 'lci') titulo.value = t
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'cdi')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})

const inicial = computed(() => numeroBrRf(inicialTxt.value, true))
const mensal = computed(() => numeroBrRf(mensalTxt.value, true))
const meses = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(unidade.value === 'anos' ? n * 12 : n)
})
const percentual = computed(() => numeroBrRf(percentualTxt.value))
const cdiAnual = computed(() => numeroBrRf(cdiTxt.value))

const entrada = computed(() => ({
  inicial: Number.isFinite(inicial.value) ? inicial.value : 0,
  mensal: Number.isFinite(mensal.value) ? mensal.value : 0,
  meses: meses.value,
  percentual: percentual.value,
  cdiAnual: cdiAnual.value,
  isento: titulo.value === 'lci',
}))
const conta = computed(() => simularCdi(entrada.value))
/** a mesma taxa no outro tipo de título, para ver o peso do IR */
const contaOutro = computed(() => simularCdi({ ...entrada.value, isento: !entrada.value.isento }))
const evolucao = computed(() => evolucaoCdi(entrada.value))

const NOME: Record<Titulo, string> = { cdb: 'CDB', lci: 'LCI ou LCA' }
const prazoEscrito = computed(() => mesesPorExtensoCdi(meses.value))
const aplicadoEscrito = computed(() => {
  const partes: string[] = []
  if (entrada.value.inicial > 0) partes.push(reaisRf(entrada.value.inicial))
  if (entrada.value.mensal > 0) partes.push(`${reaisRf(entrada.value.mensal)} por mês`)
  return partes.join(' mais ')
})

const opcoesUnidade = [
  { valor: 'meses' as const, rotulo: 'Meses' },
  { valor: 'anos' as const, rotulo: 'Anos' },
]
const opcoesTitulo = [
  { valor: 'cdb' as const, rotulo: 'CDB' },
  { valor: 'lci' as const, rotulo: 'LCI ou LCA' },
]

// o número do azul
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  const imposto = titulo.value === 'cdb'
    ? `${reaisRf(c.ir + c.iof)} de imposto${c.iof > 0 ? ' (IR e IOF)' : ''}, alíquota média de ${pctRf(c.aliquotaMediaIr, false, 1)} sobre o rendimento.`
    : 'Sem IR para pessoa física.'
  return {
    legenda: `${aplicadoEscrito.value} a ${nf(percentual.value)}% do CDI por ${prazoEscrito.value}, líquido:`,
    valor: reaisRf(c.liquido),
    selo: `${reaisRf(c.investido)} investidos, ${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} de rendimento líquido`,
    tom: 'ok' as const,
    explica: `${nf(percentual.value)}% do CDI é ${pctRf(c.taxaAnual, true)} ao ano, ou ${pctRf(c.taxaMensal, true)} ao mês. ${imposto}`,
  }
})

const pergunta = computed(() => (conta.value
  ? `Por que ${aplicadoEscrito.value} a ${nf(percentual.value)}% do CDI viram ${reaisRf(conta.value.liquido)} líquidos em ${prazoEscrito.value}?`
  : 'Como calcular quanto rende um percentual do CDI?'))
const contexto = computed(() => contextoDaConta(
  `cdi-${titulo.value}-${entrada.value.inicial}-${entrada.value.mensal}-${meses.value}-${percentual.value}-${cdiAnual.value}`,
  'Calculadora de CDI',
  '/calculadora/cdi',
  conta.value
    ? [
        `Calculadora de CDI da Aportou: ${aplicadoEscrito.value} em ${NOME[titulo.value]} a ${nf(percentual.value)}% do CDI, por ${prazoEscrito.value}.`,
        `Premissa: CDI de ${nf(cdiAnual.value)}% ao ano. Aporte no fim de cada mês; IR por aplicação, pela tabela regressiva.`,
        `Investido ${reaisRf(conta.value.investido)}, bruto ${reaisRf(conta.value.bruto)}, IOF ${reaisRf(conta.value.iof)}, IR ${reaisRf(conta.value.ir)}, líquido ${reaisRf(conta.value.liquido)}.`,
      ]
    : ['Calculadora de CDI da Aportou, sem números válidos ainda.'],
))
const sugestoes = [
  { texto: 'Qual a diferença entre CDI e Selic?' },
  { texto: 'Por que o IR é maior nos aportes mais novos?' },
  { texto: 'Como comparar 110% do CDI com uma LCI?' },
]

// a evolução
const colunasEvolucao = computed(() => [
  'Resgate em',
  { rotulo: 'Investido', celular: 'some' as const },
  { rotulo: 'Bruto', celular: 'some' as const },
  { rotulo: titulo.value === 'cdb' ? 'Imposto' : 'IR', celular: 'some' as const },
  'Líquido',
])
const linhasEvolucao = computed(() => evolucao.value.map((l) => [
  mesesPorExtensoCdi(l.mes),
  reaisRf(l.investido),
  reaisRf(l.bruto),
  titulo.value === 'cdb' ? reaisRf(l.imposto) : 'Isenta',
  reaisRf(l.liquido),
]))

const fonteCdi = computed(() => {
  const t = taxas.value
  if (!t || cdiDoBc.value == null) return `${nf(CDI_EXEMPLO)}% ao ano é um exemplo: o Banco Central não respondeu agora. Troque pelo CDI de hoje.`
  return `${nf(t.cdiAnual)}% ao ano, série ${t.cdiSerie} do SGS do Banco Central, dado de ${dataBr(t.cdiData)}. O CDI muda; a conta supõe que ele fica igual no prazo todo.`
})
</script>

<template>
  <CalcPaginaAzul :section-id="sectionId ?? 'cdi'"
    :trilha="trilha" :numero="numeroDoAzul"
    :pergunta="pergunta" :contexto="contexto" :sugestoes="sugestoes"
  >
    <template #h1><slot name="h1" /></template>
    <template v-if="$slots.apoio" #apoio><slot name="apoio" /></template>
    <template #title>Calculadora de CDI</template>
    <template #numero-vazio>
      <p role="alert">Informe um valor inicial ou um aporte mensal, um prazo de 1 a {{ MESES_MAX_CDI / 12 }} anos e um percentual do CDI para ver o líquido.</p>
    </template>

    <template #frase>
      <form class="cdi__campos" novalidate @submit.prevent>
        <div class="cdi__campo">
          <label for="cdi-inicial" class="cdi__rotulo">Valor inicial</label>
          <div class="nu-campo-moeda">
            <span class="nu-campo-moeda__prefixo">R$</span>
            <input id="cdi-inicial" v-model="inicialTxt" class="nu-campo" inputmode="decimal" autocomplete="off" :aria-invalid="!(inicial >= 0)">
          </div>
        </div>
        <div class="cdi__campo">
          <label for="cdi-mensal" class="cdi__rotulo">Aporte mensal</label>
          <div class="nu-campo-moeda">
            <span class="nu-campo-moeda__prefixo">R$</span>
            <input id="cdi-mensal" v-model="mensalTxt" class="nu-campo" inputmode="decimal" autocomplete="off" :aria-invalid="!(mensal >= 0)">
          </div>
          <p class="cdi__porque">Entra no fim de cada mês. Deixe 0 para só o valor inicial.</p>
        </div>
        <div class="cdi__campo">
          <label for="cdi-prazo" class="cdi__rotulo">Prazo</label>
          <div class="cdi__linha">
            <input id="cdi-prazo" v-model="prazoTxt" class="nu-campo cdi__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!(meses >= 1 && meses <= MESES_MAX_CDI)">
            <NuTrilho v-model="unidade" :opcoes="opcoesUnidade" rotulo="Unidade do prazo" />
          </div>
          <p class="cdi__porque">{{ nf(meses, 0) }} {{ meses === 1 ? 'mês' : 'meses' }}.</p>
        </div>
        <div class="cdi__campo">
          <label for="cdi-percentual" class="cdi__rotulo">Percentual do CDI</label>
          <input id="cdi-percentual" v-model="percentualTxt" class="nu-campo cdi__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!(percentual >= 0)">
          <p class="cdi__porque">100 é o CDI inteiro. 110 é 110% do CDI.</p>
        </div>
        <div class="cdi__campo cdi__campo--inteiro">
          <span id="cdi-titulo" class="cdi__rotulo">Título</span>
          <NuTrilho v-model="titulo" :opcoes="opcoesTitulo" aria-labelledby="cdi-titulo" />
          <p class="cdi__porque">
            <template v-if="titulo === 'cdb'">Com IR pela tabela regressiva, como CDB, LC e RDB.</template>
            <template v-else>Isentas de IR para pessoa física.</template>
          </p>
        </div>
      </form>
    </template>

    <template #grafico>
      <div class="cdi__quadro">
        <h3 class="cdi__quadro-titulo">A conta de {{ nf(percentual) }}% do CDI</h3>
        <table v-if="conta" class="nu-tabela nu-tabela--p nu-tabela--chave-valor cdi__tabela">
          <caption class="nu-sr-only">Taxa, valor investido, imposto e líquido</caption>
          <tbody>
            <tr><th scope="row">Taxa ao ano</th><td class="nu-tabela__num">{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Taxa ao mês</th><td class="nu-tabela__num">{{ pctRf(conta.taxaMensal, true, 3) }}</td></tr>
            <tr><th scope="row">Total investido</th><td class="nu-tabela__num">{{ reaisRf(conta.investido) }}</td></tr>
            <tr><th scope="row">Valor bruto</th><td class="nu-tabela__num">{{ reaisRf(conta.bruto) }}</td></tr>
            <tr v-if="conta.iof > 0"><th scope="row">IOF dos aportes com menos de 30 dias</th><td class="nu-tabela__num">− {{ reaisRf(conta.iof) }}</td></tr>
            <tr><th scope="row">IR</th><td class="nu-tabela__num">{{ titulo === 'cdb' ? `− ${reaisRf(conta.ir)}` : 'Isenta' }}</td></tr>
            <tr class="nu-tabela__total"><th scope="row">Valor líquido</th><td class="nu-tabela__num">{{ reaisRf(conta.liquido) }}</td></tr>
            <tr><th scope="row">Rendimento líquido</th><td class="nu-tabela__num">{{ reaisRf(conta.rendimentoLiquido) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="cdi__nota">Sem conta ainda: confira os valores, o prazo e o percentual.</p>
      </div>
    </template>

    <template #premissas>
      <fieldset class="cdi__premissas">
        <legend class="cdi__premissas-titulo">O indicador da conta</legend>
        <div class="cdi__campo cdi__campo--estreito">
          <label for="cdi-cdi" class="cdi__rotulo">CDI (% ao ano)</label>
          <input id="cdi-cdi" v-model="cdiTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
          <p class="cdi__porque">{{ fonteCdi }}</p>
        </div>
      </fieldset>
    </template>

    <template #depois>
      <p v-if="conta && contaOutro" class="cdi__equivale">
        <template v-if="titulo === 'cdb'">Numa LCI ou LCA com a mesma taxa, isenta de IR, o líquido seria <strong>{{ reaisRf(contaOutro.liquido) }}</strong>.</template>
        <template v-else>Num CDB com a mesma taxa, depois do IR, o líquido seria <strong>{{ reaisRf(contaOutro.liquido) }}</strong>.</template>
        A diferença é o imposto: {{ reaisRf(Math.abs(contaOutro.liquido - conta.liquido)) }}.
      </p>
      <NuTabelaCartao
        v-if="linhasEvolucao.length"
        solto class="cdi__evolucao"
        titulo="Quanto você teria se resgatasse antes"
        :apoio="`O resgate em cada ${meses <= 24 ? 'mês' : 'ano'}, com o IR de cada aplicação pela idade dela naquele dia.`"
        :colunas="colunasEvolucao" :linhas="linhasEvolucao" :forte="4" :visiveis="12"
      />
      <p class="cdi__nota">
        O % do CDI vai sobre o CDI de cada dia útil, na base de 252, e o prazo conta em dias corridos sobre 365.
        Cada aporte tem o próprio prazo: o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação, como o banco retém.
        É uma simulação com o CDI informado, não promessa de rendimento nem recomendação.
      </p>
    </template>
  </CalcPaginaAzul>
</template>

<style scoped>
.cdi__campos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px; margin: 0; }
.cdi__campo { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cdi__campo--estreito { max-width: 420px; }
/* o trilho do título não cabe em meia coluna ao lado da conta: ocupa a linha */
.cdi__campo--inteiro { grid-column: 1 / -1; }
.cdi__rotulo { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.cdi__porque { margin: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cdi__linha { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.cdi__curto { max-width: 200px; font-variant-numeric: tabular-nums; }
.cdi__linha > .cdi__curto { flex: 1 1 120px; }
.cdi__campo > .cdi__curto { flex: none; }
.cdi__campo > .nu-campo { font-variant-numeric: tabular-nums; }

.cdi__quadro { padding: 4px 2px 0; }
.cdi__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.cdi__tabela { margin-top: 6px; }
.cdi__tabela :is(th, td) { background: transparent; }
.cdi__tabela tbody :is(th, td) { border-top-color: var(--nu-painel-fio); }

.cdi__premissas { margin: 0; padding: 0; border: 0; min-width: 0; }
.cdi__premissas-titulo { padding: 0; margin: 0 0 14px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }

.cdi__equivale { margin: 0; color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdi__equivale strong { font-weight: var(--nu-w-forte); }
.cdi__evolucao { margin-top: 20px; }
.cdi__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }

@media (max-width: 640px) {
  .cdi__campos { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .cdi__curto { max-width: none; }
  .cdi__quadro { padding: 0; }
  .cdi__equivale { font-size: 16px; }
}
</style>
