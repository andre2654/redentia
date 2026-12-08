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
// Repasse da identidade (07/12/2026): o botão é o NuFollowButton da base.
// `sobre="azul"` (o topo do /dividendos): a variante branca, que mora sobre o
// azul; `sobre="branco"` (a janelinha de espiar): a carvão, a ação forte que
// não é compra ("Seguir a PETR4" do canvas). Seguindo, o estado da base. E o
// retorno diz o que seguir entrega: o resumo das 19h (o mesmo que a folha de
// cadastro anuncia, cadastro.ts, e o Avisar da agenda diz).
const props = withDefaults(defineProps<{ ticker: string; path: string; sobre?: 'azul' | 'branco'; tamanho?: 'm' | 'p' }>(), { sobre: 'branco', tamanho: 'm' })

const { following, pending, toggle, feedback } = useSeguirAtivo(() => props.ticker, () => props.path)
const texto = computed(() => {
  const f = feedback.value
  if (!f) return ''
  return f.kind === 'ok' && f.text.startsWith('Você está seguindo') ? `${f.text}. O aviso chega no resumo das 19h.` : f.text
})
</script>

<template>
  <NuFollowButton icon="star" :variante="sobre === 'azul' ? 'branco' : 'carvao'" :tamanho="tamanho" :following="following" :pending="pending" @toggle="toggle" />
  <p class="sga__msg" :class="{ 'sga__msg--on': !!feedback, 'sga__msg--err': feedback?.kind === 'error' }" aria-live="polite">{{ texto }}</p>
</template>

<style scoped>
/* o botão é o NuFollowButton da base (variante e estado seguindo moram lá) */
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
