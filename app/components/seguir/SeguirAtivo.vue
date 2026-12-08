<script setup lang="ts">
// Estrela "Seguir" de um ativo + retorno curto — hero do /asset (fileira de
// CTAs do AcaoHero) e do /dividendos. A lógica mora no useSeguirAtivo
// (anônimo → /login com a intenção; ?seguir=1 → segue uma vez; otimista com
// rollback). O SSR renderiza sempre "Seguir": a página é cacheada na borda e
// o estado real só existe no client, depois do mount.
//
// DOIS nós na raiz de propósito: o pai é uma fileira flex-wrap e a linha de
// retorno precisa virar LINHA PRÓPRIA abaixo dos botões (flex-basis 100% +
// order 1), não um item espremido ao lado. Vazia, a linha sai do fluxo
// (sr-only) mas continua no DOM: região aria-live que já existia anuncia o
// texto novo; uma que nasce junto com o texto costuma ser ignorada.
// Robustez (11/11/2026): a linha de retorno chega com o fade de 280 ms do
// sistema (--nu-dur-media, --nu-ease-saida), não mais em 200 ms "ease".
//
// Repasse da identidade (07/12/2026): o botão fala a língua do canvas.
// `sobre="azul"` (o topo do /dividendos): a pílula branca de 48px que mora
// sobre o azul (.nu-botao--branco); `sobre="branco"` (a janelinha de espiar):
// a ação forte que não é compra, carvão (.nu-botao--carvao, "Seguir a PETR4"
// do canvas). Seguindo, as duas viram o azul claro com a estrela cheia. E o
// retorno diz o que seguir entrega: o resumo das 19h (o mesmo que a folha de
// cadastro anuncia, cadastro.ts, e o Avisar da agenda diz).
const props = withDefaults(defineProps<{ ticker: string; path: string; sobre?: 'azul' | 'branco' }>(), { sobre: 'branco' })

const { following, pending, toggle, feedback } = useSeguirAtivo(() => props.ticker, () => props.path)
const texto = computed(() => {
  const f = feedback.value
  if (!f) return ''
  return f.kind === 'ok' && f.text.startsWith('Você está seguindo') ? `${f.text}. O aviso chega no resumo das 19h.` : f.text
})
</script>

<template>
  <NuFollowButton icon="star" surface="cream" class="sga__botao" :class="`sga__botao--${sobre}`" :following="following" :pending="pending" @toggle="toggle" />
  <p class="sga__msg" :class="{ 'sga__msg--on': !!feedback, 'sga__msg--err': feedback?.kind === 'error' }" aria-live="polite">{{ texto }}</p>
</template>

<style scoped>
/* (a classe dobrada vence o .nfb--cream da peça, que tem o mesmo peso)
   a pílula do canvas: 48px, 15,5px 600, sem o fio grosso de antes */
.sga__botao.sga__botao.nfb {
  min-height: 48px; padding: 0 22px; gap: 8px; font-size: 15.5px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em;
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.sga__botao.nfb:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.sga__botao.sga__botao--azul.nfb { background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-botao-sombra-branco); }
.sga__botao.sga__botao--azul.nfb:focus-visible { outline-color: var(--nu-white); }
.sga__botao.sga__botao--branco.nfb { background: var(--nu-ink); color: var(--nu-white); box-shadow: var(--nu-botao-sombra-carvao); }
@media (hover: hover) {
  .sga__botao.sga__botao--azul.nfb:hover { background: var(--nu-blue-on-blue); }
  .sga__botao.sga__botao--branco.nfb:hover { background: var(--nu-ink-hover); }
}
.sga__botao.sga__botao.nfb.nfb--on, .sga__botao.sga__botao.nfb.nfb--on:hover { background: var(--nu-blue-bg); color: var(--nu-blue-text); box-shadow: none; }

.sga__msg {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; margin: 0;
}
.sga__msg--on {
  position: static; width: auto; height: auto; overflow: visible; clip: auto; clip-path: none;
  white-space: normal; order: 1; flex-basis: 100%;
  color: var(--nu-green-text); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); line-height: 1.5;
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) both;
}
@media (prefers-reduced-motion: reduce) { .sga__msg--on { animation: none; } }
.sga__msg--err { color: var(--nu-red-text); }
</style>
