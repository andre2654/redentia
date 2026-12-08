<script setup lang="ts">
// /institucional/about — Sobre a Aportou (até 11/11/2026, "Sobre a Redentia"; portada VERBATIM de
// Frontend/app/pages/institucional/about.vue, cujo texto vinha do config do
// tenant: brand.about.title + brand.about.paragraphs). Placeholders resolvidos:
// brand.name = "Redentia". Path e SEO preservados de propósito (mesma URL).
//
// Segue o GABARITO das páginas legais Nu (institucional/privacy.vue): conteúdo é
// uma árvore tipada (LegalDocData); LegalHero renderiza a banda creme e LegalDoc
// a coluna de artigo em branco. Página curta = só os 4 parágrafos como lede
// (intro), sem seções. Header/ticker/footer vêm do layout default.
import type { LegalDocData } from '~/types/legal'

const doc: LegalDocData = {
  eyebrow: 'Institucional',
  title: 'Sobre a Aportou',
  intro: [
    { kind: 'p', text: 'A Aportou é uma plataforma de investimentos que combina tecnologia de ponta com inteligência artificial para democratizar o acesso à informação financeira de qualidade.' },
    { kind: 'p', text: [
      { text: 'O mercado do dia, as calculadoras, os rankings e os guias são grátis e não pedem conta. A carteira conectada pelo Open Finance, os 2.000 cenários e a IA fazem parte da ' },
      { text: 'assinatura', href: '/assinar?quiz=1&de=institucional' },
      { text: ': R$ 19,99 por mês. Os 3 primeiros dias são grátis; o cartão é pedido no começo e a primeira cobrança vem no fim do teste.' },
    ] },
    { kind: 'p', text: 'Nossa missão é empoderar investidores de todos os níveis com ferramentas profissionais e dados confiáveis para tomadas de decisão mais inteligentes.' },
    { kind: 'p', text: 'Comprometidos com transparência, segurança e inovação, transformamos a experiência de investir no Brasil.' },
    // a casa (11/11/2026): a Aportou é a marca de investidor; a Redentia fica com os escritórios
    { kind: 'p', text: 'A Aportou é uma empresa Redentia, que faz tecnologia de dados para escritórios de investimento.' },
  ],
  sections: [],
}

usePageSeo({
  // SEO igual ao antigo (about.vue): brand.name resolvido = "Redentia". O app.vue
  // sufixa "· Redentia" em todo title (house style Nu).
  title: `Sobre a ${MARCA.nome} | Plataforma inteligente de investimentos`,
  description: `O mercado do dia, as calculadoras, os rankings e os guias são grátis e não pedem conta. A carteira conectada pelo Open Finance, os 2.000 cenários e a IA fazem parte da assinatura da ${MARCA.nome}.`,
  path: '/institucional/about',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Sobre', path: '/institucional/about' },
  ],
})

// Title antigo já traz a marca + cauda de SEO — opt-out do sufixo global (igual /login).
useHead({ titleTemplate: null })

// as páginas irmãs (os mesmos rótulos e destinos do rodapé, coluna "Empresa")
const MAIS = [
  { rotulo: 'Como funciona', to: '/institucional/how-works' },
  { rotulo: 'Metodologia', to: '/metodologia' },
  { rotulo: 'Contato', to: '/institucional/contact' },
]
</script>

<template>
  <div>
    <LegalHero :eyebrow="doc.eyebrow" :title="doc.title" />

    <!-- a marca de um lado, o texto do outro: a frase e a assinatura vêm de
         MARCA (as mesmas do rodapé); os parágrafos são os do documento -->
    <section class="sob">
      <div class="sob__marca">
        <p class="sob__frase">{{ MARCA.frase }}</p>
        <p class="sob__casa">{{ MARCA.assinatura }}</p>
      </div>
      <div class="sob__texto">
        <LegalBlocks :blocks="doc.intro ?? []" lede />
      </div>
    </section>

    <!-- o posicionamento da marca: o mesmo bloco da home, com os mesmos fatos -->
    <HomeOQueNaoE v-revelar />

    <!-- as páginas irmãs: o cartão-link do site (NuCartaoLink) na grade sem órfão -->
    <nav v-revelar class="sob__mais" aria-label="Mais sobre a Aportou">
      <ul class="nu-grade-cartoes">
        <li v-for="l in MAIS" :key="l.to"><NuCartaoLink :to="l.to" :titulo="l.rotulo" /></li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
/* Sobre, na narrativa da marca (11/11/2026, 2ª rodada): a frase da Aportou em
   800 com o corte e a assinatura "Uma empresa Redentia" numa linha, ao lado do
   texto de sempre; depois "O que a Aportou não é" (o bloco da home) e os
   atalhos das páginas irmãs. O que é grátis e o que é a assinatura repetem
   o FAQ da home e o /assinar, sem número novo.
   Robustez (11/11/2026): a coluna do site, a entrada em token, o que vem abaixo
   da dobra entra ao chegar (v-revelar) e os atalhos com apertado e foco.
   Segunda passada (08/12/2026): a bandeirinha de 52px saiu (enfeite); a frase e
   a assinatura ficam (texto); os atalhos são o NuCartaoLink na .nu-grade-cartoes. */
.sob {
  --lado: var(--nu-coluna);
  display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: clamp(40px, 6vw, 96px); align-items: start;
  background: var(--nu-page); padding: var(--nu-respiro-topo) var(--lado) var(--nu-respiro-secao);
}
.sob__marca { position: sticky; top: 32px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.sob__frase {
  margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; max-width: 9em;
}
.sob__casa {
  display: inline-block; margin: 20px 0 0; padding-top: 14px; border-top: 1px solid var(--nu-painel-fio);
  color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto);
}
.sob__texto { max-width: 720px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-passo-cascata) both; }
.sob__texto :deep(.lgb__p:first-child) { margin-top: 0; color: var(--nu-ink); font-size: clamp(19px, 1.7vw, 22px); font-weight: var(--nu-w-medio); line-height: 1.45; letter-spacing: -0.01em; }
.sob__texto :deep(.lgb__p + .lgb__p) { margin-top: 20px; }

.sob__mais { background: var(--nu-page); padding: var(--nu-respiro-secao) var(--nu-coluna); }

@media (max-width: 900px) {
  .sob { grid-template-columns: 1fr; row-gap: clamp(32px, 7vw, 44px); }
  .sob__marca { position: static; }
}
@media (prefers-reduced-motion: reduce) {
  .sob__marca, .sob__texto { animation: none; }
}
</style>
