<script setup lang="ts">
// Abertura, distribuição, exposição, renda, desempenho e imposto.
// Cada destino tem uma âncora estável, inclusive em links vindos dos avisos.
import type { CarteiraPayload, CarteiraAgoraVM } from '~/types/carteira'
import { CENARIOS as CENARIOS_MOCK, resultadoMock, visaoMock, type CenarioVisao } from '~/dev/carteiraVisaoMock'
import type { CarteiraVisao as Visao } from '~/types/carteiraVisao'
import { cobertura, topoDaVisao, distribuicaoPorClasse, ehRendaFixa, marcaNaResposta, nomeCurto, quandoAtualizou } from '~/utils/carteiraVisao'
import { marcaNoTexto } from '~/utils/marcaNoTexto'
import VisaoAtivos from './VisaoAtivos.vue'
import VisaoClasses from './VisaoClasses.vue'
import DocSecao from '~/components/carteira/doc/DocSecao.vue'
import type { PosicaoVisao } from '~/types/carteiraVisao'
import type { CarteiraPosicaoMundo } from '~/types/carteira'
import CarteiraAgora from '~/components/carteira/CarteiraAgora.vue'
import CarteiraMoldura from '~/components/carteira/CarteiraMoldura.vue'
import CarteiraTrilho from '~/components/carteira/CarteiraTrilho.vue'
import CarteiraContas from '~/components/carteira/CarteiraContas.vue'
import VisaoFuturo from './VisaoFuturo.vue'
import VisaoRenda from './VisaoRenda.vue'
import VisaoImposto from './VisaoImposto.vue'

const props = defineProps<{
  payload: CarteiraPayload
  visao?: Visao | null
  /** a visão ainda não chegou (abertura com visaoPendente): o topo vem da abertura, o resto espera no esqueleto */
  espera?: boolean
  /** o número do topo enquanto a visão não é a atual: o `patrimonio` da abertura (CONTRATO-CARTEIRA.md §3) */
  topo?: number | null
  /** a visão mostrada é a última publicada de uma cotação anterior: quando ela é (geradoEm) */
  marcadaEm?: string | null
  /** a espera terminou sem a visão atual (desistiu ou flag desligada) */
  esperaAcabou?: boolean
}>()
const emit = defineEmits<{ (e: 'connected'): void }>()

/* ————— só no dev: o mock ————— */
const mock = computed(() => import.meta.dev && !props.visao && !props.espera)
const route = useRoute()
const router = useRouter()
// a carteira real do dono, calculada só lendo a produção (app/dev/*.local.json,
// fora do git): entra como mais um cenário quando o arquivo existe
const locais: Record<string, Visao> = import.meta.dev ? import.meta.glob<Visao>('~/dev/*.local.json', { eager: true, import: 'default' }) : {}
const real = Object.values(locais)[0] ?? null
type Cenario = CenarioVisao | 'real'
const CENARIOS: { id: Cenario; nome: string }[] = real ? [{ id: 'real', nome: 'Sua carteira (real)' }, ...CENARIOS_MOCK] : CENARIOS_MOCK
const cenario = computed<Cenario>(() => {
  const c = String(route.query.cenario ?? (real ? 'real' : 'normal')) as Cenario
  return CENARIOS.some((x) => x.id === c) ? c : 'normal'
})
function trocarCenario(c: Cenario) {
  void router.replace({ query: { ...route.query, cenario: c }, hash: route.hash })
}
// fora do dev o mock nem existe: a tela só é montada com a visão real (CarteiraContent)
// o mock passa pelo mesmo `marcaNaResposta` da resposta real (useCarteiraVisao): a carteira real local é texto do backend
const doMock = computed<Visao | null>(() => (import.meta.dev ? marcaNaResposta(cenario.value === 'real' && real ? real : visaoMock(cenario.value as CenarioVisao), marcaNoTexto) : null))
// Na espera, uma visão inerte só para os cálculos da página não quebrarem: nada
// dela é mostrado (o template da espera não lê a visão).
const EM_ESPERA: Visao = { versao: '', patrimonio: 0, conexoes: [], posicoes: [], avisos: { olhouEm: '', itens: [], descartados: [], olhados: [], urgente: null, retidos: 0 }, fatores: [], protecoes: [], juntos: [], renda: null, dadosDe: null, imposto: null, geradoEm: '' }
const visao = computed<Visao>(() => (props.visao ?? doMock.value ?? EM_ESPERA))
const quandoMarcada = computed(() => props.marcadaEm && Number.isFinite(Date.parse(props.marcadaEm)) ? quandoAtualizou(props.marcadaEm) : null)
// Um único pedido, mesmo ao alternar entre as duas simulações.
const futuro = mock.value ? null : proverCarteiraFuturo()

// o ganho e o dia de cada ativo (24/11): do /portfolio de verdade; no mock, o de exemplo
const grupos = computed(() => distribuicaoPorClasse(visao.value))
usePerguntaDaAbertura(mock.value)
const resultado = computed(() => props.payload.resultado ?? (mock.value ? resultadoMock() : null))
/* ————— o topo ————— */
const topoMontado = computed(() => topoDaVisao({
  agora: props.payload.agora as CarteiraAgoraVM,
  espera: !!props.espera,
  marcada: !!props.marcadaEm,
  topo: props.topo ?? null,
  patrimonioDaVisao: visao.value.patrimonio,
  ativosDaVisao: visao.value.posicoes.length,
  esperaAcabou: !!props.esperaAcabou,
}))
/** sem número no topo: esqueleto (revisão da leva 2a, C2: nunca R$ 0,00) */
const semSaldo = computed(() => topoMontado.value.semSaldo)
const agora = computed<CarteiraAgoraVM>(() => topoMontado.value.agora)
/** com fonte velha, quem parou: 'a conexão Nubank' (o aviso do topo diz o resto) */
const parada = computed(() => {
  const nome = visao.value.conexoes.find((c) => c.estado !== 'ok')?.instituicao
  return nome ? `a conexão ${nome}` : 'a conexão'
})

/* ————— seções disponíveis ————— */
const temRenda = computed(() => !!visao.value.renda || props.payload.proventos12mValor != null)
const temPatrimonio = computed(() => !!futuro && !['vazio', 'bloqueado'].includes(futuro.estado.value))
const rendaFutura = computed(() => {
  const r = visao.value.renda
  return r?.caminhos.length && cobertura(r) != null ? r : null
})
const secoes = computed(() => [
  'onde', 'resultado',
  ...(temPatrimonio.value || rendaFutura.value ? ['futuro'] : []),
  ...(visao.value.imposto ? ['imposto'] : []),
])
useSecaoDaCarteira(secoes)

// as posições para No mundo e Na cadeia: o ETF que mora no fator Selic ou juros é renda fixa do Brasil; o Tesouro vai pelo nome curto
function paraOMundo(p: PosicaoVisao): CarteiraPosicaoMundo {
  if (p.classe === 'ETF' && ehRendaFixa(p)) return { ticker: p.ticker, classe: 'FIXED_INCOME', valor: p.valor, nome: p.ticker }
  return { ticker: p.ticker, classe: p.classe, valor: p.valor, nome: p.classe === 'TREASURY' ? nomeCurto(p.nome) : p.nome }
}
const posicoesMundo = computed<CarteiraPosicaoMundo[]>(() => visao.value.posicoes.map(paraOMundo))
const ativos = ref<InstanceType<typeof VisaoAtivos>>()
const resumo = ref<InstanceType<typeof VisaoRenda>>()
const imposto = ref<InstanceType<typeof VisaoImposto>>()
function irPara(id: string) {
  if (!import.meta.client) return
  nextTick(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }))
}
function destino(hash: string) {
  const antigos: Record<string, string> = { desempenho: 'hoje', relatorio: 'hoje', posicoes: 'ativos', riscos: 'ativos', cadeia: 'ativos', mundo: 'ativos', movimentacoes: 'ativos', hojeAtivos: 'ativos', 'renda-passiva': 'renda' }
  const alvo = antigos[hash.slice(1)] ?? hash.slice(1)
  if (alvo === 'pnl' || alvo === 'renda') return 'resultado'
  if (alvo === 'calculo-imposto' || alvo === 'vendas-imposto') return 'imposto'
  if (['hoje', 'ativos'].includes(alvo) || secoes.value.includes(alvo)) return alvo
}
function abrirDetalhe(hash: string) {
  if (hash === '#calculo-imposto') imposto.value?.abrir('calculo')
  if (hash === '#vendas-imposto') imposto.value?.abrir('operacoes')
  if (hash === '#pnl') resumo.value?.abrir('meses')
  if (hash === '#renda' || hash === '#renda-passiva') resumo.value?.abrir('pagamentos')
}
function abrirDestino(hash: string) {
  abrirDetalhe(hash)
  const alvo = destino(hash)
  if (alvo) irPara(alvo)
  if (alvo === 'ativos') ativos.value?.mostrar(hash.slice(1))
}
// Na entrada por link, as análises acima do destino ainda estão tomando altura.
// O primeiro gesto devolve a rolagem ao leitor, mesmo durante o carregamento.
let soltarAncora: (() => void) | undefined
onMounted(() => {
  const id = destino(route.hash)
  if (!id) return
  if (id === 'ativos') ativos.value?.mostrar(route.hash.slice(1))
  abrirDetalhe(route.hash)
  const alinhar = () => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  const tamanho = new ResizeObserver(alinhar)
  const gestos = new AbortController()
  const parar = () => {
    tamanho.disconnect()
    gestos.abort()
    clearTimeout(limite)
  }
  const limite = setTimeout(parar, 2500)
  soltarAncora = parar
  for (const evento of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(evento, parar, { passive: true, signal: gestos.signal })
  }
  document.querySelectorAll('.cvi .cmo__conteudo, .cvi .cmo__abertura').forEach(el => tamanho.observe(el))
  alinhar()
})
onBeforeUnmount(() => soltarAncora?.())
watch(() => route.hash, hash => {
  soltarAncora?.()
  abrirDestino(hash)
})
function abrirRiscos() {
  if (route.hash === '#riscos') abrirDestino(route.hash)
  else void router.push({ query: route.query, hash: '#riscos' })
}
const lente = useState<string>('carteira:lente', () => 'ativos')
watch(lente, (l) => {
  if (l === 'riscos') abrirRiscos()
  else if (l === 'cadeia') abrirDestino('#cadeia')
  else if (l === 'mundo') abrirDestino('#mundo')
  else if (l === 'ativos') irPara('ativos')
})

</script>

<template>
  <CarteiraMoldura class="cvi">
    <template #topo>
      <CarteiraAgora
        id="hoje" aberto cartao sem-pe :sem-saldo="semSaldo" :agora="agora" :chart="payload.chart" :stats="[]"
        :visao="espera ? null : { avisos: visao.avisos, conexoes: visao.conexoes, ativos: visao.posicoes.length, dadosDe: visao.dadosDe, mock }"
        @connected="emit('connected')"
      />
    </template>
    <template #contas>
      <CarteiraContas v-if="!espera" :conexoes="visao.conexoes" :bancos="payload.bancos" :ativos="agora.ativos" :atualizacao="payload.agora?.atualizado" @connected="emit('connected')" />
      <!-- na espera, o lugar da linha das contas fica reservado (mesmos bancos, invisível e inerte): a chegada da visão não empurra a página -->
      <CarteiraOrigens v-else class="cvi__reserva" :bancos="payload.bancos" :pendentes="0" aria-hidden="true" inert />
    </template>
    <!-- a visão ainda não chegou: o esqueleto no lugar das seções que dependem dela (sem texto) -->
    <div v-if="espera" class="cvi__espera" aria-busy="true">
      <NuSkeleton variant="line" width="min(560px, 70%)" height="clamp(34px, 4.6cqi, 54px)" radius="chip" />
      <NuSkeleton width="100%" height="clamp(220px, 34cqi, 360px)" radius="card" />
      <NuSkeleton width="100%" height="clamp(160px, 24cqi, 280px)" radius="card" />
    </div>
    <template v-else>
    <p v-if="quandoMarcada" class="cvi__parcial" role="status"><span class="cvi__parcial-p" aria-hidden="true" />atualizado {{ quandoMarcada }}</p>
    <p v-if="visao.dadosDe" class="cvi__parcial" role="status">
      <span class="cvi__parcial-p" aria-hidden="true" />
      O que está abaixo é de {{ visao.dadosDe }}, a última vez que {{ parada }} atualizou. Os números de imposto e risco esperam a reconexão.
    </p>
    <VisaoClasses id="onde" :grupos="grupos" :visao="visao" :bancos="payload.bancos" :resultado="resultado" />
    <VisaoAtivos v-if="visao.posicoes.length || payload.movements" ref="ativos" class="cvi__mais" :visao="visao" :payload="payload" :resultado="resultado" :posicoes-mundo="posicoesMundo" />
    <DocSecao id="resultado" titulo="Quanto ganhei ou perdi?" id-titulo="resultado-t">
      <VisaoRenda v-if="temRenda || payload.heatmap" ref="resumo" :visao="visao" :total="payload.proventos12mValor" :heatmap="payload.heatmap">
        <CarteiraTrilho :resultado="resultado" />
      </VisaoRenda>
      <CarteiraTrilho v-else :resultado="resultado" />
    </DocSecao>
    <DocSecao v-if="temPatrimonio || rendaFutura" id="futuro" titulo="E daqui a 5 anos?" id-titulo="futuro-t">
      <VisaoFuturo :patrimonio="temPatrimonio" :renda="rendaFutura" />
    </DocSecao>
    <!-- o imposto vem null quando o bloco quebra no servidor (e o cenário real antigo do dev vinha sem) -->
    <VisaoImposto v-if="visao.imposto" ref="imposto" id="imposto" :imposto="visao.imposto" :dados-de="visao.dadosDe" :posicoes="visao.posicoes" />
    </template>

    <!-- só no dev: o caso que a tela está mostrando -->
    <div v-if="mock" class="cvi__dev" role="group" aria-label="Cenário do mock">
      <span class="cvi__dev-t">Mock</span>
      <button
        v-for="c in CENARIOS" :key="c.id" type="button" class="cvi__dev-b" :class="{ 'cvi__dev-b--on': cenario === c.id }"
        :aria-pressed="cenario === c.id" @click="trocarCenario(c.id)"
      >{{ c.nome }}</button>
    </div>
  </CarteiraMoldura>
</template>

<style scoped>
.cvi {
  --nu-class-etf: var(--nu-sage);
  --cvi-v: clamp(48px, 6cqi, 80px);
  --nu-shadow-quente: none;
  --nu-r-card: 14px;
  --nu-r-card-lg: 14px;
  --espaco: clamp(16px,2.6cqi,30px);
  --titulo: 300 clamp(34px, 4.6cqi, 54px)/1.05 var(--nu-hn-serifa);
}
.cvi :deep(:is(#onde,#ativos,#renda,#futuro,#resultado,#imposto,#pnl)) { scroll-margin-top: calc(var(--nuh-h,72px) + 22px); }
.cvi :deep(#hoje) { scroll-margin-top: calc(var(--nuh-h-normal,72px) + 8px); }
.cvi :deep(:is(.dsc__t,.doc-titulo)) { font: var(--titulo); text-transform: none; letter-spacing: -.035em; color: inherit; }
.cvi :deep(.doc-titulo) { margin: 0; }
.cvi :deep(:is(.vrd,.vim,.vrl)) { background: transparent; }

.cvi :deep(.dsc::before) { display: none; }
.cvi :deep(#onde) { padding-top: clamp(20px, 3cqi, 40px); }
.cvi :deep(:is(#renda,#resultado,#futuro,#imposto)) { padding-top: 0; }
.cvi :deep(.cmu__frase) { margin: 10px 0 0; color: inherit; font: 400 clamp(18px,2cqi,22px)/1.35 var(--nu-font); letter-spacing: -.02em; max-width: 60ch; }
.cvi :deep(:is(.cmu__cobertura,.dsc__frase)) { margin-top: 8px; color: var(--nu-hn-cinza); font: 400 16px/1.45 var(--nu-font); max-width: 68ch; }
.cvi :deep(:is(.cfr,.cmu__realce)) { color: var(--nu-blue-text); font-weight: 500; }
.cvi :deep(#onde) { padding-bottom: 8px; }
.cvi__mais { margin-inline: var(--cvi-g); padding-bottom: var(--cvi-v); }
.cvi__mais :deep(:is(.cca__eyebrow,.dsc__t)) { display: none; }
.cvi__mais :deep(.cca__frase) { max-width: 60ch; font: 400 18px/1.4 var(--nu-font); letter-spacing: 0; }
.cvi__mais :deep(:is(.vlr,.cca,.dsc)) { padding: 0; background: transparent; }
.cvi__mais :deep(.dsc::before) { display: none; }
.cvi__mais :deep(.dsc .dsc__corpo) { margin-top: 0; }
.cvi :deep(.vds__titulo) { color: inherit; font: 300 clamp(25px,3cqi,34px)/1.1 var(--nu-hn-serifa); text-transform: none; letter-spacing: -.025em; }
/* Padrões compartilhados pelos detalhes de cada resposta. */
.cvi :deep(.doc-opcoes) { display: flex; gap: 4px; flex-wrap: wrap; align-self: flex-start; padding: 4px; border-radius: 12px; background: var(--nu-hn-painel); width: fit-content; max-width: 100%; }
.cvi :deep(.doc-opcoes button) { min-height: 44px; background: transparent; padding: 8px 16px; border-radius: 8px; border: 0; color: var(--nu-hn-cinza); font: 500 15px/1.3 var(--nu-font); cursor: pointer; }
.cvi :deep(.doc-opcoes button:hover) { background: var(--nu-hn-painel-2); }
.cvi :deep(.doc-opcoes button[aria-pressed=true]) { color: var(--nu-white); background: var(--nu-hn-tinta); }

.cvi :deep(summary::-webkit-details-marker) { display: none; }
.cvi :deep(:is(details[open] > summary,button[aria-expanded=true])::after) { transform: translateY(2px) rotate(225deg); }
.cvi :deep(:is(.dat,.dpn,.cmv__list,.chm__scroll)) { border: 0; background: var(--nu-hn-painel); border-radius: 14px; padding: var(--espaco); box-shadow: none; }
.cvi :deep(.dat:hover) { background: var(--nu-hn-painel-2); }
.cvi :deep(:is(.dpn__cab,.cmv__cab)) { text-transform: none; letter-spacing: 0; font: 500 14px/1.35 var(--nu-font); }
.cvi :deep(:is(.chm__title,.cmv__title)) { display: none; }
.cvi :deep(:is(.chm,.cmv)) { background: transparent; padding: 0; }
.cvi :deep(:is(.chm__sub,.cmv__sub,.cca__nota,.vds__sub)) { font: 400 15px/1.45 var(--nu-font); margin-top: 10px; }
.cvi :deep(.vds) { padding: var(--espaco); border-radius: 14px; background: var(--luz),var(--noite); color: var(--nu-white); }
.cvi :deep(:is(.chm__scroll,.cmv__list,.cca__corpo)) { margin-top: 16px; }
.cvi :deep(.vds .ntr) { border-radius: 12px; max-width: 100%; }
.cvi :deep(.vds .ntr__pilula) { border-radius: 8px; }
.cvi :deep(.vds .ntr__op) { min-height: 44px; }
.cvi :deep(.cmo__conteudo :is(button,summary,a):focus-visible) { outline: 2px solid var(--nu-blue); outline-offset: 2px; scroll-margin-block: 150px; }
@container doc (max-width: 550px) {
  .cvi :deep(.vrl .doc-opcoes) { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); width: 100%; }
  .cvi :deep(.doc-opcoes button) { padding-inline: 9px; }
}
.cvi__parcial {
  display: block; margin: 0 var(--cvi-g) clamp(28px, 3.4vw, 44px); padding: 14px 18px;
  border-radius: var(--nu-r-tile); background: var(--nu-amber-bg); color: var(--nu-amber-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5;
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards;
}

.cvi__reserva { visibility: hidden; }
.cvi__espera { display: grid; gap: clamp(16px, 2.6cqi, 30px); margin: 0 var(--cvi-g, clamp(20px, 5.5vw, 80px)); padding: clamp(20px, 3cqi, 40px) 0 var(--cvi-v); }
.cvi__parcial-p { display: inline-block; width: 8px; height: 8px; margin-right: 10px; border-radius: 50%; background: var(--nu-amber-fill); vertical-align: 1px; }
.cvi__dev {
  position: fixed; left: 16px; bottom: 16px; z-index: 50; display: flex; align-items: center; gap: 4px; padding: 4px;
  border-radius: var(--nu-r-pill); background: var(--nu-ink); box-shadow: var(--nu-shadow-escuro);
}
.cvi__dev-t { padding: 0 8px 0 10px; color: var(--nu-amber-soft); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-forte); }
.cvi__dev-b { height: 28px; padding: 0 12px; border: 0; border-radius: var(--nu-r-pill); background: transparent; color: var(--nu-agora-sub); font: inherit; font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); cursor: pointer; }
.cvi__dev-b:hover { color: var(--nu-white); }
.cvi__dev-b--on { background: var(--nu-white); color: var(--nu-ink); }
@media (max-width: 640px) { .cvi__dev { left: 8px; right: 8px; bottom: 8px; overflow-x: auto; } }
</style>
