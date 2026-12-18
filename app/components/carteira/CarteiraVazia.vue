<script setup lang="ts">
import { assuntoDaVisita, PERGUNTAS_DA_CARTEIRA } from '~/utils/jornadaAportou'
import { bancosDoQuiz, nomeCurtoDoBanco } from '~/utils/quizAssinatura'
import { estadoDaLeitura, ultimaConexao } from '~/utils/leituraDaConexao'
import { dataPorExtenso } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'

const emit = defineEmits<{ (e: 'connected'): void }>()

// O formulário de conexão e a ajuda ocupam a tela inteira no celular.
useHead({ htmlAttrs: { 'data-chat-barra': 'fora' } })
const doQuiz = ref<string[]>([])
const primeiraPergunta = ref('')
onMounted(() => {
  doQuiz.value = bancosDoQuiz()
  const assunto = assuntoDaVisita()
  if (assunto) primeiraPergunta.value = PERGUNTAS_DA_CARTEIRA[assunto]
})
const primeiro = computed(() => doQuiz.value[0] ?? null)
const depois = computed(() => doQuiz.value.slice(1))

// o céu de boas-vindas está em cima: esta tela não repete o título
const ceuNoTopo = useState('carteira:boas-vindas-no-topo', () => false)

// a linha do teste: só para quem está no teste
const { ent } = useAssinatura()
const fimDoTeste = computed(() => (ent.value?.subscription?.status === 'trialing' ? dataPorExtenso(ent.value.subscription.trial_ends_at) : null))
const linhaDoTeste = computed(() => (fimDoTeste.value ? `Teste até ${fimDoTeste.value}. Avisamos por e-mail na véspera. Cancele em Conta.` : null))

/* ——— o widget ——— */
const { openWidget, opening, registering, error: erroDoWidget, falha } = usePluggyConnect()
function conectar() {
  if (opening.value || registering.value) return
  medir('conexao_aberta')
  openWidget({ onConnected: item => conectou(item.conexaoId) })
}
// o banco recusou (a falha recente que o backend guardou): o estado de erro
watch(falha, (f) => {
  if (!f) return
  if (f.instituicao) banco.value = f.instituicao
  parar()
  situacao.value = 'erro'
  medir('conexao_recusada')
})

const whatsapp = computed(() => linkDoWhatsapp(undefined, banco.value || primeiro.value
  ? `Oi! Não consegui conectar ${banco.value || nomeCurtoDoBanco(primeiro.value!)} na Aportou.`
  : 'Oi! Não consegui conectar o meu banco na Aportou.'))

// A consulta inicial distingue uma conta nova de uma leitura já em curso.
const { listConnections } = usePluggy()
const { authFetch } = useApi()
let conexaoId: number | undefined
let suspensa = false

async function lerTentativa() {
  if (!conexaoId) return listConnections()
  try {
    const r = await authFetch<{ data: import('~/utils/leituraDaConexao').ConexaoLida }>(
      `/pluggy/connections/${conexaoId}/estado`, { timeout: 12000, retry: 0 },
    )
    if (r.data?.id !== conexaoId) throw new Error('Tentativa inválida')
    return [r.data]
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode !== 404) throw e
    // A API anterior só lista. Não promover outra conexão à tentativa atual.
    return (await listConnections()).filter(c => c.id === conexaoId)
  }
}
const banco = ref('')
type Fase = 'verificando' | 'convite' | 'lendo' | 'demorando' | 'erro' | 'semInvestimentos' | 'indisponivel' | 'incompleta'
const situacao = ref<Fase>('verificando')
const lendo = computed(() => situacao.value !== 'convite')
const lendoBanco = useState('carteira:lendo-banco', () => false)
watch(situacao, fase => {
  if (fase !== 'verificando') lendoBanco.value = fase !== 'convite'
})
onBeforeUnmount(() => { lendoBanco.value = false })
const ultimaLeitura = ref('')
const ocupado = computed(() => opening.value || registering.value)
let relogio: ReturnType<typeof setTimeout> | undefined
let versao = 0
let tentativas = 0
let aguardandoRegistro = false

function parar() {
  versao++
  suspensa = false
  clearTimeout(relogio)
}

function medir(evento: string) {
  ;(window as any).gtag?.('event', evento, { banco: banco.value || null })
}

async function conferir() {
  if (document.hidden) { suspensa = true; return }
  const atual = versao
  try {
    const lista = await lerTentativa()
    if (atual !== versao) return
    conexaoId ??= ultimaConexao(lista)?.id
    const estado = estadoDaLeitura(lista)
    const data = ultimaConexao(lista)?.last_synced_at
    ultimaLeitura.value = data && Number.isFinite(Date.parse(data))
      ? new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }) : ''
    banco.value = estado.banco || ''
    if (estado.fase === 'nenhuma' && !aguardandoRegistro) {
      situacao.value = 'convite'
      return
    }
    if (estado.fase === 'erro' || estado.fase === 'incompleta') {
      situacao.value = estado.fase
      return
    }
    if (estado.fase === 'pronta') {
      if (!estado.comInvestimentos) {
        situacao.value = 'semInvestimentos'
        medir('conexao_sem_investimentos')
        return
      }
      // Há posições no banco, mas o resumo ainda pode estar indisponível.
      situacao.value = 'lendo'
      emit('connected')
      relogio = setTimeout(() => { situacao.value = 'incompleta' }, 10000)
      return
    }
    if (situacao.value === 'verificando') medir('conexao_leitura_retomada')
    situacao.value = 'lendo'
    if (++tentativas >= 45) {
      situacao.value = 'demorando'
      return
    }
  }
  catch {
    if (atual !== versao) return
    if (situacao.value !== 'lendo' || ++tentativas >= 45) {
      situacao.value = 'indisponivel'
      return
    }
  }
  relogio = setTimeout(conferir, 4000)
}

function conectou(id?: number) {
  parar()
  conexaoId = id
  banco.value = ''
  ultimaLeitura.value = ''
  aguardandoRegistro = true
  situacao.value = 'lendo'
  tentativas = 0
  relogio = setTimeout(conferir, 1500)
}

function verDeNovo() {
  parar()
  conexaoId = undefined
  situacao.value = 'verificando'
  tentativas = 0
  void conferir()
}

function retomar() {
  if (document.hidden || !suspensa) return
  suspensa = false
  void conferir()
}
onMounted(() => {
  document.addEventListener('visibilitychange', retomar)
  verDeNovo()
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', retomar)
  parar()
})

const titulo = computed(() => {
  switch (situacao.value) {
    case 'verificando': return 'Conferindo suas conexões…'
    case 'indisponivel': return 'Não conseguimos conferir a conexão.'
    case 'incompleta': return 'Faltam dados da carteira.'
    case 'erro': return 'Conexão não concluída.'
    case 'lendo': return 'Reunindo seus investimentos…'
    case 'demorando': return 'A leitura está demorando.'
    case 'semInvestimentos': return 'Nenhum investimento nesta leitura.'
    default: return ''
  }
})
</script>

<template>
  <section class="cvz" :class="{ 'cvz--sob-o-ceu': ceuNoTopo && !lendo }" aria-labelledby="cvz-titulo">
    <CarteiraPrimeiroBanco
      v-if="!lendo" :banco="primeiro" :depois="depois" :ocupado="ocupado" :teste="linhaDoTeste"
      :com-ceu="ceuNoTopo" :erro="erroDoWidget" @conectar="conectar"
    />
    <p v-else-if="ceuNoTopo && situacao === 'verificando'" role="status">{{ titulo }}</p>
    <CarteiraConvite v-else>
      <div role="status">
        <span v-if="banco" class="cvz__banco">{{ banco }}</span>
        <h1 id="cvz-titulo">{{ titulo }}</h1>
        <p v-if="situacao === 'lendo'">A leitura costuma levar de 1 a 3 minutos. Sua carteira aparece aqui assim que os dados chegarem.</p>
        <p v-else-if="situacao === 'demorando'">Ainda não recebemos todas as informações. Você pode voltar mais tarde ou conferir agora.</p>
        <p v-else-if="situacao === 'semInvestimentos'">A instituição não enviou aplicações. Se você investe em outro banco ou corretora, conecte essa conta.</p>
        <p v-else-if="situacao === 'erro'">{{ falha?.frase || 'Confira se a autorização foi concluída no app do banco e tente novamente.' }}</p>
        <p v-else-if="situacao === 'indisponivel'">Verifique sua internet e tente novamente. Não precisa autorizar o banco outra vez agora.</p>
        <p v-else-if="situacao === 'incompleta'">A conexão existe, mas ainda não conseguimos confirmar o saldo. Confira de novo em instantes.</p>
        <small v-if="ultimaLeitura && ['semInvestimentos', 'incompleta'].includes(situacao)">Última leitura em {{ ultimaLeitura }} (Brasília)</small>
      </div>
      <NuBotaoSeta v-if="situacao === 'erro' || situacao === 'semInvestimentos'" variante="creme" :loading="ocupado" @click="situacao === 'erro' && medir('conexao_tentar_de_novo'); conectar()">
        {{ situacao === 'erro' ? 'Tentar de novo' : 'Conectar outra conta' }}
      </NuBotaoSeta>
      <NuBotaoSeta v-else-if="!['verificando','lendo'].includes(situacao)" variante="creme" @click="verDeNovo">Ver de novo</NuBotaoSeta>
      <p v-if="erroDoWidget && !falha" role="alert">{{ erroDoWidget }}</p>
    </CarteiraConvite>
    <p v-if="lendo && linhaDoTeste" class="cvz__pergunta">{{ linhaDoTeste }}</p>
    <p v-if="primeiraPergunta && (!lendo || situacao === 'lendo')" class="cvz__pergunta">Depois, pergunte “{{ primeiraPergunta }}”</p>
    <div v-if="whatsapp && !['verificando', 'lendo'].includes(situacao)" class="cvz__fila">
      <a :href="whatsapp" target="_blank" rel="noopener" class="cvz__ajuda">
        <span>Precisa de ajuda?</span>
        <span class="cvz__ajuda-link">Falar no WhatsApp <HomeNovaSeta /></span>
      </a>
    </div>
    <p class="cvz__legal">A Aportou não é corretora e não recomenda compra ou venda.</p>
  </section>
</template>

<style scoped>
.cvz {
  padding: clamp(16px, 3vw, 36px) max(clamp(18px, 5.5vw, 80px), calc((100% - 1240px) / 2)) clamp(36px, 5vw, 64px);
  color: var(--nu-hn-tinta);
}
.cvz--sob-o-ceu { padding-top: 0; }
.cvz--sob-o-ceu .cpb { margin-top: -110px; position: relative; }
.cvz__banco, .cvz small { display: block; margin-block: 12px; font-size: 15px; }
.cvz :deep(.convite__texto > .nbs) { margin-top: 24px; max-width: 100%; }
.cvz__pergunta { margin: 20px 0 0; font-size: 16px; line-height: 1.45; text-wrap: balance; }
.cvz__fila { margin-top: 22px; }
.cvz__ajuda, .cvz__ajuda-link { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0 8px; color: inherit; text-decoration: none; font-size: 16px; min-height: 44px; }
.cvz__ajuda-link { color: var(--nu-blue-text); font-weight: 500; }
.cvz__ajuda:hover .cvz__ajuda-link { text-decoration: underline; }
.cvz__legal { margin: 12px 0 0; color: var(--nu-hn-cinza); font: 400 14px/1.45 var(--nu-font); }
@media(max-width:640px) {
  .cvz--sob-o-ceu .cpb { margin-top: -64px; }
  .cvz__fila { margin-top: 16px; }
  .cvz__ajuda { font-size: 15px; }
  .cvz__ajuda-link { font-size: inherit; }
}
</style>
