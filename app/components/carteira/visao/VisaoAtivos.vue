<script setup lang="ts">
import type { CarteiraPayload, CarteiraPosicaoMundo } from '~/types/carteira'
import type { CarteiraVisao } from '~/types/carteiraVisao'
import type { ResultadoDaCarteira } from '~/utils/resultadoDaCarteira'
import { alternarCondicao, criterios, filtrosVazios, type FiltrosAtivos } from '~/utils/filtrosAtivos'
import { brl2, distribuicaoPorClasse, pctTxt, rotuloDaPosicao } from '~/utils/carteiraVisao'
import { pctComSinal } from '~/utils/diaDaCarteira'
import { extratoDosAtivos, filtrarExtrato } from '~/utils/extratoDosAtivos'
import { selosDasVendas } from '~/utils/impostoVisao'
import { agoraEmSP } from '~/utils/pregao'
import AtivoIcone from './AtivoIcone.vue'
import AtivosExposicao from './AtivosExposicao.vue'
import AtivosJanela from './AtivosJanela.vue'

const props = defineProps<{
  visao: CarteiraVisao; payload: CarteiraPayload; resultado: ResultadoDaCarteira | null; posicoesMundo: CarteiraPosicaoMundo[]
}>()
const raiz = ref<HTMLElement>()
const exposicao = ref<InstanceType<typeof AtivosExposicao>>()
const { mask, hidden } = useHiddenValues()
const pl = usePlAtivos(raiz, () => props.visao.posicoes)
const grupos = computed(() => distribuicaoPorClasse(props.visao))
const nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const multiplo = (v: number | null) => v == null ? '—' : nf.format(v) + '×'
const pct = (v: number | null) => v == null ? '—' : pctComSinal(v)
const dinheiro = (v: number | null) => v == null ? '—' : mask(brl2(v))
const variacao = (v: number | null) => v == null ? '' : mask((v < 0 ? '−' : v > 0 ? '+' : '') + brl2(Math.abs(v)))
// Uma única unidade por coluna. O detalhe mantém a moeda por extenso.
const numeros = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function reais(valor: number | null, comSinal = false) {
  if (valor == null) return '—'
  if (hidden.value) return '••••'
  return (comSinal && valor > 0 ? '+' : '') + numeros.format(valor)
}
const tom = (v: number | null) => v == null || Math.abs(v) < .005 ? '' : v > 0 ? 'alta' : 'baixa'
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const hoje = agoraEmSP().iso.slice(0,10)
const dataPregao = computed(() => props.payload.agora?.priceDate?.slice(0,10))
const diaDoPreco = computed(() => {
  const data = dataPregao.value
  if (!data) return 'Dia'
  return data === hoje ? 'Hoje' : data.slice(5).split('-').reverse().join('/')
})
const desde = (Number(hoje.slice(0,4)) - 1) + hoje.slice(4)
const eventos = computed(() => extratoDosAtivos(props.visao, props.payload.movements, desde))
const selos = computed(() => selosDasVendas(props.visao.imposto?.historico ?? []))
const renda = computed(() => {
  const porAtivo = new Map<string, number>()
  for (const e of eventos.value) {
    if (e.badge !== 'Provento') continue
    const t = e.ticker.toUpperCase()
    porAtivo.set(t, (porAtivo.get(t) ?? 0) + e.valRaw)
  }
  return porAtivo
})
const linhas = computed(() => {
  const resultados = new Map(props.resultado?.linhas.map(l => [l.ticker.toUpperCase(), l]))
  const ativos = new Map(props.payload.groups.flatMap(g => g.rows).map(l => [l.ticker.toUpperCase(), l]))
  return grupos.value.flatMap(g => g.itens.map(p => {
    const ticker = p.ticker.toUpperCase()
    const info = ativos.get(ticker)
    const r = resultados.get(ticker)
    const nome = rotuloDaPosicao(p)
    return {
      peloCusto: props.payload.agora?.peloCusto?.includes(ticker),
      ticker, nome, busca: normalizar([p.ticker,p.nome,g.nome].join(' ')),
      tipo: g.nome, classe: g.classe, classeOriginal: p.classe, cor: g.cor, fator: p.fator, href: info?.href,
      sub: info?.sub, descricao: p.nome && p.nome !== nome && g.classe !== 'RF' ? p.nome : g.nome,
      valor: p.valor, peso: props.visao.patrimonio ? p.valor / props.visao.patrimonio * 100 : 0,
      ganho: r?.ganho ?? null, ganhoPct: r?.ganhoPct ?? null,
      diaPct: r?.diaPct ?? null, diaValor: r?.diaValor ?? null,
      pl: pl.value[p.ticker] ?? null, proventos: renda.value.get(ticker) ?? null,
    }
  }))
})
type Linha = typeof linhas.value[number]
const emFoco = shallowRef<Linha>()
const focoTeclado = shallowRef<Linha>()
// Lido só dentro do AtivosExposicao: passar o mouse não renderiza a lista inteira de novo.
const focoAtual = () => emFoco.value ?? focoTeclado.value
const medidas = computed(() => [
  { id:'diaPct', nome:diaDoPreco.value, legenda:'Variação em % · ' + diaDoPreco.value },
  { id:'ganho', nome:'Ganho R$', legenda:'Desde a compra em R$' },
  { id:'ganhoPct', nome:'Ganho %', legenda:'Desde a compra em %' },
  { id:'peso', nome:'Peso', legenda:'Peso na carteira' },
  { id:'pl', nome:'P/L', legenda:'P/L · preço sobre lucro' },
  { id:'proventos', nome:'Proventos', legenda:'Proventos em 12 meses' },
] as const)
type Medida = typeof medidas.value[number]['id']
type Ordem = Medida | 'nome' | 'valor'
const ordem = ref<Ordem>('valor')
const crescente = ref(false)
const ganhoEmReais = ref(true)
const campoGanho = computed<'ganho' | 'ganhoPct'>(() => ganhoEmReais.value ? 'ganho' : 'ganhoPct')
const medida = ref<Medida>('diaPct')
const seta = (id: Ordem) => ordem.value === id ? crescente.value ? ' ↑' : ' ↓' : ''
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 2 })
function curto(valor: number, comSinal = false) {
  if (hidden.value || Math.abs(valor) < 1e6) return reais(valor, comSinal)
  return (comSinal && valor > 0 ? '+' : '') + compacto.format(valor)
}
const peso = (v: number) => v > 0 && v < 1 ? '<1%' : pctTxt(v)
const maiorPeso = computed(() => Math.max(0, ...linhas.value.map(l => l.peso)))
const busca = ref('')
const filtros = ref(filtrosVazios())
const condicoesAtivas = computed(() => criterios.filter(c => filtros.value.condicoes.includes(c.id)))
const fator = computed(() => props.visao.fatores.find(f => f.chave === filtros.value.risco))
const tipo = computed(() => grupos.value.find(g => g.classe === filtros.value.classe))
const temFiltro = computed(() => !!(filtros.value.local || fator.value || tipo.value || condicoesAtivas.value.length))
function limpar() {
  filtros.value = filtrosVazios()
}
function ordenar(id: Ordem) {
  crescente.value = ordem.value === id ? !crescente.value : id === 'nome'
  ordem.value = id
  if (id !== 'valor' && id !== 'nome') medida.value = id
  if (id === 'ganho' || id === 'ganhoPct') ganhoEmReais.value = id === 'ganho'
}
function trocarUnidade() {
  ganhoEmReais.value = !ganhoEmReais.value
  if (medida.value === 'ganho' || medida.value === 'ganhoPct') medida.value = campoGanho.value
  if (ordem.value === 'ganho' || ordem.value === 'ganhoPct') ordem.value = campoGanho.value
}
const negocios = computed(() => new Set(eventos.value.filter(e => e.badge !== 'Provento').map(e => e.ticker.toUpperCase())))
function selecionar({ local, risco, classe, condicoes }: FiltrosAtivos) {
  const t = normalizar(busca.value)
  const selecao = local && new Set(local.tickers.map(normalizar))
  return linhas.value.filter(l => {
    if (classe && classe !== l.classe) return false
    if (risco && risco !== l.fator) return false
    if (selecao && ![l.ticker,l.nome,l.descricao].some(n => selecao.has(normalizar(n)))) return false
    if (!l.busca.includes(t)) return false
    return condicoes.every(id => {
      switch (id) {
        case 'alta': return (l.diaPct ?? 0) > 0
        case 'baixa': return (l.diaPct ?? 0) < 0
        case 'renda': return l.proventos != null
        case 'negocios': return negocios.value.has(l.ticker)
        case 'ganho': return (l.ganho ?? 0) > 0
        case 'perda': return (l.ganho ?? 0) < 0
      }
    })
  })
}
const contar = (proposta: FiltrosAtivos) => selecionar(proposta).length
const filtradas = computed(() => {
  const visiveis = selecionar(filtros.value)
  return visiveis.sort((a,b) => {
    const x = a[ordem.value], y = b[ordem.value]
    if (x == null || y == null) return x == null ? (y == null ? b.valor - a.valor : 1) : -1
    const d = typeof x === 'number' && typeof y === 'number' ? x-y : String(x).localeCompare(String(y), 'pt-BR')
    return d ? (crescente.value ? d : -d) : b.valor - a.valor
  })
})
const disponiveis = computed(() => medidas.value.filter(m => filtradas.value.some(l => l[m.id] != null)))
const tem = (id: Medida) => disponiveis.value.some(m => m.id === id)
const atual = computed(() => disponiveis.value.find(m => m.id === medida.value) ?? disponiveis.value[0]!)
const periodo = computed(() => {
  if (atual.value.id === 'ganho' || atual.value.id === 'ganhoPct') return 'desde a compra'
  if (atual.value.id === 'proventos') return '12 meses · R$'
  return ''
})
watch(disponiveis, () => {
  if (tem('ganhoPct') !== tem('ganho')) ganhoEmReais.value = tem('ganho')
  if (!filtradas.value.length || ordem.value === 'nome' || ordem.value === 'valor' || tem(ordem.value)) return
  ordem.value = 'valor'
  crescente.value = false
})
const extrato = ref<{ ticker?: string; aba: string }>()
const selecionado = computed(() => linhas.value.find(l => l.ticker === extrato.value?.ticker))
// O extrato geral conserva o período e os lançamentos da corretora. As
// operações individuais do histórico fiscal detalham apenas o ativo escolhido.
const historico = computed(() => {
  const ticker = extrato.value?.ticker
  if (!ticker && props.payload.movements) return props.payload.movements
  return filtrarExtrato(eventos.value, ticker)
})
function abrir(l?: Linha, aba = 'Tudo') {
  emFoco.value = undefined
  focoTeclado.value = undefined
  extrato.value = { ticker: l?.ticker, aba }
}
const painel = useChatPainel()
async function perguntarSobre(l: Linha) {
  const dados = [
    `Posição em ${l.nome} (${l.ticker}), ${l.tipo}.`,
    `Participação na carteira: ${pctTxt(l.peso)}.`,
    l.ganhoPct != null ? 'Desde a compra, sem proventos: ' + pct(l.ganhoPct) : 'Ganho percentual desde a compra indisponível.',
    l.peloCusto ? 'Sem cotação, o resumo do dia usou o custo de compra.' : '',
    l.diaPct != null && dataPregao.value ? `Variação em ${dataPregao.value}: ${pct(l.diaPct)}.` : '',
  ]
  extrato.value = undefined
  await nextTick()
  painel.sobre({
    id: 'leitura:posicao', tipo: 'posicao', rotulo: l.nome, texto: dados.join(' '), rota: '/carteira',
  }, `Qual foi o impacto de ${l.nome} no resultado da minha carteira?`)
}
function mostrar(id: string) {
  if (id === 'movimentacoes') abrir()
  if (id === 'hojeAtivos') { limpar(); busca.value = ''; medida.value = ordem.value = 'diaPct'; crescente.value = false }
  if (id === 'riscos' || id === 'mundo' || id === 'cadeia') exposicao.value?.abrir(id)
}
defineExpose({ mostrar })
</script>

<template>
  <section id="ativos" ref="raiz" class="vat" aria-labelledby="vat-titulo" data-clarity-mask="true">
    <div class="vat__topo">
      <h3 id="vat-titulo">Meus ativos <small aria-live="polite">{{ temFiltro || busca ? filtradas.length + ' de ' : '' }}{{ linhas.length }}</small></h3>
      <label class="vat__busca">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input v-model="busca" type="search" placeholder="Buscar ativo" aria-label="Buscar por nome ou código" />
      </label>
    </div>
    <div class="vat__principal">
      <div class="vat__filtros">
        <div class="doc-opcoes vat__classes" role="group" aria-label="Tipo de ativo">
          <button type="button" :aria-pressed="!filtros.classe" @click="filtros.classe = ''">Todos</button>
          <button v-for="g in grupos" :key="g.classe" type="button" :aria-pressed="filtros.classe === g.classe" @click="filtros.classe = filtros.classe === g.classe ? '' : g.classe">{{ g.nome }}</button>
        </div>
        <AtivosExposicao ref="exposicao" v-model="filtros" class="vat__mapa" :grupos="grupos" :contar="contar" :busca="busca"
          :em-foco-de="focoAtual" :posicoes="posicoesMundo" :visao="visao" />
      </div>
      <div v-if="temFiltro || (busca && !filtradas.length)" class="vat__aplicados">
        <button v-if="tipo" class="vat__tipo" type="button" @click="filtros.classe = ''">{{ tipo.nome }} ×</button>
        <button v-if="filtros.local" type="button" @click="filtros.local = null">{{ filtros.local.nome }} ×</button>
        <button v-if="fator" type="button" @click="filtros.risco = ''">{{ fator.nome }} ×</button>
        <button v-for="c in condicoesAtivas" :key="c.id" type="button" @click="alternarCondicao(filtros, c)">{{ c.nome }} ×</button>
        <button v-if="temFiltro" type="button" class="vat__limpar" @click="limpar">Limpar filtros</button>
        <button v-if="busca && !filtradas.length" type="button" class="vat__limpar" @click="busca = ''">Limpar busca</button>
      </div>
      <div v-if="filtradas.length" class="vat__tabela" :class="{
        'com-pl': tem('pl'), 'com-renda': tem('proventos'), 'com-ganho': tem(campoGanho), 'com-dia': tem('diaPct'),
      }">
        <div class="vat__linha vat__cab">
          <button type="button" :class="{ azul: ordem === 'nome' }" @click="ordenar('nome')">Ativo{{ seta('nome') }}</button>
          <button class="vat__peso" type="button" :class="{ azul: ordem === 'peso' }" @click="ordenar('peso')">Na carteira{{ seta('peso') }}</button>
          <button type="button" :class="{ azul: ordem === 'valor' }" @click="ordenar('valor')">Saldo <span class="vat__moeda">R$</span>{{ seta('valor') }}</button>
          <div v-if="tem(campoGanho)" class="vat__ganho">
            <button type="button" :class="{ azul: ordem === campoGanho }" @click="ordenar(campoGanho)">Desde a compra{{ seta(campoGanho) }}</button>
            <button v-if="tem('ganho') && tem('ganhoPct')" class="vat__unidade" type="button" :title="ganhoEmReais ? 'Mostrar em porcentagem' : 'Mostrar em reais'" :aria-label="ganhoEmReais ? 'Mostrar ganho em porcentagem' : 'Mostrar ganho em reais'" @click="trocarUnidade">{{ ganhoEmReais ? 'R$' : '%' }}</button>
            <span v-else>&nbsp;{{ ganhoEmReais ? 'R$' : '%' }}</span>
          </div>
          <button v-if="tem('diaPct')" class="vat__dia" type="button" :class="{ azul: ordem === 'diaPct' }" @click="ordenar('diaPct')">{{ diaDoPreco }}{{ seta('diaPct') }}</button>
          <button v-if="tem('pl')" class="vat__pl" type="button" title="Preço sobre lucro" :class="{ azul: ordem === 'pl' }" @click="ordenar('pl')">P/L{{ seta('pl') }}</button>
          <button v-if="tem('proventos')" class="vat__renda" type="button" title="Proventos recebidos nos últimos 12 meses" :class="{ azul: ordem === 'proventos' }" @click="ordenar('proventos')">Proventos · 12m{{ seta('proventos') }}</button>
          <div class="vat__movel">
            <label class="vat__seletor" :class="{ azul: ordem === atual.id }">
              <span>{{ atual.nome }}<small v-if="periodo">{{ periodo }}</small></span><i />
              <select :value="ordem === atual.id ? atual.id : ''" aria-label="Comparar e ordenar por" @change="ordenar(($event.target as HTMLSelectElement).value as Medida)">
                <option value="" disabled hidden>Ordenar por</option>
                <option v-for="m in disponiveis" :key="m.id" :value="m.id">{{ m.legenda }}</option>
              </select>
            </label>
            <button v-if="ordem === atual.id" type="button" class="azul" :aria-label="'Inverter ordem de ' + atual.legenda" @click="ordenar(atual.id)">{{ seta(atual.id) }}</button>
          </div>
        </div>
        <ul>
          <li v-for="l in filtradas" :key="l.ticker" class="vat__linha vat__ativo" v-contexto-chat="{ id:'carteira:ativo:' + l.ticker, tipo:'posicao', rotulo:l.nome }"
            @pointerenter="e => { if (e.pointerType === 'mouse') emFoco = l }" @pointerleave="emFoco = undefined"
            @focusin="e => { if ((e.target as HTMLElement).matches(':focus-visible')) focoTeclado = l }" @focusout="focoTeclado = undefined">
            <span class="vat__nome">
              <AtivoIcone :ticker="l.ticker" :classe="l.classeOriginal" />
              <b>{{ l.nome }}</b><small v-if="l.descricao !== l.tipo">{{ l.descricao }}</small>
            </span>
            <span class="vat__peso" :class="{ destaque: atual.id === 'peso' }" :title="pctTxt(l.peso) + ' da carteira'">
              <span aria-hidden="true"><i :style="{ background: l.cor, width: (maiorPeso ? 100 * l.peso / maiorPeso : 0) + '%' }" /></span>{{ peso(l.peso) }}
            </span>
            <b class="vat__saldo"><span class="vat__prefixo">{{ dinheiro(l.valor) }}</span><span class="vat__curto">{{ curto(l.valor) }}</span></b>
            <span v-if="tem(campoGanho)" class="vat__ganho" :class="[tom(l[campoGanho]), { destaque: atual.id === campoGanho }]">
              <template v-if="ganhoEmReais && l.ganho != null"><span class="vat__prefixo">{{ reais(l.ganho, true) }}</span><span class="vat__curto">{{ curto(l.ganho, true) }}</span></template>
              <template v-else>{{ ganhoEmReais ? '—' : pct(l.ganhoPct) }}</template>
            </span>
            <span v-if="tem('diaPct')" class="vat__dia" :class="[tom(l.diaPct), { destaque: atual.id === 'diaPct' }]">{{ pct(l.diaPct) }}</span>
            <span v-if="tem('pl')" class="vat__pl" :class="{ destaque: atual.id === 'pl', ausente: l.pl == null }">{{ multiplo(l.pl) }}</span>
            <template v-if="tem('proventos')">
              <button v-if="l.proventos != null" class="vat__renda" :class="{ destaque: atual.id === 'proventos' }" type="button" :aria-label="'Ver proventos de ' + l.nome" @click="abrir(l,'Proventos')"><span class="vat__prefixo">{{ dinheiro(l.proventos) }}</span><span class="vat__curto">{{ curto(l.proventos) }}</span></button>
              <span v-else class="vat__renda ausente" :class="{ destaque: atual.id === 'proventos' }" aria-label="Sem provento registrado">—</span>
            </template>
            <button class="vat__hist" type="button" :aria-label="'Ver ' + l.nome + ' e últimas negociações'" title="Últimas negociações e proventos" @click="abrir(l)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2" />
              </svg>
            </button>
          </li>
        </ul>
      </div>
      <p v-else class="vat__vazio">{{ temFiltro || busca ? 'Nenhum ativo encontrado com esses filtros.' : 'Você ainda não tem ativos na carteira.' }}</p>
    </div>
    <AtivosJanela v-if="extrato" :titulo="selecionado?.nome ?? 'Extrato da carteira'" @fechar="extrato = undefined">
      <template v-if="selecionado" #icone>
        <AtivoIcone :ticker="selecionado.ticker" :classe="selecionado.classeOriginal" :tamanho="44" />
      </template>
      <template v-if="selecionado" #subtitulo>
        <NuxtLink v-if="selecionado.href" class="vat__link" :to="selecionado.href" :aria-label="'Ver ativo ' + selecionado.nome">
          {{ selecionado.descricao }} <span aria-hidden="true">↗</span>
        </NuxtLink>
        <span v-else>{{ selecionado.descricao }}</span>
      </template>
      <div v-if="selecionado" class="vat__posicao">
        <div class="vat__peso-atual">
          <span>Saldo atual</span>
          <span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <g fill="none" stroke-width="4" transform="rotate(-90 12 12)">
              <circle cx="12" cy="12" r="10" stroke="currentColor" opacity=".18" />
              <circle cx="12" cy="12" r="10" stroke="var(--nu-blue)" pathLength="100" :stroke-dasharray="Math.min(100, selecionado.peso) + ' 100'" />
            </g>
          </svg>{{ pctTxt(selecionado.peso) }} da carteira</span>
        </div>
        <strong>{{ dinheiro(selecionado.valor) }}</strong>
        <p v-if="selecionado.sub" class="vat__sub">{{ hidden ? selecionado.sub.replace(/R\$\s?[\d.,]+/g, 'R$ ••••') : selecionado.sub.replace('PM ', 'Preço médio ') }}</p>
        <p v-if="selecionado.peloCusto" class="vat__sub">Sem cotação disponível. O resumo do dia usa o custo de compra deste ativo.</p>
        <p v-else-if="selecionado.diaPct == null && selecionado.diaValor == null" class="vat__sub">Variação do dia indisponível.</p>
        <dl class="vat__dados">
          <div v-if="selecionado.ganho != null || selecionado.ganhoPct != null">
            <dt>Desde a compra <small>Sem proventos</small></dt>
            <dd :class="tom(selecionado.ganhoPct ?? selecionado.ganho)">
              <span v-if="selecionado.ganhoPct != null">{{ pct(selecionado.ganhoPct) }}</span>
              {{ variacao(selecionado.ganho) }}
            </dd>
          </div>
          <div v-if="selecionado.diaPct != null || selecionado.diaValor != null">
            <dt>{{ diaDoPreco }}</dt>
            <dd :class="tom(selecionado.diaPct ?? selecionado.diaValor)">
              <span v-if="selecionado.diaPct != null">{{ pct(selecionado.diaPct) }}</span>
              {{ variacao(selecionado.diaValor) }}
            </dd>
          </div>
          <div v-if="selecionado.proventos != null"><dt>Proventos em 12 meses</dt><dd>{{ dinheiro(selecionado.proventos) }}</dd></div>
          <div v-if="selecionado.pl != null"><dt>P/L · Preço sobre lucro</dt><dd>{{ multiplo(selecionado.pl) }}</dd></div>
        </dl>
      </div>
      <button v-if="selecionado" class="vat__pergunta" type="button" @click="perguntarSobre(selecionado)">
        Perguntar sobre {{ selecionado.nome }} <HomeNovaSeta />
      </button>
      <CarteiraMovements v-if="historico" :movements="historico" :selos="selos" :inicial="extrato.aba" :por-ativo="!!selecionado" :completo="!!selecionado" />
      <p v-if="payload.historicoParcial" class="vat__sem-historico" role="status">Não foi possível conferir todas as movimentações dos últimos 12 meses.</p>
      <p v-else-if="!historico" class="vat__sem-historico">Nenhuma movimentação registrada nos últimos 12 meses.</p>
    </AtivosJanela>
  </section>
</template>

<style scoped>
.vat__pergunta { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin-bottom: 12px; background: transparent; border: 0; padding: 0; color: var(--nu-blue-text); font: 500 15px/1.3 var(--nu-font); cursor: pointer; }
.vat__pergunta:hover { text-decoration: underline; }

.vat { container: ativos / inline-size; margin-top: clamp(30px,4cqi,52px); font: 400 15px/1.4 var(--nu-font); color: var(--nu-hn-tinta); font-variant-numeric: tabular-nums; }
.vat__topo, .vat__busca, .vat__filtros, .vat__aplicados, .vat__seletor { display: flex; align-items: center; gap: 10px; }
.vat__topo { gap: 22px; margin-bottom: 22px; }
.vat__topo h3 { margin: 0 auto 0 0; font: 300 clamp(30px,3.5cqi,40px)/1.05 var(--nu-hn-serifa); letter-spacing: -.035em; }
.vat__topo h3 small { font: 400 16px var(--nu-font); color: var(--nu-hn-cinza); vertical-align: middle; letter-spacing: 0; }
.vat__principal button { cursor: pointer; background: transparent; color: inherit; border: 0; padding: 0; font: inherit; min-height: 44px; }
.vat__principal .azul, .vat__principal button:hover, .vat__principal .vat__limpar { color: var(--nu-blue-text); }
.vat__busca { background: var(--nu-hn-painel); color: var(--nu-hn-cinza); border-radius: 11px; padding: 0 14px; min-height: 44px; }
.vat__busca input { font: inherit; color: var(--nu-hn-tinta); min-width: 0; width: 172px; background: transparent; outline: none; border: 0; padding: 0; }
.vat__busca input::placeholder { color: var(--nu-hn-cinza); }
.vat__busca:focus-within, .vat__seletor:focus-within { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

.vat__principal { min-width: 0; }
.vat__filtros { gap: 4px clamp(16px,2.2cqi,32px); flex-wrap: wrap; }
.vat__classes { margin-right: auto; }
.vat__principal .vat__classes button { padding-inline: clamp(10px,1.24cqi,16px); }
.vat__seletor { position: relative; min-height: 44px; gap: 7px; font-size: 14px; }
.vat__seletor select { position: absolute; inset: 0; width: 100%; height: 100%; cursor: pointer; opacity: 0; font-size: 16px; }
.vat__seletor i { width: 7px; height: 7px; transform: rotate(45deg); border-bottom: 1.5px solid; border-right: 1.5px solid; margin: -4px 4px 0 2px; }
.vat__aplicados { font-size: 14px; color: var(--nu-hn-cinza); flex-wrap: wrap; gap: 2px 15px; }
.vat__tabela { margin-top: 10px; }
.com-ganho { --ganho: minmax(148px,1.24fr); }
.com-dia { --dia: minmax(75px,.7fr); }
.com-pl { --pl: minmax(50px,.5fr); }
.com-renda { --renda: minmax(124px,1.12fr); }
.vat__linha {
  display: grid; align-items: center; gap: clamp(9px,1.7cqi,24px); text-align: right;
  grid-template-columns: minmax(0,2fr) minmax(116px,1.12fr) minmax(115px,1.08fr) var(--ganho,) var(--dia,) var(--pl,) var(--renda,) 36px;
}
/* Os títulos acompanham a lista abaixo do cabeçalho do site. */
.vat__cab {
  position: sticky; top: var(--nuh-h, 72px); z-index: 2;
  background: var(--nu-hn-papel); color: var(--nu-hn-cinza); font-size: 14px;
  margin-inline: -10px; padding-inline: 10px;
}
.vat__cab button, .vat__ativo .vat__renda { text-align: right; }
.vat__cab > button:first-child { text-align: left; }
.vat__cab .vat__ganho { display: flex; justify-content: flex-end; align-items: center; }
.vat__cab .vat__unidade { flex: none; width: 30px; color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: 4px; }
.vat__tabela ul { margin: 0; padding: 0; list-style: none; }
.vat__ativo { position: relative; min-height: 52px; margin: 0 -10px; padding: 4px 10px; border-radius: 10px; overflow-wrap: anywhere; }
.vat__ativo b { font-weight: 500; }
.vat__ativo small, .vat__dados small { display: block; color: var(--nu-hn-cinza); font-size: 13px; font-weight: 400; }
.vat__nome { display: flex; gap: 10px; align-items: center; text-align: left; min-width: 0; }
.vat__nome b { flex: none; max-width: calc(100% - 40px); }

.vat__nome small { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.vat__ativo .vat__peso { display: grid; align-items: center; grid-template-columns: minmax(0,1fr) 48px; column-gap: 4px; color: var(--nu-hn-cinza); font-size: 14px; }
.vat__peso > span { display: flex; height: 6px; margin-right: 5px; }
.vat__peso i { border-radius: 2px; }
.vat__ativo .vat__hist { display: grid; place-items: center; color: var(--nu-hn-cinza); }
.vat__ativo .vat__hist:focus-visible { outline: none; }
.vat__ativo .vat__hist:focus-visible::before { outline: 2px solid var(--nu-blue); outline-offset: -2px; }
.vat__hist::before { content: ''; position: absolute; inset: 0; border-radius: 10px; }
.vat__ativo button.vat__renda { position: relative; z-index: 1; }
.vat__ativo .vat__renda.ausente { visibility: hidden; }
.vat__saldo, .vat__ativo .vat__renda, .vat__ativo .vat__ganho { white-space: nowrap; }
.vat__ativo:focus-within { background: var(--nu-hn-painel); }
.vat .alta { color: var(--nu-green-text); }
.vat .baixa { color: var(--nu-red-text); }
.vat__vazio { padding: 44px 0; color: var(--nu-hn-cinza); }
.vat__link { color: var(--nu-blue-text); text-decoration: none; }
.vat__link:hover { text-decoration: underline; text-underline-offset: 3px; }
.vat__posicao { padding: clamp(16px,4cqi,22px); margin: 6px 0 20px; border-radius: 14px; background: var(--nu-hn-painel); font-size: clamp(14px, 3.8cqi, 15px); }
.vat__peso-atual, .vat__peso-atual span, .vat__dados div, .vat__dados dd { display: flex; align-items: center; justify-content: space-between; gap: 7px; flex-wrap: wrap; }
.vat__peso-atual, .vat__sub, .vat__sem-historico { color: var(--nu-hn-cinza); }
.vat__posicao strong { display: block; margin-top: 4px; font: 300 clamp(29px,9.5cqi,46px)/1.12 var(--nu-hn-serifa); letter-spacing: -.035em; overflow-wrap: anywhere; }
.vat__sub { margin: 6px 0 0; font-size: .95em; }
.vat__dados { display: grid; margin: 20px 0 0; gap: 12px; }
.vat__dados:empty { display: none; }
.vat__dados div { align-items: baseline; gap: 2px 8px; }
.vat__dados small { display: block; color: var(--nu-hn-cinza); font-size: .9em; }
.vat__dados dd { margin: 0 0 0 auto; justify-content: end; column-gap: 14px; font-weight: 500; }
.vat__dados dd span { font-weight: 400; }
.vat__sem-historico { margin: 0; text-wrap: pretty; }
@container leitura (max-width: 410px) {
  .vat__dados dd { flex-direction: column-reverse; align-items: end; gap: 0; }
  .vat__dados dd span { font-size: .92em; }
  .vat__posicao { font-size: 14px; }
}
.vat__ativo .ausente { color: var(--nu-hn-cinza); }
.vat__movel, .vat__tipo, .vat__moeda, .vat__curto { display: none; }
@media (hover:hover) and (pointer:fine) {
  .vat__ativo:hover { background: var(--nu-hn-painel); }
  .vat__ativo:hover .vat__hist { color: var(--nu-blue-text); }
}
@media (prefers-reduced-motion:no-preference) {
  .vat__ativo { transition: background .18s; }
  .vat__peso i { transition: width .25s var(--nu-ease-saida); }
}
@container ativos (max-width: 1020px) {
  .vat__linha { gap: 9px; font-size: 14px; }
  .vat__cab { font-size: 13px; }
  .vat__tipo { display: block; }
  .vat__mapa { width: 100%; }
  .vat .vat__filtros .vat__classes { display: none; }
  .vat__ativo .vat__nome small { display: none; }
}
@container ativos (max-width: 918px) {
  .vat__linha { grid-template-columns: minmax(0,1fr) minmax(110px,1fr) var(--ganho,) var(--dia,) var(--pl,) var(--renda,) 32px; }
  .vat__linha .vat__peso { display: none; }
}
@container ativos (max-width: 779px) {
  .vat__linha > :is(.vat__ganho,.vat__dia,.vat__pl,.vat__renda,.vat__peso):not(.destaque) { display: none; }
  .vat__linha { grid-template-columns: minmax(0,1fr) minmax(103px,24%) minmax(104px,24%) 30px; gap: 9px; }
  .vat__ativo .vat__peso.destaque { display: block; }
  .vat__peso > span { display: none; }
  .vat__movel { grid-column: 3 / -1; display: flex; justify-content: flex-end; align-items: center; }
  .vat__movel small { display: block; color: var(--nu-hn-cinza); font-size: 12px; line-height: 1.2; }
  .vat__ativo .vat__renda.ausente { visibility: visible; }
  .vat__prefixo { display: none; }
  .vat__moeda, .vat__curto { display: inline; }
  .vat__movel > .vat__seletor { white-space: nowrap; gap: 4px; }
  .vat__movel button { width: 32px; font-size: 16px; }
  .vat__movel:not(:has(button)) { padding-right: 32px; }
  .vat__movel .vat__seletor { min-width: 62px; justify-content: flex-end; }
  .vat__movel .vat__seletor { font-size: inherit; }

  .vat__tabela { margin-top: 0; }
}
@container ativos (max-width: 719px) {
  .vat__topo { flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
  .vat__busca { flex: 1; min-width: 135px; }
  .vat__busca input { flex: 1; width: 100%; font-size: 16px; }
  .vat__busca svg { flex: none; }
  .vat__filtros { gap: 0 10px; }
  .vat__aplicados { gap: 0 12px; }
  .vat__linha { margin-inline: -5px; padding-inline: 5px; }
}
@container ativos (max-width: 480px) {
  .vat__busca { flex-basis: 100%; }
  .vat__linha { grid-template-columns: minmax(0,1fr) 27% 28% 22px; gap: 6px; }
  .vat__ativo .vat__nome { gap: 6px; }
  .vat__nome .aic { width: 26px; height: 26px; }
  .vat__nome b { max-width: calc(100% - 32px); letter-spacing: -.015em; }
  .vat__movel button { width: 26px; }
  .vat__movel:not(:has(button)) { padding-right: 26px; }
  .vat__movel small { letter-spacing: -.02em; }
  .vat__hist svg { width: 18px; }
  .vat__cab { font-size: 13px; }
}
@container ativos (max-width: 330px) {
  .vat__aplicados { font-size: 13px; gap: 0 10px; }
  .vat__topo { column-gap: 4px; }
  .vat__topo h3 { font-size: 27px; }
  .vat__topo h3 small { font-size: 13px; }
  .vat__linha { font-size: 13px; gap: 4px; grid-template-columns: minmax(0,1fr) 26.5% 28% 22px; }
  .vat__movel button { width: 22px; }
  .vat__movel .vat__seletor { font-size: 12px; }
  .vat__movel small { font-size: 11px; }
  .vat__movel > .vat__seletor { gap: 2px; }
  .vat__movel .vat__seletor i { margin-right: 0; }

  .vat__ativo .vat__nome { gap: 4px; }
  .vat__nome .aic { width: 22px; height: 22px; }
  .vat__nome b { max-width: calc(100% - 26px); letter-spacing: -.02em; }
}
</style>
