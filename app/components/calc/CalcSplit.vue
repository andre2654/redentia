<script setup lang="ts">
// PR10 — banda full-bleed 2 COLUNAS, anatomia (b) do design (Redentia
// Calculadoras Nu.dc.html, seções "A fórmula por trás do cálculo." e
// "Ficou com alguma dúvida?"): esquerda = título gigante clamp(38px,4.8vw,62px)
// + dek + extras (pill, prosa); direita = conteúdo (card creme de fórmula,
// accordion de FAQ, parágrafos…). titleTag preserva a hierarquia do SEO
// antigo; size="sm" pra títulos h3 de sub-seção (escala menor).
// Aportou (11/11/2026): não existe mais faixa branca de ponta a ponta. O tom
// 'white' é o creme da página (--nu-page) e o 'cream' é o creme de faixa
// (--nu-band). Dentro da faixa no creme da página, o cartão "creme" de quem
// ocupa o slot (var(--nu-cream), quase igual ao fundo novo) passa a ser o
// creme de faixa: é o cartão do quadro Home, sem tocar em cada página.
defineProps<{
  tone?: 'cream' | 'white'
  titleTag?: 'h2' | 'h3'
  size?: 'sm'
  /** proporção da coluna direita (design: 1.5 fórmula, 1.6 FAQ) */
  wide?: boolean
  /** site novo (07/12/2026): a faixa vira uma sanfona fechada (CalcSanfona),
   *  com o mesmo título na mesma tag e o corpo inteiro no HTML do servidor.
   *  Sem a prop, a faixa de sempre. */
  sanfona?: boolean
}>()
</script>

<template>
  <CalcSanfona v-if="sanfona" :tag="titleTag ?? 'h2'" class="csp-sanfona">
    <template #titulo><slot name="title" /></template>
    <div class="csp__cols csp__cols--sanfona">
      <div v-if="$slots.dek || $slots.left" class="csp__left csp__left--sanfona">
        <div v-if="$slots.dek" class="csp__dek csp__dek--sanfona"><slot name="dek" /></div>
        <slot name="left" />
      </div>
      <div class="csp__right"><slot /></div>
    </div>
  </CalcSanfona>
  <section v-else class="csp" :class="{ 'csp--cream': tone === 'cream' }">
    <div class="csp__cols">
      <div class="csp__left">
        <component :is="titleTag ?? 'h2'" class="csp__title" :class="{ 'csp__title--sm': size === 'sm' }">
          <slot name="title" />
        </component>
        <div v-if="$slots.dek" class="csp__dek"><slot name="dek" /></div>
        <slot name="left" />
      </div>
      <div class="csp__right" :class="{ 'csp__right--wide': wide }"><slot /></div>
    </div>
  </section>
</template>

<style scoped>
/* Identidade nova (07/12/2026): sem a faixa de borda a borda. Duas colunas na
   régua da coluna (--nu-coluna), 112px de respiro em cima; à esquerda o título
   de seção do canvas (30px/500) e o dek cinza de 17px, à direita o conteúdo
   (a fórmula, a sanfona das perguntas) com os cartões do slot em branco. */
.csp {
  --nu-cream: var(--nu-white);
  padding: var(--nu-respiro-secao) var(--nu-coluna) 0;
}
.csp__cols { display: flex; gap: clamp(28px, 5vw, 72px); align-items: flex-start; flex-wrap: wrap; }
.csp__left { flex: 1 1 300px; min-width: min(280px, 100%); }
.csp__title {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.csp__title--sm { font-size: var(--nu-fs-secao); }
.csp__dek {
  color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto);
  line-height: 1.6; margin-top: 12px; max-width: 420px;
}
.csp__dek :deep(p) { margin: 0 0 12px; }
.csp__dek :deep(p:last-child) { margin-bottom: 0; }
.csp__right { flex: 1.5 1 460px; min-width: min(340px, 100%); }
.csp__right--wide { flex: 1.6 1 480px; }
/* na sanfona: o texto de apoio à esquerda, o conteúdo à direita, os cartões do slot em branco */
.csp-sanfona { --nu-cream: var(--nu-white); }
.csp__cols--sanfona { gap: 20px 48px; }
.csp__left--sanfona { flex: 1 1 260px; }
.csp__dek--sanfona { margin-top: 0; font-size: 16px; line-height: 1.6; }
</style>
