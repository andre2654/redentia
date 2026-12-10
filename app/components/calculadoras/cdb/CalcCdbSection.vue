<script setup lang="ts">
// A conta de /calculadora/cdb: CDB, LCI/LCA e poupança para um valor e um
// prazo. A matemática está em utils/rendaFixa.ts (testada em
// tests/renda-fixa.test.ts); aqui só os campos, o número do azul e as tabelas.
// CDI, meta da Selic e TR vêm de /api/quanto-rende/taxas (SGS do Banco
// Central, a mesma rota do /quanto-rende e do Tesouro Reserva). Sem a série,
// os campos abrem com um número de exemplo, dito como exemplo. O IPCA não tem
// série no site: é sempre informado, com um exemplo.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import {
  equivalenciaRf,
  irRegressivoRf,
  numeroBrRf,
  pctRf,
  prazoEmDiasRf,
  reaisRf,
  simularPoupancaRf,
  simularRendaFixa,
  trImplicitaRf,
  type IndexadorRf,
  type TituloRf,
  type UnidadePrazoRf,
} from '~/utils/rendaFixa'

const props = defineProps<{ sectionId?: string; trilha: { name: string; path: string }[] }>()
const route = useRoute()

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
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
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
function lerQuery() {
  const q = route.query
  lendoQuery = true
  const valor = numeroBrRf(txt(q.valor), true)
  if (Number.isFinite(valor) && valor > 0) valorTxt.value = nf(valor)
  const prazo = numeroBrRf(txt(q.prazo))
  if (Number.isFinite(prazo) && prazo > 0) prazoTxt.value = nf(prazo)
  const u = txt(q.unidade)
  if (u === 'dias' || u === 'meses' || u === 'anos') unidade.value = u
  const t = txt(q.titulo)
  if (t === 'cdb' || t === 'lci') titulo.value = t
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
  valor: valor.value, dias: dias.value, titulo: titulo.value, indexador: indexador.value, taxa: taxa.value, premissas: premissas.value,
}))
const conta = computed(() => simularRendaFixa(entrada.value))
const outro = computed<TituloRf>(() => (titulo.value === 'cdb' ? 'lci' : 'cdb'))
const equivalente = computed(() => (conta.value ? equivalenciaRf(entrada.value, outro.value) : null))
const contaOutroMesmaTaxa = computed(() => simularRendaFixa({ ...entrada.value, titulo: outro.value }))
const poupanca = computed(() => (conta.value ? simularPoupancaRf(valor.value, dias.value, selic.value, tr.value) : null))

const NOME: Record<TituloRf, string> = { cdb: 'CDB', lci: 'LCI ou LCA' }
const unidadeTaxa = computed(() => ({ cdi: '% do CDI', pre: '% ao ano', ipca: '% ao ano + IPCA' }[indexador.value]))
function taxaEscrita(t: number): string {
  if (indexador.value === 'cdi') return `${nf(t)}% do CDI`
  if (indexador.value === 'pre') return `${nf(t)}% ao ano`
  return `IPCA + ${nf(t)}% ao ano`
}
const prazoEscrito = computed(() => {
  const n = numeroBrRf(prazoTxt.value)
  const rot = unidade.value === 'dias' ? (n === 1 ? 'dia' : 'dias') : unidade.value === 'meses' ? (n === 1 ? 'mês' : 'meses') : (n === 1 ? 'ano' : 'anos')
  const base = `${nf(n)} ${rot}`
  return unidade.value === 'dias' ? base : `${base} (${nf(dias.value, 0)} dias corridos)`
})

const opcoesUnidade = [
  { valor: 'dias' as const, rotulo: 'Dias' },
  { valor: 'meses' as const, rotulo: 'Meses' },
  { valor: 'anos' as const, rotulo: 'Anos' },
]
const opcoesTitulo = [
  { valor: 'cdb' as const, rotulo: 'CDB' },
  { valor: 'lci' as const, rotulo: 'LCI ou LCA' },
]
const opcoesIndexador = [
  { valor: 'cdi' as const, rotulo: '% do CDI' },
  { valor: 'pre' as const, rotulo: 'Prefixado' },
  { valor: 'ipca' as const, rotulo: 'IPCA +' },
]

/* ——— o número do azul ——— */
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c) return null
  const eq = equivalente.value
  const eqTexto = eq == null ? '' : ` ${titulo.value === 'cdb' ? 'Uma LCI ou LCA' : 'Um CDB'} precisaria de ${taxaEscrita(eq)} para dar o mesmo líquido.`
  const imposto = c.titulo === 'cdb'
    ? `IR de ${pctRf(c.aliquotaIr, false, 1).replace(',0%', '%')} sobre o rendimento${c.iof > 0 ? ', depois do IOF' : ''}.`
    : 'Sem IR para pessoa física.'
  return {
    legenda: `${reaisRf(c.valor)} em ${NOME[c.titulo]} a ${taxaEscrita(taxa.value)} por ${prazoEscrito.value}, líquido:`,
    valor: reaisRf(c.liquido),
    selo: `${c.rendimentoLiquido >= 0 ? '+' : '−'}${reaisRf(Math.abs(c.rendimentoLiquido))} líquidos, ${pctRf(c.rentabilidadeLiquidaPeriodo)} no período`,
    tom: 'ok' as const,
    explica: `${imposto}${eqTexto}`,
  }
})

const pergunta = computed(() => (conta.value
  ? `Por que ${reaisRf(conta.value.valor)} em ${NOME[titulo.value]} viram ${reaisRf(conta.value.liquido)} líquidos em ${prazoEscrito.value}?`
  : 'Como calcular o rendimento líquido de um CDB?'))
const contexto = computed(() => contextoDaConta(
  `cdb-${titulo.value}-${indexador.value}-${valor.value}-${dias.value}-${taxa.value}`,
  'Calculadora de CDB, LCI e LCA',
  '/calculadora/cdb',
  conta.value
    ? [
        `Calculadora de CDB, LCI e LCA da Aportou: ${reaisRf(conta.value.valor)} em ${NOME[titulo.value]} a ${taxaEscrita(taxa.value)}, por ${prazoEscrito.value}.`,
        `Premissas: CDI de ${nf(premissas.value.cdiAnual)}% ao ano, IPCA de ${nf(premissas.value.ipcaAnual)}% ao ano, Selic meta de ${nf(selic.value)}% ao ano, TR de ${nf(tr.value, 4)}% ao mês.`,
        `Bruto ${reaisRf(conta.value.bruto)}, IOF ${reaisRf(conta.value.iof)}, IR ${reaisRf(conta.value.ir)}, líquido ${reaisRf(conta.value.liquido)}.`,
        equivalente.value != null ? `Equivalência: ${NOME[outro.value]} a ${taxaEscrita(equivalente.value)} dá o mesmo líquido.` : '',
        poupanca.value ? `Poupança no mesmo prazo: ${reaisRf(poupanca.value.liquido)}.` : '',
      ]
    : ['Calculadora de CDB, LCI e LCA da Aportou, sem números válidos ainda.'],
))
const sugestoes = [
  { texto: 'Como o IR regressivo muda o CDB?' },
  { texto: 'O que o FGC cobre em CDB, LCI e LCA?' },
  { texto: 'Por que a LCI tem taxa menor que o CDB?' },
]

/* ——— a comparação lado a lado ——— */
const colunasComparacao = [
  'Aplicação',
  { rotulo: 'Imposto', celular: 'some' as const },
  'Líquido no fim',
  { rotulo: 'Ao ano, líquido', celular: 2 },
]
const linhasComparacao = computed(() => {
  const c = conta.value
  const o = contaOutroMesmaTaxa.value
  const p = poupanca.value
  if (!c || !o) return []
  const cdb = c.titulo === 'cdb' ? c : o
  const lci = c.titulo === 'lci' ? c : o
  const linhas: string[][] = [
    [`CDB a ${taxaEscrita(taxa.value)}`, reaisRf(cdb.ir + cdb.iof), reaisRf(cdb.liquido), pctRf(cdb.rentabilidadeLiquidaAno)],
    [`LCI ou LCA a ${taxaEscrita(taxa.value)}`, 'Isenta', reaisRf(lci.liquido), pctRf(lci.rentabilidadeLiquidaAno)],
  ]
  if (p) linhas.push([`Poupança a ${pctRf(p.taxaMensal, true, 4)} ao mês`, 'Isenta', reaisRf(p.liquido), pctRf(p.rentabilidadeLiquidaAno)])
  return linhas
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
</script>

<template>
  <CalcPaginaAzul :section-id="sectionId ?? 'cdb'"
    :trilha="trilha" :numero="numeroDoAzul"
    :pergunta="pergunta" :contexto="contexto" :sugestoes="sugestoes"
  >
    <template #h1><slot name="h1" /></template>
    <template v-if="$slots.apoio" #apoio><slot name="apoio" /></template>
    <template #title>Calculadora de CDB, LCI e LCA</template>
    <template #numero-vazio>
      <p role="alert">Informe um valor, um prazo de pelo menos 1 dia e uma taxa para ver o líquido.</p>
    </template>

    <template #frase>
      <form class="cdb__campos" novalidate @submit.prevent>
        <div class="cdb__campo">
          <label for="cdb-valor" class="cdb__rotulo">Valor aplicado</label>
          <div class="nu-campo-moeda">
            <span class="nu-campo-moeda__prefixo">R$</span>
            <input id="cdb-valor" v-model="valorTxt" class="nu-campo" inputmode="decimal" autocomplete="off" :aria-invalid="!(valor > 0)">
          </div>
        </div>
        <div class="cdb__campo">
          <label for="cdb-prazo" class="cdb__rotulo">Prazo</label>
          <div class="cdb__linha">
            <input id="cdb-prazo" v-model="prazoTxt" class="nu-campo cdb__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!(dias >= 1)">
            <NuTrilho v-model="unidade" :opcoes="opcoesUnidade" rotulo="Unidade do prazo" />
          </div>
          <p class="cdb__porque">{{ nf(dias, 0) }} dias corridos.</p>
        </div>
        <div class="cdb__campo">
          <span id="cdb-titulo" class="cdb__rotulo">Título</span>
          <NuTrilho v-model="titulo" :opcoes="opcoesTitulo" aria-labelledby="cdb-titulo" />
        </div>
        <div class="cdb__campo">
          <span id="cdb-indexador" class="cdb__rotulo">Rentabilidade</span>
          <NuTrilho v-model="indexador" :opcoes="opcoesIndexador" aria-labelledby="cdb-indexador" largo="celular" />
        </div>
        <div class="cdb__campo">
          <label for="cdb-taxa" class="cdb__rotulo">Taxa ({{ unidadeTaxa }})</label>
          <input id="cdb-taxa" v-model="taxaTxt" class="nu-campo cdb__curto" inputmode="decimal" autocomplete="off" :aria-invalid="!(taxa >= 0)">
          <p class="cdb__porque">
            <template v-if="indexador === 'cdi'">100 é o CDI inteiro. 110 é 110% do CDI.</template>
            <template v-else-if="indexador === 'pre'">A taxa fechada na aplicação, ao ano.</template>
            <template v-else>A taxa fixa que o título paga acima da inflação.</template>
          </p>
        </div>
      </form>
    </template>

    <template #grafico>
      <div class="cdb__quadro">
        <h3 class="cdb__quadro-titulo">A conta do {{ NOME[titulo] }}</h3>
        <table v-if="conta" class="nu-tabela nu-tabela--p nu-tabela--chave-valor cdb__tabela">
          <caption class="nu-sr-only">Valor bruto, imposto e líquido</caption>
          <tbody>
            <tr><th scope="row">Taxa do título ao ano</th><td class="nu-tabela__num">{{ pctRf(conta.taxaAnual, true) }}</td></tr>
            <tr><th scope="row">Valor bruto</th><td class="nu-tabela__num">{{ reaisRf(conta.bruto) }}</td></tr>
            <tr v-if="conta.iof > 0"><th scope="row">IOF ({{ nf(conta.aliquotaIof * 100, 0) }}% do rendimento)</th><td class="nu-tabela__num">− {{ reaisRf(conta.iof) }}</td></tr>
            <tr><th scope="row">IR<template v-if="titulo === 'cdb'"> ({{ pctRf(conta.aliquotaIr, false, 1).replace(',0%', '%') }})</template></th><td class="nu-tabela__num">{{ titulo === 'cdb' ? `− ${reaisRf(conta.ir)}` : 'Isenta' }}</td></tr>
            <tr class="nu-tabela__total"><th scope="row">Valor líquido</th><td class="nu-tabela__num">{{ reaisRf(conta.liquido) }}</td></tr>
            <tr><th scope="row">Rentabilidade líquida no período</th><td class="nu-tabela__num">{{ pctRf(conta.rentabilidadeLiquidaPeriodo) }}</td></tr>
            <tr><th scope="row">Rentabilidade líquida ao ano</th><td class="nu-tabela__num">{{ pctRf(conta.rentabilidadeLiquidaAno) }}</td></tr>
          </tbody>
        </table>
        <p v-else class="cdb__nota">Sem conta ainda: confira o valor, o prazo e a taxa.</p>
      </div>
    </template>

    <template #premissas>
      <fieldset class="cdb__premissas">
        <legend class="cdb__premissas-titulo">Os indicadores da conta</legend>
        <div class="cdb__premissas-grade">
          <div class="cdb__campo">
            <label for="cdb-cdi" class="cdb__rotulo">CDI (% ao ano)</label>
            <input id="cdb-cdi" v-model="cdiTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
            <p class="cdb__porque">{{ fonteCdi }}</p>
          </div>
          <div class="cdb__campo">
            <label for="cdb-ipca" class="cdb__rotulo">IPCA (% ao ano)</label>
            <input id="cdb-ipca" v-model="ipcaTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
            <p class="cdb__porque">{{ nf(EXEMPLO.ipca) }}% é um exemplo, não uma projeção. Use a sua.</p>
          </div>
          <div class="cdb__campo">
            <label for="cdb-selic" class="cdb__rotulo">Selic meta (% ao ano)</label>
            <input id="cdb-selic" v-model="selicTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
            <p class="cdb__porque">Decide a regra da poupança. {{ fonteSelic }}</p>
          </div>
          <div class="cdb__campo">
            <label for="cdb-tr" class="cdb__rotulo">TR (% ao mês)</label>
            <input id="cdb-tr" v-model="trTxt" class="nu-campo" inputmode="decimal" autocomplete="off">
            <p class="cdb__porque">{{ fonteTr }}</p>
          </div>
        </div>
      </fieldset>
    </template>

    <template #depois>
      <p v-if="conta && equivalente != null" class="cdb__equivale">
        <template v-if="titulo === 'lci'">Esta LCI ou LCA de {{ taxaEscrita(taxa) }} equivale a um CDB de <strong>{{ taxaEscrita(equivalente) }}</strong> neste prazo.</template>
        <template v-else>Este CDB de {{ taxaEscrita(taxa) }} equivale a uma LCI ou LCA de <strong>{{ taxaEscrita(equivalente) }}</strong> neste prazo.</template>
        Acima disso, o {{ titulo === 'lci' ? 'CDB' : 'título isento' }} entrega mais líquido; abaixo, menos.
      </p>
      <p v-if="titulo === 'lci' && dias < 90" class="cdb__nota">LCI e LCA têm prazo mínimo definido em regulação. Confira se o prazo informado existe na oferta.</p>
      <NuTabelaCartao
        v-if="linhasComparacao.length"
        solto class="cdb__comparacao"
        titulo="CDB, LCI ou LCA e poupança no mesmo prazo"
        :apoio="`${reaisRf(valor)} por ${prazoEscrito}. CDB e LCI ou LCA com a mesma taxa, para ver o peso do imposto.`"
        :colunas="colunasComparacao" :linhas="linhasComparacao" :forte="2"
      />
      <p class="cdb__nota">
        Prazo em dias corridos, com a taxa ao ano sobre 365 dias. O % do CDI vai sobre o CDI por dia útil, na base de 252.
        A poupança rende por mês completo, com a regra da Lei 12.703/2012 e a TR informada.
        É uma simulação com as taxas informadas, não promessa de rendimento nem recomendação.
      </p>
    </template>
  </CalcPaginaAzul>
</template>

<style scoped>
.cdb__campos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px; margin: 0; }
.cdb__campo { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cdb__rotulo { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.cdb__porque { margin: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cdb__linha { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
/* o flex só vale na linha: dentro da coluna (.cdb__campo) a base de 120px virava ALTURA do campo */
.cdb__curto { max-width: 200px; font-variant-numeric: tabular-nums; }
.cdb__linha > .cdb__curto { flex: 1 1 120px; }
.cdb__campo > .cdb__curto { flex: none; }
.cdb__campo > .nu-campo { font-variant-numeric: tabular-nums; }

/* o #grafico já é o .nu-painel do CalcPaginaAzul: a tabela vai sem cartão */
.cdb__quadro { padding: 4px 2px 0; }
.cdb__quadro-titulo { margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.cdb__tabela { margin-top: 6px; }
.cdb__tabela :is(th, td) { background: transparent; }
.cdb__tabela tbody :is(th, td) { border-top-color: var(--nu-painel-fio); }

.cdb__premissas { margin: 0; padding: 0; border: 0; min-width: 0; }
.cdb__premissas-titulo { padding: 0; margin: 0 0 14px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.cdb__premissas-grade { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px 20px; }

.cdb__equivale { margin: 0; color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.cdb__equivale strong { font-weight: var(--nu-w-forte); }
.cdb__comparacao { margin-top: 20px; }
.cdb__nota { margin: 14px 0 0; color: var(--nu-gray-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55; }

@media (max-width: 1023px) {
  .cdb__premissas-grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .cdb__campos, .cdb__premissas-grade { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .cdb__curto { max-width: none; }
  .cdb__quadro { padding: 0; }
  .cdb__equivale { font-size: 16px; }
}
</style>
