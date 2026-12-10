<script setup lang="ts">
// /calculadoras — hub das calculadoras (PR10). Contrato de UX:
// docs/redentia-nu/designs/Redentia Calculadoras Nu.dc.html (hero creme com
// eyebrow + H1 gigante + grid de cards-CTA). Contrato de SEO (regra nº1):
// TODO o texto do hub antigo (Frontend/app/pages/calculadora/index.vue)
// portado verbatim, na mesma ordem de tags (p lead → 8 cards com h2+p →
// h2 "Por que usar" + 4 h3/p → h2 "Qual calculadora usar" + 3 h3+li →
// h2 "Boas práticas" + 4 h3/p → CTA). Muda o visual, não o conteúdo.
//
// DECISÃO DE ARQUITETURA: as calculadoras individuais MANTÊM o path antigo
// /calculadora/<slug> (preserva URL equity pra migração de domínio); só o hub
// muda de /calculadora pra /calculadoras, com redirect 301 no nuxt.config.
//
// APORTOU (11/11/2026): mesma página, mesmo texto, mesma ordem. Muda a cara:
// o eyebrow com o corte, o cartão do quadro Home (ícone cobalto de traço,
// título 24px em 800, a chamada em azul com a seta que anda), o destaque no
// painel azul com o corte gigante, e as faixas em creme (sem faixa branca).
// O rótulo de cada cartão ("Simulação", "Valuation"…) e a chamada ("Usar
// calculadora"…) ficam: são texto de âncora dos links internos.
//
// ROBUSTEZ (11/11/2026, docs/aportou/robustez.md): mesma página, mesmo texto.
// O herói e os cartões entram em cascata de 60ms nas curvas dos tokens; as
// faixas abaixo da dobra entram com o v-revelar (nada fica escondido no HTML);
// o cartão clicável sobe 2px no hover, afunda ao apertar e tem o anel de foco;
// o selo "Dica" é o NuSelo; o painel do fim tem uma chamada só (a pílula com a
// seta) e a segunda vira o link com seta da base.

// REPASSE DA IDENTIDADE (07/12/2026, docs/aportou/identidade-nova.md): mesmo
// texto, mesma ordem. As faixas bege de borda a borda saíram: toda seção fica
// na régua da coluna, com o título de seção de 30px. Os cartões são o cartão
// branco do canvas (o ícone no quadrado creme, título de 20 em 600, o rótulo
// sem caixa alta); o destaque de juros compostos é o cartão branco com o fio
// azul (C5Calc), não mais o painel azul. O convite do fim é o cartão branco
// com o único botão azul da página.
const calculators = [
  {
    to: '/calculadora/juros-compostos',
    icon: ['M3 20c5 0 9-3 11-8s4-8 7-8', 'M3 20h18'],
    featured: true,
    eyebrow: 'Simulação',
    title: 'Juros Compostos',
    body: 'Simule rendimento de investimentos ao longo do tempo. Inclui aportes mensais e gráfico de evolução.',
    cta: 'Usar calculadora',
  },
  {
    to: '/calculadora/aposentadoria',
    icon: ['M6 3h12M6 21h12', 'M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9', 'M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9'],
    eyebrow: 'Longo prazo',
    title: 'Aposentadoria e viver de renda',
    body: 'Calcule quanto ter investido para parar de trabalhar. Considera INSS, inflação, expectativa de vida e a regra dos 4%.',
    cta: 'Planejar aposentadoria',
  },
  {
    to: '/calculadora/quanto-investir',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 12v.01'],
    eyebrow: 'Aporte',
    title: 'Quanto Investir',
    body: 'Descubra quanto investir mensalmente pra atingir uma meta financeira. Aportes precisos, sem chute.',
    cta: 'Calcular aportes',
  },
  {
    to: '/calculadora/planejamento',
    icon: ['M5 21V4', 'M5 4h12l-2.5 4 2.5 4H5'],
    eyebrow: 'Estratégia',
    title: 'Planejamento Patrimonial',
    body: 'Calcule quanto tempo e quanto investir pra atingir metas. Estratégias com dados reais da B3.',
    cta: 'Começar planejamento',
  },
  {
    to: '/calculadora/acoes',
    icon: ['M3 17l5.5-5.5 4 3.5L20 7.5', 'M15 7h5.5v5.5', 'M3 21h18'],
    eyebrow: 'Histórico real',
    // nome da ferramenta = title/H1 dela (bloco DONO DO CLUSTER em calculadora/acoes.vue)
    title: 'Simulador de Ações e Dividendos',
    body: 'Quanto teria ganho investindo em ações específicas? Análise com dados históricos reais e dividendos reinvestidos.',
    cta: 'Usar simulador',
  },
  {
    to: '/calculadora/preco-teto',
    icon: ['M4 20V10M10 20V4M16 20v-7M21 20H3', 'M14 7h7'],
    eyebrow: 'Preço justo',
    title: 'Preço Teto',
    body: 'Calcule o preço justo de ações usando Graham, Bazin, P/L setorial e valor patrimonial. Saiba se está barata ou cara.',
    cta: 'Usar calculadora',
  },
  {
    to: '/calculadora/imposto-renda',
    icon: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M14.5 9l-5 6', 'M9.5 9.5v.01M14.5 14.5v.01'],
    eyebrow: 'Tributação',
    title: 'Imposto de Renda',
    body: 'Calcule IR sobre day trade e swing trade. Gera DARF automático, compensa prejuízos e fica em dia com a Receita.',
    cta: 'Calcular IR',
  },
  {
    to: '/calculadora/ir-dividendos-jcp',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M8 16l8-8', 'M9.5 9.5v.01M14.5 14.5v.01'],
    eyebrow: 'Proventos',
    title: 'IR dividendos e JCP',
    body: 'Calcule o líquido de dividendos e de JCP. 10% acima de R$ 50 mil no mês e 17,5% no JCP.',
    cta: 'Calcular líquido',
  },
  {
    to: '/calculadora/cdb',
    icon: ['M4 19h16', 'M5 19V9l7-4 7 4v10', 'M9 19v-6M15 19v-6'],
    eyebrow: 'Renda fixa',
    title: 'CDB, LCI e LCA',
    body: 'Calcule o líquido de CDB, LCI e LCA com IR e IOF, a equivalência entre o isento e o tributado e a poupança no mesmo prazo.',
    cta: 'Calcular rendimento',
  },
  {
    to: '/calculadora/cdi',
    icon: ['M4 19h16', 'M5 16l4-5 4 3 6-7', 'M15 7h4v4'],
    eyebrow: 'Renda fixa',
    title: 'CDI',
    body: 'Calcule quanto rende um percentual do CDI com aporte mensal, com o IR de cada aporte e a evolução mês a mês.',
    cta: 'Calcular CDI',
  },
  {
    to: '/calculadora/selic',
    icon: ['M4 19h16', 'M5 16l4-5 4 3 6-7', 'M15 7h4v4'],
    eyebrow: 'Renda fixa',
    title: 'Selic',
    body: 'Calcule quanto rende o Tesouro Selic com aporte mensal, com o IR de cada aporte, a taxa de custódia e a comparação com a poupança.',
    cta: 'Calcular Selic',
  },
  {
    to: '/calculadora/dividend-yield',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 7v10M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-1.9-.4-2.5-1.2'],
    eyebrow: 'Renda passiva',
    title: 'Dividend Yield',
    body: 'Calcule DY atual, projetado e histórico de ações e FIIs. Compare ativos e ache os melhores pagadores.',
    cta: 'Calcular DY',
  },
]

const reasons = [
  { title: '100% gratuito', body: 'Todas as ferramentas livres, sem limite de uso ou cadastro pra abrir.' },
  { title: 'Dados reais', body: 'Histórico real da B3, com dividendos e proventos por ticker.' },
  { title: 'Gráficos vivos', body: 'Evolução do patrimônio em gráficos detalhados pra você ver o que aconteceu.' },
  { title: 'Privacidade', body: 'Suas simulações ficam locais. Não compartilhamos seus dados.' },
]

const guides = [
  {
    title: 'Juros Compostos',
    points: [
      'Simular investimentos de longo prazo',
      'Entender o impacto de aportes mensais',
      'Comparar diferentes taxas de retorno',
      'Planejar renda fixa ou fundos',
    ],
  },
  {
    title: 'Simulador de Ações',
    points: [
      'Ver quanto teria ganho em ações específicas',
      'Analisar reinvestimento de dividendos',
      'Comparar desempenho entre ativos',
      'Montar carteira de ações ou FIIs',
    ],
  },
  {
    title: 'Planejamento Patrimonial',
    points: [
      'Tem uma meta financeira específica',
      'Quer saber quanto tempo até bater o objetivo',
      'Precisa de carteira recomendada com dados reais',
      'Decidir entre estratégia agressiva ou conservadora',
    ],
  },
]

const tips = [
  {
    title: 'Seja realista nas taxas',
    body: 'O mercado brasileiro renda historicamente entre 10% e 15% ao ano em ações, mas com volatilidade alta. Use 8-10% pra projeções conservadoras.',
  },
  {
    title: 'Considere a inflação',
    body: 'A inflação corrói poder de compra. Sempre olhe retornos reais (acima da inflação), não nominais.',
  },
  {
    title: 'Diversifique sempre',
    body: 'Use o simulador pra testar diferentes combinações de ativos. Carteira variada reduz risco sem matar retorno.',
  },
  {
    title: 'Revise periodicamente',
    body: 'Refaça suas simulações de 6 em 6 meses. Os parâmetros mudam (selic, inflação, sua renda) e a estratégia precisa acompanhar.',
  },
]

usePageSeo({
  title: 'Calculadoras Financeiras: Juros, Ações e IR',
  description:
    'Calculadoras gratuitas: simule juros compostos, analise investimentos em ações e planeje seu patrimônio. Ferramentas com dados reais da B3.',
  path: '/calculadoras',
  breadcrumbs: [
    { name: 'Home', path: '/' },
    { name: 'Calculadoras', path: '/calculadoras' },
  ],
  structuredData: [
    {
      '@type': 'CollectionPage',
      name: 'Calculadoras Financeiras Gratuitas',
      description:
        'Conjunto de calculadoras financeiras para simular investimentos, analisar ações e planejar patrimônio.',
      about: {
        '@type': 'FinancialProduct',
        name: 'Ferramentas de Investimento',
        description: 'Calculadoras para planejamento financeiro e análise de investimentos',
      },
    },
  ],
})

// C1Folha (07/12/2026): o "Criar conta grátis" do fim abre a folha de conta
// para o visitante (o que a conta grátis já dá); quem tem conta segue como antes
const gestos = useGestoDaPagina()
// site novo: os botões do topo azul só para o visitante (como no Início)
const { perfil } = useMoldura()
definePageMeta({ azul: true })
</script>

<template>
  <div>
    <!-- Site novo (07/12/2026): o topo azul das calculadoras (o da ZPrecoTeto).
         O eyebrow, o H1 e o lead de sempre, no azul; a grade de cartões sobe
         sobre a borda dele, como a conta na preço teto. Texto e ordem iguais. -->
    <NuAzul rotulo="Calculadoras" :encaixe="false" class="chb__azul">
      <template #linha-topo><span class="chb__eyebrow">Ferramentas gratuitas</span></template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <template #numero>
        <h1 class="chb__h1 nu-t4-num">Calculadoras<br>de investidor.</h1>
      </template>
      <template #lado>
        <p class="chb__sub">Simule investimentos, analise histórico real de ações e planeje seu patrimônio. Decisões com dados da B3, sem misticismo.</p>
      </template>
    </NuAzul>
    <section class="chb__hero">
      <div class="chb__grid">
        <NuxtLink
          v-for="(c, i) in calculators"
          :key="c.to"
          :to="c.to"
          class="chb__card"
          :class="{ 'chb__card--blue': c.featured }"
          :style="{ '--i': i }"
        >
          <span class="chb__card-top">
            <span class="chb__card-icone"><svg class="chb__card-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in c.icon" :key="d" :d="d" /></svg></span>
            <span class="chb__card-eyebrow">{{ c.eyebrow }}</span>
          </span>
          <h2 class="chb__card-title">{{ c.title }}</h2>
          <p class="chb__card-body">{{ c.body }}</p>
          <span class="chb__card-cta">
            {{ c.cta }}
            <svg class="chb__card-seta" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15" /><path d="M13.5 6.5 19 12l-5.5 5.5" /></svg>
          </span>
        </NuxtLink>
      </div>
    </section>

    <!-- Por que usar (texto antigo verbatim) -->
    <section v-revelar class="chb__band chb__band--faixa">
      <NuSectionHeading eyebrow="Por que usar">O que separa essas calculadoras das genéricas</NuSectionHeading>
      <div class="chb__reasons">
        <article v-for="r in reasons" :key="r.title" class="chb__reason">
          <h3 class="chb__h3">{{ r.title }}</h3>
          <p class="chb__p">{{ r.body }}</p>
        </article>
      </div>
    </section>

    <!-- Qual calculadora usar (texto antigo verbatim) -->
    <section v-revelar class="chb__band">
      <NuSectionHeading eyebrow="Guia">
        Qual calculadora usar
        <template #dek>Cada ferramenta resolve um tipo diferente de pergunta. Aqui o atalho pra acertar de primeira.</template>
      </NuSectionHeading>
      <div class="chb__guides">
        <article v-for="g in guides" :key="g.title" class="chb__guide">
          <div class="chb__guide-head">
            <span class="chb__use-se">Use se…</span>
            <h3 class="chb__h3">{{ g.title }}</h3>
          </div>
          <ul class="chb__points">
            <li v-for="point in g.points" :key="point">
              <svg class="chb__check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span>{{ point }}</span>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <!-- Boas práticas (texto antigo verbatim) -->
    <section v-revelar class="chb__band chb__band--faixa">
      <NuSectionHeading eyebrow="Boas práticas">Como tirar mais dessas ferramentas</NuSectionHeading>
      <div class="chb__tips">
        <article v-for="tip in tips" :key="tip.title" class="chb__tip">
          <h3 class="chb__h3">{{ tip.title }}</h3>
          <p class="chb__p">{{ tip.body }}</p>
        </article>
      </div>
    </section>

    <!-- CTA final (texto antigo verbatim, só a marca muda) -->
    <section v-revelar class="chb__band">
      <div class="chb__cta nu-cartao-b">
        <h2 class="chb__cta-title">Pronto pra começar a investir?</h2>
        <p class="chb__cta-sub">Cadastre-se na Aportou pra ter análises com IA, acompanhamento de carteira e mais.</p>
        <div class="chb__cta-actions">
          <NuBotaoSeta tamanho="m" @click="gestos.pedir('geral', '/assinar?quiz=1&de=calculadoras')">Criar conta grátis</NuBotaoSeta>
          <NuLinkSeta to="/" class="chb__cta-link">Conhecer a plataforma</NuLinkSeta>
        </div>
      </div>
    </section>

    <NuVejaTambem :links="[
      { href: '/calculadora/preco-teto', label: 'Calculadora de preço teto' },
      { href: '/calculadora/preco-teto/fii', label: 'Preço-teto de FII' },
      { href: '/planilha/preco-teto', label: 'Planilha de preço-teto' },
    ]" />
  </div>
</template>

<style scoped>
/* ——— site novo (07/12/2026): o topo azul e a grade que sobe sobre ele ——— */
section.chb__azul.naz { padding-bottom: 120px; }
.chb__eyebrow { color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-medio); }
/* o H1 do topo do canvas: 64 a 72, 500, −0,04em (38 no celular) */
.chb__h1 {
  margin: 36px 0 0; color: var(--nu-white);
  font-size: clamp(38px, 6.6cqi, 72px); font-weight: var(--nu-w-display);
  letter-spacing: -0.04em; line-height: 1.02; text-shadow: var(--nu-azul-sombra-numero);
}
.chb__sub {
  color: var(--nu-azul-apoio); font-size: clamp(15px, 1.4vw, 17px); font-weight: var(--nu-w-texto);
  line-height: 1.55; margin: 0; max-width: 430px;
}
.chb__hero {
  position: relative; z-index: 2; margin-top: -88px;
  padding: 0 var(--nu-coluna);
}
@media (max-width: 1023px) {
  section.chb__azul.naz { padding-bottom: 72px; }
  .chb__h1 { margin-top: 12px; font-size: 38px; }
  .chb__hero { margin-top: -48px; }
}
.chb__grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 12px;
}
/* o cartão branco do canvas: raio 24, o ícone no quadrado creme */
.chb__card {
  position: relative;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink); border-radius: var(--nu-r-cartao-g); padding: 24px;
  display: flex; flex-direction: column; gap: 8px; min-height: 236px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both; animation-delay: calc(var(--i, 0) * var(--nu-passo-cascata));
}
.chb__card:hover { transform: translateY(-2px); box-shadow: var(--nu-cartao-sombra-hover); color: var(--nu-ink); }
.chb__card:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.chb__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.chb__card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
.chb__card-icone {
  flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px;
  background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
}
.chb__card-icon { flex: none; color: var(--nu-ink); }
.chb__card-eyebrow { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); text-align: right; }
.chb__card-title {
  margin: 0; color: inherit; font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.3;
}
.chb__card-body { margin: 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.chb__card-cta {
  margin-top: auto; padding-top: 8px; min-height: 44px;
  display: flex; align-items: center; gap: 4px;
  color: var(--nu-blue-text); font-size: 15px; font-weight: var(--nu-w-medio);
}
.chb__card-seta { flex: none; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.chb__card:hover .chb__card-seta { transform: translateX(3px); }

/* o destaque (C5Calc): o mesmo cartão branco, com o fio azul e o ícone cobalto */
.chb__card--blue { box-shadow: 0 0 0 1.5px var(--nu-blue), 0 18px 40px -22px rgba(37, 99, 235, .45); }
.chb__card--blue:hover { box-shadow: 0 0 0 1.5px var(--nu-blue), 0 22px 44px -20px rgba(37, 99, 235, .5); }
.chb__card--blue .chb__card-icone { background: var(--nu-blue-soft); box-shadow: none; }
.chb__card--blue .chb__card-icon { color: var(--nu-blue); }

/* ——— as seções: na régua da coluna, sem faixa de fundo ——— */
.chb__band { margin-top: var(--nu-respiro-secao); padding: 0 var(--nu-coluna); }
.chb__band--faixa { background: transparent; }
.chb__band :deep(.nsh) { margin-bottom: 0; }
.chb__h3 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao, 17px); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.chb__p { margin: 6px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }

.chb__reasons, .chb__tips {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px; margin-top: var(--nu-respiro-titulo);
}
/* o cartão branco pequeno do canvas */
.chb__reason, .chb__tip {
  background: var(--nu-white); border-radius: var(--nu-r-cartao-p); padding: 20px 22px;
  box-shadow: var(--nu-cartao-sombra);
}

/* qual calculadora usar: as linhas dentro do cartão branco, com o fio de dentro */
.chb__guides {
  display: flex; flex-direction: column; margin-top: var(--nu-respiro-titulo); padding: 0 28px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
}
.chb__guide {
  border-top: 1px solid var(--nu-cartao-fio); padding: 24px 0;
  display: flex; gap: clamp(18px, 3vw, 44px); flex-wrap: wrap;
}
.chb__guide:first-child { border-top: 0; }
.chb__guide-head { flex: 0 0 280px; min-width: min(240px, 100%); }
.chb__use-se { display: block; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); margin-bottom: 6px; }
.chb__points { list-style: none; margin: 0; padding: 0; flex: 1 1 280px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 28px; align-content: start; }
.chb__points li {
  display: flex; align-items: flex-start; gap: 10px;
  color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45;
}
.chb__check { flex: none; margin-top: 2px; color: var(--nu-blue-text); }

/* ——— o convite do fim: o cartão branco, texto à esquerda, o botão azul à direita ——— */
.chb__cta {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 20px 40px;
  padding: 32px;
}
.chb__cta-title {
  margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-secao);
  font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15;
}
.chb__cta-sub { grid-column: 1; margin: -12px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; max-width: 560px; }
.chb__cta-actions { grid-column: 2; grid-row: 1 / span 2; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.chb__cta-link { font-size: 15px; }

@media (max-width: 760px) {
  .chb__card { min-height: 0; padding: 20px; }
  .chb__points { grid-template-columns: minmax(0, 1fr); }
  .chb__guides { padding: 0 20px; }
  .chb__cta { grid-template-columns: minmax(0, 1fr); padding: 24px 20px; }
  .chb__cta-sub { margin-top: -8px; }
  .chb__cta-actions { grid-column: 1; grid-row: auto; align-items: stretch; }
  .chb__cta-actions :deep(.nbs) { width: 100%; }
  .chb__cta-actions .chb__cta-link { align-self: flex-start; }
}
</style>
