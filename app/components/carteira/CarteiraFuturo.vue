<script setup lang="ts">
// O leque aceita trajetórias individuais ou apenas a faixa de percentis.
// A escolha de um grupo realça as trajetórias correspondentes no mesmo gráfico.
import DocCenarios from './doc/DocCenarios.vue'
import { mascaraDoGrupo, resultadoDoTeste, type GrupoDoTeste } from '~/utils/futuro'

const props = defineProps<{ integrado?: boolean }>()
const { estado, dados, vm, caminhos, fora, carregar, detalhar } = useCarteiraFuturo()
onMounted(detalhar)

const { hidden, toggle } = useHiddenValues()
const fins = computed(() => hidden.value || !vm.value
  ? { otimista: 'R$ ••••', meio: 'R$ ••••', pessimista: 'R$ ••••' }
  : vm.value.fins)

const PERGUNTA = 'O que mais pesa no cenário pessimista da minha carteira nos próximos 5 anos, e como eu protejo esse lado?'
const pergunta = '/busca?chat=1&q=' + encodeURIComponent(PERGUNTA)
// abre o painel do chat nesta página (02/11/2026); o href fica para outra aba
const painel = useChatPainel()
const nfInt = new Intl.NumberFormat('pt-BR')

// quem chega por /carteira#futuro (o botão da home): a seção nasce no cliente e
// as de cima ainda crescem enquanto carregam, então a rolagem espera o leque
const route = useRoute()
const raiz = ref<HTMLElement | null>(null)
// só no dev: ?leque=posicao mostra a cor de antes (a posição entre os 2.000), para comparar
const corDoLeque = computed(() => (import.meta.dev && route.query.leque === 'posicao' ? 'posicao' : 'hoje'))
watch(estado, async (e) => {
  if (props.integrado || e !== 'pronto' || route.hash !== '#futuro') return
  await nextTick()
  setTimeout(() => raiz.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
})
/** o que o teste encontrou, contado nos caminhos do motor; null sem os caminhos (o leque de faixas) */
const teste = computed(() => (dados.value ? resultadoDoTeste(caminhos.value, dados.value.today_value) : null))
type CorDoFato = 'verde' | 'vermelho' | 'creme'
const fatosDoTeste = computed<{ k: GrupoDoTeste; n: string; de: string; texto: string; cor: CorDoFato }[]>(() => {
  const t = teste.value
  if (!t) return []
  const de = `de ${nfInt.format(t.n)}`
  return [
    { k: 'acima', n: nfInt.format(t.acimaDeHoje), de, texto: 'terminam acima do que você tem hoje', cor: 'verde' },
    { k: 'queda', n: nfInt.format(t.quedaDe10), de, texto: 'passam por uma queda de 10% ou mais no caminho', cor: 'creme' },
    { k: 'abaixo', n: nfInt.format(t.abaixoDeHoje), de, texto: 'terminam abaixo do que você tem hoje', cor: 'vermelho' },
  ]
})
const emit = defineEmits<{ conversar: [] }>()
const grupoAceso = defineModel<string>('grupo', { default: '' })
function perguntar() {
  emit('conversar')
  painel.abrir(PERGUNTA)
}
const fato = computed(() => fatosDoTeste.value.find(f => f.k === grupoAceso.value))
const opcoes = computed(() => fatosDoTeste.value.map(f => ({
  id: f.k,
  nome: `${f.n} ${f.de} ${f.texto}`,
})))
const mascaras = computed(() => {
  const t = teste.value
  return t ? { acima: mascaraDoGrupo(t, 'acima'), queda: mascaraDoGrupo(t, 'queda'), abaixo: mascaraDoGrupo(t, 'abaixo'), dobra: mascaraDoGrupo(t, 'dobra') } : null
})
const destaque = computed(() => {
  const m = mascaras.value
  const f = fato.value
  return m && f ? { mascara: m[f.k], cor: f.cor } : null
})
</script>

<template>
  <section v-if="estado !== 'vazio' && estado !== 'bloqueado'" ref="raiz" v-revelar class="cfu" :class="{ 'cfu--integrado': integrado }" :aria-labelledby="integrado ? undefined : 'cfu-titulo'" :aria-label="integrado ? 'Patrimônio projetado' : undefined" data-clarity-mask="true">
    <h2 v-if="!integrado" class="doc-titulo" id="cfu-titulo">Quanto posso ter em {{ vm?.horizonte ?? 5 }} anos?</h2>
    <div class="cfu__miolo" :class="{ 'cfu__miolo--pronto': estado === 'pronto' }">
    <template v-if="estado === 'pronto' && vm && dados">
      <div class="cfu__painel">
        <div class="cfu__head">
          <div v-if="hidden" class="cfu__texto">
            <p class="cfu__frase">Cenários para sua carteira</p>
            <NuLinkSeta tom="claro" @click="toggle">Mostrar valores da carteira</NuLinkSeta>
          </div>
          <div v-else class="cfu__texto">
            <p class="cfu__frase">Patrimônio estimado em {{ vm.anoFinal }} <b>{{ vm.fins.meio.replaceAll(' ', '\u00a0') }}</b></p>
            <p class="cfu__sub">Em valores de hoje. A faixa destacada reúne 8 em cada 10 simulações.</p>
          </div>
        </div>

        <div v-contexto-chat="{ id: 'carteira:futuro', tipo: 'grafico', rotulo: `Carteira em ${vm.horizonte} anos`, texto: hidden ? `Simulação da carteira em ${vm.horizonte} anos.` : [`Daqui a ${vm.horizonte} anos: ${vm.frase}`, `${vm.cenarios} Em dinheiro de hoje.`, vm.cobertura, vm.disclaimer].filter(Boolean).join('\n') }" class="cfu__grafico">
          <CarteiraLequeCaminhos
            v-if="caminhos"
            :mascarado="hidden"
            :cor="corDoLeque"
            :destaque="destaque"
            :dados="dados"
            :caminhos="caminhos"
            :fins="fins"
            :eixo="{ hoje: hidden ? 'hoje' : `hoje · ${vm.hoje}`, fim: vm.anoFinal, anos: vm.anosDoMeio }"
            :altura="integrado ? 276 : 420"
          />
          <CarteiraLeque
            v-else
            :dados="dados"
            :fins="fins"
            :eixo="{ hoje: hidden ? 'hoje' : `hoje · ${vm.hoje}`, fim: vm.anoFinal, anos: vm.anosDoMeio }"
            :altura="integrado ? 276 : 420"
          />
        </div>
      </div>
      <div class="cfu__acoes">
        <p v-if="integrado && opcoes.length" class="cfu__destaque">Destacar no gráfico</p>
        <DocCenarios v-if="opcoes.length" v-model="grupoAceso" :papel="integrado" permite-limpar rotulo="Destacar cenários no gráfico" :opcoes="opcoes" />
        <NuLinkSeta :to="pergunta" :tom="integrado ? 'azul' : 'claro'" class="cfu__perguntar" @click.capture.prevent="perguntar">
          Como reduzir meu risco?
        </NuLinkSeta>
      </div>

      <p class="cfu__nota">
        <span v-if="vm.cobertura" class="cfu__cobertura">{{ hidden ? 'A simulação cobre parte da carteira.' : vm.cobertura }}</span>
        <span>{{ vm.disclaimer }}</span>
      </p>
    </template>

    <!-- esqueleto na forma do que chega: eyebrow, frase, leque, nota -->
    <div v-else-if="estado === 'carregando'" class="cfu__esq" aria-busy="true" aria-label="Rodando os cenários da sua carteira">
      <NuSkeleton tone="navy" width="128px" height="18px" radius="chip" />
      <NuSkeleton tone="navy" width="min(620px, 92%)" height="56px" radius="input" class="cfu__esq-frase" />
      <NuSkeleton tone="navy" width="min(340px, 70%)" height="18px" radius="chip" />
      <NuSkeleton tone="navy" width="100%" height="clamp(276px, 34vw, 454px)" radius="card" class="cfu__esq-leque" />
    </div>

    <div v-else class="cfu__erro" role="status">
      <template v-if="estado === 'fora'">
        <p class="cfu__erro-frase">Ainda não conseguimos simular seus investimentos.</p>
        <p class="cfu__erro-sub">
          Cripto, COE, fundos sem registro e renda fixa sem indexador ainda não entram na simulação.
          <template v-if="fora">Fica de fora: {{ fora }}.</template>
        </p>
      </template>
      <template v-else-if="estado === 'invalida'">
        <p class="cfu__erro-frase">Não foi possível calcular a projeção.</p>
        <p class="cfu__erro-sub">Os outros dados da carteira continuam disponíveis.</p>
      </template>
      <template v-else>
        <p class="cfu__erro-frase">A simulação está indisponível.</p>
        <p class="cfu__erro-sub">Você pode tentar novamente em alguns minutos.</p>
        <NuBotaoSeta variante="creme" tamanho="m" @click="carregar">Tentar de novo</NuBotaoSeta>
      </template>
    </div>
    </div>
  </section>
</template>

<style scoped>
/* a seção é a página; o destaque é o cartão carvão com a faixa da marca */
.cfu {
  background: var(--nu-hn-papel);
  padding: 0 var(--cvi-g, clamp(20px, 5.5vw, 80px)) clamp(56px, 7.5vw, 96px);
  scroll-margin-top: calc(var(--nuh-h, 76px) + 56px);
}
.doc-titulo { margin: 0; font: 300 clamp(34px,4.6vw,54px)/1.05 var(--nu-hn-serifa); letter-spacing: -.035em; }
.cfu__miolo { margin-top: 24px; border-radius: 14px; background: var(--luz, linear-gradient(150deg,#172d7b,transparent)), var(--noite,#050712); color: var(--nu-white); padding: clamp(24px, 3.4vw, 44px) clamp(18px, 4vw, 56px) clamp(28px, 4vw, 52px); }
.cfu--integrado { padding: 0; background: transparent; }
.cfu--integrado .cfu__miolo { margin-top: 0; }
.cfu__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
.cfu__texto { min-width: 0; max-width: 860px; }
.cfu__frase {
  margin: 0; color: var(--nu-white);
  font: 400 16px/1.4 var(--nu-font);
  font-variant-numeric: tabular-nums; text-wrap: balance;
}
.cfu__frase b { display: block; color: var(--nu-white); font: 300 clamp(35px,5cqi,58px)/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; }
.cfu__sub { margin: 18px 0 0; color: var(--nu-on-dark); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cfu__perguntar { margin-top: 20px; max-width: 100%; }
.cfu__acoes { min-width: 0; }
.cfu__grafico { margin-top: clamp(24px, 3vw, 36px); }
.cfu__nota {
  margin: clamp(22px, 3vw, 32px) 0 0; max-width: 760px;
  display: flex; flex-direction: column; gap: 4px;
  color: var(--nu-on-dark-2); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.55;
}
.cfu__cobertura { color: var(--nu-on-dark); }

.cfu__esq { display: flex; flex-direction: column; gap: 14px; }
.cfu__esq-frase { margin-top: 4px; }
.cfu__esq-leque { margin-top: clamp(20px, 3vw, 36px); }

.cfu__erro { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.cfu__erro-frase { margin: 0; color: var(--nu-white); font-size: var(--nu-fs-h3); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-titulo); line-height: 1.08; max-width: 640px; }
.cfu__erro-sub { margin: 0; max-width: 620px; color: var(--nu-on-dark); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.55; }
.cfu--integrado .cfu__miolo { padding: var(--espaco); }
.cfu--integrado .cfu__miolo--pronto { padding: 0; background: transparent; color: var(--nu-hn-tinta); }
.cfu--integrado .cfu__painel { border-radius: 14px; background: var(--luz), var(--noite); padding: clamp(14px,4cqi,22px); }
.cfu--integrado .cfu__frase { font-size: 15px; }
.cfu--integrado .cfu__frase b { margin-top: 5px; font-size: clamp(33px,8cqi,44px); }
.cfu--integrado .cfu__sub { margin-top: 8px; color: var(--nu-white-78); font: 400 14px/1.4 var(--nu-font); }
.cfu--integrado .cfu__nota, .cfu--integrado .cfu__cobertura { margin-top: 12px; color: var(--nu-hn-cinza); font: 400 13px/1.4 var(--nu-font); }
.cfu--integrado .cfu__grafico { margin-top: 14px; min-width: 0; container: leque / inline-size; }
.cfu__destaque { margin: 16px 0 6px; font-weight: 550; }
.cfu--integrado .cfu__perguntar { display: inline-flex; margin: 6px 0 0; }
.cfu--integrado :deep(:is(.clq__valor,.clc__valor)) { font: 500 clamp(13px,3.4cqi,18px)/1.3 var(--nu-font); }
.cfu--integrado :deep(:is(.clq__nome,.clc__nome,.clq__eixo,.clc__eixo)) { color: var(--nu-white-75); }
.cfu--integrado :deep(.clq__rotulo) { transition-delay: .38s; }
.cfu--integrado :deep(.clq__traco) { transition-duration: .8s; }
.cfu--integrado .cfu__erro-frase { font: 300 clamp(27px,3.6cqi,40px)/1.1 var(--nu-hn-serifa); }
@container leque (max-width: 290px) {
  .cfu--integrado :deep(:is(.clq__valor,.clc__valor)) { font-size: 12px; }
  .cfu--integrado :deep(:is(.clq__eixo-fim,.clc__eixo-fim)) { left: auto !important; right: 0; transform: none; }
}
</style>
