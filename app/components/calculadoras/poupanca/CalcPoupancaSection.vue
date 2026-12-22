<script setup lang="ts">
// A conta de /calculadora/poupanca: quanto rende a poupança com valor inicial
// e depósito mensal. A matemática está em utils/poupanca.ts (testada em
// tests/poupanca.test.ts); aqui só os campos, o número e as tabelas.
// O rendimento do mês, o CDI e a Selic vêm de /api/quanto-rende/taxas (SGS do
// Banco Central, a mesma rota de /calculadora/selic), e o IPCA de 12 meses, de
// /api/ipca/serie. Sem o Banco Central, o campo abre com um número de exemplo,
// dito como exemplo.
// O cartão é o das calculadoras de renda fixa: CalcConta com a frase
// (CalcFrase, CalcFraseCampo e CalcFraseOpcao), o CalcNumero e o CalcPremissas.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi, simularCdi } from '~/utils/cdi'
import { simularSelic } from '~/utils/selic'
import { ipca12Meses, mesPorExtenso, ultimoMesIpca } from '~/utils/ipca'
import { MESES_MAX_POUPANCA, evolucaoPoupanca, simularPoupanca, taxaAnualDaPoupanca } from '~/utils/poupanca'

const props = defineProps<{ sectionId?: string }>()
const route = useRoute()

/** o rendimento de exemplo quando o Banco Central não responde (não é dado) */
const TAXA_EXEMPLO = 0.6

const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)
interface RespostaSerie { inicio: number; variacoes: number[]; ultimo: number; fonte: 'bcb' | 'guardada' }
const { data: ipca } = await useAsyncData(
  'ipca-serie',
  () => $fetch<RespostaSerie>('/api/ipca/serie').catch(() => null),
)

const nf = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(n)
const dataBr = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

const taxaDoBc = computed(() => taxas.value?.poupancaMensal ?? null)

type Unidade = 'meses' | 'anos'

// os campos são texto (aceitam vírgula); a conta lê o número
const inicialTxt = ref('5.000')
const mensalTxt = ref('200')
const prazoTxt = ref('1')
const unidade = ref<Unidade>('anos')
const taxaTxt = ref(nf(taxaDoBc.value ?? TAXA_EXEMPLO, 4))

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
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'poupanca')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})

const inicial = computed(() => numeroBrRf(inicialTxt.value, true))
const mensal = computed(() => numeroBrRf(mensalTxt.value, true))
const meses = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(unidade.value === 'anos' ? n * 12 : n)
})
const taxaMensal = computed(() => numeroBrRf(taxaTxt.value))

const entrada = computed(() => ({
  inicial: Number.isFinite(inicial.value) ? inicial.value : 0,
  mensal: Number.isFinite(mensal.value) ? mensal.value : 0,
  meses: meses.value,
  taxaMensal: taxaMensal.value,
}))
const conta = computed(() => simularPoupanca(entrada.value))
const evolucao = computed(() => evolucaoPoupanca(entrada.value))

// para comparar: um CDB a 100% do CDI e o Tesouro Selic, com o mesmo dinheiro, líquidos
const cdb100 = computed(() => {
  const cdi = taxas.value?.cdiAnual
  if (cdi == null) return null
  return simularCdi({ inicial: entrada.value.inicial, mensal: entrada.value.mensal, meses: meses.value, percentual: 100, cdiAnual: cdi, isento: false })
})
const tesouroSelic = computed(() => {
  const selic = taxas.value?.selicAnual
  if (selic == null) return null
  return simularSelic({ inicial: entrada.value.inicial, mensal: entrada.value.mensal, meses: meses.value, selicAnual: selic, adicional: 0, custodia: true })
})
/** CDI e Selic iguais e saldo sem custódia dão o mesmo líquido: uma frase só */
const mesmoLiquido = computed(() => !!cdb100.value && !!tesouroSelic.value && Math.abs(cdb100.value.liquido - tesouroSelic.value.liquido) < 0.005)
// e a inflação: o IPCA dos 12 meses até o último mês publicado
const inflacao = computed(() => {
  const s = ipca.value
  if (!s?.variacoes?.length) return null
  const serie = { inicio: s.inicio, variacoes: s.variacoes }
  const v = ipca12Meses(serie)
  return v == null ? null : { variacao: v, ate: mesPorExtenso(ultimoMesIpca(serie)) }
})

const prazoEscrito = computed(() => mesesPorExtensoCdi(meses.value))
const aplicadoEscrito = computed(() => {
  const partes: string[] = []
  if (entrada.value.inicial > 0) partes.push(reaisRf(entrada.value.inicial))
  if (entrada.value.mensal > 0) partes.push(`${reaisRf(entrada.value.mensal)} por mês`)
  return partes.join(' mais ')
})

// o número do azul
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  return {
    legenda: `${aplicadoEscrito.value} na poupança por ${prazoEscrito.value}:`,
    valor: reaisRf(c.total),
    selo: `${reaisRf(c.investido)} depositados, +${reaisRf(c.rendimento)} de rendimento`,
    tom: 'ok' as const,
    explica: `O rendimento de ${pctRf(c.taxaMensal, true, 4)} ao mês dá ${pctRf(c.taxaAnual, true)} em 12 meses. A poupança não paga imposto de renda.`,
  }
})

const colunasEvolucao = ['Saque em', 'Depositado', 'Rendimento', 'Saldo']
const linhasEvolucao = computed(() => evolucao.value.map((l) => [
  mesesPorExtensoCdi(l.mes),
  reaisRf(l.investido),
  reaisRf(l.rendimento),
  reaisRf(l.total),
]))

const fonteTaxa = computed(() => {
  const t = taxas.value
  if (!t || taxaDoBc.value == null) return `${nf(TAXA_EXEMPLO, 4)}% ao mês é um exemplo: o Banco Central não respondeu agora. Troque pelo rendimento de hoje.`
  const periodo = t.poupancaFim ? `depósitos de ${dataBr(t.poupancaInicio)}, com aniversário em ${dataBr(t.poupancaFim)}` : `depósitos de ${dataBr(t.poupancaInicio)}`
  return `${nf(t.poupancaMensal, 4)}% ao mês, série 195 do SGS do Banco Central, para ${periodo}. O rendimento muda todo dia com a TR; a conta supõe que ele se repete no prazo todo.`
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
const taxaNum = campoNum(taxaTxt, false, 4)
const opcoesPrazo = computed(() => [
  { value: 'meses' as const, label: prazoNum.value === 1 ? 'mês' : 'meses' },
  { value: 'anos' as const, label: prazoNum.value === 1 ? 'ano' : 'anos' },
])
const inicialAtalhos = [0, 1000, 10000, 50000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const mensalAtalhos = [0, 100, 200, 500].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const prazoAtalhos = computed(() => (unidade.value === 'meses'
  ? [6, 12, 24, 36].map((v) => ({ label: `${v} meses`, value: v }))
  : [1, 2, 5, 10].map((v) => ({ label: `${v} ${v === 1 ? 'ano' : 'anos'}`, value: v }))))
const anualDoCampo = computed(() => taxaAnualDaPoupanca(taxaNum.value))
const resumoTaxa = computed(() => `Rendimento de ${nf(taxaNum.value, 4)}% ao mês${anualDoCampo.value != null ? `, ${nf(anualDoCampo.value)}% em 12 meses` : ''}`)
function restaurarTaxa() {
  taxaTxt.value = nf(taxaDoBc.value ?? TAXA_EXEMPLO, 4)
}

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&aporte=&prazo=&unidade=)
const CAMINHO = '/calculadora/poupanca'
const simParams = computed<Record<string, number>>(() => ({
  valor: entrada.value.inicial,
  aporte: entrada.value.mensal,
  prazo: numeroBrRf(prazoTxt.value),
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value }))
const simLabel = computed(() => `${aplicadoEscrito.value} na poupança por ${prazoEscrito.value}`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.total * 100) / 100 } : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries({ ...simParams.value, ...simTextos.value }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => {
  const c = conta.value
  if (!c) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `Poupança por ${prazoEscrito.value}`,
    valor: reaisRf(c.total),
    selo: `+${reaisRf(c.rendimento)} de rendimento`,
    serie: [entrada.value.inicial, ...evolucao.value.map((l) => l.total)],
    rotulos: ['hoje', prazoEscrito.value] as [string, string],
    pergunta: '“Poupança ou Tesouro Selic: qual rende mais?”',
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor)) inicialTxt.value = nf(p.valor!)
  if (Number.isFinite(p.aporte)) mensalTxt.value = nf(p.aporte!)
  if (Number.isFinite(p.prazo)) prazoTxt.value = nf(p.prazo!)
}
function aplicarTextos(t: Record<string, string>) {
  if (t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
}
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'poupanca'">
    <template #title>Calculadora da poupança</template>
    <template v-if="conta" #topo>
      <CalcCompartilhar :link="link" titulo="A minha conta da poupança, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="poupanca" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #acoes>
      <CalcSimSaves variant="history" calculator="poupanca" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>
    <template #frase>
      <CalcFrase>
        Começo com <CalcFraseCampo
          v-model="inicialNum" rotulo="Valor inicial" :min="0" :max="1000000" :passo="500" livre
          :texto="reaisRf(inicialNum)" prefixo="R$" :atalhos="inicialAtalhos"
        />, deposito <CalcFraseCampo
          v-model="mensalNum" rotulo="Depósito mensal" :min="0" :max="20000" :passo="50" livre
          :texto="reaisRf(mensalNum)" prefixo="R$" :atalhos="mensalAtalhos"
        /> por mês e deixo na poupança por <CalcFraseCampo
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="unidade === 'anos' ? MESES_MAX_POUPANCA / 12 : MESES_MAX_POUPANCA" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="opcoesPrazo" />.
      </CalcFrase>
      <p class="pou__porque pou__ajuda">O depósito entra no fim de cada mês; deixe 0 para só o valor inicial. A poupança rende uma vez por mês, no aniversário do depósito.</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" v-bind="numeroDoAzul" />
      <p v-else class="pou__vazio" role="alert">Informe um valor inicial ou um depósito mensal e um prazo de 1 mês a {{ MESES_MAX_POUPANCA / 12 }} anos para ver o saldo.</p>
    </template>


    <template #grafico>
      <div class="pou__quadro">
        <h3 class="pou__quadro-titulo">A conta da poupança</h3>
        <table v-if="conta" class="pou__tabela">
          <caption class="pou__oculto">Rendimento, total depositado e saldo final</caption>
          <tbody>
            <tr><th scope="row">Rendimento ao mês</th><td>{{ pctRf(conta.taxaMensal, true, 4) }}</td></tr>
            <tr><th scope="row">Rendimento em 12 meses</th><td>{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Total depositado</th><td>{{ reaisRf(conta.investido) }}</td></tr>
            <tr><th scope="row">Rendimento</th><td>{{ reaisRf(conta.rendimento) }}</td></tr>
            <tr><th scope="row">Imposto de renda</th><td>Isenta</td></tr>
            <tr class="pou__total"><th scope="row">Saldo final</th><td>{{ reaisRf(conta.total) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="pou__nota">Sem conta ainda: confira os valores e o prazo.</p>
      </div>
    </template>

    <template #premissas>
      <CalcPremissas nome="O rendimento da conta" :resumo="resumoTaxa" abrir="Mudar o rendimento" fechar="Pronto" @restaurar="restaurarTaxa">
        <div class="cpr-item">
          <CalcSliderField v-model="taxaNum" label="Rendimento da poupança (% ao mês)" :min="0" :max="1.5" :step="0.01" :value-text="`${nf(taxaNum, 4)}%`" />
          <p class="pou__porque">{{ fonteTaxa }}</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <p v-if="conta && mesmoLiquido" class="pou__equivale">
        Com o mesmo dinheiro e o mesmo prazo, um CDB a 100% do CDI ou o Tesouro Selic chegariam a <strong>{{ reaisRf(cdb100!.liquido) }}</strong> líquidos, já com o imposto.
      </p>
      <p v-else-if="conta && (cdb100 || tesouroSelic)" class="pou__equivale">
        Com o mesmo dinheiro e o mesmo prazo,
        <template v-if="cdb100">um CDB a 100% do CDI chegaria a <strong>{{ reaisRf(cdb100.liquido) }}</strong> líquidos</template><template v-if="cdb100 && tesouroSelic"> e </template>
        <template v-if="tesouroSelic">o Tesouro Selic, a <strong>{{ reaisRf(tesouroSelic.liquido) }}</strong> líquidos</template>, já com o imposto.
      </p>
      <p v-if="conta && inflacao" class="pou__inflacao">
        Nos 12 meses até {{ inflacao.ate }}, a inflação pelo IPCA foi de {{ pctRf(inflacao.variacao) }}. No rendimento informado, a poupança dá {{ pctRf(conta.taxaAnual, true) }} em 12 meses.
      </p>
      <div v-if="linhasEvolucao.length" class="pou__evolucao">
        <h3 class="pou__quadro-titulo">Quanto você teria se sacasse antes</h3>
        <p class="pou__porque">O saldo em cada {{ meses <= 24 ? 'mês' : 'ano' }}, no aniversário do depósito.</p>
        <div class="pou__evolucao-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasEvolucao" :rows="linhasEvolucao" :accent-col="3" />
        </div>
      </div>
      <p class="pou__nota">
        A poupança rende no aniversário de cada depósito, sobre o menor saldo do período: quem saca antes do aniversário perde o rendimento daquele mês.
        A conta usa meses inteiros e supõe o mesmo rendimento no prazo todo; a TR muda todo dia, e a regra muda se a Selic cair a 8,5% ao ano ou menos.
        É uma simulação com o rendimento informado, não promessa de rendimento nem recomendação.
      </p>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="poupanca" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.pou__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.pou__vazio { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

/* a conta: rótulo à esquerda, número à direita, como nas calculadoras de renda fixa */
.pou__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.pou__tabela { width: 100%; margin-top: 10px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.pou__tabela :is(th, td) { padding: 10px 0; border-top: 1px solid var(--nu-line); color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); text-align: left; }
.pou__tabela td { text-align: right; color: var(--nu-ink); font-weight: var(--nu-w-medio); white-space: nowrap; padding-left: 12px; }
.pou__total :is(th, td) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.pou__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.pou__equivale { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.pou__equivale strong { font-weight: var(--nu-w-forte); }
.pou__inflacao { margin: 12px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.55; }
.pou__evolucao { margin-top: 24px; }
.pou__evolucao-tabela { margin-top: 14px; }
.pou__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.pou__quadro, .pou__ajuda, .pou__vazio {
  --nu-ink: #fff;
  --nu-gray: #dae3ff;
  --nu-gray-2: #d1ddff;
  --nu-gray-3: #e3ebff;
  --nu-line: rgb(255 255 255 / 20%);
}
</style>
