<script setup lang="ts">
// A /carteira de quem assina e ainda não conectou banco (31/10/2026). Mesmo
// topo calmo do Agora: uma frase, um gesto. O gesto é o Pluggy Connect de
// sempre (CarteiraConnect → usePluggyConnect), com os bancos que a pessoa
// reconhece logo abaixo (os SVGs oficiais de public/instituicoes).
//
// Dois cuidados do caminho até a carteira (01/11/2026):
//  - quem respondeu o quiz da assinatura vê primeiro os bancos que contou lá
//    (bancosDoQuiz, no localStorage), lidos só no navegador;
//  - conectado o banco, a Pluggy ainda leva de 1 a 3 minutos para ler as
//    posições. Em vez de voltar ao "Conecte seu banco", a tela fica lendo:
//    esqueleto da carteira e o GET /pluggy/connections a cada 4 s, até a
//    leitura terminar (aí o pai recarrega a carteira) ou dar erro. Desde
//    05/12/2026 a leitura também retoma ao abrir a tela (ver abaixo).
import { INSTITUICOES } from '~/content/instituicoes'
import { bancosDoQuiz } from '~/utils/quizAssinatura'
import { estadoDaLeitura, type EstadoDaLeitura } from '~/utils/leituraDaConexao'

const emit = defineEmits<{ (e: 'connected'): void }>()

const VITRINE = ['nubank', 'itau', 'bradesco', 'bb', 'santander', 'inter', 'xp', 'btg', 'c6', 'rico']
const instituicao = (s: string) => INSTITUICOES.find((i) => i.slug === s)
const doQuiz = ref<string[]>([])
onMounted(() => { doQuiz.value = bancosDoQuiz() })

const bancos = computed(() => {
  const ordem = [...doQuiz.value, ...VITRINE.filter((s) => !doQuiz.value.includes(s))]
  return ordem.map(instituicao).filter((i): i is (typeof INSTITUICOES)[number] => !!i && i.logo)
})

const nomesEmPalavras = (nomes: string[]) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0] ?? '')

// a frase dos logos: os do quiz ("você contou"), ou os três que todo mundo reconhece e quantos mais
const quemConecta = computed(() => {
  const contados = doQuiz.value.map((s) => instituicao(s)?.name).filter((n): n is string => !!n)
  if (contados.length) {
    return contados.length > 1
      ? `Você contou que investe em ${nomesEmPalavras(contados.slice(0, 3))}. Comece por um deles; os outros entram depois.`
      : `Você contou que investe em ${contados[0]}. Comece por ele.`
  }
  const nomes = bancos.value.slice(0, 3).map((b) => b.name)
  const resto = bancos.value.length - nomes.length
  return resto > 0 ? `${nomes.join(', ')} e mais ${resto} bancos e corretoras.` : `${nomes.join(', ')}.`
})

const passos = [
  { t: 'Escolha o banco', d: 'Banco ou corretora onde estão os seus investimentos.' },
  { t: 'Autorize no app dele', d: 'A autorização é sua e vale só para leitura.' },
  { t: 'A carteira aparece aqui', d: 'Com os 2.000 cenários, os proventos e a IA.' },
]

/* ——— depois de conectar: lendo as posições ——— */
// A regra de "pronto" mora em utils/leituraDaConexao (05/12/2026): UPDATED só
// conta com o last_synced_at, que o backend grava depois das posições. Três
// cuidados novos:
//  - ao abrir a tela, a leitura em curso RETOMA (quem recarregou ou saiu, como
//    a própria tela sugere, não cai de volta no "Conecte seu banco");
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

// Ao abrir: há leitura em curso, uma tentativa que falhou ou uma leitura que
// terminou sem investimento? Sem conexão (ou com a leitura pronta e cheia, que
// o pai já resolve), fica o convite de sempre.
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

const tituloLendo = computed(() => {
  const nome = banco.value
  if (situacao.value === 'semInvestimentos') return 'Nenhum investimento chegou.'
  if (situacao.value === 'erro') return nome ? `A conexão com ${nome} não terminou.` : 'A conexão não terminou.'
  return nome ? `Lendo o seu ${nome}.` : 'Lendo a sua carteira.'
})
</script>

<template>
  <section class="cvz" aria-labelledby="cvz-titulo">
    <div class="cvz__miolo">
      <template v-if="lendo">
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
        <p v-else-if="situacao === 'semInvestimentos'" class="cvz__linha" aria-live="polite">
          {{ banco ? `A conexão com ${banco} está feita` : 'A conexão está feita' }} e a leitura terminou, mas não veio nenhuma aplicação.
          Isso acontece quando os investimentos estão em outra instituição ou quando
          o banco ainda não compartilha esse tipo de aplicação pelo Open Finance.
          Conecte a corretora ou o banco onde eles estão.
        </p>
        <p v-else class="cvz__linha" aria-live="polite">
          O banco pediu uma confirmação ou recusou a leitura. Conecte de novo e
          autorize no app dele.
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
          <CarteiraConnect v-else-if="situacao === 'erro' || situacao === 'semInvestimentos'" @connected="conectou" />
        </div>
      </template>

      <template v-else>
      <NuEyebrow como="p">Sua carteira</NuEyebrow>
      <h1 id="cvz-titulo" class="cvz__titulo">Conecte <br>seu banco.</h1>
      <p class="cvz__linha">
        A Aportou lê os seus investimentos automaticamente, testa a carteira em
        2.000 cenários e alerta quando algo acontece.
      </p>

      <!-- os bancos numa fila só: os logos encostados e, ao lado, quem são -->
      <div class="cvz__bancos">
        <ul class="cvz__logos" aria-hidden="true">
          <li v-for="b in bancos" :key="b.slug" class="cvz__logo" :title="b.name">
            <ClienteInstLogo :inst="b" :size="28" />
          </li>
        </ul>
        <p class="cvz__bancos-txt">{{ quemConecta }}</p>
      </div>

      <div class="cvz__acao">
        <CarteiraConnect @connected="conectou" />
        <p class="cvz__seguro">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3Z" /><path d="m9 12 2 2 4-4" /></svg>
          Regulado pelo Banco Central.
        </p>
      </div>
      </template>
    </div>

    <ol v-if="!lendo" class="cvz__passos">
      <li v-for="(p, i) in passos" :key="p.t" class="cvz__passo">
        <span class="cvz__num" aria-hidden="true">{{ i + 1 }}</span>
        <span class="cvz__passo-t">{{ p.t }}</span>
        <span class="cvz__passo-d">{{ p.d }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.cvz {
  background: var(--nu-page);
  padding: clamp(56px, 8vw, 112px) max(clamp(22px, 5.5vw, 80px), calc((100% - 1240px) / 2)) clamp(44px, 6vw, 80px);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards;
}
.cvz__titulo { margin: 18px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-hero-xl); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 0.96; }
.cvz__linha { margin: clamp(18px, 2vw, 26px) 0 0; max-width: 640px; color: var(--nu-gray-3); font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-texto); line-height: 1.45; }

.cvz__bancos { display: flex; align-items: center; gap: 12px 18px; flex-wrap: wrap; margin-top: clamp(28px, 4vw, 44px); }
/* os círculos se encostam sem que o anel de um cubra o logo do vizinho: o logo de fundo cheio (Inter, XP) saía cortado */
.cvz__logos { list-style: none; margin: 0; padding: 0 0 0 5px; display: flex; flex-wrap: wrap; row-gap: 6px; }
.cvz__logo {
  display: grid; place-items: center; width: 44px; height: 44px; margin-left: -5px;
  border-radius: 50%; overflow: hidden; background: var(--nu-white); box-shadow: 0 0 0 3px var(--nu-page), var(--nu-shadow-pos-nav);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.cvz__logo :deep(.cil) { border: 0; border-radius: 7px; }
@media (max-width: 420px) {
  .cvz__logos { padding-left: 3px; }
  .cvz__logo { width: 34px; height: 34px; margin-left: -3px; }
  .cvz__logo :deep(.cil) { width: 22px !important; height: 22px !important; border-radius: 6px; }
}
.cvz__logo:hover { transform: translateY(-3px); }
.cvz__bancos-txt { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.45; }
@media (prefers-reduced-motion: reduce) { .cvz__logo { transition: none; } }

.cvz__acao { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; margin-top: clamp(28px, 4vw, 40px); }
.cvz__seguro { display: inline-flex; align-items: center; gap: 8px; margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }
.cvz__seguro svg { color: var(--nu-green); flex-shrink: 0; }

.cvz__titulo--lendo { font-size: var(--nu-fs-hero); letter-spacing: var(--nu-ls-display); line-height: 0.98; }
.cvz__esqueleto {
  display: flex; flex-direction: column; gap: 14px; max-width: 560px; margin-top: clamp(28px, 4vw, 44px);
  padding: 26px; border-radius: var(--nu-r-card); background: var(--nu-band); box-shadow: var(--nu-shadow-quente);
}
.cvz__osso {
  --osso: color-mix(in srgb, var(--nu-ink) 9%, var(--nu-band));
  display: block; height: 16px; border-radius: 10px;
  background: linear-gradient(100deg, var(--osso) 25%, var(--nu-white) 50%, var(--osso) 75%);
  background-size: 200% 100%; animation: nu-shimmer 1.5s ease-in-out infinite;
}
.cvz__osso--eyebrow { width: 28%; height: 12px; }
.cvz__osso--total { width: 56%; height: 40px; border-radius: 14px; }
.cvz__osso--barra { width: 100%; height: 12px; margin: 6px 0 4px; }
.cvz__osso--linha { width: 100%; height: 44px; border-radius: 14px; }
@media (prefers-reduced-motion: reduce) { .cvz__osso { animation: none; } }

/* os passos numerados da marca: o número gigante em cobalto sobre um fio carvão de 3px */
.cvz__passos {
  list-style: none; margin: clamp(48px, 6vw, 80px) 0 0; padding: 0;
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: clamp(24px, 3vw, 40px);
}
.cvz__passo { display: flex; flex-direction: column; gap: 6px; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards; }
.cvz__passo:nth-child(2) { animation-delay: 60ms; }
.cvz__passo:nth-child(3) { animation-delay: 120ms; }
.cvz__num {
  padding-bottom: 10px; margin-bottom: 10px; border-bottom: 3px solid var(--nu-ink);
  color: var(--nu-blue); font-size: clamp(64px, 7vw, 88px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: .9; font-variant-numeric: tabular-nums;
}
.cvz__passo-t { color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); }
.cvz__passo-d { color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }
@media (prefers-reduced-motion: reduce) { .cvz__passo { animation: none; } }
</style>
