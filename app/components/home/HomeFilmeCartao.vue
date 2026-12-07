<script setup lang="ts">
// O filme de lançamento como cartão da faixa (n_P1, n_num_home item 6,
// 07/12/2026): saiu do herói em tela cheia (HomeHeroVisitante/HomeFilme) e
// virou o cartão ao lado dos Rankings, tocando sem som. Os mesmos arquivos do
// herói (public/video/aportou-lancamento-16x9.*, docs/aportou/decisoes.md, "O
// filme no herói do visitante") e as mesmas regras de lá:
//  - toca sozinho, sem som, e repete; só no cliente, depois de montar, e só
//    quando o cartão está na tela (para fora dela, pausa);
//  - com "movimento reduzido" ou economia de dados, não toca sozinho e nenhum
//    vídeo é baixado: fica a capa, e tocar nela abre o filme com som;
//  - o som é escolha de quem vê: o cartão abre o filme grande (P1Max), do
//    começo, com som, pausa, barra de tempo, som e "voltar para o cartão";
//  - no fim (P1Fim): "Criar conta grátis" (o visitante vai ao quiz pelo
//    /assinar, a conta sem assinatura abre o quiz ali), "Abrir o WhatsApp" e
//    "Ver de novo".
// No cartão o filme é cortado para encher (object-fit: cover, como no quadro);
// grande, aparece inteiro (contain): as letras miúdas dele ficam à vista.
import { linkDoWhatsapp } from '~/utils/converse'

const BASE = '/video/aportou-lancamento-16x9'
const zap = linkDoWhatsapp() ?? 'https://wa.me/5511940804337'

const { perfil } = useMoldura()
const { origem } = useConvites()
const quiz = useQuizAssinatura()

const cartao = ref<HTMLElement | null>(null)
const miniatura = ref<HTMLVideoElement | null>(null)
const grande = ref<HTMLVideoElement | null>(null)
const janela = ref<HTMLElement | null>(null)
/** o cartão pode tocar sozinho (sem movimento reduzido nem economia de dados) */
const tocaSozinho = ref(false)
const aberto = ref(false)
const fim = ref(false)
const tocando = ref(false)
const comSom = ref(true)
const tempo = ref(0)
const duracao = ref(0)

useModalA11y(janela, aberto)

function podeTocarSozinho(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !rede?.saveData
}

let olho: IntersectionObserver | null = null
onMounted(() => {
  tocaSozinho.value = podeTocarSozinho()
  if (!tocaSozinho.value || !cartao.value) return
  // o filme do cartão só anda quando o cartão está à vista (a capa já está no HTML do servidor)
  olho = new IntersectionObserver(([e]) => {
    const v = miniatura.value
    if (!v || aberto.value) return
    if (e?.isIntersecting) void v.play().catch(() => { tocaSozinho.value = false })
    else v.pause()
  }, { threshold: 0.25 })
  olho.observe(cartao.value)
})
onBeforeUnmount(() => {
  olho?.disconnect()
  document.documentElement.style.removeProperty('overflow')
  window.removeEventListener('keydown', aoTeclar)
})

function aoTeclar(e: KeyboardEvent) {
  if (e.key === 'Escape') fechar()
}

async function abrir() {
  miniatura.value?.pause()
  fim.value = false
  comSom.value = true
  aberto.value = true
  document.documentElement.style.overflow = 'hidden'
  window.addEventListener('keydown', aoTeclar)
  await nextTick()
  const v = grande.value
  if (!v) return
  v.currentTime = 0
  v.muted = false
  void v.play().catch(() => { tocando.value = false })
}

function fechar() {
  grande.value?.pause()
  aberto.value = false
  document.documentElement.style.removeProperty('overflow')
  window.removeEventListener('keydown', aoTeclar)
  if (tocaSozinho.value) void miniatura.value?.play().catch(() => {})
}

function alternarPausa() {
  const v = grande.value
  if (!v) return
  if (v.paused) void v.play()
  else v.pause()
}
function alternarSom() {
  comSom.value = !comSom.value
  if (grande.value) grande.value.muted = !comSom.value
}
function verDeNovo() {
  fim.value = false
  const v = grande.value
  if (!v) return
  v.currentTime = 0
  void v.play()
}
function irPara(e: MouseEvent) {
  const v = grande.value
  const alvo = e.currentTarget as HTMLElement
  if (!v || !duracao.value) return
  const r = alvo.getBoundingClientRect()
  v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * duracao.value
}
function abrirOTeste() {
  fechar()
  quiz.abrir(origem('filme'))
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const progresso = computed(() => (duracao.value ? Math.min(100, (tempo.value / duracao.value) * 100) : 0))
</script>

<template>
  <div ref="cartao" class="hfc">
    <button type="button" class="hfc__cartao" aria-label="O filme da Aportou, tocando sem som. Abrir grande, com som" aria-haspopup="dialog" @click="abrir">
      <img :src="`${BASE}.webp`" alt="" class="hfc__capa" width="1920" height="1080" loading="lazy" decoding="async">
      <video
        v-if="tocaSozinho" ref="miniatura" class="hfc__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"
        :poster="`${BASE}.webp`"
      >
        <source :src="`${BASE}.hevc.mp4`" type="video/mp4; codecs=hvc1">
        <source :src="`${BASE}.mp4`" type="video/mp4">
      </video>
      <span class="hfc__veu" aria-hidden="true" />
      <span class="hfc__canto hfc__canto--max" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
      </span>
      <span class="hfc__canto hfc__canto--som" aria-hidden="true">
        <svg v-if="tocaSozinho" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></svg>
        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
      </span>
    </button>

    <Teleport to="body">
      <Transition name="hfc-abre">
        <div v-if="aberto" class="hfc__fundo" @click.self="fechar">
          <div ref="janela" class="hfc__janela" role="dialog" aria-modal="true" aria-label="O filme da Aportou" tabindex="-1">
            <video
              ref="grande" class="hfc__grande" playsinline preload="auto" :poster="`${BASE}.webp`"
              @play="tocando = true" @pause="tocando = false" @ended="fim = true; tocando = false"
              @timeupdate="tempo = ($event.target as HTMLVideoElement).currentTime"
              @loadedmetadata="duracao = ($event.target as HTMLVideoElement).duration"
            >
              <source :src="`${BASE}.hevc.mp4`" type="video/mp4; codecs=hvc1">
              <source :src="`${BASE}.mp4`" type="video/mp4">
            </video>
            <span class="hfc__veu-grande" :class="{ 'hfc__veu-grande--fim': fim }" aria-hidden="true" />
            <span class="hfc__nome">O filme da {{ MARCA.nome }}</span>
            <div class="hfc__topo">
              <button type="button" class="hfc__redondo" aria-label="Voltar para o cartão" @click="fechar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7" /></svg>
              </button>
              <button type="button" class="hfc__redondo" aria-label="Fechar o filme" @click="fechar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <div v-if="fim" class="hfc__fim">
              <NuxtLink v-if="perfil === 'visitante'" to="/assinar?quiz=1&de=filme" class="hfc__criar">Criar conta grátis<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></NuxtLink>
              <button v-else-if="perfil === 'conta'" type="button" class="hfc__criar" aria-haspopup="dialog" @click="abrirOTeste">Conectar meus bancos<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
              <a :href="zap" target="_blank" rel="noopener" class="hfc__zap">Abrir o WhatsApp</a>
              <button type="button" class="hfc__de-novo" @click="verDeNovo">Ver de novo</button>
            </div>
            <div v-else class="hfc__controles">
              <button type="button" class="hfc__redondo hfc__redondo--claro" :aria-label="tocando ? 'Pausar' : 'Tocar'" @click="alternarPausa">
                <svg v-if="tocando" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
                <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
              </button>
              <span class="hfc__tempo">{{ mmss(tempo) }}</span>
              <span class="hfc__barra" role="presentation" @click="irPara"><span :style="{ width: `${progresso}%` }" /></span>
              <span class="hfc__tempo">{{ duracao ? mmss(duracao) : '0:00' }}</span>
              <button type="button" class="hfc__redondo hfc__redondo--claro" :aria-label="comSom ? 'Tirar o som' : 'Ligar o som'" :aria-pressed="!comSom" @click="alternarSom">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                  <path v-if="comSom" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
                  <path v-else d="M16 9.5l5 5M21 9.5l-5 5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.hfc { position: relative; min-height: 0; }
.hfc__cartao {
  position: relative; display: block; width: 100%; height: 100%; padding: 0; border: 0; cursor: pointer; overflow: hidden;
  border-radius: var(--nu-r-cartao-m); background: var(--nu-navy); box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.hfc__cartao:hover { transform: translateY(-2px); }
.hfc__cartao:active { transform: scale(.99); }
.hfc__cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.hfc__capa, .hfc__video { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; }
.hfc__veu { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(11, 18, 32, .28) 0%, rgba(11, 18, 32, 0) 28%, rgba(11, 18, 32, 0) 68%, rgba(11, 18, 32, .42) 100%); }
.hfc__canto {
  position: absolute; width: 36px; height: 36px; border-radius: var(--nu-r-pill); background: rgba(11, 18, 32, .55); color: var(--nu-white);
  display: flex; align-items: center; justify-content: center; transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.hfc__cartao:hover .hfc__canto { background: rgba(11, 18, 32, .75); }
.hfc__canto--max { top: 12px; right: 12px; }
.hfc__canto--som { left: 12px; bottom: 12px; }

/* grande (P1Max) */
.hfc__fundo {
  position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px;
  background: rgba(8, 12, 24, .74); backdrop-filter: blur(3px);
}
.hfc__janela {
  position: relative; width: min(1040px, 100%); aspect-ratio: 16 / 9; max-height: calc(100vh - 40px); border-radius: var(--nu-r-cartao-m);
  overflow: hidden; background: var(--nu-navy); box-shadow: 0 0 0 1px rgba(255, 255, 255, .10), 0 60px 120px -40px rgba(0, 0, 0, .8); outline: none;
}
.hfc__grande { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: var(--nu-navy); }
.hfc__veu-grande { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(11, 18, 32, .5) 0%, rgba(11, 18, 32, 0) 22%, rgba(11, 18, 32, 0) 70%, rgba(11, 18, 32, .75) 100%); transition: background var(--nu-dur-media) var(--nu-ease-cor); }
.hfc__veu-grande--fim { background: linear-gradient(180deg, rgba(11, 18, 32, .35) 0%, rgba(11, 18, 32, 0) 25%, rgba(11, 18, 32, .25) 60%, rgba(11, 18, 32, .88) 100%); }
.hfc__nome { position: absolute; top: 22px; left: 24px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-white); }
.hfc__topo { position: absolute; top: 16px; right: 16px; display: flex; gap: 8px; }
.hfc__redondo {
  width: 40px; height: 40px; flex: none; border: 0; border-radius: var(--nu-r-pill); background: rgba(11, 18, 32, .55); color: var(--nu-white);
  display: flex; align-items: center; justify-content: center; cursor: pointer; backdrop-filter: blur(6px);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.hfc__redondo:hover { background: rgba(11, 18, 32, .8); }
.hfc__redondo--claro { background: rgba(255, 255, 255, .16); }
.hfc__redondo--claro:hover { background: rgba(255, 255, 255, .28); }
.hfc__redondo:active { transform: scale(.94); }
.hfc__redondo:focus-visible, .hfc__criar:focus-visible, .hfc__zap:focus-visible, .hfc__de-novo:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 2px; }
.hfc__controles { position: absolute; left: 24px; right: 24px; bottom: 20px; display: flex; align-items: center; gap: 14px; color: var(--nu-white); }
.hfc__tempo { font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.hfc__barra { flex: 1; height: 4px; border-radius: var(--nu-r-pill); background: rgba(255, 255, 255, .28); cursor: pointer; position: relative; }
.hfc__barra::before { content: ''; position: absolute; inset: -10px 0; }
.hfc__barra span { display: block; height: 100%; border-radius: var(--nu-r-pill); background: var(--nu-white); }
.hfc__fim { position: absolute; left: 0; right: 0; bottom: 44px; display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; padding: 0 16px; }
.hfc__criar {
  height: 52px; padding: 0 24px 0 26px; border: 0; border-radius: var(--nu-r-pill); background: var(--nu-white); color: var(--nu-ink);
  font: inherit; font-size: 16px; font-weight: var(--nu-w-medio); display: flex; align-items: center; gap: 10px; cursor: pointer;
  box-shadow: 0 18px 40px -16px rgba(0, 0, 0, .7); transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.hfc__criar:hover { background: var(--nu-blue-on-blue); }
.hfc__zap {
  height: 52px; padding: 0 22px; border-radius: var(--nu-r-pill); background: rgba(255, 255, 255, .14); border: 1px solid rgba(255, 255, 255, .3);
  box-sizing: border-box; color: var(--nu-white); font-size: 16px; font-weight: var(--nu-w-medio); display: flex; align-items: center;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.hfc__zap:hover { background: rgba(255, 255, 255, .24); color: var(--nu-white); }
.hfc__de-novo { height: 52px; padding: 0 18px; border: 0; background: none; color: var(--nu-blue-on-blue); font: inherit; font-size: 15px; font-weight: var(--nu-w-medio); cursor: pointer; border-radius: var(--nu-r-pill); }
.hfc__de-novo:hover { color: var(--nu-white); text-decoration: underline; text-underline-offset: 3px; }

.hfc-abre-enter-active, .hfc-abre-leave-active { transition: opacity var(--nu-dur-media) var(--nu-ease-saida); }
.hfc-abre-enter-from, .hfc-abre-leave-to { opacity: 0; }

@media (max-width: 1023px) {
  .hfc__cartao { aspect-ratio: 16 / 10; height: auto; }
  .hfc__fundo { padding: 12px; }
  .hfc__controles { left: 12px; right: 12px; bottom: 12px; gap: 10px; }
  .hfc__fim { bottom: 16px; gap: 8px; }
  .hfc__criar, .hfc__zap, .hfc__de-novo { height: 44px; font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .hfc__cartao, .hfc__cartao:hover { transform: none; }
}
</style>
