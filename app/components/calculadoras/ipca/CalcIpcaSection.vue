<script setup lang="ts">
// A conta de /calculadora/ipca: corrigir um valor pela inflação do IPCA entre
// dois meses. A matemática está em utils/ipca.ts (testada em
// tests/ipca.test.ts contra a Calculadora do Cidadão do Banco Central); aqui
// só os campos, o número e as tabelas. A série vem de /api/ipca/serie (SGS
// 433 do Banco Central); sem ela, a página usa a série guardada no código,
// que é o mesmo dado publicado e só pode estar sem os meses mais novos.
// O cartão é o das calculadoras de renda fixa: CalcConta com a frase
// (CalcFrase, CalcFraseCampo e CalcFraseOpcao) e o CalcNumero. Mês e ano são
// listas (CalcFraseOpcao).
import { numeroBrRf, pctRf, reaisDoLinkRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi } from '~/utils/cdi'
import {
  MESES_DO_ANO,
  SERIE_IPCA_GUARDADA,
  corrigirPeloIpca,
  curvaIpca,
  mesDoLink,
  mesPorExtenso,
  porAnoIpca,
  ultimoMesIpca,
  type SerieIpca,
} from '~/utils/ipca'

const props = defineProps<{ sectionId?: string }>()
const route = useRoute()

interface RespostaSerie { inicio: number; variacoes: number[]; ultimo: number; fonte: 'bcb' | 'guardada' }
const { data: resposta } = await useAsyncData(
  'ipca-serie',
  () => $fetch<RespostaSerie>('/api/ipca/serie').catch(() => null),
)
const serie = computed<SerieIpca>(() => (resposta.value?.variacoes?.length
  ? { inicio: resposta.value.inicio, variacoes: resposta.value.variacoes }
  : SERIE_IPCA_GUARDADA))
const ultimo = computed(() => ultimoMesIpca(serie.value))
const primeiroAno = computed(() => Math.floor(serie.value.inicio / 100))
const ultimoAno = computed(() => Math.floor(ultimo.value / 100))

const nf = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(n)

// os campos: o valor é texto (aceita vírgula); mês e ano são números
const valorTxt = ref('1.000')
const deMes = ref(1)
const deAno = ref(ultimoAno.value - 10)
const ateMes = ref(ultimo.value % 100)
const ateAno = ref(ultimoAno.value)

function txt(v: unknown): string {
  const raw = Array.isArray(v) ? v[0] : v
  return typeof raw === 'string' ? raw.trim() : ''
}
function lerQuery() {
  const q = route.query
  const valor = reaisDoLinkRf(txt(q.valor))
  if (Number.isFinite(valor) && valor > 0) valorTxt.value = nf(valor)
  const de = mesDoLink(txt(q.de))
  if (Number.isFinite(de)) { deAno.value = Math.floor(de / 100); deMes.value = de % 100 }
  const ate = mesDoLink(txt(q.ate))
  if (Number.isFinite(ate)) { ateAno.value = Math.floor(ate / 100); ateMes.value = ate % 100 }
}
lerQuery()
watch(() => route.query, () => {
  lerQuery()
  if (import.meta.client) nextTick(() => document.getElementById(props.sectionId ?? 'ipca')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
})

const valor = computed(() => numeroBrRf(valorTxt.value, true))
const de = computed(() => deAno.value * 100 + deMes.value)
const ate = computed(() => ateAno.value * 100 + ateMes.value)
const conta = computed(() => corrigirPeloIpca(serie.value, valor.value, de.value, ate.value))
const linhasAno = computed(() => porAnoIpca(serie.value, valor.value, de.value, ate.value))

/** por que não há conta, dito com o mês que falta */
const aviso = computed(() => {
  if (conta.value) return ''
  if (!Number.isFinite(valor.value) || valor.value <= 0) return 'Informe um valor maior que zero para ver a correção.'
  if (de.value < serie.value.inicio) return `A conta começa em ${mesPorExtenso(serie.value.inicio)}, o primeiro mês do real. Escolha um mês inicial a partir daí.`
  if (ate.value > ultimo.value) return `O IPCA de ${mesPorExtenso(ate.value)} ainda não foi publicado. O último mês com IPCA é ${mesPorExtenso(ultimo.value)}.`
  if (de.value > ate.value) return 'O mês inicial precisa vir antes do mês final.'
  return 'Confira o valor e os dois meses.'
})

/** o índice com sete casas, como a Calculadora do Cidadão escreve */
const fatorEscrito = computed(() => (conta.value ? conta.value.fator.toLocaleString('pt-BR', { minimumFractionDigits: 7, maximumFractionDigits: 7 }) : ''))
const prazoEscrito = computed(() => (conta.value ? mesesPorExtensoCdi(conta.value.meses) : ''))
const sinal = (v: number) => (v >= 0 ? '+' : '−')

// o número do azul
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  return {
    legenda: `${reaisRf(c.valor)} de ${mesPorExtenso(c.de)}, corrigidos pelo IPCA até ${mesPorExtenso(c.ate)}:`,
    valor: reaisRf(c.corrigido),
    selo: `${sinal(c.variacao)}${pctRf(Math.abs(c.variacao))} de inflação em ${prazoEscrito.value}`,
    tom: 'azul' as const,
    explica: `Média de ${pctRf(c.mediaAnual)} ao ano. Para não perder da inflação nesse período, o dinheiro precisava render isso, já depois do imposto.`,
  }
})

const colunasAno = ['Ano', 'Meses na conta', 'IPCA desses meses', 'Valor corrigido até ali']
const linhasAnoTabela = computed(() => linhasAno.value.map((l) => [
  String(l.ano),
  String(l.meses),
  pctRf(l.variacao),
  reaisRf(l.valor),
]))

const fonteDaSerie = computed(() => {
  const ate = mesPorExtenso(ultimo.value)
  return resposta.value?.fonte === 'bcb'
    ? `IPCA do IBGE, série 433 do SGS do Banco Central, com dados até ${ate}.`
    : `IPCA do IBGE, série 433 do SGS do Banco Central, na cópia guardada pela Aportou, com dados até ${ate}. O Banco Central não respondeu agora; pode haver um mês mais novo já publicado.`
})

// a frase: o campo de valor fala número; a conta lê o texto
const valorNum = computed<number>({
  get: () => {
    const n = numeroBrRf(valorTxt.value, true)
    return Number.isFinite(n) ? n : 0
  },
  set: (v: number) => { valorTxt.value = nf(v) },
})
const OPCOES_MES = MESES_DO_ANO.map((m, i) => ({ value: i + 1, label: m }))
const valorAtalhos = [100, 1000, 10000, 100000].map((v) => ({ label: reaisRf(v).replace(',00', ''), value: v }))
// o ano é uma lista, do mais novo ao de 1994: no campo de número ele sairia como "2.016"
const OPCOES_ANO = computed(() => Array.from({ length: ultimoAno.value - primeiroAno.value + 1 }, (_, i) => ({ value: ultimoAno.value - i, label: String(ultimoAno.value - i) })))

// guardar, compartilhar e reabrir (o vocabulário do link: ?valor=&de=&ate=, com os meses em AAAAMM)
const CAMINHO = '/calculadora/ipca'
const simParams = computed<Record<string, number>>(() => ({ valor: valor.value, de: de.value, ate: ate.value }))
const simLabel = computed(() => (conta.value
  ? `${reaisRf(conta.value.valor)} de ${mesPorExtenso(conta.value.de)} corrigidos pelo IPCA até ${mesPorExtenso(conta.value.ate)}`.slice(0, 120)
  : ''))
const simResult = computed<Record<string, number> | undefined>(() => (conta.value ? { total: Math.round(conta.value.corrigido * 100) / 100 } : undefined))
const link = computed(() => `${CAMINHO}?${Object.entries(simParams.value).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => {
  const c = conta.value
  if (!c) return undefined
  return {
    gesto: 'conta' as const,
    rotulo: `IPCA de ${mesPorExtenso(c.de)} a ${mesPorExtenso(c.ate)}`,
    valor: reaisRf(c.corrigido),
    selo: `${sinal(c.variacao)}${pctRf(Math.abs(c.variacao))} de inflação`,
    serie: curvaIpca(serie.value, c.valor, c.de, c.ate),
    rotulos: [String(Math.floor(c.de / 100)), String(Math.floor(c.ate / 100))] as [string, string],
    pergunta: '“A minha carteira rendeu mais que a inflação?”',
  }
})
function aplicar(p: Record<string, number>) {
  if (Number.isFinite(p.valor) && p.valor! > 0) valorTxt.value = nf(p.valor!)
  const a = mesDoLink(String(p.de ?? ''))
  if (Number.isFinite(a)) { deAno.value = Math.floor(a / 100); deMes.value = a % 100 }
  const b = mesDoLink(String(p.ate ?? ''))
  if (Number.isFinite(b)) { ateAno.value = Math.floor(b / 100); ateMes.value = b % 100 }
}
</script>

<template>
  <CalcConta :section-id="sectionId ?? 'ipca'">
    <template #title>Calculadora do IPCA</template>
    <template v-if="conta" #topo>
      <CalcCompartilhar :link="link" titulo="A minha correção pelo IPCA, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="ipca" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #acoes>
      <CalcSimSaves variant="history" calculator="ipca" :format-value="reaisRf" @apply="aplicar" />
    </template>
    <template #frase>
      <CalcFrase>
        Quero corrigir <CalcFraseCampo
          v-model="valorNum" rotulo="Valor a corrigir" :min="0" :max="1000000" :passo="100" :casas="2" livre
          :texto="reaisRf(valorNum)" prefixo="R$" :atalhos="valorAtalhos"
        /> de <CalcFraseOpcao v-model="deMes" rotulo="Mês inicial" :opcoes="OPCOES_MES" /> de <CalcFraseOpcao v-model="deAno" rotulo="Ano inicial" :opcoes="OPCOES_ANO" /> pelo IPCA até <CalcFraseOpcao v-model="ateMes" rotulo="Mês final" :opcoes="OPCOES_MES" /> de <CalcFraseOpcao v-model="ateAno" rotulo="Ano final" :opcoes="OPCOES_ANO" />.
      </CalcFrase>
      <p class="ipc__porque ipc__ajuda">A inflação do mês inicial e a do mês final entram na conta. O último mês com IPCA publicado é {{ mesPorExtenso(ultimo) }}.</p>
    </template>

    <template #resultado>
      <CalcNumero v-if="numeroDoAzul" v-bind="numeroDoAzul" />
      <p v-else class="ipc__vazio" role="alert">{{ aviso }}</p>
    </template>


    <template #grafico>
      <div class="ipc__quadro">
        <h3 class="ipc__quadro-titulo">A conta da correção</h3>
        <table v-if="conta" class="ipc__tabela">
          <caption class="ipc__oculto">Período, índice de correção, inflação e valor corrigido</caption>
          <tbody>
            <tr><th scope="row">Valor informado</th><td>{{ reaisRf(conta.valor) }}</td></tr>
            <tr><th scope="row">Período</th><td>{{ mesPorExtenso(conta.de) }} a {{ mesPorExtenso(conta.ate) }}</td></tr>
            <tr><th scope="row">Meses de inflação</th><td>{{ conta.meses }}</td></tr>
            <tr><th scope="row">Índice de correção</th><td>{{ fatorEscrito }}</td></tr>
            <tr><th scope="row">Inflação no período</th><td>{{ pctRf(conta.variacao) }}</td></tr>
            <tr><th scope="row">Inflação média ao ano</th><td>{{ pctRf(conta.mediaAnual) }}</td></tr>
            <tr class="ipc__total"><th scope="row">Valor corrigido</th><td>{{ reaisRf(conta.corrigido) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="ipc__nota">Sem conta ainda: confira o valor e os dois meses.</p>
      </div>
    </template>

    <template #depois>
      <p v-if="conta" class="ipc__equivale">
        Na outra direção: <strong>{{ reaisRf(conta.valor) }}</strong> de {{ mesPorExtenso(conta.ate) }} compram o que <strong>{{ reaisRf(conta.equivalenteNoInicio) }}</strong> compravam em {{ mesPorExtenso(conta.de) }}.
        Dinheiro parado nesse período perdeu {{ pctRf(conta.perdaDoPoderDeCompra, false, 1) }} do poder de compra.
      </p>
      <div v-if="linhasAnoTabela.length > 1" class="ipc__anos">
        <h3 class="ipc__quadro-titulo">A correção ano a ano</h3>
        <p class="ipc__porque">A inflação dos meses de cada ano que entram na conta e o valor corrigido até o fim deles.</p>
        <div class="ipc__anos-tabela">
          <CalcTableCard alinhar-numeros cards-mobile :columns="colunasAno" :rows="linhasAnoTabela" :accent-col="3" />
        </div>
      </div>
      <p class="ipc__nota">
        {{ fonteDaSerie }}
        A conta multiplica o IPCA de cada mês, do inicial ao final, como a Calculadora do Cidadão do Banco Central.
        Contrato, aluguel, dívida e decisão judicial podem ter outro índice, outra data-base e juros: a conta mostra a inflação do período, não substitui o cálculo do contrato.
        É uma simulação educativa, não recomendação.
      </p>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="ipca" :caminho="CAMINHO"
        :params="simParams" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.ipc__porque { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.ipc__vazio { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

/* a conta: rótulo à esquerda, número à direita, como nas calculadoras de renda fixa */
.ipc__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.ipc__tabela { width: 100%; margin-top: 10px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.ipc__tabela :is(th, td) { padding: 10px 0; border-top: 1px solid var(--nu-line); color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); text-align: left; }
.ipc__tabela td { text-align: right; color: var(--nu-ink); font-weight: var(--nu-w-medio); padding-left: 12px; }
.ipc__total :is(th, td) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.ipc__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.ipc__equivale { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.5; }
.ipc__equivale strong { font-weight: var(--nu-w-forte); }
.ipc__anos { margin-top: 24px; }
.ipc__anos-tabela { margin-top: 14px; }
.ipc__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.ipc__quadro, .ipc__ajuda, .ipc__vazio {
  --nu-ink: #fff;
  --nu-gray: #dae3ff;
  --nu-gray-2: #d1ddff;
  --nu-gray-3: #e3ebff;
  --nu-line: rgb(255 255 255 / 20%);
}
</style>
