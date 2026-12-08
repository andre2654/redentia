<script setup lang="ts">
// Banner "converse com a sua carteira" (dono 2026-07-16): faixa baixa que
// convida pro Aportou MCP (perguntar sobre a própria carteira direto do
// ChatGPT/Claude/Cursor). Só apresentação: o cartão inteiro leva pra
// /conta#mcp, onde a chave é gerada de verdade.
// 07/12/2026 (identidade-nova.md): sai o painel cobalto com a pílula creme e a
// bolinha carvão com a seta; entra o cartão branco do canvas, o rótulo azul de
// 14px e o botão de contorno com a seta simples (o azul fica para a ação
// principal da tela). Os chips dos apps vão para o painel creme.
// Logos reais (public/icons, mesma fonte do ContaMcp/MercadoCarteiraConectada).
const apps = [
  { name: 'Claude', logo: '/icons/logo-claude.webp' },
  { name: 'ChatGPT', logo: '/icons/logo-chatgpt.webp' },
  { name: 'Cursor', logo: '/icons/logo-cursor.webp' },
  { name: 'Raycast', logo: '/icons/logo-raycast.webp' },
]
</script>

<template>
  <section class="cmb" aria-label="Aportou MCP">
    <NuxtLink to="/conta#mcp" class="cmb__card nu-cartao-b">
      <div class="cmb__txt">
        <p class="nu-secao__rotulo">{{ MARCA.nome }} MCP</p>
        <h2 class="cmb__title">Converse com a sua carteira no seu assistente</h2>
        <p class="cmb__sub">Pergunte sobre os seus investimentos direto no ChatGPT, Claude ou Cursor.</p>
        <div class="cmb__apps" aria-hidden="true">
          <span v-for="a in apps" :key="a.name" class="cmb__app">
            <span class="cmb__app-ic"><img :src="a.logo" :alt="a.name" class="cmb__app-img" width="22" height="22"></span>{{ a.name }}
          </span>
        </div>
      </div>
      <!-- o cartão inteiro é o link: o botão é um span com a classe da base -->
      <span class="nu-botao nu-botao--m nu-botao--contorno cmb__cta">
        Ativar o MCP
        <svg class="nu-botao__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </NuxtLink>
  </section>
</template>

<style scoped>
.cmb { background: var(--nu-page); padding: 0 var(--nu-coluna) clamp(48px, 6vw, 72px); }
.cmb__card {
  display: flex; align-items: center; justify-content: space-between; gap: 20px 40px; flex-wrap: wrap;
  padding: clamp(20px, 2.6vw, 28px) clamp(20px, 2.6vw, 32px); color: var(--nu-ink);
}
.cmb__card:hover { color: var(--nu-ink); }
.cmb__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
@media (hover: hover) {
  .cmb__card:hover .cmb__cta { background: var(--nu-row-hover); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno-hover); }
  .cmb__card:hover .nu-botao__seta { transform: translateX(3px); }
}
.cmb__txt { min-width: 0; max-width: 640px; }
.cmb__title { margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.cmb__sub { margin: 6px 0 0; color: var(--nu-gray); font-size: 15px; line-height: 1.5; text-wrap: pretty; }
.cmb__apps { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.cmb__app {
  display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 14px 0 8px; border-radius: var(--nu-r-pill);
  background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio);
}
.cmb__app-ic { width: 22px; height: 22px; border-radius: 6px; background: var(--nu-white); overflow: hidden; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.cmb__app-img { width: 100%; height: 100%; object-fit: contain; padding: 3px; display: block; }
.cmb__cta { flex: none; }
@media (max-width: 520px) {
  .cmb__cta { width: 100%; }
}
</style>
