<script setup lang="ts">
const player = ref<HTMLVideoElement>()
const iniciou = ref(false)
const falhou = ref(false)

let observador: IntersectionObserver | undefined
onBeforeUnmount(() => observador?.disconnect())

function assistir() {
  const video = player.value
  if (!video) return
  iniciou.value = true
  if ('IntersectionObserver' in window && video.parentElement) {
    observador = new IntersectionObserver(([entrada]) => {
      if (entrada && !entrada.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) video.pause()
    })
    observador.observe(video.parentElement)
  }
  video.src = '/videos/whatsapp.mp4'
  // O gesto do usuário inicia o filme também no Safari do celular.
  void video.play().catch(() => { falhou.value = !!video.error })
  nextTick(() => video.focus({ preventScroll: true }))
}
</script>

<template>
  <div class="filme">
    <video ref="player" v-show="iniciou && !falhou" controls playsinline preload="none"
      aria-label="A Aportou no WhatsApp, com dados de exemplo" @error="falhou = true" />
    <button v-if="!iniciou" type="button" aria-label="Assistir ao filme da Aportou no WhatsApp, 52 segundos" @click="assistir">
      <!-- Auditoria #84: pôster em WebP no tamanho da tela; o JPEG fica para o navegador sem WebP -->
      <picture>
        <source type="image/webp" srcset="/videos/whatsapp-480.webp 480w, /videos/whatsapp-732.webp 732w, /videos/whatsapp-960.webp 960w" sizes="(max-width: 850px) min(calc(100vw - 24px), 500px), min(46vw, 550px)">
        <img src="/videos/whatsapp.jpg" alt="" width="960" height="540" fetchpriority="high">
      </picture>
      <span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3 1 15 8 3 15Z" /></svg>0:52</span>
    </button>
    <a v-if="falhou" href="/videos/whatsapp.mp4" target="_blank" rel="noopener">Abrir o vídeo em outra janela ↗</a>
  </div>
</template>

<style scoped>
.filme { position: relative; width: 100%; aspect-ratio: 16/9; overflow: hidden; background: var(--nu-hn-tinta); }
.filme :is(video,button,img,a) { display: block; width: 100%; height: 100%; }
.filme picture { display: contents; }
.filme button { cursor: pointer; padding: 0; border: 0; background: transparent; font: 600 14px var(--nu-font); }
.filme span { position: absolute; bottom: 10%; left: 8%; display: flex; gap: 8px; align-items: center; border-radius: 24px; padding: 10px 16px; color: var(--nu-hn-tinta); background: var(--nu-hn-branco); }
.filme a { display: grid; place-items: center; color: var(--nu-hn-branco); }
.filme :focus-visible { outline: 3px solid var(--nu-hn-azul); outline-offset: -4px; }
@media (prefers-reduced-motion: no-preference) {
  .filme span { transition: transform .2s var(--nu-ease-saida); }
  .filme button:hover span { transform: scale(1.07); }
}
</style>
