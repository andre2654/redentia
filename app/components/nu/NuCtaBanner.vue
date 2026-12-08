<script setup lang="ts">
// Banner-link de conversão, no fim de todo guia e na página de proventos do
// papel. Identidade nova (07/12/2026, docs/aportou/identidade-nova.md): o fecho
// do canvas é o cartão BRANCO com o botão azul, no lugar do painel cobalto com
// o corte gigante. O cartão inteiro continua sendo o link (título, subtítulo e
// destino iguais); a pílula azul é o desenho do botão, com o rótulo `acao`
// ("Abrir", por padrão). Ao passar o ponteiro o cartão sobe 2px e a seta anda.
// SEGUNDA PASSADA (08/12/2026): `variante="quieta"` para o fecho que convive com
// outro azul na tela: sem a pílula azul, o rótulo da ação em azul de texto com a
// seta (o cartão inteiro continua sendo o link).
withDefaults(defineProps<{ title: string; subtitle: string; to: string; acao?: string; variante?: 'azul' | 'quieta' }>(), { acao: 'Abrir', variante: 'azul' })
</script>

<template>
  <NuxtLink :to="to" class="ncb nu-cartao-b" :class="{ 'ncb--quieta': variante === 'quieta' }">
    <span class="ncb__main">
      <span class="ncb__title">{{ title }}</span>
      <span class="ncb__sub">{{ subtitle }}</span>
    </span>
    <span v-if="variante === 'quieta'" class="ncb__acao" aria-hidden="true">
      {{ acao }}
      <svg class="nu-cartao-b__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </span>
    <span v-else class="nu-botao nu-botao--m ncb__botao" aria-hidden="true">
      {{ acao }}
      <svg class="nu-botao__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </span>
  </NuxtLink>
</template>

<style scoped>
.ncb {
  display: flex; align-items: center; gap: 20px 32px; flex-wrap: wrap; color: var(--nu-ink);
  padding: clamp(24px, 3vw, 32px);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
/* o seletor dobrado vence a regra de link de texto corrido da página (o guia
   sublinha todo <a> do artigo, e o banner é um <a>) */
a.ncb.ncb { text-decoration: none; color: var(--nu-ink); }
.ncb:active { transform: scale(.99); }
.ncb:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.ncb__main { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.ncb__title { display: block; font-size: clamp(22px, 2.4vw, 26px); font-weight: var(--nu-w-display); letter-spacing: -0.025em; line-height: 1.2; text-wrap: balance; }
.ncb__sub { display: block; color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }
.ncb__botao { flex: none; pointer-events: none; }
.ncb__acao { flex: none; display: inline-flex; align-items: center; gap: 8px; color: var(--nu-blue-text); font-size: 15.5px; font-weight: var(--nu-w-medio); }
@media (hover: hover) {
  .ncb:hover { transform: translateY(-2px); box-shadow: var(--nu-cartao-sombra-hover); }
  .ncb:hover .nu-cartao-b__seta { transform: translateX(3px); }
  .ncb:hover .ncb__botao { background: var(--nu-botao-azul-hover); }
  .ncb:hover .nu-botao__seta { transform: translateX(3px); }
}
@media (max-width: 560px) {
  .ncb { padding: 20px; }
  .ncb__botao { width: 100%; }
}
@media (prefers-reduced-motion: reduce) { .ncb, .ncb:hover, .ncb:active { transform: none; transition: none; } }
</style>
