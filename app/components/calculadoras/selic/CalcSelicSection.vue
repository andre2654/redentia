<script setup lang="ts">
// A conta de /calculadora/selic: quanto rende o Tesouro Selic com valor
// inicial e aporte mensal, líquido de IR, IOF e custódia. A matemática está em
// utils/selic.ts (testada em tests/selic.test.ts); aqui só os campos, o número
// e as tabelas. A Selic, o CDI e a poupança vêm de
// /api/quanto-rende/taxas (SGS do Banco Central, a mesma rota de
// /calculadora/cdi). Sem a série, o campo abre com um número de exemplo, dito
// como exemplo.
// Visual de antes (13/12/2026): a conta mora no cartão CalcConta, com a frase
// (CalcFrase, CalcFraseCampo e CalcFraseOpcao), o CalcNumero e as premissas no
// CalcPremissas, como a calculadora de juros compostos. A conta, os textos e os
// links são os do PR que criou a página.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi, simularCdi } from '~/utils/cdi'
import { MESES_MAX_SELIC, evolucaoSelic, poupancaComAportes, simularSelic } from '~/utils/selic'

const props = defineProps<{ sectionId?: string; trilha?: { name: string; path: string }[] }>()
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
  const inicial = reaisDoLinkRf(txt(q.valor))
  if (Number.isFinite(inicial) && inicial >= 0) inicialTxt.value = nf(inicial)
  const mensal = reaisDoLinkRf(txt(q.aporte))
  if (Number.isFinite(mensal) && mensal >= 0) mensalTxt.value = nf(mensal)
  const prazo = numeroBrRf(txt(q.prazo))
  if (Number.isFinite(prazo) && prazo > 0) prazoTxt.value = nf(prazo)
  const u = txt(q.unidade)
  if (u === 'meses' || u === 'anos') unidade.value = u
  // a taxa acima da Selic, que a conta guardada leva no link
  const a = numeroBrRf(txt(q.adicional))
  if (Number.isFinite(a) && a >= 0 && a <= 1) adicionalTxt.value = nf(a, 4)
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


const colunasEvolucao = [
  'Resgate em',
  'Investido',
  'Bruto',
  'Imposto e custódia',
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
const adicionalNum = campoNum(adicionalTxt, false, 4)
const selicNum = campoNum(selicTxt)
const adicionalAtalhos = [0, 0.05, 0.1].map((v) => ({ label: `${nf(v)}%`, value: v }))
const resumoSelic = computed(() => `Selic de ${nf(selicNum.value)}% ao ano · ${custodiaSel.value === 'com' ? 'com' : 'sem'} taxa de custódia`)
function restaurarSelic() {
  selicTxt.value = nf(selicDoBc.value ?? SELIC_EXEMPLO)
  custodiaSel.value = 'com'
}

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&aporte=&prazo=&unidade=&adicional=)
const CAMINHO = '/calculadora/selic'
const simParams = computed<Record<string, number>>(() => ({
  valor: entrada.value.inicial,
  aporte: entrada.value.mensal,
  prazo: numeroBrRf(prazoTxt.value),
  adicional: Number.isFinite(adicional.value) ? adicional.value : 0,
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value }))
const simLabel = computed(() => `${aplicadoEscrito.value} no Tesouro Selic por ${prazoEscrito.value}`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.liquido * 100) / 100 } : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries({ ...simParams.value, ...simTextos.value }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => {
  const c = conta.value
  if (!c) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `Tesouro Selic por ${prazoEscrito.value}`,
    valor: reaisRf(c.liquido),
    selo: `${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} de rendimento líquido`,
    serie: [entrada.value.inicial, ...evolucao.value.map((l) => l.liquido)],
    rotulos: ['hoje', prazoEscrito.value] as [string, string],
    pergunta: '“Tesouro Selic ou CDB a 100% do CDI: qual rende mais?”',
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor)) inicialTxt.value = nf(p.valor!)
  if (Number.isFinite(p.aporte)) mensalTxt.value = nf(p.aporte!)
  if (Number.isFinite(p.prazo)) prazoTxt.value = nf(p.prazo!)
  if (Number.isFinite(p.adicional)) adicionalTxt.value = nf(p.adicional!, 4)
}
function aplicarTextos(t: Record<string, string>) {
  if (t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
}
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'selic'">
    <template #title>Calculadora da Selic</template>
    <template #topo>
      <CalcSimSaves variant="history" calculator="selic" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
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
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="unidade === 'anos' ? MESES_MAX_SELIC / 12 : MESES_MAX_SELIC" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="OPCOES_UNIDADE" /> no Tesouro Selic, a Selic mais <CalcFraseCampo
          v-model="adicionalNum" rotulo="Taxa acima da Selic (% ao ano)" :min="0" :max="1" :passo="0.01" :casas="4" livre
          :texto="`${nf(adicionalNum, 4)}%`" sufixo="% ao ano" :atalhos="adicionalAtalhos"
        /> ao ano.
      </CalcFrase>
      <p class="sel__porque">O aporte entra no fim de cada mês; deixe 0 para só o valor inicial. A taxa acima da Selic é a que aparece na compra do título, como 0,08; deixe 0 para só a Selic.</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" v-bind="numeroDoAzul" />
      <p v-else class="sel__vazio" role="alert">Informe um valor inicial ou um aporte mensal e um prazo de 1 a {{ MESES_MAX_SELIC / 12 }} anos para ver o líquido.</p>
    </template>

    <template v-if="conta" #acoes>
      <CalcSimSaves
        variant="save" calculator="selic" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      >
        <CalcCompartilhar :link="link" titulo="A minha conta do Tesouro Selic, na Aportou" />
      </CalcSimSaves>
    </template>

    <template #grafico>
      <div class="sel__quadro">
        <h3 class="sel__quadro-titulo">A conta do Tesouro Selic</h3>
        <table v-if="conta" class="sel__tabela">
          <caption class="sel__oculto">Taxa, valor investido, imposto, custódia e líquido</caption>
          <tbody>
            <tr><th scope="row">Taxa ao ano</th><td>{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Taxa ao mês</th><td>{{ pctRf(conta.taxaMensal, true, 3) }}</td></tr>
            <tr><th scope="row">Total investido</th><td>{{ reaisRf(conta.investido) }}</td></tr>
            <tr><th scope="row">Valor bruto</th><td>{{ reaisRf(conta.bruto) }}</td></tr>
            <tr v-if="conta.iof > 0"><th scope="row">IOF dos aportes com menos de 30 dias</th><td>− {{ reaisRf(conta.iof) }}</td></tr>
            <tr><th scope="row">IR</th><td>− {{ reaisRf(conta.ir) }}</td></tr>
            <tr><th scope="row">Taxa de custódia</th><td>{{ conta.custodia > 0 ? `− ${reaisRf(conta.custodia)}` : 'Isenta' }}</td></tr>
            <tr class="sel__total"><th scope="row">Valor líquido</th><td>{{ reaisRf(conta.liquido) }}</td></tr>
            <tr><th scope="row">Rendimento líquido</th><td>{{ reaisRf(conta.rendimentoLiquido) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="sel__nota">Sem conta ainda: confira os valores e o prazo.</p>
      </div>
    </template>

    <template #premissas>
      <CalcPremissas nome="O indicador da conta" :resumo="resumoSelic" abrir="Mudar a Selic e a custódia" fechar="Pronto" @restaurar="restaurarSelic">
        <div class="cpr-item">
          <CalcSliderField v-model="selicNum" label="Selic (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(selicNum)}%`" />
          <p class="sel__porque">{{ fonteSelic }}</p>
        </div>
        <div class="cpr-item">
          <p id="sel-custodia" class="sel__rotulo">Taxa de custódia da B3</p>
          <NuTrilho v-model="custodiaSel" :opcoes="opcoesCustodia" aria-labelledby="sel-custodia" tamanho="p" />
          <p class="sel__porque">0,20% ao ano só sobre o que passar de R$ 10.000 em Tesouro Selic.</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <p v-if="conta && (poupanca != null || cdb100)" class="sel__equivale">
        Com o mesmo dinheiro e o mesmo prazo,
        <template v-if="poupanca != null">a poupança chegaria a <strong>{{ reaisRf(poupanca) }}</strong></template><template v-if="poupanca != null && cdb100"> e </template>
        <template v-if="cdb100">um CDB a 100% do CDI, a <strong>{{ reaisRf(cdb100.liquido) }}</strong> líquidos</template>.
      </p>
      <div v-if="linhasEvolucao.length" class="sel__evolucao">
        <h3 class="sel__quadro-titulo">Quanto você teria se resgatasse antes</h3>
        <p class="sel__porque">O resgate em cada {{ meses <= 24 ? 'mês' : 'ano' }}, com o IR de cada aplicação pela idade dela naquele dia e a custódia até ali.</p>
        <div class="sel__evolucao-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasEvolucao" :rows="linhasEvolucao" :accent-col="4" />
        </div>
      </div>
      <p class="sel__nota">
        O Tesouro Selic rende a Selic de cada dia útil mais a taxa da compra, e o prazo conta em dias corridos sobre 365.
        Cada aporte tem o próprio prazo: o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação.
        A conta não inclui a variação do preço do título antes do vencimento nem taxa de corretora.
        É uma simulação com a Selic informada, não promessa de rendimento nem recomendação.
      </p>
    </template>
  </CalcConta>
</template>

<style scoped>
.sel__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.sel__vazio { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

/* a conta: rótulo à esquerda, número à direita, como as linhas do CalcPremissas */
.sel__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.sel__tabela { width: 100%; margin-top: 10px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.sel__tabela :is(th, td) { padding: 10px 0; border-top: 1px solid var(--nu-line); color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); text-align: left; }
.sel__tabela td { text-align: right; color: var(--nu-ink); font-weight: var(--nu-w-medio); white-space: nowrap; padding-left: 12px; }
.sel__total :is(th, td) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.sel__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.sel__equivale { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.sel__equivale strong { font-weight: var(--nu-w-forte); }
.sel__evolucao { margin-top: 24px; }
.sel__evolucao-tabela { margin-top: 14px; }
.sel__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.sel__rotulo { margin: 0 0 10px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.4; }
</style>
