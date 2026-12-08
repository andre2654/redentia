<script setup lang="ts">
// Demo cinematográfica do hero /mcp (direção do dono 2026-07-17): um "filme"
// em loop no lado direito do hero — o cursor entra, clica no Claude num
// mini-dock, a janela de chat abre, a pergunta sobre a carteira é digitada,
// enviada, o Claude CHAMA a Redentia (chip de tool com pulso + glow mint) e a
// resposta streama com dados reais. Mesma disciplina do NuMarketReading:
// SSR renderiza o frame inicial sem timers, a animação nasce no onMounted e
// morre no unmount; prefers-reduced-motion mostra a cena final estática.
//
// ROBUSTEZ (11/11/2026): o filme anda nas curvas do site. A janela abre na
// curva de saída (sem o quique de antes), o cursor viaja na de troca em
// --nu-dur-entrada (chega antes de cada clique do roteiro: as janelas do
// roteiro têm 700ms ou mais) e o resto em token. O roteiro (os tempos do JS)
// e o texto não mudam.
//
// Conteúdo/estilo do chat = o contrato visual do MCP (nasceu do mockup do
// antigo pop-up de anúncio, removido em 15/10/2026): card creme, header
// Claude + badge, bolha do usuário, chip mono `aportou · get_portfolio` (o
// nome que a pessoa dá ao conector, com o corte da marca),
// resposta com números em destaque.

type Phase = 'dock' | 'to-icon' | 'click' | 'open' | 'typing' | 'to-send' | 'send' | 'tool' | 'answer' | 'hold'

const QUESTION = 'Como está a minha carteira hoje?'
// resposta em segmentos: streama em blocos, como um LLM de verdade
const ANSWER_PARTS = [
  'Você tem R$ 84.732, alta de +0,91% hoje. ',
  'O maior peso é PETR4 (18%), ',
  'que se aproxima do seu preço-teto de R$ 42.',
]

const phase = ref<Phase>('dock')
const typed = ref('')
const answerN = ref(0) // quantos segmentos da resposta já entraram

const windowOpen = computed(() => !['dock', 'to-icon', 'click'].includes(phase.value))
const sent = computed(() => ['send', 'tool', 'answer', 'hold'].includes(phase.value))
const toolVisible = computed(() => ['tool', 'answer', 'hold'].includes(phase.value))
const toolDone = computed(() => ['answer', 'hold'].includes(phase.value))
// cursor participa até o clique de enviar; depois sai de cena (foco no chat)
const cursorGone = computed(() => ['tool', 'answer', 'hold'].includes(phase.value))

let timers: ReturnType<typeof setTimeout>[] = []
let typer: ReturnType<typeof setInterval> | null = null
function later(ms: number, fn: () => void) {
  timers.push(setTimeout(fn, ms))
}
function clearAll() {
  timers.forEach(clearTimeout)
  timers = []
  if (typer) { clearInterval(typer); typer = null }
}

function play() {
  clearAll()
  phase.value = 'dock'
  typed.value = ''
  answerN.value = 0

  later(700, () => { phase.value = 'to-icon' })
  later(1800, () => { phase.value = 'click' })
  later(2200, () => { phase.value = 'open' })
  later(3000, () => {
    phase.value = 'typing'
    let i = 0
    typer = setInterval(() => {
      i++
      typed.value = QUESTION.slice(0, i)
      if (i >= QUESTION.length && typer) { clearInterval(typer); typer = null }
    }, 46)
  })
  const afterTyping = 3000 + QUESTION.length * 46 + 400
  later(afterTyping, () => { phase.value = 'to-send' })
  later(afterTyping + 900, () => { phase.value = 'send' })
  later(afterTyping + 1500, () => { phase.value = 'tool' })
  later(afterTyping + 3400, () => {
    phase.value = 'answer'
    answerN.value = 1
    later(500, () => { answerN.value = 2 })
    later(1000, () => { answerN.value = 3 })
  })
  later(afterTyping + 5100, () => { phase.value = 'hold' })
  later(afterTyping + 8600, play) // reinicia o filme
}

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    // cena final estática: conversa completa, sem cursor nem loop
    phase.value = 'hold'
    typed.value = ''
    answerN.value = ANSWER_PARTS.length
    return
  }
  play()
})
onBeforeUnmount(clearAll)
</script>

<template>
  <div class="mhd" aria-hidden="true">
    <!-- mini-dock: o "desktop" onde o Claude é acessado -->
    <div class="mhd__dock" :class="{ 'mhd__dock--away': windowOpen }">
      <span class="mhd__tile"><img src="/icons/logo-chatgpt.webp" alt="" width="30" height="30"></span>
      <span class="mhd__tile mhd__tile--claude" :class="{ 'mhd__tile--pressed': phase === 'click' }">
        <img src="/icons/logo-claude.webp" alt="" width="30" height="30">
        <span class="mhd__ring" :class="{ 'mhd__ring--on': phase === 'click' }" />
      </span>
      <span class="mhd__tile"><img src="/icons/logo-cursor.webp" alt="" width="30" height="30"></span>
    </div>

    <!-- janela de chat (abre com o clique) -->
    <div class="mhd__win" :class="{ 'mhd__win--open': windowOpen }">
      <div class="mhd__bar">
        <span class="mhd__dots"><i /><i /><i /></span>
        <span class="mhd__app-id">
          <img src="/icons/logo-claude.webp" alt="" width="18" height="18">
          Claude
        </span>
        <span class="mhd__model">Sonnet</span>
      </div>

      <div class="mhd__thread">
        <!-- bolha do usuário (entra no send) -->
        <div class="mhd__user" :class="{ 'mhd__user--in': sent }">{{ QUESTION }}</div>

        <!-- a chamada da Aportou: o momento do filme -->
        <div v-if="toolVisible" class="mhd__toolrow">
          <span class="mhd__tool" :class="{ 'mhd__tool--live': !toolDone }">
            <MarcaCorte :largura="14" cor="currentColor" />
            aportou · get_portfolio
            <span v-if="!toolDone" class="mhd__tool-dots"><i /><i /><i /></span>
            <svg v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11" /></svg>
          </span>
        </div>

        <!-- resposta streamada -->
        <p v-if="answerN > 0" class="mhd__answer">
          <template v-if="answerN >= 1">Você tem <strong>R$ 84.732</strong>, alta de <em>+0,91%</em> hoje. </template>
          <template v-if="answerN >= 2">O maior peso é <strong>PETR4 (18%)</strong>, </template>
          <template v-if="answerN >= 3">que se aproxima do seu preço-teto de R$ 42.</template>
          <span v-if="answerN < 3" class="mhd__caret" />
        </p>
      </div>

      <!-- input com digitação -->
      <div class="mhd__input">
        <span class="mhd__input-text">
          {{ sent ? '' : typed }}<span v-if="phase === 'typing'" class="mhd__caret" />
          <span v-if="!typed && !sent" class="mhd__placeholder">Pergunte qualquer coisa…</span>
        </span>
        <span class="mhd__send" :class="{ 'mhd__send--pressed': phase === 'send' }">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
        </span>
      </div>
    </div>

    <!-- cursor do "filme" -->
    <svg
      class="mhd__cursor" :class="[`mhd__cursor--${phase}`, { 'mhd__cursor--gone': cursorGone }]"
      width="22" height="22" viewBox="0 0 24 24" fill="none"
    >
      <path class="mhd__ponteiro" d="M5 3l14 8-6.5 1.5L9 19z" stroke-width="1.6" stroke-linejoin="round" />
    </svg>
  </div>
</template>

<style scoped>
.mhd { position: relative; width: min(480px, 100%); height: clamp(340px, 38vw, 392px); }

/* ——— dock ——— */
.mhd__dock {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  display: flex; gap: 14px; transition: opacity var(--nu-dur-lenta) var(--nu-ease-cor), transform var(--nu-dur-lenta) var(--nu-ease-saida);
}
.mhd__dock--away { opacity: 0; transform: translate(-50%, -50%) scale(.9); pointer-events: none; }
.mhd__tile {
  position: relative; width: 58px; height: 58px; border-radius: 16px; background: var(--nu-white);
  display: flex; align-items: center; justify-content: center;
  box-shadow: var(--nu-shadow-card); transition: transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.mhd__tile img { width: 30px; height: 30px; object-fit: contain; }
.mhd__tile--claude { transform: scale(1.06); }
.mhd__tile--pressed { transform: scale(.94); }
.mhd__ring {
  position: absolute; inset: -5px; border-radius: 20px; border: 2px solid var(--nu-blue);
  opacity: 0; transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor);
}
.mhd__ring--on { opacity: 1; }

/* ——— janela ——— */
.mhd__win {
  position: absolute; inset: 0;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g);
  box-shadow: var(--nu-shadow-branco);
  display: flex; flex-direction: column; overflow: hidden;
  opacity: 0; transform: scale(.94) translateY(10px);
  transition: opacity var(--nu-dur-lenta) var(--nu-ease-cor), transform var(--nu-dur-lenta) var(--nu-ease-saida);
  pointer-events: none;
}
.mhd__win--open { opacity: 1; transform: scale(1) translateY(0); }

.mhd__bar {
  display: flex; align-items: center; gap: 10px;
  padding: 13px 16px; border-bottom: 1px solid var(--nu-line-2);
}
.mhd__dots { display: flex; gap: 5px; }
.mhd__dots i { width: 9px; height: 9px; border-radius: 50%; background: var(--nu-cream-2); }
.mhd__app-id { display: inline-flex; align-items: center; gap: 7px; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.mhd__app-id img { border-radius: 4px; }
.mhd__model { margin-left: auto; background: var(--nu-cream); color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); padding: 4px 9px; border-radius: var(--nu-r-pill); }

.mhd__thread { flex: 1; padding: 18px 16px 8px; display: flex; flex-direction: column; gap: 12px; }
.mhd__user {
  align-self: flex-end; max-width: 85%;
  background: var(--nu-cream); color: var(--nu-ink);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45;
  padding: 10px 14px; border-radius: 14px 14px 4px 14px;
  opacity: 0; transform: translateY(6px);
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.mhd__user--in { opacity: 1; transform: translateY(0); }

/* chip da chamada da ferramenta: o pulso verde claro é o "chamando a Aportou" */
.mhd__toolrow { display: flex; }
.mhd__tool {
  display: inline-flex; align-items: center; gap: 7px;
  background: var(--nu-blue-bg); color: var(--nu-blue-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); padding: 7px 12px; border-radius: var(--nu-r-tag);
  animation: mhd-pop var(--nu-dur-media) var(--nu-ease-saida) both;
}
.mhd__tool--live { box-shadow: 0 0 0 0 color-mix(in srgb, var(--nu-green-soft) 65%, transparent); animation: mhd-pop var(--nu-dur-media) var(--nu-ease-saida) both, mhd-pulse calc(var(--nu-dur-lenta) * 2) var(--nu-ease-saida) var(--nu-dur-media) infinite; }
.mhd__tool-dots { display: inline-flex; gap: 3px; }
.mhd__tool-dots i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; animation: mhd-blink var(--nu-dur-respiro) var(--nu-ease-cor) infinite; }
.mhd__tool-dots i:nth-child(2) { animation-delay: var(--nu-dur-rapida); }
.mhd__tool-dots i:nth-child(3) { animation-delay: calc(var(--nu-dur-rapida) * 2); }

.mhd__answer { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.55; max-width: 95%; font-variant-numeric: tabular-nums; }
.mhd__answer strong { font-weight: var(--nu-w-forte); }
.mhd__answer em { color: var(--nu-green-text); font-style: normal; font-weight: var(--nu-w-forte); }

.mhd__input {
  display: flex; align-items: center; gap: 10px; margin: 10px 14px 14px;
  background: var(--nu-cream); border-radius: var(--nu-r-pill); padding: 11px 8px 11px 16px; min-height: 42px;
}
.mhd__input-text { flex: 1; color: var(--nu-ink); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); white-space: nowrap; overflow: hidden; }
.mhd__placeholder { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.mhd__send {
  width: 30px; height: 30px; flex-shrink: 0; border-radius: 50%;
  background: var(--nu-ink); color: var(--nu-white); display: flex; align-items: center; justify-content: center;
  transition: transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.mhd__send--pressed { transform: scale(.85); }

.mhd__caret { display: inline-block; width: 2px; height: 1em; background: var(--nu-blue); vertical-align: text-bottom; margin-left: 1px; animation: mhd-blink var(--nu-dur-respiro) step-end infinite; }

/* ——— cursor: coreografia por fase (posições em % do card) ——— */
.mhd__cursor {
  position: absolute; z-index: 3; left: 82%; top: 88%;
  transition: left var(--nu-dur-entrada) var(--nu-ease-troca), top var(--nu-dur-entrada) var(--nu-ease-troca), transform var(--nu-dur-rapida) var(--nu-ease-saida), opacity var(--nu-dur-media) var(--nu-ease-cor);
  filter: drop-shadow(0 2px 5px color-mix(in srgb, var(--nu-ink) 30%, transparent));
}
.mhd__ponteiro { fill: var(--nu-ink); stroke: var(--nu-white); }
.mhd__cursor--to-icon, .mhd__cursor--click { left: 51%; top: 52%; }
.mhd__cursor--click { transform: scale(.82); }
.mhd__cursor--open, .mhd__cursor--typing { left: 40%; top: 78%; }
.mhd__cursor--to-send, .mhd__cursor--send { left: 91%; top: 87%; }
.mhd__cursor--send { transform: scale(.82); }
.mhd__cursor--gone { opacity: 0; }

@keyframes mhd-pop { from { opacity: 0; transform: translateY(6px) scale(.9); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes mhd-pulse { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--nu-green-soft) 65%, transparent); } to { box-shadow: 0 0 0 14px transparent; } }
@keyframes mhd-blink { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }
</style>
