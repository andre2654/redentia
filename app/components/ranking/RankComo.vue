<script setup lang="ts">
/**
 * "Como o ranking é calculado" (R1Rankings, 07/12/2026): à esquerda o texto e
 * a lista de definições (Janela, O que entra, Preço…), à direita o cartão
 * "A conta" com a fração, um exemplo em reais e o 1º da lista de hoje. No
 * celular o cartão sobe para logo depois do primeiro parágrafo.
 *
 * Sem fração (o ranking não é uma divisão: valor de mercado, menções…), o
 * cartão mostra só o 1º da lista. Sem 1º (API fora), só a conta.
 */
import type { ContaDaMetrica } from '~/utils/rankingCalmo'

withDefaults(defineProps<{
  titulo?: string
  intro: string
  itens: { termo: string; texto: string }[]
  /** o parágrafo depois da lista */
  fecho?: string | null
  /** o aviso de estimativa educacional (Graham, Bazin) */
  nota?: string | null
  conta?: ContaDaMetrica | null
  /** a linha da fórmula do preço justo (Graham, Bazin) */
  formula?: string | null
  /** o 1º da lista: a logo, o trecho forte e o resto */
  legenda?: { logo?: string | null; forte: string; texto: string } | null
}>(), { titulo: 'Como o ranking é calculado', fecho: null, nota: null, conta: null, formula: null, legenda: null })
const id = useId()
</script>

<template>
  <section class="rco" :aria-labelledby="id">
    <div class="rco__texto">
      <h2 :id="id" class="rco__titulo">{{ titulo }}</h2>
      <p class="rco__intro">{{ intro }}</p>
      <p v-if="nota" class="rco__nota" role="note">{{ nota }}</p>
      <dl v-if="itens.length" class="rco__lista">
        <div v-for="it in itens" :key="it.termo" class="rco__item">
          <dt>{{ it.termo }}</dt>
          <dd>{{ it.texto }}</dd>
        </div>
      </dl>
      <p v-if="fecho" class="rco__fecho">{{ fecho }}</p>
    </div>
    <figure v-if="conta || legenda" class="rco__conta">
      <template v-if="conta">
        <span class="rco__conta-rotulo">A conta</span>
        <div class="rco__fracao">
          <span class="rco__partes"><span>{{ conta.cima }}</span><span aria-hidden="true" class="rco__traco" /><span>{{ conta.baixo }}</span></span>
          <span class="rco__igual">=</span><span class="rco__resultado">{{ conta.resultado }}</span>
        </div>
        <p v-if="formula" class="rco__formula">{{ formula }}</p>
        <div class="rco__exemplo"><strong>{{ conta.exemplo.conta }}</strong> {{ conta.exemplo.texto }}</div>
      </template>
      <span v-else class="rco__conta-rotulo">O 1º de hoje</span>
      <figcaption v-if="legenda" class="rco__legenda" :class="{ 'rco__legenda--so': !conta }">
        <NuAssetLogo v-if="legenda.logo" class="rco__logo" :ticker="legenda.logo" :letter="legenda.logo.charAt(0)" tile-bg="var(--nu-page)" tile-fg="var(--nu-ink)" :size="36" :radius="10" />
        <span><strong>{{ legenda.forte }}</strong> {{ legenda.texto }}</span>
      </figcaption>
    </figure>
  </section>
</template>

<style scoped>
.rco { display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 64px; align-items: start; }
.rco__texto { max-width: 580px; min-width: 0; }
.rco__titulo { margin: 0; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rco__intro { margin: 12px 0 0; font-size: 17px; line-height: 1.6; color: var(--nu-gray); text-wrap: pretty; }
.rco__nota { margin: 12px 0 0; font-size: 15px; line-height: 1.5; font-weight: var(--nu-w-forte); color: var(--nu-ink); }
.rco__lista { margin: 24px 0 0; }
.rco__item { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 16px; padding: 14px 0; border-top: 1px solid var(--nu-line-2); }
.rco__item dt { font-size: 15.5px; font-weight: var(--nu-w-forte); color: var(--nu-ink); }
.rco__item dd { margin: 0; font-size: 15.5px; line-height: 1.6; color: var(--nu-gray); }
.rco__fecho { margin: 20px 0 0; font-size: 15.5px; line-height: 1.6; color: var(--nu-gray); }
.rco__conta { margin: 6px 0 0; padding: 28px 28px 24px; background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra); }
.rco__conta-rotulo { font-size: 13.5px; font-weight: var(--nu-w-forte); color: var(--nu-gray); }
.rco__fracao { margin-top: 16px; display: flex; align-items: center; gap: 14px; font-size: 19px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; color: var(--nu-ink); }
.rco__partes { display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1; min-width: 0; text-align: center; }
.rco__traco { display: block; width: 100%; height: 2px; background: var(--nu-ink); }
.rco__igual { color: var(--nu-gray); }
.rco__resultado { font-size: 30px; letter-spacing: -0.035em; white-space: nowrap; }
.rco__formula { margin: 14px 0 0; font-size: 14.5px; line-height: 1.5; color: var(--nu-gray); }
.rco__exemplo { margin-top: 24px; padding: 16px 18px; border-radius: 16px; background: var(--nu-page); font-size: 15px; line-height: 1.55; color: var(--nu-gray); }
.rco__exemplo strong, .rco__legenda strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.rco__legenda { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--nu-band); display: flex; align-items: center; gap: 12px; font-size: 15px; line-height: 1.5; color: var(--nu-gray); }
.rco__legenda--so { border-top: 0; padding-top: 0; margin-top: 14px; }
.rco__logo { flex: none; box-shadow: 0 0 0 1px rgba(17, 24, 39, .08); }

@media (max-width: 1023px) {
  .rco { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .rco__texto { display: contents; }
  .rco__titulo { order: 1; font-size: 22px; }
  .rco__intro { order: 2; margin-top: -8px; }
  .rco__nota { order: 3; margin-top: 0; }
  .rco__conta { order: 4; margin: 0; padding: 22px 20px 20px; }
  .rco__lista { order: 5; margin-top: 0; }
  .rco__fecho { order: 6; margin-top: 0; }
  .rco__item { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .rco__fracao { font-size: 16px; }
  .rco__resultado { font-size: 24px; }
}
</style>
