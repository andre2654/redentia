<script setup lang="ts">
// "Converse com o seu dinheiro" (06/12/2026, pedido do dono: "um modal para
// quando o usuário entrar, mostrando conversas no WhatsApp"). A janela que
// apresenta a Aportou no WhatsApp: o texto de um lado, do outro um celular
// tocando três conversas de exemplo, na ordem do motor da conversa (a mensagem,
// a reação, o digitando, a resposta com a peça).
//  - A CHAVE é CONVERSE_ABRE_SOZINHO (utils/converse.ts), ligada pelo dono em
//    06/12/2026. `?converse=1` abre sempre, para conferir.
//  - Abre uma vez por pessoa, só para quem tem conta, só no Início e na
//    carteira, nunca na visita em que a conta nasceu, nunca com recado
//    esperando (o recado passa na frente) e nunca por cima de outro diálogo.
//    A regra é a comum dos convites (utils/convites.ts, C1Ordem 07/12/2026),
//    chamada por podeAbrirConverse (utils/converse.ts).
//  - Uma janela por visita: na hora de abrir, pede a vez ao useConvites; se o
//    recado (ou outra janela) já abriu nesta visita, fica para a próxima.
//  - O layout diz para não remontar anúncio por cima da página sem decisão do
//    dono (o NuMcpPromo saiu em 15/10): esta é a decisão dele, com as travas
//    acima.
// Fechada, não desenha nada no servidor nem no cliente (Teleport + v-if): não
// há o que hidratar. As imagens (public/converse/) só são pedidas ao abrir.
import {
  CENAS_DO_CONVERSE, CONVERSE_ABRE_SOZINHO, RESPIRO_DO_CONVERSE, duracaoDaCena, linkDaPrimeiraCarteira, pausaDoPasso, pedacosDoTexto, podeAbrirConverse,
  type PassoDaConversa,
} from '~/utils/converse'
import { lerVisita } from '~/utils/convites'
import { recadoEsperando } from '~/composables/useRecado'

const VISTO = 'nu:converse:visto'

type Item =
  | { id: number, tipo: 'dia', texto: string }
  | { id: number, tipo: 'eu', texto: string, hora: string, reacao?: string }
  | { id: number, tipo: 'ela', texto: string, hora: string }
  | { id: number, tipo: 'foto' | 'figurinha', img: string, alt: string }
  | { id: number, tipo: 'carrossel', cartoes: Array<{ img: string, texto: string }>, deslizou: boolean }
  | { id: number, tipo: 'botoes', rotulos: string[] }

const route = useRoute()
const { perfil, pedirJanela } = useConvites()
const link = linkDaPrimeiraCarteira()

const aberto = ref(false)
const cena = ref(0)
const itens = ref<Item[]>([])
const digitando = ref(false)
const volta = ref(0) // conta as cenas tocadas: a linha de progresso do exemplo recomeça a cada uma
const cardRef = ref<HTMLElement | null>(null)
const tituloId = useId()
useModalA11y(cardRef, aberto)

let espera: ReturnType<typeof setTimeout> | undefined
let interacao: AbortController | undefined
let vez = 0 // muda a cada troca de cena e ao fechar: a conversa que estava tocando percebe e para
let proximoId = 0
const calmo = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, calmo() ? 0 : ms))

function evento(nome: string, params: Record<string, string> = {}) {
  ;(window as Window & { gtag?: (...a: unknown[]) => void }).gtag?.('event', nome, params)
}
function ler(): string | null {
  try { return localStorage.getItem(VISTO) }
  catch { return null }
}
function sessao(): Storage | null {
  try { return sessionStorage }
  catch { return null }
}
function gravar() {
  try { localStorage.setItem(VISTO, String(Date.now())) }
  catch { /* modo privado: vale só nesta visita */ }
}

function aplicar(p: PassoDaConversa) {
  const id = ++proximoId
  if (p.tipo === 'reacao') {
    const ultima = [...itens.value].reverse().find((i) => i.tipo === 'eu')
    if (ultima && ultima.tipo === 'eu') ultima.reacao = p.emoji
  }
  else if (p.tipo === 'desliza') {
    const c = itens.value.find((i) => i.tipo === 'carrossel')
    if (c && c.tipo === 'carrossel') c.deslizou = true
  }
  else if (p.tipo === 'carrossel') itens.value.push({ id, tipo: 'carrossel', cartoes: p.cartoes, deslizou: false })
  else if (p.tipo !== 'digitando') itens.value.push({ id, ...p })
}

async function tocar(i: number) {
  const minha = ++vez
  const c = CENAS_DO_CONVERSE[i]!
  cena.value = i
  volta.value++
  digitando.value = false
  itens.value = [{ id: ++proximoId, tipo: 'dia', texto: c.dia }]
  await pausa(RESPIRO_DO_CONVERSE.antes)
  for (const p of c.passos) {
    if (minha !== vez) return
    if (p.tipo === 'digitando') {
      digitando.value = true
      await pausa(p.ms)
      if (minha !== vez) return
      digitando.value = false
      continue
    }
    if (p.tipo === 'desliza') {
      await pausa(p.ms)
      if (minha !== vez) return
      aplicar(p)
      await pausa(pausaDoPasso(p) - p.ms)
      continue
    }
    aplicar(p)
    await pausa(pausaDoPasso(p))
  }
  await pausa(RESPIRO_DO_CONVERSE.depois)
  // movimento reduzido: a conversa aparece inteira e fica; só troca no toque
  if (minha === vez && !calmo()) tocar((i + 1) % CENAS_DO_CONVERSE.length)
}

function escolher(i: number) {
  evento('converse_exemplo', { cena: CENAS_DO_CONVERSE[i]!.id })
  tocar(i)
}

function abrir(forcado: boolean) {
  if (!forcado && document.querySelector('[aria-modal="true"]')) return
  // a vez da visita: o recado (900 ms) pede antes; se ele levou, o Converse fica para a próxima
  if (!pedirJanela('converse') && !forcado) return
  aberto.value = true
  gravar()
  evento('converse_aberto', { forcado: String(forcado) })
}
function fechar(como: string) {
  if (!aberto.value) return
  aberto.value = false
  evento('converse_fechado', { como, cena: CENAS_DO_CONVERSE[cena.value]!.id })
}
function chamar() {
  evento('converse_chamar', { cena: CENAS_DO_CONVERSE[cena.value]!.id })
  fechar('chamar')
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') fechar('esc')
}

watch(aberto, (v) => {
  if (import.meta.server) return
  document.documentElement.style.overflow = v ? 'hidden' : ''
  if (v) {
    document.addEventListener('keydown', onKey)
    nextTick(() => cardRef.value?.focus())
    tocar(0)
  }
  else {
    vez++
    document.removeEventListener('keydown', onKey)
  }
})

onMounted(() => {
  const forcado = route.query.converse === '1'
  const pode = podeAbrirConverse({
    forcado,
    ligado: CONVERSE_ABRE_SOZINHO,
    perfil: perfil.value,
    caminho: route.path,
    visita: lerVisita(sessao()),
    jaViu: !!ler(),
    recadoNoAr: recadoEsperando(),
    outroDialogo: false, // conferido na hora de abrir: outro diálogo pode chegar nesse meio-tempo
  })
  if (!pode) return
  // Não tire o foco de quem já começou a explorar a carteira.
  const origem = route.fullPath
  if (!forcado) {
    interacao = new AbortController()
    const cancelar = () => {
      clearTimeout(espera)
      interacao?.abort()
    }
    for (const tipo of ['pointerdown', 'keydown', 'wheel']) {
      window.addEventListener(tipo, cancelar, { capture: true, passive: true, signal: interacao.signal })
    }
  }
  espera = setTimeout(() => {
    interacao?.abort()
    if (!forcado && (route.fullPath !== origem || document.hidden || document.querySelector('.agr--lendo, .cmo__abertura a[href*="wa.me"], .inicio__capa a[href*="wa.me"]'))) return
    abrir(forcado)
  }, 1400)
})

onBeforeUnmount(() => {
  interacao?.abort()
  clearTimeout(espera)
  vez++
  if (import.meta.server) return
  document.removeEventListener('keydown', onKey)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div v-if="aberto" class="ncv" @click="fechar('fora')">
      <section ref="cardRef" class="ncv__card" role="dialog" aria-modal="true" :aria-labelledby="tituloId" tabindex="-1" @click.stop>
        <button type="button" class="ncv__fechar" aria-label="Fechar" @click="fechar('x')">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" /></svg>
        </button>

        <div class="ncv__texto">
          <span class="ncv__selo">
            <b aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4 0-1 .1-3.3-.9-2.8-1.2-4.5-4-4.6-4.2-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.1c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.2.1.4.1.6-.1l.7-.9c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.5.3.1.3.1.8-.1 1.3z" /></svg></b>
            Novo: a Aportou no WhatsApp
          </span>
          <h2 :id="tituloId" class="ncv__titulo">Converse com o seu <em>dinheiro</em>.</h2>
          <p class="ncv__dek">Pergunte como perguntaria a um amigo que conhece a sua carteira. A resposta vem na hora, com o número e a imagem.</p>

          <p class="ncv__rotulo">Toque para ver</p>
          <div class="ncv__exemplos">
            <button
              v-for="(c, i) in CENAS_DO_CONVERSE" :key="c.id" type="button" class="ncv__ex"
              :aria-pressed="cena === i" :style="{ '--ncv-dur': `${duracaoDaCena(c)}ms` }" @click="escolher(i)"
            >
              {{ c.chamada }}<i :key="`${c.id}-${volta}`" aria-hidden="true" />
            </button>
          </div>

          <div class="ncv__acoes">
            <a :href="link" target="_blank" rel="noopener" class="ncv__pilula" @click="chamar">
              Chamar no WhatsApp
              <span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg></span>
            </a>
            <button type="button" class="ncv__depois" @click="fechar('agora-nao')">Agora não</button>
          </div>
          <p class="ncv__nota">As conversas ao lado são um exemplo, com números de amostra.</p>
        </div>

        <!-- o celular é ilustração: quem usa leitor de tela fica com o texto ao lado -->
        <div class="ncv__cena" aria-hidden="true">
          <div class="ncv__fone">
            <div class="ncv__tela">
              <div class="ncv__topo">
                <svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 1.5l-6 6 6 6" /></svg>
                <span class="ncv__avatar"><svg width="19" height="19" viewBox="0 0 120 120"><circle cx="50" cy="62" r="34" fill="none" stroke="currentColor" stroke-width="26" /><rect x="80" y="16" width="25" height="92" fill="currentColor" /></svg></span>
                <div>
                  <strong>Aportou</strong>
                  <small>{{ digitando ? 'digitando…' : 'online' }}</small>
                </div>
              </div>

              <div class="ncv__fio">
                <template v-for="it in itens" :key="it.id">
                  <span v-if="it.tipo === 'dia'" class="ncv__dia">{{ it.texto }}</span>
                  <p v-else-if="it.tipo === 'eu'" class="ncv__msg ncv__msg--eu" :class="{ 'ncv__msg--reagida': it.reacao }">
                    {{ it.texto }}<span class="ncv__hora">{{ it.hora }}</span>
                    <span v-if="it.reacao" class="ncv__reacao">{{ it.reacao }}</span>
                  </p>
                  <p v-else-if="it.tipo === 'ela'" class="ncv__msg ncv__msg--ela">
                    <template v-for="(p, k) in pedacosDoTexto(it.texto)" :key="k"><b v-if="p.forte">{{ p.texto }}</b><template v-else>{{ p.texto }}</template></template>
                    <span class="ncv__hora">{{ it.hora }}</span>
                  </p>
                  <div v-else-if="it.tipo === 'foto'" class="ncv__msg ncv__msg--ela ncv__msg--foto"><img :src="it.img" :alt="it.alt" width="900" height="1068"></div>
                  <div v-else-if="it.tipo === 'figurinha'" class="ncv__fig"><img :src="it.img" :alt="it.alt" width="512" height="512"></div>
                  <div v-else-if="it.tipo === 'carrossel'" class="ncv__carro" :class="{ 'ncv__carro--deslizou': it.deslizou }">
                    <div v-for="c in it.cartoes" :key="c.img">
                      <img :src="c.img" alt="" width="720" height="720">
                      <p>{{ c.texto }}</p>
                      <span>Detalhar</span>
                    </div>
                  </div>
                  <div v-else-if="it.tipo === 'botoes'" class="ncv__botoes"><span v-for="r in it.rotulos" :key="r">{{ r }}</span></div>
                </template>
                <div v-if="digitando" class="ncv__dig"><i /><i /><i /></div>
              </div>

              <div class="ncv__barra"><div>Mensagem</div><b /></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.ncv {
  position: fixed; inset: 0; z-index: 9999;
  background: var(--nu-day-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  display: grid; place-items: center; padding: 16px;
  animation: qmfade .18s ease;
}
.ncv__card {
  /* as cores do WhatsApp são da ilustração (o celular), não do tema da Aportou */
  --ncv-zap-fundo: #EFEAE2; --ncv-zap-eu: #D9FDD3; --ncv-zap-cinza: #667781; --ncv-zap-azul: #0A7CFF; --ncv-zap-verde: #1DAA61;
  position: relative; width: min(940px, 100%); max-height: calc(100dvh - 32px);
  display: grid; grid-template-columns: 1fr 400px; overflow: hidden;
  background: var(--nu-page, var(--nu-cream)); border-radius: var(--nu-r-card-lg);
  box-shadow: var(--nu-shadow-day-modal);
  animation: qmrise .32s var(--nu-ease-saida);
}
.ncv__card:focus { outline: none; }
.ncv__fechar {
  position: absolute; top: 14px; right: 14px; z-index: 2; width: 40px; height: 40px; border-radius: 50%; border: none;
  display: grid; place-items: center; background: rgba(255, 255, 255, 0.16); color: var(--nu-white); cursor: pointer;
  transition: background var(--nu-dur-rapida);
}
.ncv__fechar:hover { background: rgba(255, 255, 255, 0.28); }
.ncv__fechar:focus-visible { outline: 2px solid var(--nu-white); outline-offset: 2px; }

.ncv__texto { min-width: 0; padding: 48px 44px 36px 48px; display: flex; flex-direction: column; }
.ncv__selo {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 8px;
  border-radius: var(--nu-r-pill); background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-cream-2);
  color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio);
}
.ncv__selo b { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--nu-green); color: var(--nu-white); }
.ncv__titulo {
  margin: 22px 0 0; color: var(--nu-ink); font-size: clamp(34px, 4.4vw, 50px); font-weight: var(--nu-w-display);
  letter-spacing: var(--nu-ls-display); line-height: 1.02; text-wrap: balance;
}
.ncv__titulo em { font-style: normal; color: var(--nu-blue-text); }
.ncv__dek { margin: 16px 0 0; max-width: 30ch; color: var(--nu-gray-2); font-size: var(--nu-fs-lg); line-height: 1.45; text-wrap: pretty; }
.ncv__rotulo { margin: 30px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); letter-spacing: 0.06em; text-transform: uppercase; }
.ncv__exemplos { margin-top: 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.ncv__ex {
  position: relative; overflow: hidden; padding: 10px 14px; border: none; border-radius: 16px 16px 16px 4px; cursor: pointer;
  background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-cream-2); color: var(--nu-ink);
  font-family: var(--nu-font); font-size: var(--nu-fs-sm); font-weight: 500; text-align: left;
  transition: box-shadow var(--nu-dur-rapida), transform var(--nu-dur-media) var(--nu-ease-saida), background var(--nu-dur-rapida);
}
.ncv__ex:hover { transform: translateX(2px); box-shadow: 0 0 0 1px var(--nu-sand); }
.ncv__ex:focus-visible, .ncv__pilula:focus-visible, .ncv__depois:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; }
.ncv__ex[aria-pressed="true"] { background: var(--nu-blue-tint); box-shadow: 0 0 0 1.5px var(--nu-blue); color: var(--nu-blue-text); }
.ncv__ex i { position: absolute; left: 0; bottom: 0; height: 2px; width: 0; background: var(--nu-blue); }
.ncv__ex[aria-pressed="true"] i { animation: ncv-corre var(--ncv-dur, 9s) linear both; }
@keyframes ncv-corre { to { width: 100%; } }

.ncv__acoes { margin-top: auto; padding-top: 30px; display: flex; align-items: center; flex-wrap: wrap; gap: 18px; }
.ncv__pilula {
  display: inline-flex; align-items: center; gap: 12px; height: 54px; padding: 0 8px 0 24px; border-radius: var(--nu-r-pill);
  background: var(--nu-blue); color: var(--nu-white); text-decoration: none;
  font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio);
  transition: background var(--nu-dur-rapida), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ncv__pilula:hover { background: var(--nu-blue-hover); color: var(--nu-white); }
.ncv__pilula:active { transform: scale(.98); }
.ncv__pilula span {
  display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--nu-white); color: var(--nu-blue);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.ncv__pilula:hover span { transform: translateX(3px); }
.ncv__depois { padding: 8px 4px; border: none; background: none; cursor: pointer; color: var(--nu-gray); font-family: var(--nu-font); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.ncv__depois:hover { color: var(--nu-ink); }
.ncv__nota { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); }

/* o lado do celular: o cobalto da marca, com o corte da bandeira no canto de cima à esquerda */
.ncv__cena {
  position: relative; overflow: hidden; min-height: 600px; padding-top: 34px; display: grid; place-items: end center;
  background: linear-gradient(160deg, #3B74FF 0%, #1238C9 100%);
}
.ncv__cena::before {
  content: ""; position: absolute; left: -90px; top: -70px; width: 330px; height: 240px;
  background: rgba(255, 255, 255, 0.09); border-radius: 0 0 180px 0; transform: skewX(-8deg);
}
.ncv__fone {
  position: relative; width: 300px; height: 566px; padding: 10px 10px 0; border-radius: 44px 44px 0 0; background: #0B1220;
  box-shadow: 0 30px 60px rgba(4, 12, 48, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.08) inset;
}
.ncv__tela { height: 100%; display: flex; flex-direction: column; overflow: hidden; border-radius: 35px 35px 0 0; background: var(--ncv-zap-fundo); color: #111B21; }
.ncv__topo { display: flex; align-items: center; gap: 10px; padding: 26px 12px 9px; background: #fff; border-bottom: 1px solid rgba(17, 24, 39, 0.07); color: var(--ncv-zap-azul); }
.ncv__avatar { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(160deg, #3B74FF, #1238C9); color: #fff; }
.ncv__topo strong { display: block; color: #111B21; font-size: 15px; font-weight: 600; line-height: 1.1; }
.ncv__topo small { display: block; margin-top: 2px; min-height: 14px; color: var(--ncv-zap-cinza); font-size: 11.5px; }
.ncv__fio {
  flex: 1; overflow: hidden; padding: 10px 9px 12px; display: flex; flex-direction: column; justify-content: flex-end; gap: 5px;
  background: var(--nu-fundo-conversa);
}
.ncv__dia { align-self: center; margin-bottom: 4px; padding: 3px 9px; border-radius: 8px; background: rgba(255, 255, 255, 0.92); color: #54656F; font-size: 11px; box-shadow: 0 1px .5px rgba(11, 20, 26, 0.1); }
.ncv__msg {
  position: relative; max-width: 82%; margin: 0; padding: 6px 9px 7px; border-radius: 10px; font-size: 13.5px; line-height: 1.36;
  box-shadow: 0 1px .5px rgba(11, 20, 26, 0.13); animation: ncv-entra .36s var(--nu-ease-saida) both;
}
.ncv__msg b { font-weight: 700; }
.ncv__msg--eu { align-self: flex-end; background: var(--ncv-zap-eu); border-top-right-radius: 3px; transform-origin: bottom right; }
.ncv__msg--ela { align-self: flex-start; background: #fff; border-top-left-radius: 3px; transform-origin: bottom left; }
.ncv__msg--reagida { margin-bottom: 11px; }
.ncv__hora { float: right; margin: 7px 0 -3px 10px; color: var(--ncv-zap-cinza); font-size: 10px; white-space: nowrap; }
.ncv__msg--eu .ncv__hora::after { content: " ✓✓"; color: #53BDEB; letter-spacing: -2px; }
.ncv__reacao {
  position: absolute; right: 8px; bottom: -13px; padding: 1px 5px; border-radius: 999px; background: #fff; font-size: 13px; line-height: 1.3;
  box-shadow: 0 1px 2px rgba(11, 20, 26, 0.22); animation: ncv-pula .42s cubic-bezier(.3, 1.6, .5, 1) both;
}
.ncv__msg--foto { max-width: 78%; padding: 3px; }
.ncv__msg--foto img { display: block; width: 100%; height: auto; border-radius: 8px; }
.ncv__fig { align-self: flex-start; width: 132px; height: 132px; animation: ncv-pula .5s cubic-bezier(.3, 1.5, .5, 1) both; }
.ncv__fig img { width: 100%; height: 100%; object-fit: contain; }
.ncv__carro { align-self: stretch; display: flex; gap: 6px; margin: 0 -9px; padding: 0 9px; overflow: hidden; animation: ncv-entra .36s var(--nu-ease-saida) both; }
.ncv__carro > div { flex: none; width: 168px; padding: 3px; border-radius: 10px; background: #fff; box-shadow: 0 1px .5px rgba(11, 20, 26, 0.13); transition: transform .7s var(--nu-ease-saida); }
.ncv__carro img { display: block; width: 100%; height: auto; border-radius: 8px; }
.ncv__carro p { margin: 0; padding: 5px 6px 4px; font-size: 12.5px; line-height: 1.3; }
.ncv__carro span { display: block; margin-top: 2px; padding: 7px 0 5px; border-top: 1px solid rgba(17, 24, 39, 0.08); text-align: center; color: var(--ncv-zap-azul); font-size: 12.5px; font-weight: 500; }
.ncv__carro--deslizou > div { transform: translateX(-96px); }
.ncv__botoes { align-self: flex-start; width: 82%; display: flex; flex-direction: column; gap: 3px; animation: ncv-entra .36s var(--nu-ease-saida) both; }
.ncv__botoes span { padding: 8px; border-radius: 10px; background: #fff; text-align: center; color: var(--ncv-zap-azul); font-size: 13px; font-weight: 500; box-shadow: 0 1px .5px rgba(11, 20, 26, 0.13); }
.ncv__dig { align-self: flex-start; display: flex; gap: 4px; padding: 11px 12px; border-radius: 10px; border-top-left-radius: 3px; background: #fff; box-shadow: 0 1px .5px rgba(11, 20, 26, 0.13); animation: ncv-entra .25s var(--nu-ease-saida) both; }
.ncv__dig i { width: 6px; height: 6px; border-radius: 50%; background: #8696A0; animation: ncv-pisca 1.1s infinite; }
.ncv__dig i:nth-child(2) { animation-delay: .15s; }
.ncv__dig i:nth-child(3) { animation-delay: .3s; }
.ncv__barra { display: flex; align-items: center; gap: 7px; padding: 7px 8px 12px; background: var(--ncv-zap-fundo); }
.ncv__barra div { flex: 1; display: flex; align-items: center; height: 34px; padding: 0 13px; border-radius: 999px; background: #fff; color: #8696A0; font-size: 13px; }
.ncv__barra b { flex: none; width: 34px; height: 34px; border-radius: 50%; background: var(--ncv-zap-verde); }
@keyframes ncv-entra { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes ncv-pula { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: none; } }
@keyframes ncv-pisca { 0%, 60%, 100% { opacity: .35; transform: none; } 30% { opacity: 1; transform: translateY(-2px); } }

/* celular: a janela vira uma folha que sobe de baixo, com a conversa em cima e o texto embaixo */
@media (max-width: 820px) {
  .ncv { padding: 0; place-items: end center; }
  .ncv__card { grid-template-columns: 1fr; max-height: 100dvh; overflow: auto; border-radius: var(--nu-r-card) var(--nu-r-card) 0 0; }
  .ncv__cena { order: -1; min-height: 0; height: 318px; padding-top: 18px; }
  .ncv__fone { width: 286px; height: 300px; padding: 8px 8px 0; border-radius: 34px 34px 0 0; }
  .ncv__tela { border-radius: 27px 27px 0 0; }
  .ncv__topo { padding-top: 12px; }
  .ncv__barra { display: none; }
  .ncv__texto { padding: 26px 22px 24px; }
  .ncv__titulo { margin-top: 16px; }
  .ncv__dek { max-width: none; font-size: var(--nu-fs-md); }
  .ncv__rotulo { margin-top: 20px; }
  .ncv__exemplos { flex-direction: row; align-items: stretch; overflow-x: auto; margin-inline: -22px; padding: 2px 22px 6px; scrollbar-width: none; }
  .ncv__ex { flex: none; white-space: nowrap; }
  .ncv__acoes { padding-top: 20px; }
  .ncv__pilula { flex: 1; justify-content: space-between; }
}
@media (prefers-reduced-motion: reduce) {
  .ncv, .ncv__card, .ncv__msg, .ncv__reacao, .ncv__fig, .ncv__carro, .ncv__botoes, .ncv__dig, .ncv__dig i { animation: none; }
  .ncv__ex[aria-pressed="true"] i { animation: none; width: 100%; }
  .ncv__carro > div, .ncv__pilula span, .ncv__ex { transition: none; }
}
</style>
