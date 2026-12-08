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

    <!-- segunda passada (08/12/2026): os quatro passos na linha do tempo do
         site (NuPassos, horizontal no computador) dentro de um cartão branco;
         cada título segue <h2> (o slot do passo); texto e ordem iguais -->
    <section class="hw">
      <div class="hw__cartao nu-cartao-b">
        <NuPassos :passos="steps.map((s) => ({ titulo: s.title, texto: s.description }))" :ativo="0" direcao="horizontal">
          <template #passo="{ passo }">
            <h2 class="hw__title">{{ passo.titulo }}</h2>
            <p class="hw__desc">{{ passo.texto }}</p>
          </template>
        </NuPassos>
      </div>
    </section>

    <!-- o fecho: o desenho do MercadoFecho (cartão branco, rótulo, a frase no
         tamanho de título de seção, um botão azul), mas a frase segue <p>: era
         <p> antes e a página não ganha um H2 novo (o MercadoFecho só tem h2) -->
    <section class="hwf">
      <div v-revelar class="hwf__painel nu-cartao-b">
        <div>
          <p class="nu-secao__rotulo">{{ MARCA.nome }}</p>
          <p class="nu-secao__titulo hwf__frase">{{ MARCA.frase }}</p>
        </div>
        <NuBotaoSeta to="/assinar?quiz=1&de=institucional" class="hwf__cta">Conectar carteira</NuBotaoSeta>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* o fecho no desenho do MercadoFecho (respiro 32, botão à direita) */
.hwf { padding: var(--nu-respiro-secao) var(--nu-coluna) 0; }
.hwf__painel { display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap; padding: 32px; }
.hwf__frase { margin: 8px 0 0; }
.hwf__cta { flex: none; }
@media (max-width: 640px) { .hwf__painel { padding: 24px 20px; } }
.hw { background: var(--nu-page); padding: var(--nu-respiro-topo) var(--nu-coluna) 0; }
.hw__cartao { padding: clamp(24px, 3vw, 32px); animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.hw__title {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.35; text-wrap: balance;
}
.hw__desc { margin: 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; }
@media (prefers-reduced-motion: reduce) { .hw__cartao { animation: none; } }
</style>
