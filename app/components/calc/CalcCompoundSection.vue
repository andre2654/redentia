<script setup lang="ts">
// Mesmo estado e mesma série do guia, inclusive nas páginas de cenário.
import { brl } from './compound-math'
import type { JurosCompostosConta } from '~/composables/useJurosCompostos'
import { INFLACAO_PADRAO } from '~/composables/useJurosCompostos'
import { jcCentavos, jcPct } from '~/utils/juros-compostos'

const props = defineProps<{
  conta: JurosCompostosConta
  eyebrow?: string
  bg?: 'white' | 'cream'
  sectionId?: string
}>()

const CAMINHO = '/calculadora/juros-compostos'

// o estado é da página (reactive): os campos escrevem nele
// eslint-disable-next-line vue/no-mutating-props
const e = props.conta.estado
const r = computed(() => props.conta.resultado)

const ehMes = computed(() => e.unidadeTaxa === 'mes')
const ehMeses = computed(() => e.unidadePrazo === 'meses')

const num = (v: number, casas = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas })
const taxaTxt = computed(() => `${num(e.taxa)}% ao ${ehMes.value ? 'mês' : 'ano'}`)
const prazoTxt = computed(() => {
  if (ehMeses.value) return `${e.prazo} ${e.prazo === 1 ? 'mês' : 'meses'}`
  return `${e.prazo} ${e.prazo === 1 ? 'ano' : 'anos'}`
})
const inflTxt = computed(() => `${num(e.inflacao)}% ao ano`)
/** a outra ponta da taxa ("= 0,87% ao mês") */
const equivalente = computed(() => ehMes.value
  ? `${jcPct(r.value.taxaAnual)} ao ano`
  : `${jcPct(r.value.taxaMensal)} ao mês`)

// atalhos neutros: valores redondos, sem nome de produto (a taxa é a pessoa quem informa)
const taxaAtalhos = computed(() => ehMes.value
  ? [0.5, 0.75, 1, 1.25].map((v) => ({ label: `${num(v)}%`, value: v }))
  : [6, 8, 10, 12].map((v) => ({ label: `${v}%`, value: v })))
const inicialAtalho = [0, 1000, 10000, 50000].map((v) => ({ label: brl(v), value: v }))
const mensalAtalho = [200, 500, 1000, 2000].map((v) => ({ label: brl(v), value: v }))
const prazoAtalhos = computed(() => ehMeses.value
  ? [6, 12, 24, 60].map((v) => ({ label: `${v} meses`, value: v }))
  : [5, 10, 20, 30].map((v) => ({ label: `${v} anos`, value: v })))

const unidadeTaxa = computed({ get: () => e.unidadeTaxa, set: (u) => props.conta.trocarTaxa(u) })
const unidadePrazo = computed({ get: () => e.unidadePrazo, set: (u) => props.conta.trocarPrazo(u) })
const opcoesTaxa = [{ valor: 'ano' as const, rotulo: 'Ao ano' }, { valor: 'mes' as const, rotulo: 'Ao mês' }]
const opcoesPrazo = [{ valor: 'anos' as const, rotulo: 'Em anos' }, { valor: 'meses' as const, rotulo: 'Em meses' }]

const resumoAjustes = computed(() => [
  `taxa ${ehMes.value ? 'ao mês' : 'ao ano'}`,
  `prazo em ${ehMeses.value ? 'meses' : 'anos'}`,
  e.inflacao > 0 ? `inflação de ${inflTxt.value}` : 'sem inflação',
  e.corrigirAporte ? 'aporte corrigido todo ano' : 'aporte fixo',
].join(' · '))

// ——— o número ———
const legenda = computed(() => `Saldo bruto estimado em ${prazoTxt.value}`)
const comparar = computed(() => [
  { nome: 'Investido', valor: jcCentavos(r.value.investido) },
  { nome: 'Juros', valor: jcCentavos(r.value.juros) },
])

// ——— salvar, compartilhar e reabrir ———
const simLabel = computed(() => {
  const parts = []
  if (e.inicial > 0) parts.push(`${brl(e.inicial)} inicial`)
  parts.push(`${brl(e.mensal)}/mês`, prazoTxt.value, taxaTxt.value)
  return parts.join(' · ')
})
const simResult = computed<Record<string, number>>(() => ({
  total: Math.round(r.value.total),
  aportado: Math.round(r.value.investido),
  juros: Math.round(r.value.juros),
}))
const link = computed(() => `${CAMINHO}?${Object.entries(props.conta.params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`)
const folhaConta = computed(() => ({
  gesto: 'simulacao' as const,
  inicial: e.inicial,
  mensal: e.mensal,
  taxa: Number((r.value.taxaAnual * 100).toFixed(2)),
  anos: r.value.meses / 12,
}))

// Mantém o espaçamento entre meses inclusive em prazos como 25 meses.
function rotuloMes(mes: number) {
  const anos = Math.floor(mes / 12)
  const resto = mes % 12
  if (!anos) return mes + 'º mês'
  if (!resto) return anos + 'º ano'
  return anos + (anos === 1 ? ' ano e ' : ' anos e ') + resto + (resto === 1 ? ' mês' : ' meses')
}
const serie = computed(() => ({
  valores: [e.inicial, ...r.value.porMes.map(l => l.saldo)],
  investido: [e.inicial, ...r.value.porMes.map(l => l.investido)],
  rotulos: ['Hoje', ...r.value.porMes.map(({ mes }) => rotuloMes(mes))],
}))

const inicio = { ...props.conta.params }
const alterado = computed(() => Object.keys(inicio).length !== Object.keys(props.conta.params).length || Object.entries(inicio).some(([k, v]) => props.conta.params[k] !== v))
const corrigido = computed(() => e.corrigirAporte && e.inflacao > 0 && r.value.meses > 12 && e.mensal > 0)
const saldoValido = computed(() => Number.isFinite(r.value.total))
const poderDeCompra = computed(() => {
  if (r.value.investido === 0) return 'Informe um valor inicial ou um aporte mensal para começar.'
  if (!saldoValido.value) return 'Reduza a taxa ou o valor investido para simular este prazo.'
  const base = e.inflacao > 0
    ? `Com inflação de ${inflTxt.value}, o saldo equivale a ${brl(r.value.totalHoje)} hoje.`
    : 'Simulação sem desconto de inflação.'
  return corrigido.value ? `${base} Aporte reajustado anualmente.` : base
})
const participacao = computed(() => {
  if (!r.value.juros || !r.value.total) return 'O saldo vem do que você investiu'
  const fracao = r.value.juros / r.value.total
  return `Juros representam ${fracao < 0.001 ? 'menos de 0,1%' : jcPct(fracao, 1)} do saldo`
})
</script>

<template>
  <CalcConta conversa="juros" :detalhes="saldoValido && r.investido > 0 ? 'Ver composição' : undefined" :section-id="sectionId ?? 'juros'" :bg="bg">
    <template #title><slot name="title"><span class="nu-sr">Calculadora de </span>Juros compostos</slot></template>
    <template v-if="saldoValido" #topo>
      <CalcCompartilhar :link="link" titulo="A minha conta de juros compostos, na Aportou" />
      <CalcSimSaves
        variant="save" calculator="juros-compostos" :caminho="CAMINHO"
        :params="conta.params" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
    <template #frase>
      <CalcFrase>
        Começo com <CalcFraseCampo
          v-model="e.inicial" rotulo="Quanto você tem para começar" :min="0" :max="100000" :passo="500" livre
          :texto="brl(e.inicial)" prefixo="R$" :atalhos="inicialAtalho"
        /> e invisto <CalcFraseCampo
          v-model="e.mensal" rotulo="Quanto você guarda por mês" :min="0" :max="10000" :passo="50" livre
          :texto="brl(e.mensal)" prefixo="R$" :atalhos="mensalAtalho"
        /> por mês durante <CalcFraseCampo
          v-if="ehMeses"
          v-model="e.prazo" rotulo="Por quantos meses" :min="1" :max="480" :passo="1"
          :texto="prazoTxt" sufixo="meses" :atalhos="prazoAtalhos"
        /><CalcFraseCampo
          v-else
          v-model="e.prazo" rotulo="Por quantos anos" :min="1" :max="40" :passo="1"
          :texto="prazoTxt" sufixo="anos" :atalhos="prazoAtalhos"
        /> a <CalcFraseCampo
          v-if="ehMes"
          v-model="e.taxa" rotulo="Rendimento por mês" :min="0" :max="3" :passo="0.05" :casas="2" livre
          :texto="taxaTxt" sufixo="% ao mês" :atalhos="taxaAtalhos"
        /><CalcFraseCampo
          v-else
          v-model="e.taxa" rotulo="Rendimento por ano" :min="0" :max="30" :passo="0.25" :casas="2" livre
          :texto="taxaTxt" sufixo="% ao ano" :atalhos="taxaAtalhos"
        />
      </CalcFrase>
    </template>

    <template #resultado>
      <CalcNumero :legenda="legenda" :valor="saldoValido ? jcCentavos(r.total) : '—'"
        :comparar="saldoValido ? comparar : undefined" :explica="poderDeCompra" />
    </template>

    <template #acoes>
      <button v-if="$slots.title && alterado" class="csh-btn" type="button" @click="conta.aplicarParams(inicio)">Restaurar cenário</button>
      <CalcSimSaves variant="history" calculator="juros-compostos" :format-value="brl" @apply="conta.aplicarParams" />
    </template>

    <template #grafico>
      <CalcCurva v-if="saldoValido"
        :rotulos-pontos="serie.rotulos"
        legenda-principal="Saldo"
        :valores="serie.valores"
        :secundaria="serie.investido"
        :rotulo-fim="`${brlCurto(r.total)} em ${prazoTxt}`"
        :rotulos="['hoje', `daqui a ${prazoTxt}`]"
        legenda-secundaria="Investido"
      />
    </template>

    <template #premissas="{ controles }">
      <CalcPremissas v-bind="controles" nome="Ajustes" :resumo="resumoAjustes" abrir="Ajustes" fechar="Fechar" @restaurar="$slots.title ? conta.aplicarParams(inicio) : conta.restaurar()">
        <div class="cpr-item">
          <p class="jcc__rotulo">Taxa de rendimento</p>
          <NuTrilho v-model="unidadeTaxa" :opcoes="opcoesTaxa" rotulo="A taxa é ao ano ou ao mês" tamanho="p" />
          <p class="jcc__dica">Aproximadamente {{ equivalente }}. A conversão arredonda a taxa para duas casas.</p>
        </div>
        <div class="cpr-item">
          <p class="jcc__rotulo">Prazo da aplicação</p>
          <NuTrilho v-model="unidadePrazo" :opcoes="opcoesPrazo" rotulo="O prazo é em anos ou em meses" tamanho="p" />
          <p v-if="ehMeses && e.prazo % 12" class="jcc__dica">
            Ao trocar para anos, o prazo passa para {{ Math.max(1, Math.round(e.prazo / 12)) }} {{ e.prazo < 18 ? 'ano' : 'anos' }}.
          </p>
          <p v-else class="jcc__dica">Até 24 meses, a tabela mostra mês a mês.</p>
        </div>
        <div class="cpr-item">
          <CalcSliderField v-model="e.inflacao" label="Inflação" :min="0" :max="15" :step="0.25" :value-text="inflTxt" />
          <p class="jcc__dica">Usamos {{ INFLACAO_PADRAO }}% ao ano como referência inicial para estimar o poder de compra.</p>
        </div>
        <div class="cpr-item">
          <div class="jcc__linha">
            <p class="jcc__rotulo">Corrigir o aporte pela inflação</p>
            <NuToggle v-model="e.corrigirAporte" aria-label="Corrigir o aporte pela inflação uma vez por ano" />
          </div>
          <p class="jcc__dica">O primeiro reajuste é no 13º mês. Depois, a cada 12 meses.</p>
        </div>
      </CalcPremissas>
    </template>

    <template #depois>
      <div v-if="saldoValido && r.investido > 0" class="jcc__detalhe">
        <div>
          <h2>{{ participacao }}</h2>
          <p>O aporte entra no fim do mês. A taxa de {{ taxaTxt }} equivale a cerca de {{ equivalente }}.</p>
          <p v-if="corrigido">Com o reajuste anual, o último aporte é de {{ jcCentavos(r.porMes[r.meses - 1]!.aportePeriodo) }}.</p>
        </div>
        <dl>
          <div><dt>Valor inicial</dt><dd>{{ jcCentavos(e.inicial) }}</dd></div>
          <div><dt>Aportes mensais somados</dt><dd>{{ jcCentavos(r.investido - e.inicial) }}</dd></div>
          <div><dt>Juros acumulados</dt><dd>{{ jcCentavos(r.juros) }}</dd></div>
          <div><dt>Saldo final</dt><dd>{{ jcCentavos(r.total) }}</dd></div>
        </dl>
      </div>
    </template>
    <template #convite>
      <CalcSimSaves
        variant="convite" calculator="juros-compostos" :caminho="CAMINHO"
        :params="conta.params" :label="simLabel" :result="simResult" :folha="folhaConta"
      />
    </template>
  </CalcConta>
</template>

<style scoped>
.jcc__rotulo { margin: 0 0 10px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.4; }
.jcc__dica { margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.5; }
.jcc__linha { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; }
.jcc__linha .jcc__rotulo { margin: 0; }
.jcc__detalhe { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; gap: clamp(16px, 5vw, 80px); color: var(--nu-hn-tinta); }
.jcc__detalhe h2 { margin: 0; font: 300 clamp(26px, 2.5vw, 36px)/1.08 var(--nu-hn-serifa); letter-spacing: -.025em; text-wrap: balance; }
.jcc__detalhe p { margin: 10px 0 0; color: var(--nu-hn-cinza-2); font: 400 15px/1.5 var(--nu-font); }
.jcc__detalhe dl { margin: 0; font-size: clamp(14px, 1.2vw, 17px); }
.jcc__detalhe dl div { display: flex; justify-content: space-between; gap: 2px 12px; flex-wrap: wrap; padding: 8px 0; }
.jcc__detalhe dd { margin: 0 0 0 auto; font-weight: 550; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.jcc__detalhe dl div:last-child { border-top: 1px solid var(--nu-hn-fio); font-weight: 600; }
@media (max-width: 720px) { .jcc__detalhe { grid-template-columns: minmax(0, 1fr); } }
</style>
