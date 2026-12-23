<script setup lang="ts">
// A conta de /calculadora/cdi: quanto rende X% do CDI com valor inicial e
// aporte mensal, líquido de IR. A matemática está em utils/cdi.ts (testada em
// tests/cdi.test.ts); aqui só os campos, o número e as tabelas.
// O CDI vem de /api/quanto-rende/taxas (SGS do Banco Central, a mesma rota de
// /calculadora/cdb, /quanto-rende e do Tesouro Reserva). Sem a série, o campo
// abre com um número de exemplo, dito como exemplo.
// O imposto da LCI ou LCA depende da emissão (useEmissaoLci): o campo diz de
// quando é o título do valor inicial, e cada aporte entra com a própria data.
import ComposicaoResgate from '../cdi/ComposicaoResgate.vue'
import EvolucaoResgates from '../cdi/EvolucaoResgates.vue'
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf, type EmissaoRf } from '~/utils/rendaFixa'
import { MESES_MAX_CDI, evolucaoCdi, mesesPorExtensoCdi, simularCdi, type EntradaCdi } from '~/utils/cdi'

const props = defineProps<{ sectionId?: string; trilha?: { name: string; path: string }[] }>()
const route = useRoute()
const { hoje, emissao, lerEmissao } = useEmissaoLci()

/** o CDI de exemplo quando o Banco Central não responde (não é dado) */
const CDI_EXEMPLO = 14

const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)

const nf = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(n)
const dataBr = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : 'data indisponível'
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
const link = computed(() => linkSimulacao('/calculadora/cdi', {
  valor: inicialTxt.value, aporte: mensalTxt.value, prazo: prazoTxt.value, unidade: unidade.value, taxa: percentualTxt.value, titulo: titulo.value, emitida: titulo.value === 'lci' ? emissao.value : null, cdi: cdiTxt.value,
}))
function lerQuery() {
  const q = route.query
  const cdiLink = numeroSimulacao(q.cdi)
  if (cdiLink != null) cdiTxt.value = nf(cdiLink)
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
  lerEmissao(txt(q.emitida))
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

const dinheiro = computed(() => ({
  inicial: Number.isFinite(inicial.value) ? inicial.value : 0,
  mensal: Number.isFinite(mensal.value) ? mensal.value : 0,
  meses: meses.value,
  percentual: percentual.value,
  cdiAnual: cdiAnual.value,
}))
const noCdb = computed<EntradaCdi>(() => ({ ...dinheiro.value, titulo: 'cdb' }))
const naLci = (e: EmissaoRf): EntradaCdi => ({ ...dinheiro.value, titulo: 'lci', emissao: e, inicio: hoje.value })
const entrada = computed(() => (titulo.value === 'lci' ? naLci(emissao.value) : noCdb.value))
const conta = computed(() => {
  const resultado = simularCdi(entrada.value)
  return resultado && Number.isFinite(resultado.liquido) ? resultado : null
})
/** a mesma taxa no outro tipo de título, para ver o peso do IR: o CDB, ou a LCI ou LCA de cada emissão */
const contaNoCdb = computed(() => (titulo.value === 'lci' ? simularCdi(noCdb.value) : null))
const contasNaLci = computed(() => {
  if (titulo.value === 'lci') return null
  const ate2026 = simularCdi(naLci(2026))
  const de2027 = simularCdi(naLci(2027))
  return ate2026 && de2027 ? { ate2026, de2027 } : null
})
/** a LCI ou LCA emitida até 31/12/2026 em que nenhum aporte pagou imposto */
const isenta = computed(() => titulo.value === 'lci' && emissao.value === 2026 && conta.value?.ir === 0)
const evolucao = computed(() => evolucaoCdi(entrada.value))

const prazoEscrito = computed(() => mesesPorExtensoCdi(meses.value))

const opcoesUnidade = [
  { valor: 'meses' as const, rotulo: 'Meses' },
  { valor: 'anos' as const, rotulo: 'Anos' },
]
const opcoesTitulo = [
  { valor: 'cdb' as const, rotulo: 'CDB' },
  { valor: 'lci' as const, rotulo: 'LCI ou LCA' },
]

const rotuloEmissao = computed(() => EMISSOES_LCI.find((o) => o.value === emissao.value)!.label)
function impostoDaLci(ir: number): string {
  if (isenta.value) return 'Emitida até 31/12/2026: sem IR para pessoa física.'
  if (emissao.value === 2027) return `${reaisRf(ir)} de imposto: 5% sobre o rendimento, na fonte.`
  const inicialIsento = entrada.value.inicial > 0 ? ' O título do valor inicial, emitido até 31/12/2026, é isento.' : ''
  return `${reaisRf(ir)} de imposto: 5% sobre o rendimento dos aportes feitos a partir de 2027.${inicialIsento}`
}

// o número do azul
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  const imposto = titulo.value === 'cdb'
    ? `${reaisRf(c.ir + c.iof)} de imposto${c.iof > 0 ? ' (IR e IOF)' : ''}, alíquota média de ${pctRf(c.aliquotaMediaIr, false, 1)} sobre o rendimento.`
    : impostoDaLci(c.ir)
  return {
    legenda: cdiDoBc.value == null && cdiAnual.value === CDI_EXEMPLO
      ? 'Resgate líquido · Taxa de exemplo' : 'Resgate líquido estimado',
    valor: reaisRf(c.liquido),
    comparar: [
      { nome: 'Rendimento líquido', valor: reaisRf(c.rendimentoLiquido) },
      { nome: 'Imposto', valor: isenta.value ? 'Isento' : reaisRf(c.ir + c.iof) },
    ],
    detalhe: imposto,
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
  isenta.value ? 'Isenta' : reaisRf(l.imposto),
  reaisRf(l.liquido),
]))

const referencia = computed(() => {
  const taxa = cdiAnual.value
  const bc = cdiDoBc.value
  const origem = bc != null && nf(taxa) === nf(bc)
    ? 'BCB · ' + dataBr(taxas.value?.cdiData)
    : bc == null && taxa === CDI_EXEMPLO ? 'Exemplo' : 'Ajuste manual'
  return `CDI de ${nf(taxa)}% ao ano · ${origem}`
})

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
const unidades = computed(() => opcoesUnidade.map(o => ({
  value: o.valor,
  label: prazoNum.value === 1 ? o.rotulo.toLowerCase().replace(/^(anos|dias)$/, s => s.slice(0, -1)).replace('meses', 'mês') : o.rotulo.toLowerCase(),
})))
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

const NOME: Record<Titulo, string> = { cdb: 'CDB', lci: 'LCI ou LCA' }
const aplicadoEscrito = computed(() => {
  const partes: string[] = []
  if (entrada.value.inicial > 0) partes.push(reaisRf(entrada.value.inicial))
  if (entrada.value.mensal > 0) partes.push(`${reaisRf(entrada.value.mensal)} por mês`)
  return partes.join(' mais ')
})

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&aporte=&prazo=&unidade=&taxa=&titulo=&emitida=)
// `emitida` vai como número (2026 ou 2027): a conta guardada só aceita texto nos campos que já conhece
const CAMINHO = '/calculadora/cdi'
const simParams = computed<Record<string, number>>(() => ({
  valor: entrada.value.inicial,
  aporte: entrada.value.mensal,
  prazo: numeroBrRf(prazoTxt.value),
  taxa: percentual.value,
  ...(titulo.value === 'lci' ? { emitida: emissao.value } : {}),
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value, titulo: titulo.value }))
const simLabel = computed(() => `${aplicadoEscrito.value} em ${NOME[titulo.value]}${titulo.value === 'lci' ? ` emitida ${rotuloEmissao.value},` : ''} a ${nf(percentual.value)}% do CDI por ${prazoEscrito.value}`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.liquido * 100) / 100 } : undefined))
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
  lerEmissao(p.emitida)
}
function aplicarTextos(t: Record<string, string>) {
  if (t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
  if (t.titulo === 'cdb' || t.titulo === 'lci') titulo.value = t.titulo
}
</script>

<template>
  <CalcConta conversa="cdi" :detalhes="conta ? 'Ver resgates' : undefined" :section-id="sectionId ?? 'cdi'">
    <template #title><span class="nu-sr">Calculadora de </span>CDI</template>
    <template v-if="conta" #topo>
      <CalcCompartilhar :link="link" titulo="Simulação de CDI na Aportou" />
      <CalcSimSaves
        variant="save" calculator="cdi" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #acoes>
      <CalcSimSaves variant="history" calculator="cdi" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>
    <template #frase>
      <CalcFrase>
        Invisto <CalcFraseCampo
          v-model="inicialNum" rotulo="Valor inicial" :min="0" :max="1000000" :passo="500" livre
          :texto="reaisRf(inicialNum)" prefixo="R$" :atalhos="inicialAtalhos"
        /> e mais <CalcFraseCampo
          v-model="mensalNum" rotulo="Aporte mensal" :min="0" :max="20000" :passo="50" livre
          :texto="reaisRf(mensalNum)" prefixo="R$" :atalhos="mensalAtalhos"
        /> por mês durante <CalcFraseCampo
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="unidade === 'anos' ? MESES_MAX_CDI / 12 : MESES_MAX_CDI" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="unidades" /> em <CalcFraseOpcao v-model="titulo" rotulo="Título" :opcoes="OPCOES_TITULO" /><template v-if="titulo === 'lci'"> emitida <CalcFraseOpcao v-model="emissao" rotulo="Emitida" :opcoes="EMISSOES_LCI" />,</template> a <CalcFraseCampo
          v-model="percentualNum" rotulo="Percentual do CDI" :min="0" :max="200" :passo="1" :casas="2" livre
          :texto="`${nf(percentualNum)}%`" sufixo="% do CDI" :atalhos="percentualAtalhos"
        /> do CDI.
      </CalcFrase>
      <p v-if="titulo === 'lci' && entrada.mensal > 0" class="cdi__porque cdi__ajuda">Cada aporte é um título novo. Os feitos a partir de 2027 pagam 5% de imposto sobre o rendimento.</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" :legenda="numeroDoAzul.legenda" :valor="numeroDoAzul.valor" :comparar="numeroDoAzul.comparar" :explica="referencia" />
      <p v-else class="cdi__vazio" role="alert">Informe um valor inicial ou um aporte mensal, um prazo de 1 mês a {{ MESES_MAX_CDI / 12 }} anos e um percentual do CDI para ver o líquido.</p>
    </template>

    <template #grafico>
      <EvolucaoResgates v-if="conta" :inicial="entrada.inicial" :linhas="evolucao" />
    </template>

    <template #premissas="{ controles }">
      <CalcPremissas v-bind="controles" nome="O indicador da conta" :resumo="`CDI de ${nf(cdiNum)}% ao ano`" abrir="Ajustar CDI" fechar="Pronto" @restaurar="restaurarCdi">
        <div class="cpr-item">
          <CalcSliderField v-model="cdiNum" label="CDI (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(cdiNum)}%`" />
          <p class="cdi__porque">{{ fonteCdi }}</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <ComposicaoResgate v-if="conta && numeroDoAzul" :conta="conta" :isento="isenta">
        <p class="cdi__porque">{{ numeroDoAzul.detalhe }}</p>
      </ComposicaoResgate>
      <p class="cdi__porque">
        O aporte entra no fim de cada mês. Use zero para simular só o valor inicial. 100 é o CDI inteiro. 110 é 110% do CDI.
        <template v-if="titulo === 'cdb'">Com IR pela tabela regressiva, como CDB, LC e RDB.</template>
        <template v-else>LCI e LCA emitidas até 31/12/2026 são isentas de IR para pessoa física. As emitidas a partir de 2027 pagam 5%.</template>
      </p>
      <p v-if="conta && contaNoCdb" class="cdi__equivale">
        Num CDB com a mesma taxa, depois do IR, o líquido seria <strong>{{ reaisRf(contaNoCdb.liquido) }}</strong>.
        A diferença é o imposto: {{ reaisRf(Math.abs(contaNoCdb.liquido - conta.liquido)) }}.
      </p>
      <p v-else-if="conta && contasNaLci" class="cdi__equivale">
        <template v-if="entrada.inicial > 0">
          Numa LCI ou LCA com a mesma taxa, o líquido seria <strong>{{ reaisRf(contasNaLci.ate2026.liquido) }}</strong> se emitida até 31/12/2026 e <strong>{{ reaisRf(contasNaLci.de2027.liquido) }}</strong> se emitida a partir de 2027.
          <template v-if="entrada.mensal > 0">Nas duas, os aportes feitos a partir de 2027 pagam 5% sobre o rendimento.</template>
        </template>
        <template v-else>Numa LCI ou LCA com a mesma taxa, o líquido seria <strong>{{ reaisRf(contasNaLci.de2027.liquido) }}</strong>. Os aportes feitos a partir de 2027 pagam 5% sobre o rendimento.</template>
      </p>
      <div v-if="linhasEvolucao.length" class="cdi__evolucao">
        <h3 class="cdi__quadro-titulo">Resgates até {{ prazoEscrito }}</h3>
        <p class="cdi__porque">O valor em cada {{ meses <= 24 ? 'mês' : 'ano' }}{{ titulo === 'cdb' ? ', descontado o IR conforme o prazo de cada aplicação' : isenta ? ', sem IR' : ', descontados os 5% de IR dos títulos emitidos a partir de 2027' }}.</p>
        <div class="cdi__evolucao-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasEvolucao" :rows="linhasEvolucao" :accent-col="4" />
        </div>
      </div>
      <p class="cdi__nota">
        O % do CDI vai sobre o CDI de cada dia útil, na base de 252, e o prazo conta em dias corridos sobre 365.
        Cada aporte tem a própria data e o próprio prazo. No CDB, o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação, como o banco retém. Na LCI ou LCA, o aporte feito a partir de 2027 paga 5%.
        É uma simulação com o CDI informado, não promessa de rendimento nem recomendação.
      </p>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="cdi" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.cdi__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdi__ajuda { color: #dbe5ff; }
.cdi__vazio { margin: 0; color: #dbe5ff; font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

.cdi__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }

.cdi__equivale { margin: 16px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdi__equivale strong { font-weight: var(--nu-w-forte); }
.cdi__evolucao { margin-top: 24px; }
.cdi__evolucao-tabela { margin-top: 14px; }
.cdi__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
</style>
