<script setup lang="ts">
// /institucional/how-works — Como funciona a Aportou (até 11/11/2026, "…a Redentia"; portada VERBATIM de
// Frontend/app/pages/institucional/how-works.vue, cujo texto vinha do config do
// tenant: brand.howWorks.title + brand.howWorks.steps). Placeholders resolvidos:
// brand.name = "Redentia". Path e SEO preservados de propósito (mesma URL).
//
// Página curta: LegalHero (banda creme, par do gabarito legal) + os 4 passos
// numerados no estilo Nu (timeline vertical, número azul, tabular-nums). Título
// de cada passo é <h2> (par da semântica antiga). Header/ticker/footer vêm do
// layout default. Cor só via var(--nu-*).

const steps = [
  { title: 'Ferramentas abertas', description: 'O mercado do dia, as calculadoras, os rankings e os guias são grátis e não pedem conta.' },
  { title: 'Conecte a carteira', description: 'Pelo Open Finance, só leitura. A carteira conectada, os 2.000 cenários e a IA fazem parte da assinatura: R$ 19,99 por mês. Os 3 primeiros dias são grátis; o cartão é pedido no começo e a primeira cobrança vem no fim do teste.' },
  { title: 'Testa 2.000 futuros', description: 'A IA simula a sua carteira nos próximos cinco anos, em dinheiro de hoje. É uma simulação, não uma promessa de rendimento.' },
  { title: 'Chama só quando importa', description: 'Abra e saiba numa frase se está tudo normal. Quando algo pede você, ela avisa na hora.' },
]

usePageSeo({
  // SEO igual ao antigo (how-works.vue): brand.name resolvido = "Redentia". O
  // app.vue sufixa "· Redentia" em todo title (house style Nu).
  title: `Como funciona a ${MARCA.nome} | Consolide e analise seus investimentos`,
  description: `O mercado do dia, as calculadoras, os rankings e os guias são grátis e não pedem conta. A carteira conectada pelo Open Finance, os 2.000 cenários e a IA fazem parte da assinatura da ${MARCA.nome}.`,
  path: '/institucional/how-works',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Como funciona', path: '/institucional/how-works' },
  ],
})

// Title antigo já traz a marca + cauda de SEO — opt-out do sufixo global (igual /login).
useHead({ titleTemplate: null })
</script>

<template>
  <div>
    <LegalHero eyebrow="Institucional" title="Como funciona a Aportou" />

    <!-- repasse (07/12/2026): os quatro passos em cartões brancos do canvas,
         o número no ponto cobalto da linha do tempo; texto e ordem iguais -->
    <section class="hw">
      <ol class="hw__steps">
        <li v-for="(step, i) in steps" :key="i" class="hw__step nu-cartao-b">
          <div class="hw__num">{{ String(i + 1).padStart(2, '0') }}</div>
          <div class="hw__body">
            <h2 class="hw__title">{{ step.title }}</h2>
            <p class="hw__desc">{{ step.description }}</p>
          </div>
        </li>
      </ol>
    </section>

    <!-- o fecho: a frase da marca (MARCA.frase) num cartão branco e a mesma
         chamada da home, que abre o quiz da assinatura (o único botão azul) -->
    <section v-revelar class="hwf">
      <div class="hwf__painel nu-cartao-b">
        <div>
          <p class="nu-secao__rotulo">{{ MARCA.nome }}</p>
          <p class="hwf__frase">{{ MARCA.frase }}</p>
        </div>
        <NuBotaoSeta to="/assinar?quiz=1&de=institucional" class="hwf__cta">Conectar carteira</NuBotaoSeta>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hw {
  background: var(--nu-page);
  padding: clamp(32px, 4.4vw, 56px) var(--nu-coluna) 0;
}
.hw__steps {
  margin: 0; padding: 0; list-style: none;
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px;
}
.hw__step { display: flex; flex-direction: column; padding: 24px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.hw__step:nth-child(2) { animation-delay: var(--nu-passo-cascata); }
.hw__step:nth-child(3) { animation-delay: calc(var(--nu-passo-cascata) * 2); }
.hw__step:nth-child(4) { animation-delay: calc(var(--nu-passo-cascata) * 3); }
.hw__num {
  display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%;
  background: var(--nu-blue-bg); color: var(--nu-blue-text);
  font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
}
.hw__body { padding-top: 20px; }
.hw__title {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance;
}
.hw__desc {
  margin: 8px 0 0; color: var(--nu-gray);
  font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55;
}

/* ——— o fecho: o cartão branco com o botão azul ——— */
.hwf { background: var(--nu-page); padding: var(--nu-respiro-secao) var(--nu-coluna); }
.hwf__painel { display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap; padding: clamp(24px, 3vw, 32px); }
.hwf__frase {
  margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.hwf__cta { flex: none; }
@media (prefers-reduced-motion: reduce) { .hw__step { animation: none; } }
</style>
