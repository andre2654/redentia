<script setup lang="ts">
// PR10 — banda full-bleed com TÍTULO CENTRAL, anatomia (a) do design
// (Redentia Calculadoras Nu.dc.html, seção "Como funcionam os juros
// compostos"): fundo alterna creme/branco, h2 centrado clamp(32px,4vw,54px),
// conteúdo abaixo (card branco/creme, grid de tiles, tabela…) via slot.
// titleTag configurável pra preservar a hierarquia semântica do texto SEO
// antigo (um h3 do conteúdo pode ser título visual de banda sem virar h2).
// Aportou (11/11/2026): não existe mais faixa branca de ponta a ponta. O tom
// 'white' é o creme da página (--nu-page) e o 'cream' é o creme de faixa
// (--nu-band). Dentro da faixa no creme da página, o cartão "creme" de quem
// ocupa o slot (var(--nu-cream), quase igual ao fundo novo) passa a ser o
// creme de faixa: é o cartão do quadro Home, sem tocar em cada página.
defineProps<{
  tone?: 'cream' | 'white'
  title?: string
  titleTag?: 'h2' | 'h3'
  /** eyebrow curto acima do título (ex.: 'Transparência total' na
   *  metodologia do redentia-score — texto visível da página antiga). */
  kicker?: string
  /** banda-statement (só título, sem conteúdo): padding reduzido pra não
   *  virar um vão gigante — usada quando o h2 do SEO antigo era órfão */
  tight?: boolean
  /** site novo (07/12/2026): a faixa vira uma sanfona fechada (CalcSanfona),
   *  com o mesmo título na mesma tag e o corpo inteiro no HTML do servidor.
   *  Sem a prop, a faixa de sempre. */
  sanfona?: boolean
  /** site novo (07/12/2026): a faixa vira uma seção à vista no desenho novo
   *  (título de 30px à esquerda, sem fundo próprio), para listas e cartões que
   *  o esboço mostra (cenários, rankings, outras calculadoras). */
  secao?: boolean
}>()
</script>

<template>
  <CalcSanfona v-if="sanfona" :tag="titleTag ?? 'h2'" class="cbd-sanfona">
    <template #titulo><slot name="title">{{ title }}</slot></template>
    <p v-if="kicker" class="cbd__kicker cbd__kicker--sanfona">{{ kicker }}</p>
    <div v-if="$slots.dek" class="cbd__dek cbd__dek--sanfona"><slot name="dek" /></div>
    <slot />
  </CalcSanfona>
  <section v-else-if="secao" class="cbd-secao">
    <p v-if="kicker" class="cbd__kicker cbd__kicker--sanfona">{{ kicker }}</p>
    <component :is="titleTag ?? 'h2'" v-if="title || $slots.title" class="cbd-secao__titulo">
      <slot name="title">{{ title }}</slot>
    </component>
    <div v-if="$slots.dek" class="cbd-secao__dek"><slot name="dek" /></div>
    <slot />
  </section>
  <section v-else class="cbd" :class="{ 'cbd--cream': tone === 'cream', 'cbd--tight': tight }">
    <p v-if="kicker" class="cbd__kicker nu-eyebrow"><MarcaCorte /><span>{{ kicker }}</span></p>
    <component :is="titleTag ?? 'h2'" v-if="title || $slots.title" class="cbd__title">
      <slot name="title">{{ title }}</slot>
    </component>
    <div v-if="$slots.dek" class="cbd__dek"><slot name="dek" /></div>
    <slot />
  </section>
</template>

<style scoped>
.cbd {
  background: var(--nu-page);
  padding: clamp(60px, 8vw, 104px) max(clamp(22px, 5.5vw, 80px), calc((100% - 1240px) / 2));
  animation: nu-fade .5s ease both;
}
.cbd--cream { background: var(--nu-band); }
/* o cartão "creme" do slot vira o creme de faixa sobre o creme da página */
.cbd:not(.cbd--cream) { --nu-cream: var(--nu-band); }
.cbd--tight { padding-top: clamp(36px, 5vw, 60px); padding-bottom: clamp(36px, 5vw, 60px); }
.cbd__kicker { margin: 0 auto 18px; max-width: 980px; justify-content: center; }
.cbd__title {
  margin: 0 auto; max-width: 980px;
  color: var(--nu-ink); font-size: var(--nu-fs-h2); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.04; text-align: center;
}
.cbd__dek {
  margin: 18px auto 0; max-width: 680px; text-align: center;
  color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: 500; line-height: 1.55;
}
.cbd__dek :deep(p) { margin: 0; }
/* na sanfona: o texto à esquerda, na medida da coluna, e os cartões do slot em branco */
.cbd-sanfona { --nu-cream: var(--nu-white); }
.cbd__kicker--sanfona { margin: 0 0 8px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.cbd__dek--sanfona { margin: 0 0 4px; max-width: 760px; text-align: left; font-size: 16px; line-height: 1.65; }
.cbd__dek--sanfona :deep(p + p) { margin-top: 12px; }
/* a seção à vista do desenho novo: os cartões do slot em branco, sem respiro de faixa */
.cbd-secao { --nu-cream: var(--nu-white); margin-top: 88px; }
.cbd-secao__titulo { margin: 0; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; }
.cbd-secao__dek { margin: 8px 0 0; max-width: 720px; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6; }
.cbd-secao__dek :deep(p) { margin: 0; }
/* o que vem no slot com a medida centrada da faixa antiga fica na coluna */
.cbd-secao > :deep(*:not(.cbd-secao__titulo):not(.cbd-secao__dek)) { max-width: none; margin-left: 0; margin-right: 0; }
@media (max-width: 1023px) {
  .cbd-secao { margin-top: 64px; }
  .cbd-secao__titulo { font-size: 24px; }
  .cbd-secao__dek { font-size: 15px; }
}
</style>
