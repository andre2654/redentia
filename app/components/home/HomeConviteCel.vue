<script setup lang="ts">
// O convite "Veja sua carteira" no celular (ZHomeVisitante_cel, 07/12/2026): no
// computador ele mora na lateral (MolduraConvite); no celular não há lateral,
// então ele desce para a página, logo depois da caixa de conversa, com "Entrar"
// e o WhatsApp ao lado, e a linha "No seu ChatGPT ou Claude" embaixo.
// Visitante: "Criar conta grátis" leva ao quiz pelo mesmo destino do topo
// (de=topo: no celular este é o convite do topo). Conta sem assinatura: o
// convite do teste abre o quiz ali mesmo, sem preço, e não há "Entrar".
import { linkDoWhatsapp } from '~/utils/converse'

const { perfil } = useMoldura()
const { origem } = useConvites()
const quiz = useQuizAssinatura()
const zap = linkDoWhatsapp() ?? 'https://wa.me/5511940804337'
</script>

<template>
  <div class="hcv">
    <div class="hcv__cartao">
      <p class="hcv__titulo">Veja sua carteira</p>
      <p class="hcv__texto">Junte os seus bancos. A {{ MARCA.nome }} avisa quando algo pede atenção.</p>
      <NuxtLink v-if="perfil === 'visitante'" to="/assinar?quiz=1&de=topo" class="hcv__chamada nu-botao nu-botao--m nu-botao--carvao">Criar conta grátis<svg class="nu-botao__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></NuxtLink>
      <button v-else type="button" class="hcv__chamada nu-botao nu-botao--m nu-botao--carvao" aria-haspopup="dialog" @click="quiz.abrir(origem('inicio-cel'))">Conectar meus bancos<svg class="nu-botao__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
      <div class="hcv__dupla">
        <NuxtLink v-if="perfil === 'visitante'" to="/login" class="hcv__fantasma nu-botao nu-botao--m nu-botao--contorno">Entrar</NuxtLink>
        <a :href="zap" target="_blank" rel="noopener" class="hcv__fantasma nu-botao nu-botao--m nu-botao--contorno">
          <MolduraIcone nome="whatsapp" />WhatsApp
        </a>
      </div>
    </div>
    <NuxtLink to="/mcp" class="hcv__mcp">
      <span class="hcv__mcp-icone" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0z" /><path d="M12 16v5" /></svg></span>
      <span class="hcv__mcp-t"><b>No seu ChatGPT ou Claude</b><span>Conecte a {{ MARCA.nome }} à sua IA</span></span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
    </NuxtLink>
  </div>
</template>

<style scoped>
.hcv { display: none; }
@media (max-width: 1023px) {
  .hcv { display: flex; flex-direction: column; gap: 12px; margin: 0 0 12px; }
}
.hcv__cartao { background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); padding: 20px; display: flex; flex-direction: column; }
.hcv__titulo { margin: 0; font-size: 19px; font-weight: var(--nu-w-medio); letter-spacing: -0.015em; }
.hcv__texto { margin: 6px 0 16px; font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
/* um desenho de botão só (08/12/2026): o carvão da base para a ação forte e o contorno para as duas de baixo */
.hcv__chamada { width: 100%; }
.hcv__dupla { display: flex; gap: 8px; margin-top: 8px; }
.hcv__fantasma { flex: 1; }
.hcv__fantasma :deep(svg) { color: var(--nu-whatsapp-tinta); }
.hcv__mcp {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: var(--nu-r-cartao-p); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
}
.hcv__mcp:hover .hcv__mcp-t b { text-decoration: underline; text-underline-offset: 3px; }
.hcv__mcp > svg { color: var(--nu-gray); flex: none; }
.hcv__mcp-icone { width: 32px; height: 32px; border-radius: var(--nu-r-tag); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); display: flex; align-items: center; justify-content: center; flex: none; }
.hcv__mcp-t { flex: 1; display: flex; flex-direction: column; line-height: 1.3; }
.hcv__mcp-t b { font-size: 14px; font-weight: var(--nu-w-medio); }
.hcv__mcp-t span { font-size: 13px; color: var(--nu-gray); }
.hcv__mcp:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
</style>
