<script setup lang="ts">
// A conta de /calculadora/cdi: quanto rende X% do CDI com valor inicial e
// aporte mensal, líquido de IR. A matemática está em utils/cdi.ts (testada em
// tests/cdi.test.ts); aqui só os campos, o número e as tabelas.
// Visual de antes (13/12/2026): a conta mora no cartão CalcConta, com a frase
// (CalcFrase, CalcFraseCampo e CalcFraseOpcao), o CalcNumero e as premissas no
// CalcPremissas, como a calculadora de juros compostos. A conta, os textos e os
// links são os do PR que criou a página.
// O CDI vem de /api/quanto-rende/taxas (SGS do Banco Central, a mesma rota de
// /calculadora/cdb, /quanto-rende e do Tesouro Reserva). Sem a série, o campo
// abre com um número de exemplo, dito como exemplo.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf } from '~/utils/rendaFixa'
import { MESES_MAX_CDI, evolucaoCdi, mesesPorExtensoCdi, simularCdi } from '~/utils/cdi'

const props = defineProps<{ sectionId?: string; trilha?: { name: string; path: string }[] }>()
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
  const inicial = reaisDoLinkRf(txt(q.valor))
  if (Number.isFinite(inicial) && inicial >= 0) inicialTxt.value = nf(inicial)
  const mensal = reaisDoLinkRf(txt(q.aporte))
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


// a evolução
const colunasEvolucao = computed(() => [
  'Resgate em',
  'Investido',
  'Bruto',
  titulo.value === 'cdb' ? 'Imposto' : 'IR',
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

// a frase: os campos da frase falam número; a conta lê o texto
function campoNum(r: Ref<string>, moeda = false, casas = 2) {
  return computed<number>({
    get: () => {
      const n = numeroBrRf(r.value, moeda)
      return Number.isFinite(n) ? n : 0
    },
    set: (v: number) => { r.value = nf(v, casas) },
  })
}
const inicialNum = campoNum(inicialTxt, true)
const mensalNum = campoNum(mensalTxt, true)
const prazoNum = campoNum(prazoTxt)
const OPCOES_UNIDADE = opcoesUnidade.map((o) => ({ value: o.valor, label: o.rotulo.toLowerCase() }))
const inicialAtalhos = [0, 1000, 10000, 50000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const mensalAtalhos = [0, 200, 500, 1000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const prazoAtalhos = computed(() => (unidade.value === 'meses'
  ? [6, 12, 24, 36].map((v) => ({ label: `${v} meses`, value: v }))
  : [1, 2, 5, 10].map((v) => ({ label: `${v} ${v === 1 ? 'ano' : 'anos'}`, value: v }))))
const percentualNum = campoNum(percentualTxt)
const cdiNum = campoNum(cdiTxt)
const OPCOES_TITULO = opcoesTitulo.map((o) => ({ value: o.valor, label: o.valor === 'cdb' ? 'um CDB' : 'uma LCI ou LCA' }))
const percentualAtalhos = [90, 100, 110, 120].map((v) => ({ label: `${v}%`, value: v }))
function restaurarCdi() { cdiTxt.value = nf(cdiDoBc.value ?? CDI_EXEMPLO) }

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&aporte=&prazo=&unidade=&taxa=&titulo=)
const CAMINHO = '/calculadora/cdi'
const simParams = computed<Record<string, number>>(() => ({
  valor: entrada.value.inicial,
  aporte: entrada.value.mensal,
  prazo: numeroBrRf(prazoTxt.value),
  taxa: percentual.value,
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value, titulo: titulo.value }))
const simLabel = computed(() => `${aplicadoEscrito.value} em ${NOME[titulo.value]} a ${nf(percentual.value)}% do CDI por ${prazoEscrito.value}`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.liquido * 100) / 100 } : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries({ ...simParams.value, ...simTextos.value }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => {
  const c = conta.value
  if (!c) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `${nf(percentual.value)}% do CDI por ${prazoEscrito.value}`,
    valor: reaisRf(c.liquido),
    selo: `${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} de rendimento líquido`,
    serie: [entrada.value.inicial, ...evolucao.value.map((l) => l.liquido)],
    rotulos: ['hoje', prazoEscrito.value] as [string, string],
    pergunta: `“E se eu guardar ${reaisRf(Math.max(entrada.value.mensal * 2, 500))} por mês?”`,
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor)) inicialTxt.value = nf(p.valor!)
  if (Number.isFinite(p.aporte)) mensalTxt.value = nf(p.aporte!)
  if (Number.isFinite(p.prazo)) prazoTxt.value = nf(p.prazo!)
  if (Number.isFinite(p.taxa)) percentualTxt.value = nf(p.taxa!)
}
function aplicarTextos(t: Record<string, string>) {
  if (t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
  if (t.titulo === 'cdb' || t.titulo === 'lci') titulo.value = t.titulo
}
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'cdi'">
    <template #title>Calculadora de CDI</template>
    <template #topo>
      <CalcSimSaves variant="history" calculator="cdi" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>
    <template #frase>
      <CalcFrase>
        Começo com <CalcFraseCampo
          v-model="inicialNum" rotulo="Valor inicial" :min="0" :max="1000000" :passo="500" livre
          :texto="reaisRf(inicialNum)" prefixo="R$" :atalhos="inicialAtalhos"
        />, guardo <CalcFraseCampo
          v-model="mensalNum" rotulo="Aporte mensal" :min="0" :max="20000" :passo="50" livre
          :texto="reaisRf(mensalNum)" prefixo="R$" :atalhos="mensalAtalhos"
        /> por mês por <CalcFraseCampo
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="unidade === 'anos' ? MESES_MAX_CDI / 12 : MESES_MAX_CDI" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="OPCOES_UNIDADE" />, em <CalcFraseOpcao v-model="titulo" rotulo="Título" :opcoes="OPCOES_TITULO" /> a <CalcFraseCampo
          v-model="percentualNum" rotulo="Percentual do CDI" :min="0" :max="200" :passo="1" :casas="2" livre
          :texto="`${nf(percentualNum)}%`" sufixo="% do CDI" :atalhos="percentualAtalhos"
        /> do CDI.
      </CalcFrase>
      <p class="cdi__porque">
        O aporte entra no fim de cada mês; deixe 0 para só o valor inicial. 100 é o CDI inteiro. 110 é 110% do CDI.
        <template v-if="titulo === 'cdb'">Com IR pela tabela regressiva, como CDB, LC e RDB.</template>
        <template v-else>Isentas de IR para pessoa física.</template>
      </p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" v-bind="numeroDoAzul" />
      <p v-else class="cdi__vazio" role="alert">Informe um valor inicial ou um aporte mensal, um prazo de 1 a {{ MESES_MAX_CDI / 12 }} anos e um percentual do CDI para ver o líquido.</p>
    </template>

    <template v-if="conta" #acoes>
      <CalcSimSaves
        variant="save" calculator="cdi" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      >
        <CalcCompartilhar :link="link" titulo="A minha conta de CDI, na Aportou" />
      </CalcSimSaves>
    </template>

    <template #grafico>
      <div class="cdi__quadro">
        <h3 class="cdi__quadro-titulo">A conta de {{ nf(percentual) }}% do CDI</h3>
        <table v-if="conta" class="cdi__tabela">
          <caption class="cdi__oculto">Taxa, valor investido, imposto e líquido</caption>
          <tbody>
            <tr><th scope="row">Taxa ao ano</th><td>{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Taxa ao mês</th><td>{{ pctRf(conta.taxaMensal, true, 3) }}</td></tr>
            <tr><th scope="row">Total investido</th><td>{{ reaisRf(conta.investido) }}</td></tr>
            <tr><th scope="row">Valor bruto</th><td>{{ reaisRf(conta.bruto) }}</td></tr>
            <tr v-if="conta.iof > 0"><th scope="row">IOF dos aportes com menos de 30 dias</th><td>− {{ reaisRf(conta.iof) }}</td></tr>
            <tr><th scope="row">IR</th><td>{{ titulo === 'cdb' ? `− ${reaisRf(conta.ir)}` : 'Isenta' }}</td></tr>
            <tr class="cdi__total"><th scope="row">Valor líquido</th><td>{{ reaisRf(conta.liquido) }}</td></tr>
            <tr><th scope="row">Rendimento líquido</th><td>{{ reaisRf(conta.rendimentoLiquido) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="cdi__nota">Sem conta ainda: confira os valores, o prazo e o percentual.</p>
      </div>
    </template>

    <template #premissas>
      <CalcPremissas nome="O indicador da conta" :resumo="`CDI de ${nf(cdiNum)}% ao ano`" abrir="Mudar o CDI" fechar="Pronto" @restaurar="restaurarCdi">
        <div class="cpr-item">
          <CalcSliderField v-model="cdiNum" label="CDI (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(cdiNum)}%`" />
          <p class="cdi__porque">{{ fonteCdi }}</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <p v-if="conta && contaOutro" class="cdi__equivale">
        <template v-if="titulo === 'cdb'">Numa LCI ou LCA com a mesma taxa, isenta de IR, o líquido seria <strong>{{ reaisRf(contaOutro.liquido) }}</strong>.</template>
        <template v-else>Num CDB com a mesma taxa, depois do IR, o líquido seria <strong>{{ reaisRf(contaOutro.liquido) }}</strong>.</template>
        A diferença é o imposto: {{ reaisRf(Math.abs(contaOutro.liquido - conta.liquido)) }}.
      </p>
      <div v-if="linhasEvolucao.length" class="cdi__evolucao">
        <h3 class="cdi__quadro-titulo">Quanto você teria se resgatasse antes</h3>
        <p class="cdi__porque">O resgate em cada {{ meses <= 24 ? 'mês' : 'ano' }}, com o IR de cada aplicação pela idade dela naquele dia.</p>
        <div class="cdi__evolucao-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasEvolucao" :rows="linhasEvolucao" :accent-col="4" />
        </div>
      </div>
      <p class="cdi__nota">
        O % do CDI vai sobre o CDI de cada dia útil, na base de 252, e o prazo conta em dias corridos sobre 365.
        Cada aporte tem o próprio prazo: o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação, como o banco retém.
        É uma simulação com o CDI informado, não promessa de rendimento nem recomendação.
      </p>
    </template>
  </CalcConta>
</template>

<style scoped>
.cdi__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdi__vazio { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

/* a conta: rótulo à esquerda, número à direita, como as linhas do CalcPremissas */
.cdi__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.cdi__tabela { width: 100%; margin-top: 10px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.cdi__tabela :is(th, td) { padding: 10px 0; border-top: 1px solid var(--nu-line); color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); text-align: left; }
.cdi__tabela td { text-align: right; color: var(--nu-ink); font-weight: var(--nu-w-medio); white-space: nowrap; padding-left: 12px; }
.cdi__total :is(th, td) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.cdi__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.cdi__equivale { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdi__equivale strong { font-weight: var(--nu-w-forte); }
.cdi__evolucao { margin-top: 24px; }
.cdi__evolucao-tabela { margin-top: 14px; }
.cdi__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
</style>
