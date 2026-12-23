<script setup lang="ts">
// A conta de /calculadora/renda-fixa: o mesmo dinheiro, no mesmo prazo, em
// CDB, LCI ou LCA, Tesouro Selic e poupança. A comparação está em
// utils/rendaFixaComparar.ts (testada em tests/renda-fixa-comparar.test.ts),
// que só chama as contas das outras calculadoras; aqui só os campos, o número,
// as barras e a tabela. CDI, Selic e poupança vêm de /api/quanto-rende/taxas
// (SGS do Banco Central), e o IPCA de 12 meses, de /api/ipca/serie. Sem o
// Banco Central, os campos abrem com números de exemplo, ditos como exemplo.
// O cartão é o das calculadoras de renda fixa: CalcConta com a frase
// (CalcFrase, CalcFraseCampo e CalcFraseOpcao), o CalcNumero, o CalcBarras e
// o CalcPremissas.
// O imposto da LCI ou LCA depende da emissão (useEmissaoLci): o campo diz de
// quando é o título do valor inicial, e cada aporte entra com a própria data.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi } from '~/utils/cdi'
import { ipca12Meses, mesPorExtenso, ultimoMesIpca } from '~/utils/ipca'
import { MESES_MAX_COMPARAR, compararRendaFixa, lciQueEmpata, type ProdutoRf } from '~/utils/rendaFixaComparar'

const props = defineProps<{ sectionId?: string }>()
const route = useRoute()
const { hoje, emissao, rotuloEmissao, lerEmissao } = useEmissaoLci()

/** as taxas de exemplo quando o Banco Central não responde (não são dado) */
const CDI_EXEMPLO = 14
const POUPANCA_EXEMPLO = 0.6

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

type Unidade = 'meses' | 'anos'

// os campos são texto (aceitam vírgula); a conta lê o número
const inicialTxt = ref('10.000')
const mensalTxt = ref('500')
const prazoTxt = ref('2')
const unidade = ref<Unidade>('anos')
const cdbTxt = ref('100')
const lciTxt = ref('90')
const cdiTxt = ref(nf(taxas.value?.cdiAnual ?? CDI_EXEMPLO))
const selicTxt = ref(nf(taxas.value?.selicAnual ?? CDI_EXEMPLO))
const poupTxt = ref(nf(taxas.value?.poupancaMensal ?? POUPANCA_EXEMPLO, 4))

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
  const cdb = numeroBrRf(txt(q.cdb))
  if (Number.isFinite(cdb) && cdb > 0 && cdb <= 300) cdbTxt.value = nf(cdb)
  const lci = numeroBrRf(txt(q.lci))
  if (Number.isFinite(lci) && lci > 0 && lci <= 300) lciTxt.value = nf(lci)
  lerEmissao(txt(q.emitida))
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'renda-fixa')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})

const inicial = computed(() => numeroBrRf(inicialTxt.value, true))
const mensal = computed(() => numeroBrRf(mensalTxt.value, true))
const meses = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(unidade.value === 'anos' ? n * 12 : n)
})

const entrada = computed(() => ({
  inicial: Number.isFinite(inicial.value) ? inicial.value : 0,
  mensal: Number.isFinite(mensal.value) ? mensal.value : 0,
  meses: meses.value,
  cdbPct: numeroBrRf(cdbTxt.value),
  lciPct: numeroBrRf(lciTxt.value),
  emissao: emissao.value,
  inicio: hoje.value,
  cdiAnual: numeroBrRf(cdiTxt.value),
  selicAnual: numeroBrRf(selicTxt.value),
  poupancaMensal: numeroBrRf(poupTxt.value),
}))
/** a emissão que se escolhe é a do título do valor inicial: só com aportes, vale a data de cada um */
const comEmissao = computed(() => entrada.value.inicial > 0)
const linhas = computed(() => compararRendaFixa(entrada.value))
/** quanto a LCI ou LCA de cada emissão precisa pagar para dar o líquido do CDB */
const empate = computed(() => {
  if (!linhas.value) return null
  const ate2026 = lciQueEmpata({ ...entrada.value, emissao: 2026 })
  const de2027 = lciQueEmpata({ ...entrada.value, emissao: 2027 })
  if (ate2026 == null || de2027 == null) return null
  // só com aportes, a emissão do valor inicial não entra: as duas taxas são a mesma
  return nf(ate2026) === nf(de2027)
    ? `${nf(de2027)}% do CDI`
    : `${nf(ate2026)}% do CDI (emitida até 31/12/2026) ou ${nf(de2027)}% (emitida a partir de 2027)`
})

const nomeDe = (p: ProdutoRf) => ({
  cdb: `CDB a ${nf(entrada.value.cdbPct)}% do CDI`,
  lci: `LCI ou LCA a ${nf(entrada.value.lciPct)}% do CDI${comEmissao.value ? `, emitida ${rotuloEmissao.value}` : ''}`,
  selic: 'Tesouro Selic',
  poupanca: 'Poupança',
}[p])

// a inflação: o IPCA dos 12 meses até o último mês publicado
const inflacao = computed(() => {
  const s = ipca.value
  if (!s?.variacoes?.length) return null
  const serie = { inicio: s.inicio, variacoes: s.variacoes }
  const v = ipca12Meses(serie)
  return v == null ? null : { variacao: v, ate: mesPorExtenso(ultimoMesIpca(serie)) }
})

/** a diferença entre dois saldos como eles aparecem na tela, em centavos */
const centavos = (v: number) => Math.round(v * 100) / 100
const prazoEscrito = computed(() => mesesPorExtensoCdi(meses.value))
const aplicadoEscrito = computed(() => {
  const partes: string[] = []
  if (entrada.value.inicial > 0) partes.push(reaisRf(entrada.value.inicial))
  if (entrada.value.mensal > 0) partes.push(`${reaisRf(entrada.value.mensal)} por mês`)
  return partes.join(' mais ')
})

// o número do azul: o maior líquido da conta, com o nome de quem deu
const numeroDoAzul = computed(() => {
  const l = linhas.value
  if (!l) return null
  const maior = l[0]!
  const menor = l.at(-1)!
  const empateTxt = empate.value ? ` Uma LCI ou LCA empata com o ${nomeDe('cdb')} se pagar ${empate.value}.` : ''
  return {
    legenda: `${aplicadoEscrito.value} por ${prazoEscrito.value}. O maior saldo líquido desta conta:`,
    valor: reaisRf(maior.liquido),
    selo: nomeDe(maior.produto),
    tom: 'azul' as const,
    explica: `${reaisRf(centavos(maior.liquido) - centavos(menor.liquido))} a mais que ${menor.produto === 'poupanca' ? 'a poupança' : `o menor saldo, ${nomeDe(menor.produto)}`}.${empateTxt}`,
  }
})

// as barras: o saldo líquido de cada um; o comprimento é o rendimento líquido
const barras = computed(() => {
  const l = linhas.value
  if (!l) return []
  const teto = Math.max(...l.map((x) => x.rendimentoLiquido), 0)
  return l.map((x) => ({
    rotulo: nomeDe(x.produto),
    valor: reaisRf(x.liquido),
    largura: teto > 0 ? `${Math.max(2, (x.rendimentoLiquido / teto) * 100).toFixed(1)}%` : null,
  }))
})

const CAMINHO_DE: Record<ProdutoRf, string> = { cdb: '/calculadora/cdb', lci: '/calculadora/cdb', selic: '/calculadora/selic', poupanca: '/calculadora/poupanca' }
// cinco colunas: o bruto é o líquido mais os descontos, e seis não cabem sem quebrar o número
const colunas = ['Onde', 'Taxa bruta ao ano', 'IR, IOF e custódia', 'Saldo líquido', 'Rendimento líquido']
const linhasTabela = computed(() => (linhas.value ?? []).map((x) => [
  nomeDe(x.produto),
  pctRf(x.taxaAnual, true),
  x.descontos > 0 ? `− ${reaisRf(x.descontos)}` : reaisRf(0),
  reaisRf(x.liquido),
  reaisRf(x.rendimentoLiquido),
]))

const fonteTaxas = computed(() => {
  const t = taxas.value
  if (!t) return `CDI e Selic de ${nf(CDI_EXEMPLO)}% ao ano e poupança de ${nf(POUPANCA_EXEMPLO, 4)}% ao mês são exemplos: o Banco Central não respondeu agora. Troque pelas taxas de hoje.`
  return `SGS do Banco Central: CDI de ${nf(t.cdiAnual)}% ao ano (dado de ${dataBr(t.cdiData)}), Selic de ${nf(t.selicAnual)}% ao ano (${dataBr(t.selicData)}) e poupança de ${nf(t.poupancaMensal, 4)}% ao mês (depósitos de ${dataBr(t.poupancaInicio)}). As taxas mudam; a conta supõe que ficam iguais no prazo todo.`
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
const cdbNum = campoNum(cdbTxt)
const lciNum = campoNum(lciTxt)
const cdiNum = campoNum(cdiTxt)
const selicNum = campoNum(selicTxt)
const poupNum = campoNum(poupTxt, false, 4)
const opcoesPrazo = computed(() => [
  { value: 'meses' as const, label: prazoNum.value === 1 ? 'mês' : 'meses' },
  { value: 'anos' as const, label: prazoNum.value === 1 ? 'ano' : 'anos' },
])
const inicialAtalhos = [0, 1000, 10000, 50000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const mensalAtalhos = [0, 200, 500, 1000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const prazoAtalhos = computed(() => (unidade.value === 'meses'
  ? [6, 12, 24, 36].map((v) => ({ label: `${v} meses`, value: v }))
  : [1, 2, 5, 10].map((v) => ({ label: `${v} ${v === 1 ? 'ano' : 'anos'}`, value: v }))))
const cdbAtalhos = [100, 105, 110, 120].map((v) => ({ label: `${v}%`, value: v }))
const lciAtalhos = [85, 90, 95, 100].map((v) => ({ label: `${v}%`, value: v }))
const resumoTaxas = computed(() => `CDI de ${nf(cdiNum.value)}% e Selic de ${nf(selicNum.value)}% ao ano · poupança de ${nf(poupNum.value, 4)}% ao mês`)
function restaurarTaxas() {
  cdiTxt.value = nf(taxas.value?.cdiAnual ?? CDI_EXEMPLO)
  selicTxt.value = nf(taxas.value?.selicAnual ?? CDI_EXEMPLO)
  poupTxt.value = nf(taxas.value?.poupancaMensal ?? POUPANCA_EXEMPLO, 4)
}

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&aporte=&prazo=&unidade=&cdb=&lci=&emitida=)
// `emitida` vai como número (2026 ou 2027): a conta guardada só aceita texto nos campos que já conhece
const CAMINHO = '/calculadora/renda-fixa'
const simParams = computed<Record<string, number>>(() => ({
  valor: entrada.value.inicial,
  aporte: entrada.value.mensal,
  prazo: numeroBrRf(prazoTxt.value),
  cdb: entrada.value.cdbPct,
  lci: entrada.value.lciPct,
  ...(comEmissao.value ? { emitida: emissao.value } : {}),
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value }))
const simLabel = computed(() => `${aplicadoEscrito.value} por ${prazoEscrito.value}: CDB, LCI${comEmissao.value ? ` ${rotuloEmissao.value}` : ''}, Tesouro Selic e poupança`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (linhas.value ? { total: Math.round(linhas.value[0]!.liquido * 100) / 100 } : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries({ ...simParams.value, ...simTextos.value }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => {
  const l = linhas.value
  if (!l) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `Renda fixa por ${prazoEscrito.value}`,
    valor: reaisRf(l[0]!.liquido),
    selo: nomeDe(l[0]!.produto),
    rotulos: ['hoje', prazoEscrito.value] as [string, string],
    pergunta: '“Quanto da minha carteira está em renda fixa?”',
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor)) inicialTxt.value = nf(p.valor!)
  if (Number.isFinite(p.aporte)) mensalTxt.value = nf(p.aporte!)
  if (Number.isFinite(p.prazo)) prazoTxt.value = nf(p.prazo!)
  if (Number.isFinite(p.cdb) && p.cdb! > 0) cdbTxt.value = nf(p.cdb!)
  if (Number.isFinite(p.lci) && p.lci! > 0) lciTxt.value = nf(p.lci!)
  lerEmissao(p.emitida)
}
function aplicarTextos(t: Record<string, string>) {
  if (t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
}
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'renda-fixa'">
    <template #title>Simulador de renda fixa</template>
    <template v-if="linhas" #topo>
      <CalcCompartilhar :link="link" titulo="A minha comparação de renda fixa, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="renda-fixa" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #acoes>
      <CalcSimSaves variant="history" calculator="renda-fixa" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>
    <template #frase>
      <CalcFrase>
        Tenho <CalcFraseCampo
          v-model="inicialNum" rotulo="Valor inicial" :min="0" :max="1000000" :passo="500" livre
          :texto="reaisRf(inicialNum)" prefixo="R$" :atalhos="inicialAtalhos"
        />, guardo <CalcFraseCampo
          v-model="mensalNum" rotulo="Aporte mensal" :min="0" :max="20000" :passo="50" livre
          :texto="reaisRf(mensalNum)" prefixo="R$" :atalhos="mensalAtalhos"
        /> por mês por <CalcFraseCampo
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="unidade === 'anos' ? MESES_MAX_COMPARAR / 12 : MESES_MAX_COMPARAR" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="opcoesPrazo" /> e comparo um CDB a <CalcFraseCampo
          v-model="cdbNum" rotulo="CDB (% do CDI)" :min="50" :max="150" :passo="1" livre
          :texto="`${nf(cdbNum)}%`" sufixo="% do CDI" :atalhos="cdbAtalhos"
        /> do CDI com uma LCI ou LCA<template v-if="comEmissao"> emitida <CalcFraseOpcao v-model="emissao" rotulo="Emitida" :opcoes="EMISSOES_LCI" />,</template> a <CalcFraseCampo
          v-model="lciNum" rotulo="LCI ou LCA (% do CDI)" :min="50" :max="120" :passo="1" livre
          :texto="`${nf(lciNum)}%`" sufixo="% do CDI" :atalhos="lciAtalhos"
        /> do CDI, o Tesouro Selic e a poupança.
      </CalcFrase>
      <p class="crf__porque crf__ajuda">{{ AJUDA_EMISSAO_LCI }}<template v-if="entrada.mensal > 0"> Cada aporte é um título novo: os feitos a partir de 2027 pagam os 5%.</template></p>
      <p class="crf__porque crf__ajuda">O aporte entra no fim de cada mês; deixe 0 para só o valor inicial. Troque os percentuais pelos das ofertas que você tem em mãos.</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" v-bind="numeroDoAzul" />
      <p v-else class="crf__vazio" role="alert">Informe um valor inicial ou um aporte mensal, um prazo de 1 mês a {{ MESES_MAX_COMPARAR / 12 }} anos e os percentuais do CDI para ver a comparação.</p>
    </template>


    <template #grafico>
      <div class="crf__quadro">
        <h3 class="crf__quadro-titulo">O saldo líquido de cada um</h3>
        <template v-if="linhas">
          <CalcBarras :itens="barras" />
          <p class="crf__porque">O número é o saldo no fim do prazo, já sem imposto e taxas. A barra é só o rendimento líquido.</p>
        </template>
        <p v-else class="crf__nota">Sem conta ainda: confira os valores, o prazo e os percentuais.</p>
      </div>
    </template>

    <template #premissas>
      <CalcPremissas nome="As taxas da conta" :resumo="resumoTaxas" abrir="Mudar CDI, Selic e poupança" fechar="Pronto" @restaurar="restaurarTaxas">
        <div class="cpr-item">
          <CalcSliderField v-model="cdiNum" label="CDI (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(cdiNum)}%`" />
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="selicNum" label="Selic (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(selicNum)}%`" />
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="poupNum" label="Rendimento da poupança (% ao mês)" :min="0" :max="1.5" :step="0.01" :value-text="`${nf(poupNum, 4)}%`" />
          <p class="crf__porque">{{ fonteTaxas }}</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <div v-if="linhasTabela.length" class="crf__tabela">
        <h3 class="crf__quadro-titulo">A conta de cada um</h3>
        <p class="crf__porque">O mesmo dinheiro e o mesmo prazo, do maior saldo líquido para o menor.</p>
        <div class="crf__tabela-corpo">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunas" :rows="linhasTabela" :accent-col="3" />
        </div>
      </div>
      <p v-if="linhas && inflacao" class="crf__inflacao">
        Nos 12 meses até {{ inflacao.ate }}, a inflação pelo IPCA foi de {{ pctRf(inflacao.variacao) }}. A <NuxtLink to="/calculadora/ipca">calculadora do IPCA</NuxtLink> mostra quanto ela levou no seu período.
      </p>
      <p v-if="linhas" class="crf__inflacao">
        Para abrir cada conta com mais detalhe:
        <NuxtLink :to="CAMINHO_DE.cdb">CDB, LCI e LCA</NuxtLink>,
        <NuxtLink to="/calculadora/cdi">CDI com aporte mensal</NuxtLink>,
        <NuxtLink :to="CAMINHO_DE.selic">Tesouro Selic</NuxtLink> e
        <NuxtLink :to="CAMINHO_DE.poupanca">poupança</NuxtLink>.
      </p>
      <p class="crf__nota">
        Cada aporte tem o próprio prazo: no CDB e no Tesouro Selic, o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação. LCI e LCA emitidas até 31/12/2026 são isentas de IR para pessoa física; as emitidas a partir de 2027 pagam 5%. A poupança é isenta. O Tesouro Selic paga a custódia da B3 sobre o que passa de R$ 10.000.
        A conta olha só o rendimento. Liquidez, prazo mínimo e garantia mudam de um produto para outro e ficam fora dela.
        É uma simulação com as taxas informadas, não promessa de rendimento nem recomendação.
      </p>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="renda-fixa" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.crf__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.crf__vazio { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }
.crf__quadro-titulo { margin: 0 0 10px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.crf__tabela-corpo { margin-top: 14px; }
.crf__inflacao { margin: 14px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.55; }
.crf__inflacao a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.crf__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.crf__quadro, .crf__ajuda, .crf__vazio {
  --nu-ink: #fff;
  --nu-gray: #dae3ff;
  --nu-gray-2: #d1ddff;
  --nu-gray-3: #e3ebff;
  --nu-line: rgb(255 255 255 / 20%);
}
/* no celular, o nome da LCI (com a emissão) quebra em duas linhas; o saldo fica na coluna dos outros */
.crf__quadro :deep(.cbr__linha) { flex-wrap: nowrap; }
.crf__quadro :deep(.cbr__rotulo) { text-wrap: balance; }
.crf__quadro :deep(.cbr__valor) { flex: none; }
</style>
