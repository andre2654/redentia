<script setup lang="ts">
// A conta de /calculadora/cdb: CDB, LCI/LCA e poupança para um valor e um
// prazo. A matemática está em utils/rendaFixa.ts (testada em
// tests/renda-fixa.test.ts); aqui só os campos, o número e as tabelas.
// CDI, meta da Selic e TR vêm de /api/quanto-rende/taxas (SGS do Banco
// Central, a mesma rota do /quanto-rende e do Tesouro Reserva). Sem a série,
// os campos abrem com um número de exemplo, dito como exemplo. O IPCA não tem
// série no site: é sempre informado, com um exemplo.
// O imposto da LCI ou LCA depende da emissão (useEmissaoLci). O campo só aparece
// quando ela é o título; no CDB, a comparação mostra as duas emissões.
import ComposicaoResgate from '../cdi/ComposicaoResgate.vue'
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import {
  equivalenciaRf,
  numeroBrRf,
  pctRf,
  prazoEmDiasRf,
  reaisDoLinkRf,
  reaisRf,
  simularPoupancaRf,
  simularRendaFixa,
  trImplicitaRf,
  type IndexadorRf,
  type TituloRf,
  type UnidadePrazoRf,
} from '~/utils/rendaFixa'

const props = defineProps<{ sectionId?: string; trilha?: { name: string; path: string }[] }>()
const route = useRoute()
const { emissao, rotuloEmissao, lerEmissao } = useEmissaoLci()

/** os números de exemplo quando o Banco Central não responde (não são dado) */
const EXEMPLO = { cdi: 14, selic: 14.25, ipca: 4.5 }
const TAXA_PADRAO: Record<IndexadorRf, number> = { cdi: 100, pre: 12, ipca: 6 }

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
const selicDoBc = computed(() => taxas.value?.selicMeta ?? null)
const trDoBc = computed(() => (taxas.value && taxas.value.selicMeta != null ? trImplicitaRf(taxas.value.poupancaMensal, taxas.value.selicMeta) : null))

// os campos são texto (aceitam vírgula); a conta lê o número
const valorTxt = ref('10.000')
const prazoTxt = ref('1')
const unidade = ref<UnidadePrazoRf>('anos')
const titulo = ref<TituloRf>('cdb')
const indexador = ref<IndexadorRf>('cdi')
const taxaTxt = ref('100')
const cdiTxt = ref(nf(cdiDoBc.value ?? EXEMPLO.cdi))
const selicTxt = ref(nf(selicDoBc.value ?? EXEMPLO.selic))
const ipcaTxt = ref(nf(EXEMPLO.ipca))
const trTxt = ref(nf(trDoBc.value ?? 0, 4))

function txt(v: unknown): string {
  const raw = Array.isArray(v) ? v[0] : v
  return typeof raw === 'string' ? raw.trim() : ''
}
let lendoQuery = false
const link = computed(() => linkSimulacao('/calculadora/cdb', {
  valor: valorTxt.value, prazo: prazoTxt.value, unidade: unidade.value, titulo: titulo.value, emitida: titulo.value === 'lci' ? emissao.value : null, tipo: indexador.value, taxa: taxaTxt.value, cdi: cdiTxt.value, ipca: ipcaTxt.value, selic: selicTxt.value, tr: trTxt.value,
}))
function lerQuery() {
  const q = route.query
  const cdiLink = numeroSimulacao(q.cdi)
  if (cdiLink != null) cdiTxt.value = nf(cdiLink)
  const ipcaLink = numeroSimulacao(q.ipca)
  if (ipcaLink != null) ipcaTxt.value = nf(ipcaLink)
  const selicLink = numeroSimulacao(q.selic)
  if (selicLink != null) selicTxt.value = nf(selicLink)
  const trLink = numeroSimulacao(q.tr)
  if (trLink != null) trTxt.value = nf(trLink, 4)
  lendoQuery = true
  const valor = reaisDoLinkRf(txt(q.valor))
  if (Number.isFinite(valor) && valor > 0) valorTxt.value = nf(valor)
  const prazo = numeroBrRf(txt(q.prazo))
  if (Number.isFinite(prazo) && prazo > 0) prazoTxt.value = nf(prazo)
  const u = txt(q.unidade)
  if (u === 'dias' || u === 'meses' || u === 'anos') unidade.value = u
  const t = txt(q.titulo)
  if (t === 'cdb' || t === 'lci') titulo.value = t
  lerEmissao(txt(q.emitida))
  const i = txt(q.tipo)
  if (i === 'cdi' || i === 'pre' || i === 'ipca') indexador.value = i
  const taxa = numeroBrRf(txt(q.taxa))
  taxaTxt.value = nf(Number.isFinite(taxa) && taxa >= 0 ? taxa : TAXA_PADRAO[indexador.value])
  lendoQuery = false
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'cdb')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})
// trocar o tipo de rentabilidade troca a taxa de exemplo do campo
// (sync: dispara dentro do lerQuery, que já põe a taxa do link)
watch(indexador, (i) => {
  if (!lendoQuery) taxaTxt.value = nf(TAXA_PADRAO[i])
}, { flush: 'sync' })

const valor = computed(() => numeroBrRf(valorTxt.value, true))
const dias = computed(() => prazoEmDiasRf(numeroBrRf(prazoTxt.value), unidade.value))
const taxa = computed(() => numeroBrRf(taxaTxt.value))
const premissas = computed(() => ({ cdiAnual: numeroBrRf(cdiTxt.value), ipcaAnual: numeroBrRf(ipcaTxt.value) }))
const selic = computed(() => numeroBrRf(selicTxt.value))
const tr = computed(() => numeroBrRf(trTxt.value))

const entrada = computed(() => ({
  valor: valor.value, dias: dias.value, titulo: titulo.value, emissao: emissao.value, indexador: indexador.value, taxa: taxa.value, premissas: premissas.value,
}))
const conta = computed(() => {
  const resultado = simularRendaFixa(entrada.value)
  return resultado && Number.isFinite(resultado.liquido) ? resultado : null
})
/** o mesmo dinheiro, prazo e taxa no CDB e na LCI ou LCA de cada emissão */
const mesmaTaxa = computed(() => {
  if (!conta.value) return []
  return [
    { lci: null, daFrase: titulo.value === 'cdb', conta: simularRendaFixa({ ...entrada.value, titulo: 'cdb' })! },
    ...EMISSOES_LCI.map((o) => ({
      lci: o, daFrase: titulo.value === 'lci' && emissao.value === o.value, conta: simularRendaFixa({ ...entrada.value, titulo: 'lci', emissao: o.value })!,
    })),
  ]
})
/** a taxa que empata: na LCI ou LCA, a do CDB; no CDB, a da LCI ou LCA de cada emissão */
const empateNoCdb = computed(() => (conta.value && titulo.value === 'lci' ? equivalenciaRf(entrada.value, 'cdb') : null))
const empateNaLci = computed(() => {
  if (!conta.value || titulo.value === 'lci') return null
  const ate2026 = equivalenciaRf({ ...entrada.value, emissao: 2026 }, 'lci')
  const de2027 = equivalenciaRf({ ...entrada.value, emissao: 2027 }, 'lci')
  return ate2026 == null || de2027 == null ? null : { ate2026, de2027 }
})
const poupanca = computed(() => (conta.value ? simularPoupancaRf(valor.value, dias.value, selic.value, tr.value) : null))

const NOME: Record<TituloRf, string> = { cdb: 'CDB', lci: 'LCI ou LCA' }
const unidadeTaxa = computed(() => ({ cdi: '% do CDI', pre: '% ao ano', ipca: '% ao ano + IPCA' }[indexador.value]))
function taxaEscrita(t: number): string {
  if (indexador.value === 'cdi') return `${nf(t)}% do CDI`
  if (indexador.value === 'pre') return `${nf(t)}% ao ano`
  return `IPCA + ${nf(t)}% ao ano`
}
const prazoCurto = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  const rot = unidade.value === 'dias' ? (n === 1 ? 'dia' : 'dias') : unidade.value === 'meses' ? (n === 1 ? 'mês' : 'meses') : (n === 1 ? 'ano' : 'anos')
  return `${nf(n)} ${rot}`
})
const prazoEscrito = computed(() => (unidade.value === 'dias' ? prazoCurto.value : `${prazoCurto.value} (${nf(dias.value, 0)} dias corridos)`))

const opcoesUnidade = [
  { valor: 'dias' as const, rotulo: 'Dias' },
  { valor: 'meses' as const, rotulo: 'Meses' },
  { valor: 'anos' as const, rotulo: 'Anos' },
]
const opcoesTitulo = [
  { valor: 'cdb' as const, rotulo: 'CDB' },
  { valor: 'lci' as const, rotulo: 'LCI ou LCA' },
]

/* ——— o número do azul ——— */
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  const imposto = c.titulo === 'cdb'
    ? `IR de ${pctRf(c.aliquotaIr, false, 1).replace(',0%', '%')} sobre o rendimento${c.iof > 0 ? ', depois do IOF' : ''}.`
    : emissao.value === 2026
      ? 'Emitida até 31/12/2026: sem IR para pessoa física.'
      : 'Emitida a partir de 2027: IR de 5% sobre o rendimento, na fonte.'
  return {
    legenda: (indexador.value === 'cdi' && cdiDoBc.value == null && numeroBrRf(cdiTxt.value) === EXEMPLO.cdi)
      || (indexador.value === 'ipca' && numeroBrRf(ipcaTxt.value) === EXEMPLO.ipca)
      ? 'Resgate líquido · Taxa de exemplo' : 'Resgate líquido estimado',
    valor: reaisRf(c.liquido),
    comparar: [
      { nome: 'Ganho líquido', valor: reaisRf(c.rendimentoLiquido) },
      { nome: 'Imposto', valor: reaisRf(c.ir + c.iof) },
    ],
    detalhe: imposto,
  }
})


/* ——— a comparação lado a lado ——— */
const colunasComparacao = [
  'Aplicação',
  'Imposto',
  'Líquido no fim',
  'Ao ano, líquido',
]
const linhasComparacao = computed(() => {
  const p = poupanca.value
  const linhas: string[][] = mesmaTaxa.value.map(({ lci, conta: c }) => [
    lci ? `LCI ou LCA a ${taxaEscrita(taxa.value)}, emitida ${lci.label}` : `CDB a ${taxaEscrita(taxa.value)}`,
    lci?.value === 2026 ? 'Isenta' : reaisRf(c.ir + c.iof),
    reaisRf(c.liquido),
    pctRf(c.rentabilidadeLiquidaAno),
  ])
  if (p) linhas.push([`Poupança a ${pctRf(p.taxaMensal, true, 4)} ao mês`, 'Isenta', reaisRf(p.liquido), pctRf(p.rentabilidadeLiquidaAno)])
  return linhas
})

const referencia = computed(() => {
  const { cdiAnual, ipcaAnual } = premissas.value
  if (indexador.value === 'pre') return 'Taxa fixa até o resgate'
  if (indexador.value === 'ipca') return `IPCA de ${nf(ipcaAnual)}% ao ano · ${ipcaAnual === EXEMPLO.ipca ? 'Exemplo' : 'Ajuste manual'}`
  const origem = cdiDoBc.value != null && nf(cdiAnual) === nf(cdiDoBc.value)
    ? 'BCB · ' + dataBr(taxas.value?.cdiData)
    : cdiDoBc.value == null && cdiAnual === EXEMPLO.cdi ? 'Exemplo' : 'Ajuste manual'
  return `CDI de ${nf(cdiAnual)}% ao ano · ${origem}`
})

const rendimentos = computed(() => {
  // o título da frase vem primeiro, na barra branca
  const linhas = [...mesmaTaxa.value.filter((x) => x.daFrase), ...mesmaTaxa.value.filter((x) => !x.daFrase)]
    .map((x) => ({ nome: x.lci ? `LCI ou LCA ${x.lci.label}` : 'CDB', ganho: x.conta.rendimentoLiquido }))
  if (!linhas.length) return []
  if (poupanca.value && Number.isFinite(poupanca.value.rendimentoLiquido)) {
    linhas.push({ nome: 'Poupança', ganho: poupanca.value.rendimentoLiquido })
  }
  const max = Math.max(0, ...linhas.map(l => l.ganho))
  return linhas.map(({ nome, ganho }, i) => ({
    rotulo: nome,
    valor: reaisRf(ganho),
    tom: i === 0 ? 'preco' as const : undefined,
    largura: max > 0 ? `${Math.max(0, ganho) / max * 100}%` : '0%',
  }))
})

const fonteCdi = computed(() => {
  const t = taxas.value
  if (!t || cdiDoBc.value == null) return `${nf(EXEMPLO.cdi)}% ao ano é um exemplo: o Banco Central não respondeu agora. Troque pelo CDI de hoje.`
  return `${nf(t.cdiAnual)}% ao ano, série ${t.cdiSerie} do SGS do Banco Central, dado de ${dataBr(t.cdiData)}.`
})
const fonteSelic = computed(() => {
  const t = taxas.value
  if (!t || selicDoBc.value == null) return `${nf(EXEMPLO.selic)}% ao ano é um exemplo. Troque pela meta de hoje.`
  return `Meta de ${nf(t.selicMeta!)}% ao ano, série 432 do SGS, ${dataBr(t.selicMetaData)}.`
})
const fonteTr = computed(() => {
  const t = taxas.value
  if (!t || trDoBc.value == null) return 'Zero por simplificação: informe a TR do mês se quiser.'
  return `A TR embutida na poupança da série 195 do SGS (período iniciado em ${dataBr(t.poupancaInicio)}). Zero se você apagar.`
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
const valorNum = campoNum(valorTxt, true)
const prazoNum = campoNum(prazoTxt)
const taxaNum = campoNum(taxaTxt)
const cdiNum = campoNum(cdiTxt)
const ipcaNum = campoNum(ipcaTxt)
const selicNum = campoNum(selicTxt)
const trNum = campoNum(trTxt, false, 4)
const OPCOES_TITULO = opcoesTitulo.map((o) => ({ value: o.valor, label: o.valor === 'cdb' ? 'um CDB' : 'uma LCI ou LCA' }))
const OPCOES_INDEXADOR = [
  { value: 'cdi' as const, label: '% do CDI' },
  { value: 'pre' as const, label: '% ao ano, prefixado' },
  { value: 'ipca' as const, label: '% ao ano mais o IPCA' },
]
const unidades = computed(() => opcoesUnidade.map(o => ({
  value: o.valor,
  label: prazoNum.value === 1 ? o.rotulo.toLowerCase().replace(/^(anos|dias)$/, s => s.slice(0, -1)).replace('meses', 'mês') : o.rotulo.toLowerCase(),
})))
const valorAtalhos = [1000, 10000, 50000, 100000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
const taxaAtalhos = computed(() => (indexador.value === 'cdi'
  ? [90, 100, 110, 120].map((v) => ({ label: `${v}%`, value: v }))
  : indexador.value === 'pre'
    ? [10, 12, 14].map((v) => ({ label: `${v}%`, value: v }))
    : [5, 6, 7].map((v) => ({ label: `${v}%`, value: v }))))
const prazoAtalhos = computed(() => (unidade.value === 'dias'
  ? [30, 90, 180, 365].map((v) => ({ label: `${v} dias`, value: v }))
  : unidade.value === 'meses'
    ? [6, 12, 24, 36].map((v) => ({ label: `${v} meses`, value: v }))
    : [1, 2, 3, 5].map((v) => ({ label: `${v} ${v === 1 ? 'ano' : 'anos'}`, value: v }))))
const prazoMax = computed(() => (unidade.value === 'dias' ? 3650 : unidade.value === 'meses' ? 120 : 10))
const resumoIndicadores = computed(() => `CDI ${nf(cdiNum.value)}% · IPCA ${nf(ipcaNum.value)}% · Selic ${nf(selicNum.value)}% · TR ${nf(trNum.value, 4)}% ao mês`)
function restaurarIndicadores() {
  cdiTxt.value = nf(cdiDoBc.value ?? EXEMPLO.cdi)
  selicTxt.value = nf(selicDoBc.value ?? EXEMPLO.selic)
  ipcaTxt.value = nf(EXEMPLO.ipca)
  trTxt.value = nf(trDoBc.value ?? 0, 4)
}

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&prazo=&unidade=&titulo=&emitida=&tipo=&taxa=)
// `emitida` vai como número (2026 ou 2027): a conta guardada só aceita texto nos campos que já conhece
const CAMINHO = '/calculadora/cdb'
const simParams = computed<Record<string, number>>(() => ({
  valor: valor.value, prazo: numeroBrRf(prazoTxt.value), taxa: taxa.value, ...(titulo.value === 'lci' ? { emitida: emissao.value } : {}),
}))
const simTextos = computed<Record<string, string>>(() => ({ unidade: unidade.value, titulo: titulo.value, tipo: indexador.value }))
const simLabel = computed(() => `${reaisRf(valor.value)} em ${NOME[titulo.value]}${titulo.value === 'lci' ? ` emitida ${rotuloEmissao.value},` : ''} a ${taxaEscrita(taxa.value)} por ${prazoCurto.value}`.slice(0, 120))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.liquido * 100) / 100 } : undefined))
const folhaConta = computed(() => {
  const c = conta.value
  if (!c) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `${reaisRf(c.valor)} em ${NOME[c.titulo]} por ${prazoCurto.value}`,
    valor: reaisRf(c.liquido),
    selo: `${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} líquidos`,
    pergunta: '“CDB a 110% do CDI ou LCI a 90%: qual rende mais?”',
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor)) valorTxt.value = nf(p.valor!)
  if (Number.isFinite(p.prazo)) prazoTxt.value = nf(p.prazo!)
  if (Number.isFinite(p.taxa)) taxaTxt.value = nf(p.taxa!)
  lerEmissao(p.emitida)
}
/** Vem depois do `aplicar`: trocar o tipo não pode trocar a taxa que acabou de voltar. */
function aplicarTextos(t: Record<string, string>) {
  lendoQuery = true
  if (t.unidade === 'dias' || t.unidade === 'meses' || t.unidade === 'anos') unidade.value = t.unidade
  if (t.titulo === 'cdb' || t.titulo === 'lci') titulo.value = t.titulo
  if (t.tipo === 'cdi' || t.tipo === 'pre' || t.tipo === 'ipca') indexador.value = t.tipo
  lendoQuery = false
}
</script>

<template>
  <CalcConta conversa="cdb" :detalhes="conta ? 'Ver cálculo' : undefined" :section-id="sectionId ?? 'cdb'">
    <template #title><span class="nu-sr">Calculadora de </span>CDB, LCI e LCA</template>
    <template v-if="conta" #topo>
      <CalcCompartilhar :link="link" titulo="Simulação de CDB, LCI e LCA na Aportou" />
      <CalcSimSaves
        variant="save" calculator="cdb" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #acoes>
      <CalcSimSaves variant="history" calculator="cdb" :format-value="reaisRf" @apply="aplicar" @apply-textos="aplicarTextos" />
    </template>
    <template #frase>
      <CalcFrase>
        Aplico <CalcFraseCampo
          v-model="valorNum" rotulo="Valor aplicado" :min="0" :max="1000000" :passo="500" livre
          :texto="reaisRf(valorNum)" prefixo="R$" :atalhos="valorAtalhos"
        /> em <CalcFraseOpcao v-model="titulo" rotulo="Título" :opcoes="OPCOES_TITULO" /><template v-if="titulo === 'lci'"> emitida <CalcFraseOpcao v-model="emissao" rotulo="Emitida" :opcoes="EMISSOES_LCI" />,</template> a <CalcFraseCampo
          v-model="taxaNum" :rotulo="`Taxa (${unidadeTaxa})`" :min="0" :max="indexador === 'cdi' ? 200 : 30" :passo="indexador === 'cdi' ? 1 : 0.25" :casas="2" livre
          :texto="nf(taxaNum)" :atalhos="taxaAtalhos"
        /> <CalcFraseOpcao v-model="indexador" rotulo="Rentabilidade" :opcoes="OPCOES_INDEXADOR" /> por <CalcFraseCampo
          v-model="prazoNum" rotulo="Prazo" :min="1" :max="prazoMax" :passo="1" livre
          :texto="nf(prazoNum)" :atalhos="prazoAtalhos"
        /> <CalcFraseOpcao v-model="unidade" rotulo="Unidade do prazo" :opcoes="unidades" />.
      </CalcFrase>
      <p v-if="titulo === 'lci'" class="cdb__porque cdb__ajuda">{{ AJUDA_EMISSAO_LCI }}</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" :legenda="numeroDoAzul.legenda" :valor="numeroDoAzul.valor" :comparar="numeroDoAzul.comparar" :explica="referencia" />
      <p v-else class="cdb__vazio" role="alert">Informe um valor, um prazo de pelo menos 1 dia e uma taxa para ver o líquido.</p>
    </template>

    <template #grafico>
      <div v-if="rendimentos.length">
        <p class="cdb__legenda">Rendimento líquido em {{ nf(dias, 0) }} {{ dias === 1 ? 'dia' : 'dias' }}</p>
        <CalcBarras :itens="rendimentos" />
        <p v-if="dias < 90" class="cdb__fonte">Confira o prazo mínimo da oferta de LCI ou LCA.</p>
        <p v-if="!poupanca" class="cdb__fonte">Poupança indisponível para comparação.</p>
        <p v-else class="cdb__fonte">CDB e LCI ou LCA à mesma taxa. A data é a da emissão do título. Poupança com {{ selicDoBc == null && selic === EXEMPLO.selic ? 'Selic de exemplo' : 'Selic de ' + nf(selic) + '% ao ano' }} e TR de {{ nf(tr, 4) }}% ao mês.</p>
      </div>
    </template>

    <template #premissas="{ controles }">
      <CalcPremissas v-bind="controles" nome="Os indicadores da conta" :resumo="resumoIndicadores" abrir="Ajustar taxas" fechar="Pronto" @restaurar="restaurarIndicadores">
        <div class="cpr-item">
          <CalcSliderField v-model="cdiNum" label="CDI (% ao ano)" :min="0" :max="30" :step="0.05" :value-text="`${nf(cdiNum)}%`" />
          <p class="cdb__porque cdb__porque--mt">{{ fonteCdi }}</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="ipcaNum" label="IPCA (% ao ano)" :min="0" :max="15" :step="0.1" :value-text="`${nf(ipcaNum)}%`" />
          <p class="cdb__porque cdb__porque--mt">{{ nf(EXEMPLO.ipca) }}% é um exemplo, não uma projeção. Use a sua.</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="selicNum" label="Selic meta (% ao ano)" :min="0" :max="30" :step="0.25" :value-text="`${nf(selicNum)}%`" />
          <p class="cdb__porque cdb__porque--mt">Decide a regra da poupança. {{ fonteSelic }}</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="trNum" label="TR (% ao mês)" :min="0" :max="0.3" :step="0.0001" :value-text="`${nf(trNum, 4)}%`" />
          <p class="cdb__porque cdb__porque--mt">{{ fonteTr }}</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <ComposicaoResgate v-if="conta && numeroDoAzul" :conta="conta" :isento="titulo === 'lci' && emissao === 2026">
        <p class="cdb__porque">{{ numeroDoAzul.detalhe }}</p>
      </ComposicaoResgate>
      <p class="cdb__porque">
        {{ nf(dias, 0) }} dias corridos.
        <template v-if="indexador === 'cdi'">100 é o CDI inteiro. 110 é 110% do CDI.</template>
        <template v-else-if="indexador === 'pre'">A taxa fechada na aplicação, ao ano.</template>
        <template v-else>A taxa fixa que o título paga acima da inflação.</template>
      </p>
      <p v-if="empateNoCdb != null" class="cdb__equivale">
        Esta LCI ou LCA de {{ taxaEscrita(taxa) }}, emitida {{ rotuloEmissao }}, equivale a um CDB de <strong>{{ taxaEscrita(empateNoCdb) }}</strong> neste prazo.
        Acima dessa taxa, o CDB entrega mais líquido; abaixo, menos.
      </p>
      <p v-else-if="empateNaLci" class="cdb__equivale">
        Este CDB de {{ taxaEscrita(taxa) }} equivale, neste prazo, a uma LCI ou LCA de <strong>{{ taxaEscrita(empateNaLci.ate2026) }}</strong> emitida até 31/12/2026 ou de <strong>{{ taxaEscrita(empateNaLci.de2027) }}</strong> emitida a partir de 2027.
        Acima dessas taxas, a LCI ou LCA entrega mais líquido; abaixo, menos.
      </p>
      <div v-if="linhasComparacao.length" class="cdb__comparacao">
        <h3 class="cdb__quadro-titulo">CDB, LCI ou LCA e poupança no mesmo prazo</h3>
        <p class="cdb__porque cdb__porque--mt">{{ reaisRf(valor) }} por {{ prazoEscrito }}. CDB e LCI ou LCA com a mesma taxa, para ver o peso do imposto. LCI e LCA emitidas a partir de 2027 pagam 5% sobre o rendimento.</p>
        <div class="cdb__comparacao-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasComparacao" :rows="linhasComparacao" :accent-col="2" />
        </div>
      </div>
      <p class="cdb__nota">
        Prazo em dias corridos, com a taxa ao ano sobre 365 dias. O % do CDI vai sobre o CDI por dia útil, na base de 252.
        A poupança rende por mês completo, com a regra da Lei 12.703/2012 e a TR informada.
        É uma simulação com as taxas informadas, não promessa de rendimento nem recomendação.
      </p>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="cdb" :caminho="CAMINHO"
        :params="simParams" :textos="simTextos" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.cdb__legenda { margin: 0 0 18px; color: #f4f6ff; font-size: 16px; font-weight: 550; }
.cdb__fonte { margin: 14px 0 0; color: #c6d7ff; font-size: 13px; line-height: 1.45; }
.cdb__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdb__porque--mt { margin-top: 10px; }
.cdb__ajuda { color: #dbe5ff; }
.cdb__vazio { margin: 0; color: #dbe5ff; font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

.cdb__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }

.cdb__equivale { margin: 16px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdb__equivale strong { font-weight: var(--nu-w-forte); }
.cdb__comparacao { margin-top: 24px; }
.cdb__comparacao-tabela { margin-top: 14px; }
.cdb__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
</style>
