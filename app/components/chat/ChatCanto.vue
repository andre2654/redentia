<script setup lang="ts">
// O lançador da conversa no canto (08/12/2026, pedido do dono: "prefiro que
// nessas telas que não são a carteira nem o início o chat fique sempre no
// canto inferior direito e tenha uma animação para quando eu abrir o chat
// maior ou para quando clicar num ativo (porque o ativo também fica no canto
// inferior direito)"). A caixa de conversa em linha saiu das páginas; fora do
// Início e da Carteira a conversa mora aqui. Montado no layout, só no cliente
// (as páginas são cacheadas na borda: nada daqui vai ao HTML do servidor).
//
// No repouso, uma pílula branca no canto, com a sombra de folha, "Pergunte à
// Aportou" e a marca na ponta direita (no celular, só a bolinha da marca, acima
// da barra de baixo e de qualquer botão preso da página). O contexto da página
// (useChatDaPagina) não aparece aqui: ele vai junto quando o painel abre.
//
// Abrir: a pílula CRESCE até virar o painel (ChatPainel). Uma forma branca sai
// do retângulo da pílula e vira o retângulo do painel; o conteúdo do painel
// entra quando a forma chega; fechar é o caminho de volta. A forma é feita de
// peças que só mudam de transform (duas barras que esticam e quatro cantos
// redondos que andam sem esticar): os cantos ficam redondos o caminho todo e
// nada além de transform e opacity anima (60 fps no compositor). A mesma forma
// transforma a janelinha do ativo no painel ("Perguntar sobre X":
// useChatPainel().origem).
//
// Com a janelinha do ativo aberta, o lançador cede o canto: a pílula encolhe
// até a bolinha da marca e sobe para logo acima do cartão (no mesmo tempo e na
// mesma curva da entrada do cartão), e desce de volta quando ele fecha. No
// celular a janelinha é uma folha que sobe do pé: a bolinha sai enquanto ela
// está aberta (a folha tem o próprio "Perguntar").
import { temLancadorDaConversa } from '~/utils/moldura'

const route = useRoute()
const painel = useChatPainel()
const espiar = useEspiarAtivo()
const quiz = useQuizAssinatura()
const folha = useCadastroFolha()
const assinatura = useAssinatura()
/** o lançador está no canto desta rota (o ChatPainel lê para escolher a entrada do painel) */
const ativo = useState<boolean>('nu:chat-canto:ativo', () => false)

const raiz = ref<HTMLElement | null>(null)
const botao = ref<HTMLButtonElement | null>(null)
const bola = ref<HTMLElement | null>(null)
const forma = ref<HTMLElement | null>(null)

const largura = ref(220)
const celular = ref(false)
const folhaDoAtivo = ref(false)
const calmo = ref(false)
/** onde a pílula está agora: no canto, ou empurrada para cima (botão preso, cartão do ativo) */
const desloc = ref({ x: 0, y: 0 })
/** o painel está aberto (a pílula virou o painel) ou a forma está andando */
const virouPainel = ref(false)

const naRota = computed(() => temLancadorDaConversa(route.path))
const barrado = computed(() => quiz.aberto.value || !!folha.aberta.value || !!assinatura.gate.value)
const espiarAberto = computed(() => espiar.estado.value !== 'fechado' && !!espiar.ticker.value)
const mostra = computed(() => naRota.value && !barrado.value && !(espiarAberto.value && folhaDoAtivo.value))
/** a bolinha: sempre no celular; no computador, quando o cartão do ativo ocupa o canto */
const bolinhaViva = computed(() => celular.value || espiarAberto.value)
/**
 * Com o painel aberto o lançador fica parado onde estava (a forma e a volta
 * medem a partir dele): o cartão do ativo que vira o painel fecha, mas a
 * bolinha não desce enquanto some. Ao fechar, ele vai ao lugar de descanso sem
 * transição (está apagado) e só então a forma mede o destino.
 */
const congelado = ref<{ bolinha: boolean; x: number; y: number } | null>(null)
const bolinha = computed(() => congelado.value?.bolinha ?? bolinhaViva.value)
const pos = computed(() => (congelado.value ? { x: congelado.value.x, y: congelado.value.y } : desloc.value))

watch([naRota, barrado], () => { ativo.value = naRota.value && !barrado.value }, { immediate: true })

/* ——— abrir ——— */
function abrir() {
  const p = chatDaPaginaAtual()
  // o que a página mostra vai junto (o chip do campo); a pessoa tira se quiser
  if (p.contexto?.chat && !painel.contextos.value.length) painel.anexar(p.contexto.chat)
  // a pergunta já escrita a partir do resultado (calculadoras) entra no campo, sem enviar
  if (p.rascunho) painel.preencher(p.rascunho, true)
  else painel.abrir()
}

/* ——— onde a pílula fica ———
   Ela nunca disputa o canto: sobe acima de um botão preso no pé da página
   (marcado com data-preso-no-pe, como o "Receber o resumo diário" da agenda do
   mês no celular) e, com o cartão do ativo aberto, vira a bolinha logo acima
   dele (ou ao lado, se o cartão for alto demais para caber algo em cima). */
const VAO = 12
const MARGEM = 16
let quadro = 0
function medir() {
  cancelAnimationFrame(quadro)
  quadro = requestAnimationFrame(() => {
    const el = raiz.value
    if (!el) return
    const alto = window.innerHeight
    // o pé do lançador sem deslocamento: o bottom do CSS (16px, ou acima da barra de baixo)
    const pe = parseFloat(getComputedStyle(el).bottom) || MARGEM
    const fundo = alto - pe
    let y = 0
    let x = 0
    const cartao = espiarAberto.value && !folhaDoAtivo.value ? document.querySelector<HTMLElement>('.esp') : null
    if (cartao) {
      const r = cartao.getBoundingClientRect()
      const topoDaBola = r.top - VAO - 52
      if (topoDaBola >= MARGEM) y = Math.min(0, r.top - VAO - fundo)
      else { x = -(window.innerWidth - r.left - MARGEM + VAO); y = Math.min(0, r.bottom - fundo) }
    }
    for (const preso of Array.from(document.querySelectorAll<HTMLElement>('[data-preso-no-pe]'))) {
      const r = preso.getBoundingClientRect()
      if (!r.height || r.bottom < fundo - 1 || r.top > alto) continue
      y = Math.min(y, r.top - VAO - fundo)
    }
    if (x !== desloc.value.x || y !== desloc.value.y) desloc.value = { x, y }
  })
}

/* ——— a forma: a pílula (ou o cartão do ativo) virando o painel ——— */
const R = 26
type Ret = { x: number; y: number; w: number; h: number; raio: number }
let andando: Animation[] = []
/** a vez desta forma: abrir e fechar seguidos cancelam o que sobrou do anterior */
let vez = 0

function parar() {
  for (const a of andando) a.cancel()
  andando = []
  if (forma.value) forma.value.style.display = 'none'
}

/** Espera no relógio das animações (não no setTimeout): o tempo anda junto com a forma, inclusive em câmera lenta. */
function espera(ms: number): Promise<void> {
  return document.documentElement.animate([], { duration: Math.max(0, ms) }).finished.then(() => {}, () => {})
}

function retDe(el: Element | null, raio = R): Ret | null {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height, raio } : null
}

/** a face do lançador que está à vista: a pílula ou a bolinha */
function retDoLancador(): Ret | null {
  return bolinha.value ? retDe(bola.value) : retDe(botao.value)
}

/**
 * Os transforms que levam cada peça da forma (montada no tamanho do painel `e`)
 * para o retângulo `s`. As barras esticam; os cantos só andam (e encolhem por
 * igual, se o raio de `s` for menor): a forma é sempre um retângulo de cantos
 * redondos, nunca uma elipse esticada.
 */
function transformsDe(s: Ret, e: Ret) {
  const W = e.w, H = e.h
  const x0 = s.x - e.x, y0 = s.y - e.y
  const r0 = Math.max(0, Math.min(s.raio, s.w / 2, s.h / 2))
  const k = r0 / R
  const sx = (a: number, b: number) => (b > 0 ? Math.max(0, a) / b : 0)
  return {
    h: `translate(${x0}px, ${y0 + r0 - R}px) scale(${sx(s.w, W)}, ${sx(s.h - 2 * r0, H - 2 * R)})`,
    v: `translate(${x0 + r0 - R}px, ${y0}px) scale(${sx(s.w - 2 * r0, W - 2 * R)}, ${sx(s.h, H)})`,
    te: `translate(${x0}px, ${y0}px) scale(${k})`,
    td: `translate(${x0 + s.w - 2 * r0 - (W - 2 * R)}px, ${y0}px) scale(${k})`,
    be: `translate(${x0}px, ${y0 + s.h - 2 * r0 - (H - 2 * R)}px) scale(${k})`,
    bd: `translate(${x0 + s.w - 2 * r0 - (W - 2 * R)}px, ${y0 + s.h - 2 * r0 - (H - 2 * R)}px) scale(${k})`,
    sombra: `translate(${x0}px, ${y0}px) scale(${sx(s.w, W)}, ${sx(s.h, H)})`,
  }
}

/** Anda a forma de `de` para `para` (os dois são retângulos na tela). `e` é o tamanho em que ela é montada (o do painel). */
function andar(de: 'pequeno' | 'painel', s: Ret, e: Ret, ms: number, curva: string, atraso = 0): Promise<void> {
  const f = forma.value
  if (!f) return Promise.resolve()
  parar()
  f.style.display = 'block'
  f.style.left = `${e.x}px`
  f.style.top = `${e.y}px`
  f.style.width = `${e.w}px`
  f.style.height = `${e.h}px`
  const t = transformsDe(s, e)
  const pecas: [string, string][] = [['h', t.h], ['v', t.v], ['te', t.te], ['td', t.td], ['be', t.be], ['bd', t.bd], ['sombra', t.sombra]]
  const op = { duration: ms, easing: curva, delay: atraso, fill: 'both' as FillMode }
  for (const [nome, tr] of pecas) {
    const el = f.querySelector<HTMLElement>(`[data-peca="${nome}"]`)
    if (!el) continue
    const quadros = de === 'pequeno' ? [{ transform: tr }, { transform: 'none' }] : [{ transform: 'none' }, { transform: tr }]
    andando.push(el.animate(quadros, op))
  }
  // a sombra do painel acende com a forma (e apaga na volta)
  const sombra = f.querySelector<HTMLElement>('[data-peca="sombra"]')
  if (sombra) andando.push(sombra.animate(de === 'pequeno' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], op))
  return Promise.all(andando.map((a) => a.finished)).then(() => {}, () => {})
}

/* A curva do crescer: da família da --nu-ease-saida (responde no toque e assenta
   devagar), menos achatada no fim, para a forma andar o caminho inteiro à vista
   em vez de chegar num salto e esperar parada. A volta usa a --nu-ease-cor. */
const CURVA_ABRE = 'cubic-bezier(.32, .72, 0, 1)'
const CURVA_FECHA = 'cubic-bezier(.4, 0, .2, 1)'
const MS_ABRE = 340
const MS_FECHA = 280
/** o conteúdo do painel entra (opacidade) a partir daqui e por 170ms (ChatPainel, .cpn-morfo) */
const ENTRA = 180
const ENTRA_MS = 170

async function aoAbrir() {
  const minha = ++vez
  const origem = painel.origem.value
  // a janelinha do ativo acabou de fechar para virar o painel: a bolinha fica onde estava
  congelado.value = { bolinha: bolinhaViva.value || !!origem, x: desloc.value.x, y: desloc.value.y }
  if (!ativo.value && !origem) return
  virouPainel.value = true
  await nextTick()
  // a origem fica até o painel desenhar: é ela que diz ao ChatPainel para entrar pela forma
  painel.origem.value = null
  const alvo = document.querySelector('.cpn')
  if (!alvo || calmo.value) return
  const de = origem ?? retDoLancador()
  const e = retDe(alvo)
  if (!de || !e) return
  await andar('pequeno', de, e, MS_ABRE, CURVA_ABRE)
  // a forma fica por baixo até o conteúdo do painel estar inteiro por cima
  await espera(ENTRA + ENTRA_MS - MS_ABRE + 20)
  if (minha === vez) parar()
}

async function aoFechar() {
  const minha = ++vez
  congelado.value = null
  if (!ativo.value) { parar(); virouPainel.value = false; return }
  const alvo = document.querySelector('.cpn')
  // o lançador vai ao lugar de descanso (sem transição: está apagado) antes de medir o destino
  medir()
  await nextTick()
  await new Promise<void>((ok) => requestAnimationFrame(() => ok()))
  const e = retDe(alvo)
  // a pílula volta: ela é o destino (a medida vale mesmo com ela apagada)
  const para = retDoLancador()
  if (calmo.value || !e || !para) { parar(); virouPainel.value = false; await nextTick(); devolverFoco(); return }
  const indo = andar('painel', para, e, MS_FECHA, CURVA_FECHA, 60)
  // a pílula acende de novo no fim do caminho, por cima da forma
  void espera(MS_FECHA - 60).then(() => { if (minha === vez) virouPainel.value = false })
  await indo
  if (minha === vez) parar()
  devolverFoco()
}

/* o foco volta ao lançador quando o painel fechou e ele não tem para onde
   voltar (o painel nasceu do "Perguntar sobre X", e o cartão já saiu) */
function devolverFoco() {
  const f = document.activeElement
  if ((!f || f === document.body) && mostra.value) botao.value?.focus({ preventScroll: true })
}

watch(() => painel.aberto.value, (a, antes) => {
  if (!import.meta.client || a === antes) return
  if (a) void aoAbrir()
  else void aoFechar()
})
// navegar com o painel aberto para uma página sem lançador (a tela cheia): sem forma pendurada
watch(() => route.path, () => { if (!painel.aberto.value) { parar(); virouPainel.value = false } medir() })
// o cartão do ativo muda de altura (esqueleto, dado): a bolinha acompanha (o ResizeObserver mede de novo)
watch([espiarAberto, () => espiar.estado.value, bolinha, mostra], () => nextTick(() => {
  const c = document.querySelector('.esp')
  if (c && obs) obs.observe(c)
  medir()
}))

/* ——— medidas ——— */
let mqCel: MediaQueryList | null = null
let mqFolha: MediaQueryList | null = null
let mqCalmo: MediaQueryList | null = null
let obs: ResizeObserver | null = null
function lerMidia() {
  celular.value = !!mqCel?.matches
  folhaDoAtivo.value = !!mqFolha?.matches
  calmo.value = !!mqCalmo?.matches
  medir()
}
function medirLargura() {
  const t = botao.value
  if (t) largura.value = Math.round(t.offsetWidth)
}

onMounted(() => {
  mqCel = window.matchMedia('(max-width: 1023px)')
  mqFolha = window.matchMedia('(max-width: 640px)')
  mqCalmo = window.matchMedia('(prefers-reduced-motion: reduce)')
  for (const m of [mqCel, mqFolha, mqCalmo]) m.addEventListener('change', lerMidia)
  lerMidia()
  medirLargura()
  obs = new ResizeObserver(() => { medirLargura(); medir() })
  if (botao.value) obs.observe(botao.value)
  window.addEventListener('scroll', medir, { passive: true })
  window.addEventListener('resize', medir, { passive: true })
  if (painel.aberto.value) virouPainel.value = true
})
onBeforeUnmount(() => {
  for (const m of [mqCel, mqFolha, mqCalmo]) m?.removeEventListener('change', lerMidia)
  obs?.disconnect()
  window.removeEventListener('scroll', medir)
  window.removeEventListener('resize', medir)
  cancelAnimationFrame(quadro)
  parar()
  ativo.value = false
})
</script>

<template>
  <!-- a forma que vira o painel: só existe enquanto anda -->
  <div ref="forma" class="lcv-forma" aria-hidden="true">
    <span data-peca="sombra" class="lcv-forma__sombra" />
    <span data-peca="h" class="lcv-forma__h" />
    <span data-peca="v" class="lcv-forma__v" />
    <span data-peca="te" class="lcv-forma__c lcv-forma__c--te" />
    <span data-peca="td" class="lcv-forma__c lcv-forma__c--td" />
    <span data-peca="be" class="lcv-forma__c lcv-forma__c--be" />
    <span data-peca="bd" class="lcv-forma__c lcv-forma__c--bd" />
  </div>

  <div
    v-if="naRota" ref="raiz" class="lcv"
    :class="{ 'lcv--bolinha': bolinha, 'lcv--fora': !mostra, 'lcv--painel': virouPainel || painel.aberto.value }"
    :style="{ '--lcv-w': `${largura}px`, '--lcv-dx': `${pos.x}px`, '--lcv-dy': `${pos.y}px` }"
  >
    <button
      ref="botao" type="button" class="lcv__botao"
      aria-label="Pergunte à Aportou" :aria-expanded="painel.aberto.value ? 'true' : 'false'"
      :tabindex="mostra && !painel.aberto.value ? 0 : -1"
      @click="abrir"
    >
      <span class="lcv__brilho" aria-hidden="true" />
      <span class="lcv__anel" aria-hidden="true"><span class="lcv__giro" /></span>
      <span class="lcv__sombra lcv__sombra--pilula" aria-hidden="true" />
      <span ref="bola" class="lcv__sombra lcv__sombra--bola" aria-hidden="true" />
      <span class="lcv__peca lcv__peca--e" aria-hidden="true" />
      <span class="lcv__peca lcv__peca--meio" aria-hidden="true" />
      <span class="lcv__peca lcv__peca--d" aria-hidden="true" />
      <span class="lcv__txt" aria-hidden="true">Pergunte à Aportou</span>
      <span class="lcv__marca" aria-hidden="true"><MarcaCorte :largura="16" cor="var(--nu-blue-on-dark)" /></span>
    </button>
  </div>
</template>

<style scoped>
/* ——— o lançador ——— */
.lcv {
  --lcv-h: 52px;
  /* atrás do cartão do ativo (48): ao ceder o canto, a pílula sobe por trás dele */
  position: fixed; z-index: 47; right: 16px; bottom: 16px; height: var(--lcv-h);
  pointer-events: none;
  transform: translate(var(--lcv-dx, 0px), var(--lcv-dy, 0px));
  transition: transform 360ms var(--nu-ease-saida), opacity var(--nu-dur-media) var(--nu-ease-cor);
  animation: lcv-chega 420ms var(--nu-ease-saida) 400ms backwards;
}
@keyframes lcv-chega { from { opacity: 0; transform: translate(var(--lcv-dx, 0px), calc(var(--lcv-dy, 0px) + 10px)); } }
.lcv--fora, .lcv--painel { opacity: 0; }
.lcv--fora .lcv__botao, .lcv--painel .lcv__botao { pointer-events: none !important; }
/* sair do caminho do painel é rápido; voltar acende no fim da forma (ChatCanto.aoFechar).
   Apagado, o lançador muda de lugar e de forma sem transição (ninguém vê). */
.lcv--painel { transition: opacity 120ms var(--nu-ease-cor); }
.lcv--painel :is(.lcv__peca, .lcv__sombra, .lcv__txt) { transition: none; }

.lcv__botao {
  position: relative; display: flex; align-items: center; height: var(--lcv-h); margin: 0; padding: 0 var(--lcv-h) 0 20px;
  border: 0; background: transparent; cursor: pointer; pointer-events: auto; font: inherit; color: var(--nu-ink);
  -webkit-tap-highlight-color: transparent;
}
.lcv__botao:focus-visible { outline: none; }

/* o fundo branco em três peças: a tampa esquerda, o meio e a tampa direita (a bolinha) */
.lcv__peca, .lcv__sombra { position: absolute; top: 0; height: var(--lcv-h); background: var(--nu-white); pointer-events: none; }
.lcv__peca--e, .lcv__peca--d { width: var(--lcv-h); border-radius: 50%; }
.lcv__peca--e { left: 0; }
.lcv__peca--d { right: 0; }
.lcv__peca--meio { left: calc(var(--lcv-h) / 2); right: calc(var(--lcv-h) / 2); transform-origin: 100% 50%; }
/* as sombras de folha, uma da pílula e uma da bolinha, trocam por opacidade */
.lcv__sombra { background: var(--nu-white); }
.lcv__sombra--pilula { left: 0; right: 0; border-radius: var(--nu-r-pill); box-shadow: var(--nu-cartao-sombra-folha); }
.lcv__sombra--bola { right: 0; width: var(--lcv-h); border-radius: 50%; box-shadow: var(--nu-cartao-sombra-folha); opacity: 0; }

.lcv__txt {
  position: relative; z-index: 1; padding-right: 6px; white-space: nowrap;
  font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: -0.005em;
}
.lcv__marca {
  position: absolute; z-index: 1; right: 8px; top: 8px; width: 36px; height: 36px; border-radius: 50%;
  display: grid; place-items: center; background: var(--nu-ink);
  transition: transform var(--nu-dur-rapida) var(--nu-ease-saida);
}

/* o anel da caixa de conversa (o fio que gira) e o brilho por baixo: só no hover e no foco */
.lcv__anel {
  position: absolute; inset: -1.5px; border-radius: var(--nu-r-pill); overflow: hidden; opacity: 0;
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.lcv__giro {
  position: absolute; left: 50%; top: 50%; width: 600px; height: 600px; margin: -300px 0 0 -300px; background: var(--nu-conversa-anel);
  animation: nu-cvspin 7s linear infinite; animation-play-state: paused;
}
.lcv__brilho {
  position: absolute; left: 24px; right: 24px; top: 18px; bottom: -6px; border-radius: var(--nu-r-pill); pointer-events: none;
  background: var(--nu-conversa-brilho); filter: blur(22px); opacity: 0;
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.lcv__botao:is(:hover, :focus-visible) .lcv__anel { opacity: 1; }
.lcv__botao:is(:hover, :focus-visible) .lcv__giro { animation-play-state: running; }
.lcv__botao:hover .lcv__brilho { opacity: .5; }
.lcv__botao:focus-visible .lcv__sombra--pilula { box-shadow: var(--nu-cartao-sombra-folha), var(--nu-conversa-foco); }
.lcv__botao:active .lcv__marca { transform: scale(.94); }

/* as peças andam (transform) no mesmo tempo da subida */
.lcv__peca, .lcv__sombra, .lcv__txt {
  transition: transform 360ms var(--nu-ease-saida), opacity 200ms var(--nu-ease-cor);
}

/* ——— a bolinha: o meio encolhe para a direita, a tampa esquerda anda até a direita, o texto sai ——— */
.lcv--bolinha .lcv__peca--meio { transform: scaleX(0); }
.lcv--bolinha .lcv__peca--e { transform: translateX(calc(var(--lcv-w) - var(--lcv-h))); }
.lcv--bolinha .lcv__txt { opacity: 0; transform: translateX(12px); }
.lcv--bolinha .lcv__sombra--pilula { opacity: 0; transform: scaleX(.4); transform-origin: 100% 50%; }
.lcv--bolinha .lcv__sombra--bola { opacity: 1; }
.lcv--bolinha .lcv__anel, .lcv--bolinha .lcv__brilho { display: none; }
/* só a bolinha recebe o toque */
.lcv--bolinha .lcv__botao { pointer-events: none; }
.lcv--bolinha .lcv__marca, .lcv--bolinha .lcv__sombra--bola { pointer-events: auto; }
.lcv--bolinha .lcv__botao:focus-visible .lcv__sombra--bola { box-shadow: var(--nu-cartao-sombra-folha), 0 0 0 3px var(--nu-blue); }

/* ——— celular: só a bolinha, acima da barra de baixo ——— */
@media (max-width: 1023px) {
  .lcv { bottom: calc(64px + env(safe-area-inset-bottom) + 16px); }
  .lcv__txt { display: none; }
  .lcv__botao { padding: 0; width: var(--lcv-h); }
  .lcv__peca--e, .lcv__peca--meio, .lcv__sombra--pilula { display: none; }
  /* o alvo de toque passa de 44px: a bolinha tem 52 */
}

/* ——— a forma do abrir e do fechar ——— */
.lcv-forma { display: none; position: fixed; z-index: 46; pointer-events: none; contain: layout; }
.lcv-forma > span { position: absolute; background: var(--nu-white); transform-origin: 0 0; will-change: transform; }
.lcv-forma__h { left: 0; right: 0; top: 26px; bottom: 26px; }
.lcv-forma__v { left: 26px; right: 26px; top: 0; bottom: 0; }
.lcv-forma__c { width: 52px; height: 52px; border-radius: 50%; }
.lcv-forma__c--te { left: 0; top: 0; }
.lcv-forma__c--td { right: 0; top: 0; }
.lcv-forma__c--be { left: 0; bottom: 0; }
.lcv-forma__c--bd { right: 0; bottom: 0; }
.lcv-forma__sombra {
  inset: 0; border-radius: var(--nu-r-pill); background: transparent !important;
  box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 30px 80px -24px rgba(12, 21, 36, .45), 0 10px 24px -12px rgba(12, 21, 36, .2);
}

@media (prefers-reduced-motion: reduce) {
  .lcv, .lcv--painel, .lcv__peca, .lcv__sombra, .lcv__txt, .lcv__marca { transition: opacity 150ms linear; }
  .lcv { animation: none; }
}
</style>
