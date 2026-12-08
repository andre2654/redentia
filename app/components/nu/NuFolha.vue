<script setup lang="ts">
/**
 * NuFolha: a casca de modal do site (segunda passada, 08/12/2026). Véu, cartão
 * branco de raio 24 com a sombra de folha, cabeça com o título de seção (30px)
 * e o X de 44px, rolagem por dentro, foco preso (useModalA11y), Esc fecha, e a
 * entrada da família (sobe 18px e aparece; o véu escurece). No celular vira a
 * folha do pé (raio 24 só em cima). Para o raio-X do ETF, o painel de provas da
 * cadeia, a conexão do MCP e os outros modais: o miolo é de quem usa.
 *
 *   <NuFolha v-model:aberta="aberta" titulo="Raio-X do BOVA11" largura="720">
 *     …o conteúdo…
 *     <template #pe><NuBotaoSeta tamanho="m" @click="aberta = false">Entendi</NuBotaoSeta></template>
 *   </NuFolha>
 *
 * Props: aberta (v-model:aberta), titulo (h2; ou o slot `titulo`), apoio (o dek cinza),
 * largura (px, padrão 640), fecharNoVeu (padrão: sim). Slots: default, `titulo`, `pe`.
 * Só no cliente (Teleport ao body): modal não é conteúdo do Google.
 */
const props = withDefaults(defineProps<{ titulo?: string; apoio?: string; largura?: number | string; fecharNoVeu?: boolean }>(), {
  largura: 640, fecharNoVeu: true,
})
const aberta = defineModel<boolean>('aberta', { default: false })
const cartao = ref<HTMLElement | null>(null)
useModalA11y(cartao, aberta)
const idTitulo = useId()

function fechar() { aberta.value = false }
function tecla(e: KeyboardEvent) { if (e.key === 'Escape') fechar() }
watch(aberta, (v) => {
  if (import.meta.server) return
  document.documentElement.style.overflow = v ? 'hidden' : ''
  if (v) window.addEventListener('keydown', tecla)
  else window.removeEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  if (import.meta.server) return
  window.removeEventListener('keydown', tecla)
  document.documentElement.style.overflow = ''
})
const estilo = computed(() => ({ '--nfo-w': typeof props.largura === 'number' ? `${props.largura}px` : props.largura }))
</script>

<template>
  <Teleport to="body">
    <Transition name="nfo">
      <div v-if="aberta" class="nfo" :style="estilo" @click.self="fecharNoVeu && fechar()">
        <div ref="cartao" class="nfo__cartao" role="dialog" aria-modal="true" :aria-labelledby="idTitulo" tabindex="-1">
          <header class="nfo__cabeca">
            <div class="nfo__textos">
              <h2 :id="idTitulo" class="nfo__titulo"><slot name="titulo">{{ titulo }}</slot></h2>
              <p v-if="apoio" class="nfo__apoio">{{ apoio }}</p>
            </div>
            <button type="button" class="nfo__x" aria-label="Fechar" @click="fechar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <div class="nfo__corpo"><slot /></div>
          <footer v-if="$slots.pe" class="nfo__pe"><slot name="pe" /></footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.nfo { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: 24px; background: var(--nu-veu); }
.nfo__cartao {
  display: flex; flex-direction: column; width: min(100%, var(--nfo-w)); max-height: min(88vh, 900px);
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra-folha); outline: none;
}
.nfo__cabeca { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 24px 20px 16px 32px; }
.nfo__textos { min-width: 0; display: flex; flex-direction: column; gap: 6px; padding-top: 6px; }
.nfo__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; }
.nfo__apoio { margin: 0; color: var(--nu-gray); font-size: 15px; line-height: 1.5; }
.nfo__x {
  flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%;
  background: var(--nu-painel); color: var(--nu-ink); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.nfo__x svg { width: 18px; height: 18px; }
.nfo__x:hover { background: var(--nu-band); }
.nfo__x:active { transform: scale(.94); }
.nfo__corpo { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 4px 32px 28px; }
.nfo__pe { display: flex; justify-content: flex-end; gap: 12px; padding: 16px 32px 24px; border-top: 1px solid var(--nu-cartao-fio); }
/* a entrada da família: o véu escurece, o cartão sobe */
.nfo-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
.nfo-enter-active .nfo__cartao { transition: transform var(--nu-dur-lenta) var(--nu-ease-saida), opacity var(--nu-dur-media) var(--nu-ease-saida); }
.nfo-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
.nfo-enter-from, .nfo-leave-to { opacity: 0; }
.nfo-enter-from .nfo__cartao { transform: translateY(18px) scale(.985); opacity: 0; }
@media (max-width: 640px) {
  .nfo { place-items: end stretch; padding: 0; }
  .nfo__cartao { width: 100%; max-height: 92vh; border-radius: var(--nu-r-cartao-g) var(--nu-r-cartao-g) 0 0; padding-bottom: env(safe-area-inset-bottom); }
  .nfo__cabeca { padding: 20px 14px 12px 20px; }
  .nfo__corpo { padding: 4px 20px 24px; }
  .nfo__pe { padding: 14px 20px 20px; }
  .nfo-enter-from .nfo__cartao { transform: translateY(40px); }
}
@media (prefers-reduced-motion: reduce) { .nfo-enter-from .nfo__cartao { transform: none; } }
</style>
