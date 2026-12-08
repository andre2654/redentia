<script setup lang="ts">
// A /carteira de quem assina e ainda não conectou banco (31/10/2026; refeita
// no Q1QuizDepois, 07/12/2026). Uma coisa só: conectar o PRIMEIRO banco que
// a pessoa marcou no quiz (bancosDoQuiz, no localStorage, lido só no
// navegador), com os três passos, "Depois: …" com os outros bancos e a ajuda
// no WhatsApp. Sem quiz, o mesmo cartão fica genérico.
//
// Logo depois do cartão (AssinaturaBoasVindas na fase 'pronta'), o céu azul
// com "Seu teste começou… Agora, conecte a XP." fica no topo da página; aí
// esta tela esconde o próprio título e o cartão sobe por cima do céu
// (useState 'carteira:boas-vindas-no-topo').
//
// O widget abre genérico (não há mapa de IDs de conector por banco): o
// passo 1 diz para escolher o banco na tela do Open Finance.
//
// Conectado o banco, a Pluggy ainda leva de 1 a 3 minutos para ler as
// posições. Em vez de voltar ao convite, a tela fica lendo: esqueleto da
// carteira e o GET /pluggy/connections a cada 4 s, até a leitura terminar (aí
// o pai recarrega a carteira) ou dar erro. Desde 05/12/2026 a leitura também
// retoma ao abrir a tela (ver abaixo). Conexão que o banco recusou vira o
// estado "Conexão não concluída", com o WhatsApp e "Tentar de novo".
import { bancoComArtigo, bancosDoQuiz, nomeCurtoDoBanco } from '~/utils/quizAssinatura'
import { estadoDaLeitura, type EstadoDaLeitura } from '~/utils/leituraDaConexao'
import { dataPorExtenso } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'

const emit = defineEmits<{ (e: 'connected'): void }>()

const doQuiz = ref<string[]>([])
onMounted(() => { doQuiz.value = bancosDoQuiz() })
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
  openWidget({ onConnected: () => conectou() })
}
// o banco recusou (a falha recente que o backend guardou): o estado de erro
watch(falha, (f) => {
  if (!f) return
  if (f.instituicao) banco.value = f.instituicao
  lendo.value = true
  situacao.value = 'erro'
  medir('conexao_recusada')
})

const whatsapp = computed(() => linkDoWhatsapp(undefined, banco.value || primeiro.value
  ? `Oi! Não consegui conectar ${banco.value || nomeCurtoDoBanco(primeiro.value!)} na Aportou.`
  : 'Oi! Não consegui conectar o meu banco na Aportou.'))

/* ——— depois de conectar: lendo as posições ——— */
// A regra de "pronto" mora em utils/leituraDaConexao (05/12/2026): UPDATED só
// conta com o last_synced_at, que o backend grava depois das posições. Três
// cuidados:
//  - ao abrir a tela, a leitura em curso RETOMA (quem recarregou ou saiu, como
//    a própria tela sugere, não cai de volta no convite);
//  - leitura terminada sem nenhuma posição vira uma frase honesta com o
//    caminho (conectar outra instituição), em vez do esqueleto eterno;
//  - pronta com posições e a carteira não veio: depois de alguns segundos a
//    tela oferece "Ver de novo" em vez de ficar lendo sem conferir.
const { listConnections } = usePluggy()
const lendo = ref(false)
const banco = ref('')
const situacao = ref<'lendo' | 'demorando' | 'erro' | 'semInvestimentos'>('lendo')
let relogio: ReturnType<typeof setTimeout> | null = null
let tentativas = 0
const INTERVALO = 4000
const LIMITE = 45 // 3 minutos
const ESPERA_DA_CARTEIRA = 10000

function parar() {
  if (relogio) clearTimeout(relogio)
  relogio = null
}

function medir(evento: string) {
  ;(window as any).gtag?.('event', evento, { banco: banco.value || null })
}

async function conferir() {
  tentativas++
  try {
    const estado = estadoDaLeitura(await listConnections())
    if (estado.banco) banco.value = estado.banco
    if (estado.fase === 'pronta') {
      if (!estado.comInvestimentos) {
        situacao.value = 'semInvestimentos'
        medir('conexao_sem_investimentos')
        return
      }
      // o pai recarrega a carteira e, vindo o patrimônio, esta tela sai;
      // se seguir aqui depois da espera, a pessoa ganha o "Ver de novo"
      emit('connected')
      relogio = setTimeout(() => { situacao.value = 'demorando' }, ESPERA_DA_CARTEIRA)
      return
    }
    if (estado.fase === 'erro') {
      situacao.value = 'erro'
      return
    }
  }
  catch { /* rede piscou: tenta na próxima volta */ }
  if (tentativas >= LIMITE) {
    situacao.value = 'demorando'
    return
  }
  relogio = setTimeout(conferir, INTERVALO)
}

function conectou() {
  lendo.value = true
  situacao.value = 'lendo'
  tentativas = 0
  parar()
  relogio = setTimeout(conferir, 1500)
}

function verDeNovo() {
  parar()
  situacao.value = 'lendo'
  tentativas = 0
  void conferir()
}

/** "Tentar de novo" do erro: abre o widget outra vez. */
function tentarDeNovo() {
  medir('conexao_tentar_de_novo')
  conectar()
}

// Ao abrir: há leitura em curso, uma tentativa que falhou ou uma leitura que
// terminou sem investimento? Sem conexão (ou com a leitura pronta e cheia, que
// o pai já resolve), fica o convite.
async function retomar() {
  let estado: EstadoDaLeitura
  try { estado = estadoDaLeitura(await listConnections()) }
  catch { return }
  if (lendo.value) return // a pessoa já clicou em conectar enquanto isto voltava
  if (estado.banco) banco.value = estado.banco
  if (estado.fase === 'lendo') {
    lendo.value = true
    situacao.value = 'lendo'
    tentativas = 0
    relogio = setTimeout(conferir, INTERVALO)
    medir('conexao_leitura_retomada')
  }
  else if (estado.fase === 'erro') {
    lendo.value = true
    situacao.value = 'erro'
  }
  else if (estado.fase === 'pronta' && !estado.comInvestimentos) {
    lendo.value = true
    situacao.value = 'semInvestimentos'
    medir('conexao_sem_investimentos')
  }
}

onMounted(() => { void retomar() })
onBeforeUnmount(parar)

/** o banco do erro: o que o backend nomeou, senão o primeiro do quiz */
const quemRecusou = computed(() => banco.value || (primeiro.value ? nomeCurtoDoBanco(primeiro.value) : ''))
const tituloLendo = computed(() => {
  const nome = banco.value
  if (situacao.value === 'semInvestimentos') return 'Nenhum investimento chegou.'
  if (situacao.value === 'erro') return quemRecusou.value ? `${quemRecusou.value} não liberou a leitura.` : 'O banco não liberou a leitura.'
  return nome ? `Lendo o seu ${nome}.` : 'Lendo a sua carteira.'
})
const tituloConvite = computed(() => (primeiro.value ? `Agora, conecte ${bancoComArtigo(primeiro.value)}.` : 'Conecte o seu banco.'))
</script>

<template>
  <section class="cvz" :class="{ 'cvz--sob-o-ceu': ceuNoTopo && !lendo }" aria-labelledby="cvz-titulo">
    <div class="cvz__miolo">
      <!-- a conexão que o banco recusou -->
      <template v-if="lendo && situacao === 'erro'">
        <NuEyebrow como="p">Conexão não concluída</NuEyebrow>
        <h1 id="cvz-titulo" class="cvz__titulo cvz__titulo--lendo">{{ tituloLendo }}</h1>
        <p class="cvz__linha" aria-live="polite">
          O banco recusou a autorização ou pediu uma confirmação que não chegou.
          Nada foi conectado e nada mudou na sua conta.
        </p>
        <section class="cvz__socorro" aria-label="Ajuda para conectar">
          <div class="cvz__socorro-topo">
            <span class="cvz__socorro-icone" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z" /></svg>
            </span>
            <span class="cvz__socorro-txt">
              <strong>A gente conecta com você</strong>
              <span>Uma pessoa da Aportou, pelo WhatsApp.</span>
            </span>
          </div>
          <div class="cvz__socorro-acoes">
            <NuBotaoSeta v-if="whatsapp" :href="whatsapp" target="_blank" rel="noopener" tamanho="m">Falar no WhatsApp</NuBotaoSeta>
            <button type="button" class="cvz__de-novo" :disabled="opening || registering" @click="tentarDeNovo">{{ opening || registering ? 'Abrindo a conexão' : 'Tentar de novo' }}</button>
          </div>
        </section>
        <p v-if="fimDoTeste" class="cvz__nota">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          O seu teste continua até {{ fimDoTeste }}. Se não conectar, cancele em Conta e não paga nada.
        </p>
        <p v-if="falha?.frase" class="cvz__codigo">O que o banco respondeu: {{ falha.frase }}</p>
      </template>

      <!-- lendo, demorando ou sem investimentos -->
      <template v-else-if="lendo">
        <NuEyebrow como="p">Sua carteira</NuEyebrow>
        <h1 id="cvz-titulo" class="cvz__titulo cvz__titulo--lendo">{{ tituloLendo }}</h1>
        <p v-if="situacao === 'lendo'" class="cvz__linha" aria-live="polite">
          A conexão está feita. Os investimentos levam de 1 a 3 minutos para chegar,
          e aparecem aqui sozinhos.
        </p>
        <p v-else-if="situacao === 'demorando'" class="cvz__linha" aria-live="polite">
          Está levando mais que o normal. Pode sair desta tela: quando a leitura
          terminar, a carteira aparece aqui.
        </p>
        <p v-else class="cvz__linha" aria-live="polite">
          {{ banco ? `A conexão com ${banco} está feita` : 'A conexão está feita' }} e a leitura terminou, mas não veio nenhuma aplicação.
          Isso acontece quando os investimentos estão em outra instituição ou quando
          o banco ainda não compartilha esse tipo de aplicação pelo Open Finance.
          Conecte a corretora ou o banco onde eles estão.
        </p>

        <!-- a carteira chegando: o esqueleto com a forma dela -->
        <div v-if="situacao === 'lendo' || situacao === 'demorando'" class="cvz__esqueleto" aria-hidden="true">
          <span class="cvz__osso cvz__osso--eyebrow" />
          <span class="cvz__osso cvz__osso--total" />
          <span class="cvz__osso cvz__osso--barra" />
          <span v-for="n in 3" :key="n" class="cvz__osso cvz__osso--linha" />
        </div>

        <div class="cvz__acao">
          <NuBotaoSeta v-if="situacao === 'demorando'" tamanho="m" @click="verDeNovo">Ver de novo</NuBotaoSeta>
          <NuBotaoSeta v-else-if="situacao === 'semInvestimentos'" :loading="opening || registering" @click="conectar">Conectar outra instituição</NuBotaoSeta>
        </div>
      </template>

      <!-- o convite: o primeiro banco do quiz em destaque -->
      <template v-else>
        <template v-if="!ceuNoTopo">
          <NuEyebrow como="p">Sua carteira</NuEyebrow>
          <h1 id="cvz-titulo" class="cvz__titulo">{{ tituloConvite }}</h1>
          <p class="cvz__linha">É o que faz a sua carteira aparecer. Só leitura, pelo Open Finance.</p>
        </template>
        <h2 v-else id="cvz-titulo" class="cvz__so-leitor">{{ tituloConvite }}</h2>

        <CarteiraPrimeiroBanco
          class="cvz__cartao" :banco="primeiro" :depois="depois" :ocupado="opening || registering" :teste="linhaDoTeste"
          @conectar="conectar"
        />
        <p v-if="erroDoWidget && !falha" class="cvz__erro" role="alert">{{ erroDoWidget }}</p>

        <div class="cvz__fila">
          <section class="cvz__previa" aria-label="A sua carteira aparece aqui">
            <div class="cvz__previa-topo">
              <span class="cvz__previa-t">A sua carteira aparece aqui</span>
              <span class="cvz__previa-d">{{ primeiro ? `em seguida, depois ${bancoComArtigo(primeiro).startsWith('a ') ? 'da' : 'do'} ${nomeCurtoDoBanco(primeiro)}` : 'em seguida, depois do banco' }}</span>
            </div>
            <div class="cvz__previa-ossos" aria-hidden="true">
              <span class="cvz__previa-total" />
              <span class="cvz__previa-barra"><span /><span /><span /><span /></span>
              <span v-for="n in 3" :key="n" class="cvz__previa-linha"><span class="cvz__previa-logo" /><span class="cvz__previa-txt"><span /><span /></span><span class="cvz__previa-v" /></span>
            </div>
          </section>
          <component :is="whatsapp ? 'a' : 'div'" :href="whatsapp || undefined" :target="whatsapp ? '_blank' : undefined" :rel="whatsapp ? 'noopener' : undefined" class="cvz__ajuda">
            <span class="cvz__socorro-icone" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z" /></svg>
            </span>
            <span class="cvz__ajuda-t">Travou na conexão?</span>
            <span class="cvz__ajuda-d">Uma pessoa da Aportou conecta com você pelo WhatsApp.{{ fimDoTeste ? ' Se não der certo, você cancela e não paga nada.' : '' }}</span>
            <span v-if="whatsapp" class="cvz__ajuda-link">
              Falar no WhatsApp
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5" /></svg>
            </span>
          </component>
        </div>
        <p class="cvz__legal">A Aportou não é corretora e não recomenda compra ou venda.</p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.cvz {
  background: var(--nu-page);
  padding: var(--nu-respiro-topo) var(--nu-coluna) var(--nu-respiro-pe);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards;
}
/* debaixo do céu das boas-vindas: o cartão sobe 110px por cima do azul */
.cvz--sob-o-ceu { padding-top: 0; background: transparent; }
.cvz--sob-o-ceu .cvz__cartao { margin-top: -110px; position: relative; }
.cvz__titulo { margin: 18px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-hero); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.02; text-wrap: balance; }
.cvz__linha { margin: clamp(16px, 2vw, 22px) 0 0; max-width: 640px; color: var(--nu-gray-3); font-size: clamp(17px, 1.5vw, 20px); font-weight: var(--nu-w-texto); line-height: 1.45; }
.cvz__so-leitor { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.cvz__cartao { margin-top: clamp(28px, 4vw, 40px); }
.cvz__erro { margin: 14px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45; }

/* a prévia da carteira e a ajuda, lado a lado */
.cvz__fila { display: flex; gap: 20px; align-items: stretch; margin-top: 20px; }
.cvz__previa { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 22px 28px 10px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.cvz__previa-topo { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.cvz__previa-t { font-size: 17px; font-weight: var(--nu-w-medio); }
.cvz__previa-d { color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }
.cvz__previa-ossos { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
.cvz__previa-total { display: block; width: 38%; height: 40px; border-radius: var(--nu-r-tag); background: var(--nu-line-2); }
.cvz__previa-barra { display: flex; gap: 3px; height: 6px; }
.cvz__previa-barra > span { display: block; height: 6px; border-radius: var(--nu-r-pill); background: var(--nu-line-2); }
.cvz__previa-barra > span:nth-child(1) { width: 62%; background: var(--nu-blue-bg); }
.cvz__previa-barra > span:nth-child(2) { width: 19%; background: var(--nu-blue-bg); opacity: .6; }
.cvz__previa-barra > span:nth-child(3) { width: 10%; }
.cvz__previa-barra > span:nth-child(4) { width: 9%; }
.cvz__previa-linha { display: flex; align-items: center; gap: 12px; padding: 12px 0; }
.cvz__previa-linha + .cvz__previa-linha { border-top: 1px solid var(--nu-cartao-fio); }
.cvz__previa-logo { width: 34px; height: 34px; flex: none; border-radius: var(--nu-r-tag); background: var(--nu-line-2); }
.cvz__previa-txt { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.cvz__previa-txt > span { display: block; height: 11px; width: 46%; border-radius: var(--nu-r-pill); background: var(--nu-line-2); }
.cvz__previa-txt > span + span { width: 24%; height: 9px; }
.cvz__previa-v { display: block; width: 72px; height: 11px; border-radius: var(--nu-r-pill); background: var(--nu-line-2); }

.cvz__ajuda {
  width: 340px; flex: none; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; padding: 24px;
  border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink); text-decoration: none;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
a.cvz__ajuda:hover { transform: translateY(-2px); box-shadow: var(--nu-cartao-sombra-hover); }
a.cvz__ajuda:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.cvz__ajuda-t { font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); line-height: 1.25; }
.cvz__ajuda-d { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cvz__ajuda-link { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; color: var(--nu-blue-text); font-size: 15px; font-weight: var(--nu-w-medio); }
.cvz__socorro-icone { display: grid; place-items: center; width: 33px; height: 33px; flex: none; border-radius: 50%; background: var(--nu-green-bg); color: var(--nu-green-text); }
.cvz__legal { margin: 20px 0 0; color: var(--nu-placeholder); font-size: 13px; font-weight: var(--nu-w-texto); }

/* o erro: o socorro em cartão branco, o WhatsApp e "Tentar de novo" */
.cvz__socorro { display: flex; flex-direction: column; gap: 18px; max-width: 560px; margin-top: clamp(24px, 3vw, 32px); padding: 24px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra-azul); }
.cvz__socorro-topo { display: flex; align-items: center; gap: 14px; }
.cvz__socorro-txt { display: flex; flex-direction: column; gap: 2px; }
.cvz__socorro-txt strong { font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); }
.cvz__socorro-txt span { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }
.cvz__socorro-acoes { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.cvz__de-novo {
  border: 0; padding: 0; min-height: 44px; background: none; font-family: inherit; cursor: pointer;
  color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px;
}
.cvz__de-novo:hover { color: var(--nu-ink); }
.cvz__de-novo:disabled { cursor: default; opacity: .6; }
.cvz__de-novo:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag); }
.cvz__nota { display: flex; align-items: flex-start; gap: 8px; max-width: 560px; margin: 18px 0 0; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cvz__nota svg { flex: none; margin-top: 2px; color: var(--nu-gray); }
.cvz__codigo { margin: 14px 0 0; max-width: 560px; color: var(--nu-placeholder); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }

.cvz__acao { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; margin-top: clamp(28px, 4vw, 40px); }
.cvz__titulo--lendo { font-size: var(--nu-fs-hero); letter-spacing: var(--nu-ls-display); line-height: 0.98; }
.cvz__esqueleto {
  display: flex; flex-direction: column; gap: 14px; max-width: 560px; margin-top: clamp(28px, 4vw, 44px);
  padding: 26px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
}
/* os ossos no creme do painel, sobre o cartão branco (a identidade de 07/12/2026) */
.cvz__osso {
  --osso: var(--nu-painel-fio);
  display: block; height: 16px; border-radius: var(--nu-r-tag);
  background: linear-gradient(100deg, var(--osso) 25%, var(--nu-white) 50%, var(--osso) 75%);
  background-size: 200% 100%; animation: nu-shimmer 1.5s ease-in-out infinite;
}
.cvz__osso--eyebrow { width: 28%; height: 12px; }
.cvz__osso--total { width: 56%; height: 40px; border-radius: var(--nu-r-cartao-p); }
.cvz__osso--barra { width: 100%; height: 12px; margin: 6px 0 4px; }
.cvz__osso--linha { width: 100%; height: 44px; border-radius: var(--nu-r-cartao-p); }

@media (max-width: 900px) {
  .cvz__fila { flex-direction: column; }
  .cvz__ajuda { width: auto; }
}
/* celular (Q1QuizDepois_cel): a ajuda vira uma linha curta; a prévia fica */
@media (max-width: 640px) {
  .cvz--sob-o-ceu .cvz__cartao { margin-top: -64px; }
  .cvz__titulo { font-size: clamp(34px, 9vw, 44px); }
  .cvz__ajuda { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 16px 20px; }
  .cvz__ajuda .cvz__socorro-icone { order: 0; }
  .cvz__ajuda-t { font-size: var(--nu-fs-md); }
  .cvz__ajuda-d { display: none; }
  .cvz__ajuda-link { flex-basis: 100%; margin: 0 0 0 45px; font-size: var(--nu-fs-sm); }
  .cvz__previa { padding: 18px 20px 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .cvz__osso { animation: none; }
  a.cvz__ajuda:hover { transform: none; }
}
</style>
