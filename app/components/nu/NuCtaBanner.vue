<script setup lang="ts">
// Banner-link de conversão: o painel azul da marca em tamanho de cartão.
// APORTOU (11/11/2026): o gradiente cobalto, o corte gigante branco a 8% no
// canto e a seta. Identidade nova (07/12/2026): a seta saiu do círculo branco
// (o canvas não tem bolinha): é a seta simples, branca, que anda 3px no hover. Ao passar o ponteiro o
// cartão sobe 2px, ganha sombra e a seta sai e volta. Título, subtítulo e
// destino iguais.
defineProps<{ title: string; subtitle: string; to: string }>()
</script>

<template>
  <NuxtLink :to="to" class="ncb">
    <MarcaCorte class="ncb__corte nu-corte-fundo" :largura="230" cor="var(--nu-white)" />
    <span class="ncb__main">
      <span class="ncb__title">{{ title }}</span>
      <span class="ncb__sub">{{ subtitle }}</span>
    </span>
    <svg class="ncb__seta" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  </NuxtLink>
</template>

<style scoped>
.ncb {
  position: relative; overflow: hidden;
  display: flex; align-items: center; gap: 20px;
  background: var(--nu-azul-fundo); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra-azul);
  padding: clamp(24px, 3vw, 40px);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
/* o seletor dobrado vence a regra de link de texto corrido da página (o guia
   sublinha todo <a> do artigo, e o banner é um <a>) */
a.ncb.ncb { text-decoration: none; }
.ncb:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.ncb:active { transform: scale(.99); }
.ncb__corte { position: absolute; right: 12%; top: 50%; transform: translateY(-38%); opacity: 0.08; pointer-events: none; }
.ncb__main { position: relative; flex: 1; min-width: 0; }
.ncb__title {
  display: block; color: var(--nu-white); font-size: clamp(22px, 2.4vw, 30px);
  font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15;
}
.ncb__sub { display: block; color: var(--nu-blue-on-blue); font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.45; margin-top: 10px; }
.ncb__seta { position: relative; flex: none; display: block; color: var(--nu-white); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.ncb:hover .ncb__seta { transform: translateX(3px); }
</style>
