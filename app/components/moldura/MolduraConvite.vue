<script setup lang="ts">
// O convite no lugar do resumo da carteira (ZHomeVisitante, n_V5): "Veja sua
// carteira", o botão e, abaixo de um fio, o QR com "Ou pergunte pelo WhatsApp"
// e o "Abrir o WhatsApp". Embaixo do cartão, a linha "No seu ChatGPT ou
// Claude", que leva ao Aportou MCP.
//
// Visitante: "Criar conta grátis" leva ao quiz pelo mesmo destino do topo
// antigo (/assinar?quiz=1&de=topo: a lateral é o topo do site agora, e a
// atribuição segue a mesma). Conta sem assinatura: "Conectar meus bancos" leva
// à /carteira, que para ela é o muro com a oferta. Sem preço aqui: o preço só
// aparece no fim do quiz (regra do dono).
import { linkDoWhatsapp } from '~/utils/converse'

defineProps<{ conta?: boolean }>()
const zap = linkDoWhatsapp() ?? 'https://wa.me/5511940804337'
</script>

<template>
  <div class="mcv">
    <div class="mcv__cartao">
      <div class="mcv__oferta">
        <span class="mcv__titulo">Veja sua carteira</span>
        <span class="mcv__texto">Junte os seus bancos. A Aportou avisa quando algo pede atenção.</span>
        <NuxtLink v-if="conta" to="/carteira" class="mcv__chamada">
          Conectar meus bancos
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </NuxtLink>
        <NuxtLink v-else to="/assinar?quiz=1&de=topo" class="mcv__chamada">
          Criar conta grátis
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </NuxtLink>
      </div>
      <div class="mcv__fio" />
      <div class="mcv__zap">
        <div class="mcv__zap-qr">
          <MolduraQr />
          <span class="mcv__zap-txt">
            <span class="mcv__zap-titulo">Ou pergunte pelo WhatsApp</span>
            <span v-if="!conta" class="mcv__zap-sub">Sem criar conta.</span>
          </span>
        </div>
        <a :href="zap" target="_blank" rel="noopener" class="mcv__zap-botao">
          <span class="mcv__zap-bola"><MolduraIcone nome="whatsapp" :tamanho="15" /></span>Abrir o WhatsApp
        </a>
      </div>
    </div>
    <NuxtLink to="/mcp" class="mcv__ia" aria-label="Use a Aportou no seu ChatGPT ou Claude">
      <span class="mcv__ia-ico" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v4M15 3v4" /><path d="M6.5 7h11v4a5.5 5.5 0 0 1-11 0z" /><path d="M12 16.5V21" /></svg>
      </span>
      <span class="mcv__ia-txt">
        <span class="mcv__ia-titulo">No seu ChatGPT ou Claude</span>
        <span class="mcv__ia-sub">Conecte a Aportou à sua IA</span>
      </span>
      <MolduraIcone nome="seta" :tamanho="16" class="mcv__ia-seta" />
    </NuxtLink>
  </div>
</template>

<style scoped>
.mcv { display: flex; flex-direction: column; gap: 12px; }
.mcv__cartao {
  display: flex; flex-direction: column; gap: 12px; padding: 16px 14px 14px; border-radius: var(--nu-r-lateral);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
}
.mcv__oferta { display: flex; flex-direction: column; gap: 9px; }
.mcv__titulo { font-size: 20px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1.1; }
.mcv__texto { font-size: 13px; line-height: 1.4; color: var(--nu-lateral-texto); }
.mcv__chamada {
  height: 44px; margin-top: 2px; border-radius: var(--nu-r-pill); background: var(--nu-ink); color: var(--nu-white);
  font-size: 14.5px; font-weight: var(--nu-w-medio); display: flex; align-items: center; justify-content: center; gap: 8px;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.mcv__chamada:hover { background: var(--nu-ink-hover); color: var(--nu-white); }
.mcv__chamada:hover svg { transform: translateX(2px); }
.mcv__chamada svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.mcv__chamada:active { transform: scale(.98); }
.mcv__chamada:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mcv__fio { height: 1px; background: var(--nu-lateral-fio); }
.mcv__zap { display: flex; flex-direction: column; gap: 10px; }
.mcv__zap-qr { display: flex; align-items: center; gap: 10px; }
.mcv__zap-txt { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mcv__zap-titulo { font-size: 13.5px; font-weight: var(--nu-w-medio); line-height: 1.25; }
.mcv__zap-sub { font-size: 13px; line-height: 1.3; color: var(--nu-lateral-texto); }
.mcv__zap-botao {
  height: 40px; border-radius: var(--nu-r-pill); border: 1px solid var(--nu-line); background: var(--nu-conversa-chip); color: var(--nu-ink);
  font-size: 14px; font-weight: var(--nu-w-medio); display: flex; align-items: center; justify-content: center; gap: 8px;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mcv__zap-botao:hover { background: var(--nu-white); border-color: var(--nu-borda-campo); color: var(--nu-ink); }
.mcv__zap-botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mcv__zap-bola { width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--nu-whatsapp-fundo); display: grid; place-items: center; }
.mcv__ia {
  display: flex; align-items: center; gap: 8px; margin-top: -6px; padding: 9px 8px 9px 10px; border-radius: var(--nu-r-lateral);
  background: var(--nu-white); box-shadow: var(--nu-cartao-anel); color: var(--nu-ink);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.mcv__ia:hover { color: var(--nu-ink); box-shadow: var(--nu-cartao-sombra); }
.mcv__ia:hover .mcv__ia-seta { transform: translateX(2px); color: var(--nu-ink); }
.mcv__ia:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mcv__ia-ico { width: 26px; height: 26px; flex: none; border-radius: var(--nu-r-tag); background: var(--nu-lateral-kbd); color: var(--nu-lateral-texto); display: grid; place-items: center; }
.mcv__ia-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.mcv__ia-titulo { font-size: 12.5px; font-weight: var(--nu-w-medio); line-height: 1.25; white-space: nowrap; letter-spacing: -0.005em; }
.mcv__ia-sub { font-size: 12px; line-height: 1.3; color: var(--nu-lateral-texto); white-space: nowrap; }
.mcv__ia-seta { color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-media) var(--nu-ease-cor); }
@media (prefers-reduced-motion: reduce) { .mcv__chamada, .mcv__chamada svg, .mcv__ia, .mcv__ia-seta { transition: none; } }
</style>
