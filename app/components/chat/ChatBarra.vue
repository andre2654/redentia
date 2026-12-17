<script setup lang="ts">
// A barra de pergunta flutuante (02/11/2026, pedido do dono: "um input parecido
// com o que tinha na home, no canto inferior, que dá sugestões; pressionado,
// vai para uma tela na direita"). Fica no pé de toda página do layout padrão,
// no centro, e some no login, no quiz da assinatura, na /busca e enquanto o
// painel está aberto (o painel tem o próprio campo): utils/chat-painel.ts.
//
// No foco, as sugestões sobem acima da barra, conforme a página (no /asset/X,
// perguntas sobre X). Enter ou a seta: abre o painel com a pergunta (quem não
// entrou vai ao login e volta com a pergunta, ChatPainel).
//
// A cara é o input mágico da Aportou (11/11/2026): o anel cobalto, céu, sálvia
// e areia (ChatPilula), o corte azul do "t" como ícone, o envio no círculo
// cobalto. No foco a barra cresce de 58 para 62px, o anel corre mais rápido
// (7s → 4s) e as sugestões viram chips brancos com sombra, soltos acima dela.
//
// O fim da página nunca fica embaixo dela: o layout soma a altura da barra ao
// pé do rodapé (html.nu-chat-barra, estilo global abaixo).
//
// Um herói que precisa da dobra inteira (o filme da home do visitante,
// HomeFilme; dono, 13/11/2026) marca o <html> com data-chat-barra="fora"
// enquanto a barra ficaria em cima dele: ela desce e some, e volta quando a
// página rola. Com o foco dentro (alguém chegou nela pelo teclado), ela fica.
//
// Robustez (11/11/2026): nada passa do ponto. A cápsula do celular abre na
// curva do que muda de lugar (--nu-ease-troca), sem a mola que quicava; as
// trocas da marca pelos botões e das sugestões usam os tempos dos tokens; os
// chips de sugestão flutuam com a sombra de cartão (--nu-shadow-card).
//
// No foco, a marca dá lugar a dois botões (dono, 02/11/2026): expandir abre o
// painel como está; conversa abre o painel já nas conversas anteriores (só
// para quem entrou). A troca é uma mola: a marca gira e some, os botões
// crescem um depois do outro.
//
// No celular (dono, 02/11/2026: "fica encapsulado e mostra uma animação só pra
// mostrar que é um input; quando clicar já foca"), a barra em repouso é uma
// cápsula estreita no centro, com a pergunta se escrevendo sozinha no
// placeholder. O toque cai no próprio campo (o foco é nativo, o teclado abre
// no mesmo gesto) e a cápsula se abre em mola até a largura toda.
import { barraVisivel, rotaDeConversa, sugestoesDaRota, tickerDaRota } from '~/utils/chat-painel'

const route = useRoute()
const rotaChat = computed(() => rotaDeConversa(route.path, route.query.ticker))
const painel = useChatPainel()
const { isAuthenticated } = useAuthState()

const visivel = computed(() => barraVisivel(route.path, painel.aberto.value))
const { assunto, grafico, secao } = useAssuntoCarteira()
const graficoAtual = computed(() => route.path === '/carteira' && secao.value === 'hoje' ? grafico.value : null)
const simular = computed(() => route.path === '/simulacao')
const teto = computed(() => rotaChat.value.startsWith('/calculadora/preco-teto/') && tickerDaRota(rotaChat.value))
const leitura = computed(() => teto.value
  ? { convite: 'Pergunte sobre ' + teto.value, perguntas: sugestoesDaRota(rotaChat.value) }
  : simular.value
  ? { convite: 'Sobre a simulação', perguntas: sugestoesDaRota(rotaChat.value) }
  : route.path === '/carteira' ? assunto.value : undefined)
const sugestoes = computed(() => leitura.value?.perguntas ?? sugestoesDaRota(rotaChat.value).slice(0, 4))

// Estas duas telas têm controles até a última linha, inclusive no meio da leitura.
const comBase = computed(() => !!teto.value || isAuthenticated.value && (route.path === '/' || route.path === '/carteira' || simular.value))

const PADRAO = 'Pergunte à Aportou'

/* ——— ao lado do cartão de um ativo (dono, 12/11/2026: "deixar o input ali de ladinho") ———
   Com o cartão do espiar aberto no computador, a barra desliza para baixo dele,
   na largura dele, e pergunta sobre o ativo; fechou, ela volta ao centro. Quem
   decide é o EspiarAtivo (aoLado e geometria); aqui só se segue. */
const espiar = useEspiarAtivo()
const aoLado = computed(() => espiar.aoLado.value && !!espiar.ticker.value && !!espiar.geometria.value)
const estiloAoLado = computed(() => {
  const g = espiar.geometria.value
  return aoLado.value && g ? { left: `calc(100% - ${g.direita}px - ${g.largura}px)`, width: `${g.largura}px`, transform: 'none' } : undefined
})
const rotulo = computed(() => (aoLado.value ? `Pergunte sobre ${espiar.ticker.value}` : leitura.value?.convite ?? PADRAO))

const texto = ref('')
const focado = ref(false)
const ativa = ref(-1)
const campo = ref<HTMLInputElement | null>(null)
const raiz = ref<HTMLElement | null>(null)
const listaId = useId()

/* ——— a cápsula do celular ——— */
const movel = ref(false)
// Nas duas telas da conta, o campo mantém a mesma altura ao digitar.
// As perguntas contextuais ficam no painel, sem uma segunda linha sobre a leitura.
const baseMovel = computed(() => movel.value && comBase.value)
const mostrarSugestoes = computed(() => !aoLado.value && !baseMovel.value && focado.value && !texto.value.trim() && sugestoes.value.length > 0)
const recolhida = computed(() => movel.value && !focado.value && !texto.value)
// Em navegadores que mantêm o layout ao abrir o teclado, só a janela visual encolhe.
// Se o navegador já redimensionou a página, a diferença é zero.
const teclado = ref(0)
watch(() => focado.value && movel.value && visivel.value && !simular.value, (ativo, _, limpar) => {
  if (!ativo || !window.visualViewport) return
  const vv = window.visualViewport
  function ajustar() {
    teclado.value = vv.scale === 1 ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0
  }
  ajustar()
  vv.addEventListener('resize', ajustar)
  vv.addEventListener('scroll', ajustar)
  limpar(() => {
    vv.removeEventListener('resize', ajustar)
    vv.removeEventListener('scroll', ajustar)
    teclado.value = 0
  })
})

const dica = ref(PADRAO)
let relogio: ReturnType<typeof setTimeout> | null = null
let mq: MediaQueryList | null = null
let semMovimento = false

function pararDica() {
  if (relogio) clearTimeout(relogio)
  relogio = null
  dica.value = PADRAO
}
// escreve e apaga, uma frase por vez: o padrão, depois as sugestões da página
function rodarDica() {
  pararDica()
  if (!recolhida.value || semMovimento || baseMovel.value) return
  // só frase que cabe inteira na cápsula (medida na fonte do campo): cortada
  // no meio, a frase não convida
  const t = tickerDaRota(rotaChat.value)
  const candidatas = [...(t ? [`E a ${t}, hoje?`, `Fale da ${t}`] : []), ...sugestoes.value, 'Como foi a bolsa?', 'Pergunte de um ativo']
  const frases = [PADRAO, ...[...new Set(candidatas.filter(cabeNoCampo))].slice(0, 2)]
  let f = 0
  let n = PADRAO.length
  let apagando = false
  const passo = () => {
    if (!recolhida.value) { pararDica(); return }
    const alvo = frases[f]!
    if (!apagando) {
      n++
      dica.value = alvo.slice(0, n)
      if (n >= alvo.length) { apagando = true; relogio = setTimeout(passo, 2400); return }
      relogio = setTimeout(passo, 55)
    }
    else {
      n--
      dica.value = alvo.slice(0, Math.max(n, 0))
      if (n <= 0) { apagando = false; f = (f + 1) % frases.length; relogio = setTimeout(passo, 380); return }
      relogio = setTimeout(passo, 26)
    }
  }
  dica.value = PADRAO
  relogio = setTimeout(() => { apagando = true; passo() }, 2600)
}
let regua: CanvasRenderingContext2D | null = null
function cabeNoCampo(s: string): boolean {
  const el = campo.value
  if (!el) return false
  regua ??= document.createElement('canvas').getContext('2d')
  if (!regua) return s.length <= 18
  const cs = getComputedStyle(el)
  // o placeholder da cápsula é 600 (mais largo que o campo, 500)
  regua.font = `600 ${cs.fontSize} ${cs.fontFamily}`
  return regua.measureText(s).width <= el.clientWidth - 6
}
// No Início a ação da conversa pode coincidir com o campo. Medimos a posição
// de repouso (offsetTop ignora a translação da barra escondida), evitando que
// esconder a barra provoque outra medição que a traga de volta.
const cobreAcao = ref(false)
watch([raiz, () => route.path, isAuthenticated], ([barra, caminho, logado], _, limpar) => {
  cobreAcao.value = false
  if (!barra || caminho !== '/' || logado) return
  let quadro = 0
  function medir() {
    quadro = 0
    const acao = document.querySelector('[data-acao-whatsapp]')?.getBoundingClientRect()
    if (!acao || !barra || !acao.width) { cobreAcao.value = false; return }
    const topo = barra.offsetTop
    const centro = barra.offsetLeft
    const metade = barra.offsetWidth / 2
    cobreAcao.value = acao.top < topo + barra.offsetHeight && acao.bottom > topo
      && acao.left < centro + metade && acao.right > centro - metade
  }
  function agendar() { if (!quadro) quadro = requestAnimationFrame(medir) }
  const tamanhos = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(agendar) : undefined
  tamanhos?.observe(barra)
  tamanhos?.observe(document.body)
  window.addEventListener('resize', agendar)
  window.addEventListener('scroll', agendar, { passive: true })
  medir()
  limpar(() => {
    cancelAnimationFrame(quadro)
    tamanhos?.disconnect()
    window.removeEventListener('resize', agendar)
    window.removeEventListener('scroll', agendar)
  })
}, { flush: 'post' })

function lerTela() { movel.value = !!mq?.matches }
onMounted(() => {
  mq = window.matchMedia('(max-width: 760px)')
  semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lerTela()
  mq.addEventListener('change', lerTela)
})
onBeforeUnmount(() => {
  mq?.removeEventListener('change', lerTela)
  pararDica()
})
watch([recolhida, baseMovel, rotaChat], ([r]) => { if (r) rodarDica(); else pararDica() })

function perguntar(q?: string) {
  const t = (q ?? texto.value).trim()
  texto.value = ''
  ativa.value = -1
  focado.value = false
  campo.value?.blur()
  // ao lado do cartão de um ativo, a pergunta leva o ativo anexado (sem texto, a
  // seta abre o painel já com ele, como o "Perguntar sobre X" do cartão fazia)
  const ativo = aoLado.value ? espiar.contextoParaChat(route.path) : graficoAtual.value
  if (ativo && !t) { painel.abrir(undefined, [ativo]); return }
  // sem texto, a seta abre o painel vazio (com as sugestões dele); sem conta,
  // a pergunta abre a folha de cadastro (useChatPainel.perguntar)
  painel.perguntar(t, ativo ? [ativo] : [])
}

function sairDaBarra() {
  texto.value = ''
  ativa.value = -1
  focado.value = false
  campo.value?.blur()
}
function expandir() {
  const alvo = aoLado.value ? espiar.contextoParaChat(route.path) : graficoAtual.value
  if (alvo) painel.anexar(alvo)
  if (texto.value.trim()) {
    painel.preencher(texto.value)
    sairDaBarra()
    return
  }
  sairDaBarra()
  painel.abrir()
}
function abrirConversas() {
  if (texto.value.trim()) painel.preencher(texto.value)
  sairDaBarra()
  painel.abrirConversas()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') { campo.value?.blur(); return }
  if (!mostrarSugestoes.value) return
  const n = sugestoes.value.length
  // as sugestões são chips em linha: as setas dos dois eixos andam por elas
  // (o campo está vazio enquanto elas aparecem, não há cursor para mover)
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); ativa.value = ativa.value <= 0 ? n - 1 : ativa.value - 1 }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); ativa.value = ativa.value >= n - 1 ? 0 : ativa.value + 1 }
  else if (e.key === 'Enter' && ativa.value >= 0) { e.preventDefault(); perguntar(sugestoes.value[ativa.value]) }
}

// o foco sai da barra inteira (não só do campo) para fechar as sugestões:
// clicar numa sugestão não pode fechá-las antes do clique valer
function onFocusOut(e: FocusEvent) {
  const para = e.relatedTarget as Node | null
  if (para && raiz.value?.contains(para)) return
  focado.value = false
  ativa.value = -1
}

// a folga no fim da página acompanha a barra (o layout lê a classe no <html>)
useHead(() => ({ htmlAttrs: {
  class: visivel.value ? 'nu-chat-barra' : '',
  ...(cobreAcao.value ? { 'data-chat-barra': 'fora' } : {}),
} }))
</script>

<template>
  <Transition name="cba">
    <div v-if="visivel" ref="raiz" class="cba" :class="{ 'cba--base': comBase, 'cba--capsula': recolhida, 'cba--foco': focado, 'cba--ao-lado': aoLado }" :style="[estiloAoLado, teclado ? { bottom: (teclado + 8) + 'px' } : undefined]" @focusout="onFocusOut">
      <Transition name="cba-sug">
        <ul v-if="mostrarSugestoes" :id="listaId" class="cba__sugs" role="listbox" aria-label="Sugestões de pergunta">
          <li v-for="(s, k) in sugestoes" :key="s" role="presentation" :style="{ '--k': k }">
            <button
              :id="`${listaId}-${k}`" type="button" role="option" class="cba__sug" :class="{ 'cba__sug--ativa': k === ativa }"
              :aria-selected="k === ativa" tabindex="-1"
              @mousedown.prevent @click="perguntar(s)" @mouseenter="ativa = k" @mouseleave="ativa = -1"
            >{{ s }}</button>
          </li>
        </ul>
      </Transition>

      <form class="cba__form" role="search" :aria-label="rotulo" @submit.prevent="perguntar()">
        <ChatPilula :aceso="focado || !!texto">
          <div class="cba__linha" @click="campo?.focus()">
            <span class="cba__lado" :class="{ 'cba__lado--aberto': focado, 'cba__lado--dois': focado && isAuthenticated }">
              <MarcaCorte :largura="26" class="cba__marca" />
              <button
                type="button" class="cba__acao" style="--i: 0" aria-label="Abrir o chat" title="Abrir o chat"
                :tabindex="focado ? 0 : -1" @mousedown.prevent @click.stop="expandir"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" /></svg>
              </button>
              <button
                v-if="isAuthenticated" type="button" class="cba__acao" style="--i: 1" aria-label="Suas conversas" title="Suas conversas"
                :tabindex="focado ? 0 : -1" @mousedown.prevent @click.stop="abrirConversas"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z" /><path d="M9 11h6M9 14.5h3.5" /></svg>
              </button>
            </span>
            <input
              ref="campo" v-model="texto" class="cba__campo" type="text" enterkeyhint="send" autocomplete="off"
              :placeholder="baseMovel && focado ? 'Pergunte…' : movel && !leitura ? dica : rotulo" :aria-label="rotulo"
              role="combobox" :aria-expanded="mostrarSugestoes" :aria-controls="listaId" aria-autocomplete="list"
              :aria-activedescendant="mostrarSugestoes && ativa >= 0 ? `${listaId}-${ativa}` : undefined"
              @focus="focado = true" @keydown="onKey"
            >
            <button type="submit" class="cba__enviar" :tabindex="recolhida ? -1 : 0" aria-label="Perguntar">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5" /><path d="M6 11l6-6 6 6" /></svg>
            </button>
          </div>
        </ChatPilula>
      </form>
    </div>
  </Transition>
</template>

<style scoped>
.cba {
  position: fixed; z-index: 45; left: 50%; bottom: calc(20px + env(safe-area-inset-bottom));
  width: min(560px, calc(100% - 32px)); transform: translateX(-50%);
  /* do centro para baixo do cartão do ativo (e de volta): a curva do que muda de lugar */
  transition: left var(--nu-dur-lenta) var(--nu-ease-troca), width var(--nu-dur-lenta) var(--nu-ease-troca), transform var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-media) var(--nu-ease-cor);
}
@media (prefers-reduced-motion: reduce) {
  .cba { transition: none; }
}
.cba__form { --cpi-raio: 999px; }
/* 58px em repouso; no foco cresce para 62 (o input mágico do quadro) */
.cba__linha {
  display: flex; align-items: center; gap: 12px; height: 58px; padding: 0 9px 0 20px; cursor: text;
  transition: height var(--nu-dur-media) var(--nu-ease-saida), padding var(--nu-dur-media) var(--nu-ease-saida);
}
.cba--foco .cba__linha { height: 62px; padding-right: 10px; }
.cba__marca { flex-shrink: 0; display: block; }

/* o lado esquerdo: o corte em repouso; no foco, os dois botões (mola) */
.cba__lado {
  --mola: var(--nu-ease-saida);
  position: relative; flex-shrink: 0;
  width: 26px; height: 38px; margin-left: 0;
  transition: width var(--nu-dur-lenta) var(--nu-ease-troca), margin-left var(--nu-dur-lenta) var(--nu-ease-troca);
}
.cba__lado--aberto { width: 38px; margin-left: -8px; }
.cba__lado--dois { width: 80px; }
.cba__lado .cba__marca {
  position: absolute; left: 0; top: 8px;
  transition: transform var(--nu-dur-lenta) var(--mola), opacity var(--nu-dur-rapida) var(--nu-ease-cor);
}
.cba__lado--aberto .cba__marca { transform: rotate(-90deg) scale(.2); opacity: 0; }
.cba__acao {
  position: absolute; top: 0; left: calc(var(--i) * 42px);
  width: 38px; height: 38px; border: 0; border-radius: 50%; padding: 0; cursor: pointer;
  display: grid; place-items: center; background: var(--nu-cream-2); color: var(--nu-ink);
  opacity: 0; transform: scale(.4) rotate(-20deg); pointer-events: none;
  transition: transform var(--nu-dur-lenta) var(--mola), opacity var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
  transition-delay: 0s;
}
.cba__lado--aberto .cba__acao {
  opacity: 1; transform: none; pointer-events: auto;
  transition-delay: calc(60ms + var(--i) * var(--nu-passo-cascata)), calc(60ms + var(--i) * var(--nu-passo-cascata)), 0s, 0s;
}
.cba__acao:hover { background: var(--nu-ink); color: var(--nu-white); }
.cba__acao:active { transform: scale(.92); transition-duration: var(--nu-dur-rapida); }
@media (prefers-reduced-motion: reduce) {
  .cba__lado, .cba__lado .cba__marca, .cba__acao, .cba__linha { transition-duration: .01ms !important; transition-delay: 0s !important; }
}
.cba__campo {
  flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; font: inherit;
  color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-medio); caret-color: var(--nu-blue);
}
/* o anel é o foco do campo: o contorno global não entra por cima dele */
.cba__campo:focus-visible { outline: 0; }
.cba__campo::placeholder { color: var(--nu-gray); font-weight: var(--nu-w-medio); opacity: 1; }
/* o envio: o círculo cobalto com a seta para cima, sempre */
.cba__enviar {
  flex-shrink: 0; width: 40px; height: 40px; border: 0; border-radius: 50%; padding: 0; cursor: pointer;
  display: grid; place-items: center; background: var(--nu-blue); color: var(--nu-white);
  transition: transform var(--nu-dur-rapida) var(--nu-ease-saida), background-color var(--nu-dur-media) var(--nu-ease-cor), width var(--nu-dur-media) var(--nu-ease-saida), height var(--nu-dur-media) var(--nu-ease-saida);
}
.cba--foco .cba__enviar { width: 42px; height: 42px; }
.cba__enviar:hover { background: var(--nu-blue-hover); }
.cba__enviar:hover svg { animation: cba-seta var(--nu-dur-lenta) var(--nu-ease-troca); }
.cba__enviar:active { transform: scale(.94); }

/* as sugestões: chips brancos com sombra, soltos acima da barra */
.cba__sugs {
  position: absolute; left: 50%; bottom: calc(100% + 14px); transform: translateX(-50%);
  width: max-content; max-width: min(760px, calc(100vw - 24px));
  list-style: none; margin: 0; padding: 0;
  display: flex; flex-wrap: wrap; justify-content: center; gap: 8px;
}
.cba__sugs li { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata)); }
/* os chips flutuam sobre a página: o branco com a sombra de cartão (fio de 1px e camadas que somem) */
.cba__sug {
  display: inline-flex; align-items: center; min-height: 44px; max-width: 100%; padding: 8px 16px;
  border: 0; border-radius: 22px; background: var(--nu-white); cursor: pointer; text-align: left;
  color: var(--nu-ink); font: inherit; font-size: 14.5px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); line-height: 1.3;
  box-shadow: var(--nu-shadow-card);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida);
}
/* a escolhida vira cobalto: os chips flutuam sobre qualquer fundo, e o carvão sumiria nas seções escuras */
.cba__sug--ativa { background: var(--nu-blue); color: var(--nu-white); transform: translateY(-2px); }
.cba__sug:active { transform: scale(.98); transition-duration: var(--nu-dur-rapida); }

@keyframes cba-seta {
  0% { transform: translateY(0); }
  50% { transform: translateY(-120%); opacity: 0; }
  51% { transform: translateY(120%); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}

/* a barra chega subindo; sai mais rápido do que chega */
.cba-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.cba-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-cor); }
.cba-enter-from, .cba-leave-to { opacity: 0; transform: translate(-50%, 16px); }
.cba-sug-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida); }
.cba-sug-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.cba-sug-enter-from, .cba-sug-leave-to { opacity: 0; transform: translate(-50%, 8px); }

@media (max-width: 760px) {
  .cba {
    bottom: calc(12px + env(safe-area-inset-bottom)); width: calc(100% - 24px);
    transition: width var(--nu-dur-lenta) var(--nu-ease-troca), transform var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-media) var(--nu-ease-cor);
  }
  .cba__linha { height: 52px; padding-left: 16px; gap: 10px; }
  .cba--foco .cba__linha { height: 56px; }
  /* 16px no campo: abaixo disso o iOS dá zoom no foco */
  .cba__campo { font-size: 16px; text-overflow: ellipsis; }
  .cba__enviar { transition: transform var(--nu-dur-lenta) var(--nu-ease-saida), opacity var(--nu-dur-media) var(--nu-ease-cor), width var(--nu-dur-lenta) var(--nu-ease-troca), background-color var(--nu-dur-media) var(--nu-ease-cor); }
  .cba__sugs { justify-content: flex-start; width: 100%; max-width: 100%; }

  /* em repouso: a cápsula, estreita, com a pergunta se escrevendo */
  .cba--capsula { width: min(280px, calc(100% - 24px)); }
  .cba--capsula .cba__linha { height: 48px; padding-right: 16px; }
  .cba--capsula .cba__campo::placeholder { color: var(--nu-ink); }
  .cba--capsula .cba__enviar { width: 0; opacity: 0; transform: scale(.3); pointer-events: none; }

  /* Só o campo ocupa a área de toque. As laterais continuam livres para a página. */
  .cba.cba--base {
    --margem: max(14px, env(safe-area-inset-left), env(safe-area-inset-right));
    width: min(520px, 100% - 2 * var(--margem));
  }
  .cba--base :deep(.cpi) { --cpi-fio: 2px; }
  .cba--base :deep(.cpi__brilho) { display: none; }
  .cba--base .cba__linha { height: 48px; padding: 0 4px 0 16px; gap: 8px; }
  .cba--base .cba__marca { top: 11px; }
  .cba--base .cba__lado { height: 44px; }
  .cba--base .cba__lado--dois { width: 90px; }
  .cba--base .cba__acao { width: 44px; height: 44px; left: calc(var(--i) * 46px); }
  .cba--base .cba__enviar { width: 44px; height: 44px; }
  .cba--base.cba--capsula .cba__enviar { display: none; }
}
@media (max-width: 760px) and (prefers-reduced-motion: reduce) {
  .cba, .cba__enviar { transition: none; }
}
</style>

<style>
/* A folga no fim da página: o rodapé (carvão) cresce a altura da barra, e
   páginas sem rodapé ganham a folga no próprio shell. Assim o fim do conteúdo
   nunca fica escondido atrás da barra. */
html.nu-chat-barra .nu-shell > footer { padding-bottom: calc(98px + env(safe-area-inset-bottom)); }
html.nu-chat-barra .nu-shell:not(:has(> footer)) { padding-bottom: calc(98px + env(safe-area-inset-bottom)); }
/* 48px de campo + 4px de anel + 12px até a área de gesto + 4px de folga.
   A mesma reserva orienta o gráfico e o deslocamento de foco/âncoras. */
@media (max-width: 760px) {
  html:has(.cba--base) {
    --nu-base-pergunta: calc(68px + env(safe-area-inset-bottom));
    scroll-padding-bottom: calc(var(--nu-base-pergunta) + 12px);
  }
}
/* O foco do próprio chat e o cartão lateral de ativo continuam válidos.
   Recolher sem desmontar mantém o rascunho e remove os controles da tabulação. */
html.nu-chat-barra { scroll-padding-bottom: calc(98px + env(safe-area-inset-bottom)); }
/* No formulário, a conversa vem logo após os ajustes, sem cobrir a régua. */
.nu-shell:has(.sim__wiz) > .cba:not(.cba--ao-lado) {
  position: relative; left: auto; bottom: auto; transform: none; align-self: center;
  margin: 0 auto 36px;
}
.nu-shell:has(.sim__wiz) > footer { order: 1; }
html.nu-chat-barra .nu-shell:has(.sim__wiz) > footer { padding-bottom: env(safe-area-inset-bottom); }

body:has(.sim__wiz--film, dialog[open], [aria-modal="true"], [role="dialog"]:not([aria-modal]), [data-topo-painel]) .cba,
body:has(:is(input, textarea, select, [contenteditable="true"]):focus:not(.cba *)) .cba,
body:has(.esp) .cba:not(.cba--ao-lado) {
  visibility: hidden; opacity: 0; pointer-events: none;
}
/* Fora da frente de um herói que precisa da dobra inteira (o filme da home do visitante): a barra desce e some, e
   volta quando a página rola. Com o foco dentro ela fica (o teclado chega nela de qualquer jeito). Fica neste bloco
   sem escopo de propósito: o `:global(html[...]) .cba` do Vue descartaria o resto do seletor */
html[data-chat-barra='fora'] .cba:not(:focus-within) { opacity: 0; transform: translate(-50%, calc(100% + 24px)); pointer-events: none; }
</style>
