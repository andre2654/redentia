<script setup lang="ts">
// A /carteira de quem assina na moldura nova (K1Carteira e K1Carteira_cel,
// 07/12/2026; nota n_c_K1Carteira: "a B, tabela por classe e gaveta do ativo,
// com as abas da A, de borda a borda"). Do alto para baixo:
//  1. o azul (K1Azul): o patrimônio gigante, "Você pôs R$ X", o dia, a barra
//     por classe, "Esconder valores" e "N pontos de atenção" (os avisos do
//     motor, no mesmo modal de antes: CarteiraAvisos);
//  2. a caixa de conversa encaixada no pé do azul;
//  3. as abas Ativos, Proventos, Futuro, Imposto (e Contas no celular, onde a
//     lateral com as contas não existe).
// O que a /carteira mostrava em fila (o documento de 24/11) foi distribuído
// pelas abas, sem apagar nada:
//  - Ativos: a tabela (por classe, por conta ou por quem mexeu hoje) e a
//    gaveta; embaixo, fechados, a rentabilidade (o gráfico do topo antigo, a
//    nota e o relatório com as movimentações e o P&L), "No mundo", "Riscos e
//    proteções" e "Na cadeia";
//  - Proventos: a renda × gasto e os caminhos de 5 anos (VisaoRenda); sem a
//    visão do motor, os proventos e as contas de antes;
//  - Futuro: os 2.000 caminhos do motor (CarteiraFuturo);
//  - Imposto: o imposto do mês (VisaoImposto);
//  - Contas (só no celular): as conexões e o frescor de cada uma.
// O que saiu por ter virado outra coisa: "Quem mexeu hoje" (VisaoMexeu) virou a
// visão da tabela; os cartões por classe (VisaoClasses) viraram o "Por classe";
// o trilho da esquerda (CarteiraTrilho) virou o azul e a lateral da moldura.
//
// As abas: a de Ativos sai no HTML do servidor; as outras montam na primeira
// vez que abrem e ficam montadas. O hash escolhe a aba na chegada (os links da
// home: #futuro, #renda, #onde) e quando um aviso manda para uma seção.
import type { CarteiraPayload, CarteiraAgoraVM } from '~/types/carteira'
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { gruposDeAvisos, quandoAtualizou } from '~/utils/carteiraVisao'
import {
  avisosDoAtivo, fatiasPorClasse, gruposDaTabela, linhaDosPrecos, modosDisponiveis, tickersComAtencao,
  type LinhaDaTabela, type ModoDaTabela,
} from '~/utils/carteiraTabela'
import K1Azul from './K1Azul.vue'
import K1Tabela from './K1Tabela.vue'
import K1Gaveta from './K1Gaveta.vue'
import CarteiraAvisos from '~/components/carteira/visao/CarteiraAvisos.vue'
import CarteiraAgora from '~/components/carteira/CarteiraAgora.vue'
import CarteiraAnalise from '~/components/carteira/CarteiraAnalise.vue'
import CarteiraContas from '~/components/carteira/CarteiraContas.vue'
import CarteiraFuturo from '~/components/carteira/CarteiraFuturo.vue'
import CarteiraMundo from '~/components/carteira/CarteiraMundo.vue'
import CarteiraCadeia from '~/components/carteira/CarteiraCadeia.vue'
import CarteiraProventosContas from '~/components/carteira/CarteiraProventosContas.vue'
import DocMais from '~/components/carteira/doc/DocMais.vue'
import VisaoRenda from '~/components/carteira/visao/VisaoRenda.vue'
import VisaoImposto from '~/components/carteira/visao/VisaoImposto.vue'
import VisaoNota from '~/components/carteira/visao/VisaoNota.vue'
import VisaoRelatorio from '~/components/carteira/visao/VisaoRelatorio.vue'
import VisaoLenteRiscos from '~/components/carteira/visao/VisaoLenteRiscos.vue'

const props = defineProps<{ payload: CarteiraPayload; visao: CarteiraVisao | null; /** só no dev: o mock do motor (nada é gravado) */ mock?: boolean }>()
const emit = defineEmits<{ (e: 'connected'): void }>()

// antes de qualquer await: o futuro (os 2.000 caminhos) é pedido uma vez para a página; no mock não há motor
if (!props.mock) proverCarteiraFuturo()
const route = useRoute()

/* ————— os números do azul ————— */
const ativos = computed(() => props.payload.ativos ?? [])
const patrimonio = computed(() => ativos.value.reduce((s, a) => s + a.valor, 0))
const fatias = computed(() => fatiasPorClasse(ativos.value))
const agora = computed(() => props.payload.agora as CarteiraAgoraVM)
// "Você pôs": só com preço médio em todos os ativos (senão a conta mente)
const pos = computed(() => {
  const r = props.payload.resultado
  if (!r || r.custo == null || r.comCusto < r.linhas.length || r.custo <= 0) return null
  return r.custo
})
const atualizada = computed(() => {
  const datas = (props.visao?.conexoes ?? []).map((c) => c.atualizadaEm).filter((d): d is string => !!d).sort()
  const ultima = datas[datas.length - 1]
  return ultima ? quandoAtualizou(ultima) : null
})
const avisos = computed(() => props.visao?.avisos ?? null)
const gruposAvisos = computed(() => (avisos.value ? gruposDeAvisos(avisos.value, new Set()) : null))

/* ————— a tabela e a gaveta ————— */
const modos = computed(() => modosDisponiveis(ativos.value))
const NOMES_DOS_MODOS: Record<ModoDaTabela, string> = { classe: 'Por classe', conta: 'Por conta', mexeu: 'Quem mexeu hoje' }
const opcoesDosModos = computed(() => modos.value.map((m) => ({ valor: m, rotulo: NOMES_DOS_MODOS[m] })))
const modo = ref<ModoDaTabela>('classe')
const atencao = computed(() => tickersComAtencao(avisos.value?.itens, ativos.value.map((a) => a.ticker)))
const grupos = computed(() => gruposDaTabela(ativos.value, modo.value, atencao.value))
const selecionada = ref<string | null>(null)
const linhaAberta = computed<LinhaDaTabela | null>(() => {
  const c = selecionada.value
  if (!c) return null
  for (const g of grupos.value) for (const l of g.linhas) if (l.chave === c) return l
  return null
})
const avisosDaLinha = computed(() => (linhaAberta.value ? avisosDoAtivo(avisos.value?.itens, linhaAberta.value.ticker) : []))
const gaveta = ref<InstanceType<typeof K1Gaveta> | null>(null)
let origem: HTMLElement | null = null
function abrir(l: LinhaDaTabela, de: HTMLElement) {
  if (selecionada.value === l.chave) return fechar()
  origem = de
  selecionada.value = l.chave
  nextTick(() => gaveta.value?.focar())
}
function fechar() {
  selecionada.value = null
  const o = origem
  origem = null
  if (o?.isConnected) o.focus({ preventScroll: true })
}
// trocar a visão mantém o ativo aberto quando ele existe na outra (a chave do "Por conta" leva o banco)
watch(modo, () => {
  if (selecionada.value && !linhaAberta.value) {
    const t = selecionada.value.split('@')[0]
    const achada = grupos.value.flatMap((g) => g.linhas).find((l) => l.ticker === t)
    selecionada.value = achada?.chave ?? null
  }
})
function aoTeclar(e: KeyboardEvent) { if (e.key === 'Escape' && selecionada.value) fechar() }
onMounted(() => document.addEventListener('keydown', aoTeclar))
onBeforeUnmount(() => document.removeEventListener('keydown', aoTeclar))

/* ————— os avisos ————— */
const avisosRef = ref<InstanceType<typeof CarteiraAvisos> | null>(null)
function abrirAvisos(id?: string) { avisosRef.value?.abrir(id ?? null) }

/* ————— as abas ————— */
type Aba = 'ativos' | 'proventos' | 'futuro' | 'imposto' | 'contas'
const abas = computed<{ id: Aba; nome: string; soCelular?: boolean }[]>(() => [
  { id: 'ativos', nome: 'Ativos' },
  { id: 'proventos', nome: 'Proventos' },
  { id: 'futuro', nome: 'Futuro' },
  { id: 'imposto', nome: 'Imposto' },
  // sem a visão, as contas moram na aba Proventos (CarteiraProventosContas)
  ...(props.visao ? [{ id: 'contas' as const, nome: 'Contas', soCelular: true }] : []),
])
const aba = ref<Aba>('ativos')
const visitadas = ref<Set<Aba>>(new Set(['ativos']))
function irPara(a: Aba, opcoes: { hash?: boolean } = {}) {
  aba.value = a
  if (!visitadas.value.has(a)) visitadas.value = new Set([...visitadas.value, a])
  if (opcoes.hash && import.meta.client) {
    const url = new URL(location.href)
    url.hash = a === 'ativos' ? '' : a
    history.replaceState(history.state, '', url)
  }
}
// as setas do teclado andam entre as abas (o padrão do tablist)
function aoTeclarNaAba(e: KeyboardEvent, i: number) {
  const lista = abasVisiveis()
  const atual = lista.indexOf(abas.value[i]!.id)
  let prox = -1
  if (e.key === 'ArrowRight') prox = (atual + 1) % lista.length
  else if (e.key === 'ArrowLeft') prox = (atual - 1 + lista.length) % lista.length
  else if (e.key === 'Home') prox = 0
  else if (e.key === 'End') prox = lista.length - 1
  if (prox < 0) return
  e.preventDefault()
  irPara(lista[prox]!, { hash: true })
  nextTick(() => document.getElementById(`k1-aba-${lista[prox]}`)?.focus())
}
function abasVisiveis(): Aba[] {
  const cel = import.meta.client && window.matchMedia('(max-width: 1023px)').matches
  return abas.value.filter((a) => cel || !a.soCelular).map((a) => a.id)
}

// o que fica fechado embaixo da tabela, e o hash que abre cada um
const mais = reactive({ rentabilidade: false, mundo: false, riscos: false, cadeia: false })
const HASH_DA_ABA: Record<string, Aba> = {
  onde: 'ativos', ativos: 'ativos', hoje: 'ativos', posicoes: 'ativos',
  proventos: 'proventos', renda: 'proventos', 'renda-passiva': 'proventos',
  futuro: 'futuro', imposto: 'imposto', contas: 'contas',
}
const HASH_DO_MAIS: Record<string, keyof typeof mais> = {
  mundo: 'mundo', riscos: 'riscos', cadeia: 'cadeia',
  rentabilidade: 'rentabilidade', relatorio: 'rentabilidade', desempenho: 'rentabilidade', movimentacoes: 'rentabilidade', pnl: 'rentabilidade',
}
const abasRef = ref<HTMLElement | null>(null)
function seguirHash(hash: string, rolar: boolean) {
  const h = hash.replace(/^#/, '')
  if (!h) return
  const doMais = HASH_DO_MAIS[h]
  const a = doMais ? 'ativos' : HASH_DA_ABA[h]
  if (!a || (a === 'contas' && !props.visao)) return
  irPara(a)
  if (doMais) mais[doMais] = true
  if (!rolar) return
  const movimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  nextTick(() => {
    const alvo = doMais ? document.getElementById(doMais === 'rentabilidade' ? 'k1-rentabilidade' : doMais) : abasRef.value
    alvo?.scrollIntoView({ block: 'start', behavior: movimento })
  })
}
onMounted(() => seguirHash(route.hash, true))
// um aviso que manda para uma seção (navigateTo com o hash)
watch(() => route.hash, (h) => seguirHash(h, true))
// "Ver nos riscos" e as outras lentes dos avisos (o estado que o CarteiraAvisos escreve)
const lente = useState<string>('carteira:lente', () => 'ativos')
watch(lente, (l) => {
  irPara('ativos')
  if (l === 'riscos' || l === 'cadeia' || l === 'mundo') {
    mais[l] = true
    nextTick(() => document.getElementById(l)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
})

/* ————— o que vai embaixo da tabela ————— */
const posicoesMundo = computed(() => props.payload.posicoesMundo ?? [])
const temAcoes = computed(() => posicoesMundo.value.some((p) => p.classe === 'STOCK'))
const linhaDoPregao = computed(() => linhaDosPrecos(agora.value?.priceDate))
// só no mock do dev o gráfico recebe a visão: com ela o cartão não pede as contas ao Pluggy (sem sessão, o 401 manda ao
// login). Na tela de verdade as contas são da pessoa e o pedido é o de sempre. Com `aberto`, o topo enxuto (e a abertura
// com a logo antiga) não entra
const visaoDoGrafico = computed(() => (props.mock && props.visao
  ? { avisos: props.visao.avisos, conexoes: props.visao.conexoes, ativos: props.visao.posicoes.length, dadosDe: props.visao.dadosDe, mock: true }
  : null))

/* ————— a conversa ————— */
const exemplos = computed(() => {
  const maior = ativos.value[0]
  return [
    ...(maior ? [`Quanto ${maior.ticker.toUpperCase()} pesa na minha carteira`] : []),
    'Quanto vou receber de proventos este mês',
    'O que mexeu com a minha carteira hoje',
  ]
})
</script>

<template>
  <div class="k1" data-clarity-mask="true">
    <K1Azul
      :patrimonio="patrimonio" :pos="pos"
      :dia-valor="agora?.diaValor ?? null" :dia-pct="agora?.diaPct ?? null" :dia-dir="agora?.diaDir ?? 'flat'"
      :fatias="fatias" :atualizada="atualizada"
      :atencao="gruposAvisos ? gruposAvisos.atencao.length : null" :tem-avisos="!!gruposAvisos?.saber.length"
      @avisos="abrirAvisos()"
    />
    <div class="k1__conversa">
      <NuConversa encaixada :exemplos="exemplos" :sugestoes="false" />
    </div>

    <div class="k1__coluna">
      <div ref="abasRef" class="k1__barra nu-t4-in" style="animation-delay: .6s">
        <div class="k1__abas" role="tablist" aria-label="Visões da carteira">
          <button
            v-for="(a, i) in abas" :id="`k1-aba-${a.id}`" :key="a.id" type="button" role="tab" class="k1__aba"
            :class="{ 'k1__aba--on': aba === a.id, 'k1__aba--cel': a.soCelular }"
            :aria-selected="aba === a.id" :aria-controls="`k1-painel-${a.id}`" :tabindex="aba === a.id ? 0 : -1"
            @click="irPara(a.id, { hash: true })" @keydown="aoTeclarNaAba($event, i)"
          >{{ a.nome }}</button>
        </div>
        <NuSegmentado v-if="aba === 'ativos' && modos.length > 1" v-model="modo" :opcoes="opcoesDosModos" rotulo="Agrupar os ativos" tamanho="p" class="k1__modos" />
      </div>

      <!-- ————— Ativos ————— -->
      <div id="k1-painel-ativos" v-show="aba === 'ativos'" class="k1__painel" role="tabpanel" aria-labelledby="k1-aba-ativos">
        <p v-if="visao?.dadosDe" class="k1__parcial" role="status">
          <span>O que está abaixo é de {{ visao.dadosDe }}, a última vez que um banco atualizou. Os números de imposto e risco esperam a reconexão.</span>
          <NuxtLink to="/conta#open-finance" class="nu-botao nu-botao--p nu-botao--carvao k1__parcial-b">Reconectar</NuxtLink>
        </p>
        <div class="k1__mesa" :class="{ 'k1__mesa--gaveta': linhaAberta }">
          <div class="k1__tabela nu-t4-in" style="animation-delay: .7s">
            <K1Tabela :grupos="grupos" :modo="modo" :selecionada="selecionada" :rotulo="`Seus ativos, ${NOMES_DOS_MODOS[modo].toLowerCase()}`" @abrir="abrir" />
          </div>
          <K1Gaveta v-if="linhaAberta" ref="gaveta" :key="linhaAberta.ticker" class="k1__gaveta" :linha="linhaAberta" :avisos="avisosDaLinha" @fechar="fechar" @aviso="abrirAvisos" />
        </div>
        <NuPeMeta v-if="linhaDoPregao" quieto class="k1__pregao">{{ linhaDoPregao }}</NuPeMeta>

        <section class="k1__mais" aria-labelledby="k1-mais-t">
          <div class="k1__mais-cab">
            <h2 id="k1-mais-t" class="nu-secao__titulo">Mais sobre a sua carteira</h2>
            <p class="nu-secao__dek">Quanto rendeu, onde o dinheiro está no mundo, o que a mexe e de quem as suas empresas dependem.</p>
          </div>
          <DocMais id="k1-rentabilidade" v-model="mais.rentabilidade" titulo="Rentabilidade e desempenho" sub="O gráfico contra o CDI e a bolsa, a nota da carteira, as movimentações e o P&L mês a mês.">
            <div class="k1__doc">
              <div class="k1__cartao">
                <Suspense>
                  <CarteiraAgora aberto cartao so-grafico :agora="agora" :chart="payload.chart" :stats="payload.hero.stats" :visao="visaoDoGrafico" />
                  <template #fallback><NuSkeleton width="100%" height="320px" radius="card" /></template>
                </Suspense>
              </div>
              <template v-if="visao">
                <VisaoNota :mock="mock" />
                <VisaoRelatorio id="relatorio" :payload="payload" :historico="visao.imposto?.historico ?? []" :mock="mock" />
              </template>
              <CarteiraAnalise v-else :payload="payload" enxuta />
            </div>
          </DocMais>
          <DocMais v-if="posicoesMundo.length" id="mundo" v-model="mais.mundo" titulo="No mundo" sub="Em que países e regiões o seu dinheiro está.">
            <div class="k1__doc k1__doc--mundo"><CarteiraMundo :posicoes="posicoesMundo" /></div>
          </DocMais>
          <DocMais v-if="visao" id="riscos" v-model="mais.riscos" titulo="Riscos e proteções" sub="O que mexe com a carteira, o que anda junto e o que segura numa queda.">
            <div class="k1__doc"><VisaoLenteRiscos :visao="visao" /></div>
          </DocMais>
          <DocMais v-if="temAcoes" id="cadeia" v-model="mais.cadeia" titulo="Na cadeia" sub="De quem as suas empresas compram e para quem vendem.">
            <div class="k1__doc"><CarteiraCadeia :posicoes="posicoesMundo" /></div>
          </DocMais>
        </section>
      </div>

      <!-- ————— Proventos ————— -->
      <div v-if="visitadas.has('proventos')" id="k1-painel-proventos" v-show="aba === 'proventos'" class="k1__painel k1__doc" role="tabpanel" aria-labelledby="k1-aba-proventos">
        <VisaoRenda v-if="visao?.renda" :visao="visao" />
        <CarteiraProventosContas v-else :income="payload.income" @connected="emit('connected')" />
      </div>

      <!-- ————— Futuro ————— -->
      <div v-if="visitadas.has('futuro')" id="k1-painel-futuro" v-show="aba === 'futuro'" class="k1__painel k1__doc" role="tabpanel" aria-labelledby="k1-aba-futuro">
        <ClientOnly>
          <CarteiraFuturo v-if="!mock" />
          <p v-else class="k1__vazio">No mock do dev não há motor de simulação: os 2.000 caminhos aparecem com a carteira de verdade.</p>
          <template #fallback><NuSkeleton width="100%" height="420px" radius="card" /></template>
        </ClientOnly>
      </div>

      <!-- ————— Imposto ————— -->
      <div v-if="visitadas.has('imposto')" id="k1-painel-imposto" v-show="aba === 'imposto'" class="k1__painel k1__doc" role="tabpanel" aria-labelledby="k1-aba-imposto">
        <VisaoImposto v-if="visao?.imposto" :imposto="visao.imposto" :dados-de="visao.dadosDe" :posicoes="visao.posicoes" />
        <p v-else class="k1__vazio">O imposto do mês não abriu agora. As vendas, o que cabe na isenção e o DARF aparecem aqui assim que a leitura das suas operações voltar.</p>
      </div>

      <!-- ————— Contas (celular) ————— -->
      <div v-if="visao && visitadas.has('contas')" id="k1-painel-contas" v-show="aba === 'contas'" class="k1__painel k1__painel--contas" role="tabpanel" aria-labelledby="k1-aba-contas">
        <CarteiraContas :conexoes="visao.conexoes" @connected="emit('connected')" />
      </div>
    </div>

    <CarteiraAvisos v-if="visao" ref="avisosRef" :avisos="visao.avisos" :ativos="visao.posicoes.length" :dados-de="visao.dadosDe" :mock="mock" sem-botao />
  </div>
</template>

<style scoped>
.k1 { background: var(--nu-page); padding-bottom: 22px; }
.k1__conversa { padding: 0 var(--nu-coluna); }
.k1__coluna {
  padding: 0 var(--nu-coluna);
  /* as seções que ainda leem estes dois (CarteiraProventosContas): sem margem lateral, o respiro da aba */
  --cvi-g: 0px;
  --cvi-v: 40px;
}

/* ————— as abas e o "Agrupar" (o seletor da base, NuSegmentado) ————— */
.k1__barra { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; margin-top: 30px; border-bottom: 1px solid var(--nu-cartao-fio); }
.k1__abas { display: flex; align-items: stretch; gap: 28px; height: 44px; }
.k1__aba {
  display: flex; align-items: center; padding: 0; border: 0; background: transparent; font: inherit; font-size: 16px;
  font-weight: var(--nu-w-texto); color: var(--nu-gray); cursor: pointer; white-space: nowrap; border-radius: var(--nu-r-tag) var(--nu-r-tag) 0 0;
  transition: color var(--nu-dur-rapida) var(--nu-ease-cor), box-shadow var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1__aba:hover { color: var(--nu-ink); box-shadow: inset 0 -2px 0 var(--nu-line); }
.k1__aba--on, .k1__aba--on:hover { color: var(--nu-ink); font-weight: var(--nu-w-medio); box-shadow: inset 0 -2px 0 var(--nu-ink); }
.k1__aba:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.k1__aba--cel { display: none; }
.k1__modos { flex: none; margin-bottom: 6px; }

/* ————— Ativos ————— */
.k1__painel { padding-top: 18px; }
/* banco parado: a faixa âmbar com o porquê e o "Reconectar" (carvão: a ação forte que não é compra) a um toque */
.k1__parcial {
  display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; margin: 0 0 16px; padding: 12px 12px 12px 20px; border-radius: var(--nu-r-cartao-p); background: var(--nu-amber-bg);
  color: var(--nu-amber-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5;
}
.k1__parcial > span { flex: 1; min-width: 220px; }
.k1__parcial-b { flex: none; }
.k1__mesa { display: flex; align-items: flex-start; }
.k1__tabela { flex: 1; min-width: 0; container: k1-tabela / inline-size; }
/* A gaveta do ativo fica PRESA no canto de baixo, à direita da janela (07/12/2026, o dono: "tem que ser fixa no
   canto inferior direito"). A tabela guarda o lugar dela (margem à direita) para a gaveta não cobrir os valores. */
.k1__gaveta { position: fixed; right: 16px; bottom: 16px; z-index: 60; width: 392px; margin: 0; max-height: calc(100dvh - 32px); overflow-y: auto; overscroll-behavior: contain; }
.k1__mesa--gaveta .k1__tabela { margin-right: 372px; }
.k1__pregao { margin-top: 16px; }

.k1__mais { margin-top: var(--nu-respiro-bloco, 72px); }
.k1__mais-cab { display: flex; flex-direction: column; gap: 8px; margin-bottom: var(--nu-respiro-titulo, 20px); }
.k1__cartao { margin-bottom: 8px; }
.k1__vazio { margin: 24px 0; max-width: 640px; color: var(--nu-gray); font-size: 16px; line-height: 1.6; }
.k1__painel--contas { padding-top: 24px; }
/* as seções das abas e do "Mais sobre" medem a coluna (o contêiner que elas consultam) */
.k1__doc { container: doc / inline-size; }

@media (max-width: 1023px) {
  .k1__barra { flex-wrap: wrap; height: auto; margin: 22px calc(-1 * var(--nu-coluna)) 0; padding: 0 var(--nu-coluna); border-bottom: 0; }
  .k1__abas { order: 1; width: 100%; gap: 20px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--nu-cartao-fio); }
  .k1__abas::-webkit-scrollbar { display: none; }
  .k1__aba { font-size: 15.5px; }
  .k1__aba--cel { display: flex; }
  .k1__modos { order: 2; margin: 14px 0 0; }
  .k1__painel { padding-top: 14px; }
  .k1__mesa { display: block; }
  .k1__gaveta { width: auto; margin: 0; position: fixed; top: auto; left: 0; right: 0; bottom: calc(64px + env(safe-area-inset-bottom)); max-height: calc(100dvh - 64px - env(safe-area-inset-bottom) - 72px); }
  .k1__mesa--gaveta .k1__tabela { margin-right: 0; }
  .k1__pregao { margin-top: 14px; }
  /* com a folha aberta, o fim da página não fica embaixo dela */
  .k1__mesa--gaveta + .k1__pregao { margin-bottom: 320px; }
}
</style>
