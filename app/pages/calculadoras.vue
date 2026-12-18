<script setup lang="ts">
const categorias = ['Todas', 'Metas', 'Bolsa', 'Renda fixa', 'Impostos'] as const
const categoria = useState<typeof categorias[number]>('calculadoras:categoria', () => 'Todas')
const calculators = [
  {
    to: '/calculadora/juros-compostos',
    icon: ['M3 20c5 0 9-3 11-8s4-8 7-8', 'M3 20h18'],
    grupo: 'Metas',
    title: 'Juros compostos',
    body: 'Quanto vou acumular com aportes mensais?',
  },
  {
    to: '/calculadora/aposentadoria',
    icon: ['M6 3h12M6 21h12', 'M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9', 'M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9'],
    grupo: 'Metas',
    title: 'Aposentadoria',
    body: 'Quanto preciso para viver de renda?',
  },
  {
    to: '/calculadora/quanto-investir',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 12v.01'],
    grupo: 'Metas',
    title: 'Quanto investir',
    body: 'Quanto guardar por mês para atingir minha meta?',
  },
  {
    to: '/calculadora/planejamento',
    icon: ['M5 21V4', 'M5 4h12l-2.5 4 2.5 4H5'],
    grupo: 'Metas',
    title: 'Planejamento patrimonial',
    body: 'Quando vou alcançar meu objetivo?',
  },
  {
    to: '/calculadora/acoes',
    icon: ['M3 17l5.5-5.5 4 3.5L20 7.5', 'M15 7h5.5v5.5', 'M3 21h18'],
    grupo: 'Bolsa',
    // nome da ferramenta = title/H1 dela (bloco DONO DO CLUSTER em calculadora/acoes.vue)
    title: 'Simulador de ações',
    body: 'E se eu tivesse reinvestido os dividendos?',
  },
  {
    to: '/calculadora/preco-teto',
    icon: ['M4 20V10M10 20V4M16 20v-7M21 20H3', 'M14 7h7'],
    grupo: 'Bolsa',
    title: 'Preço teto',
    body: 'Qual é o preço teto estimado da ação?',
  },
  {
    to: '/calculadora/preco-teto/fii',
    icon: ['M3 21h18M5 21V5l9-2v18M14 9h5v12M9 9h1M9 13h1M9 17h1'],
    grupo: 'Bolsa',
    title: 'Preço teto de FII',
    body: 'Quanto pagar por cota para o rendimento que busco?',
  },
  {
    to: '/calculadora/imposto-renda',
    icon: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M14.5 9l-5 6', 'M9.5 9.5v.01M14.5 14.5v.01'],
    grupo: 'Impostos',
    title: 'Imposto de renda',
    body: 'Quanto devo pagar pelas operações em bolsa?',
  },
  {
    to: '/calculadora/ir-dividendos-jcp',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M8 16l8-8', 'M9.5 9.5v.01M14.5 14.5v.01'],
    grupo: 'Impostos',
    title: 'IR sobre dividendos e JCP',
    body: 'Quanto vou receber depois dos impostos?',
  },
  {
    to: '/calculadora/renda-fixa',
    icon: ['M3 20h18', 'M6 16V8h4v8M14 16V4h4v12'],
    grupo: 'Renda fixa',
    title: 'Simulador de renda fixa',
    body: 'Quanto recebo em CDB, LCI, LCA, Tesouro Selic ou poupança?',
  },
  {
    to: '/calculadora/ipca',
    icon: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5M12 7v5l3 2'],
    grupo: 'Renda fixa',
    title: 'Correção pelo IPCA',
    body: 'Quanto vale hoje um valor do passado?',
  },
  {
    to: '/calculadora/poupanca',
    icon: ['M3 7h18v13H3z', 'M3 7l14-4v4M21 12h-6v4h6'],
    grupo: 'Renda fixa',
    title: 'Poupança',
    body: 'Quanto rende a poupança com depósitos mensais?',
  },
  {
    to: '/calculadora/cdb',
    icon: ['M4 19h16', 'M5 19V9l7-4 7 4v10', 'M9 19v-6M15 19v-6'],
    grupo: 'Renda fixa',
    title: 'CDB, LCI e LCA',
    body: 'Qual rende mais depois dos impostos?',
  },
  {
    to: '/calculadora/cdi',
    icon: ['M4 19h16', 'M5 16l4-5 4 3 6-7', 'M15 7h4v4'],
    grupo: 'Renda fixa',
    title: 'CDI',
    body: 'Quanto rende um percentual do CDI?',
  },
  {
    to: '/calculadora/selic',
    icon: ['M4 19h16', 'M5 16l4-5 4 3 6-7', 'M15 7h4v4'],
    grupo: 'Renda fixa',
    title: 'Tesouro Selic',
    body: 'Quanto sobra depois das taxas e do IR?',
  },
  {
    to: '/calculadora/dividend-yield',
    icon: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 7v10M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-1.9-.4-2.5-1.2'],
    grupo: 'Bolsa',
    title: 'Dividend yield',
    body: 'Quanto o ativo pagou em relação ao preço?',
  },
]

// Dar acesso direto às ferramentas mais procuradas também no celular.
const destaque = ['preco-teto', 'juros-compostos', 'acoes', 'dividend-yield', 'quanto-investir']
const ordem = (url: string) => {
  const i = destaque.indexOf(url.split('/').at(-1)!)
  return i < 0 ? destaque.length : i
}
calculators.sort((a, b) => ordem(a.to) - ordem(b.to))
const visiveis = computed(() => calculators.filter(c => categoria.value === 'Todas' || c.grupo === categoria.value))

const reasons = [
  { title: '100% gratuito', body: 'Todas as ferramentas livres, sem limite de uso ou cadastro pra abrir.' },
  { title: 'Dados reais', body: 'Histórico real da B3, com dividendos e proventos por ticker.' },
  { title: 'Gráficos vivos', body: 'Evolução do patrimônio em gráficos detalhados pra você ver o que aconteceu.' },
  { title: 'Simulações', body: 'Calcule sem cadastro. Nas ferramentas com estrela, você pode salvar a simulação na sua conta.' },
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
    body: 'Experimente taxas diferentes e observe quanto a projeção muda. O rendimento futuro pode ser menor do que o histórico.',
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
</script>

<template>
  <div>
    <section class="chb__hero">
      <header class="chb__abertura">
      <h1 class="chb__h1">Calculadoras de investimentos</h1>
      <div class="chb__filtros" role="group" aria-label="Filtrar calculadoras">
        <button v-for="grupo in categorias" :key="grupo" type="button" :aria-pressed="categoria === grupo" @click="categoria = grupo">{{ grupo }}</button>
      </div>
      <span class="nu-sr" role="status">{{ visiveis.length }} calculadoras</span>
      </header>
      <div class="chb__grid">
        <NuxtLink prefetch-on="interaction" v-for="c in visiveis" :key="c.to" :to="c.to" class="chb__card">
          <svg class="chb__card-icon" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in c.icon" :key="d" :d="d" /></svg>
          <h2 class="chb__card-title">{{ c.title }}</h2>
          <p class="chb__card-body">{{ c.body }}</p>
          <HomeNovaSeta class="chb__card-seta" />
        </NuxtLink>
      </div>
    </section>

    <div class="nu-faixa-conta"><NuWhatsApp faixa calculadora="bancos" /></div>

    <section v-revelar class="chb__band chb__band--faixa">
      <NuSectionHeading eyebrow="Por que usar">O que separa essas calculadoras das genéricas</NuSectionHeading>
      <div class="chb__reasons">
        <article v-for="r in reasons" :key="r.title" class="chb__reason">
          <h3 class="chb__h3">{{ r.title }}</h3>
          <p class="chb__p">{{ r.body }}</p>
        </article>
      </div>
    </section>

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

    <section v-revelar class="chb__band chb__band--faixa">
      <NuSectionHeading eyebrow="Boas práticas">Como tirar mais dessas ferramentas</NuSectionHeading>
      <div class="chb__tips">
        <article v-for="tip in tips" :key="tip.title" class="chb__tip">
          <NuSelo tom="azul" tamanho="p" class="chb__tip-tag">Dica</NuSelo>
          <h3 class="chb__h3">{{ tip.title }}</h3>
          <p class="chb__p">{{ tip.body }}</p>
        </article>
      </div>
    </section>

    <NuVejaTambem :links="[
      { href: '/calculadora/preco-teto', label: 'Calculadora de preço teto' },
      { href: '/calculadora/preco-teto/fii', label: 'Preço-teto de FII' },
      { href: '/planilha/preco-teto', label: 'Planilha de preço-teto' },
    ]" />
    <NuFecho titulo="Explore uma carteira de exemplo">
      <button type="button" @click="gestos.pedir('geral', '/assinar?quiz=1&de=calculadoras')">Criar conta grátis <HomeNovaSeta /></button>
    </NuFecho>
  </div>
</template>

<style scoped>
.chb__abertura {
  margin: 8px; padding: clamp(24px,3vw,42px) max(16px,calc(var(--nu-coluna) - 8px)); border-radius: 16px;
  color: #fff; background: radial-gradient(ellipse 80% 165% at 94% -12%, #365aca, #1c327c 35%, transparent 85%), #0a1024;
}
.chb__h1 { margin: 0; font: 300 clamp(34px,4.7vw,66px)/1.04 var(--nu-hn-serifa); letter-spacing: -.035em; text-wrap: balance; }
.chb__filtros { display: flex; flex-wrap: wrap; gap: 5px; margin-top: clamp(16px,2vw,26px); }
.chb__filtros button {
  min-height: 44px; padding: 0 16px; border-radius: 30px; color: #d4e2ff; background: #dce9ff10;
  border: 0; font: 550 16px var(--nu-font); cursor: pointer; transition: background .2s, color .2s;
}
.chb__filtros button:hover { background: #dce9ff24; }
.chb__filtros button[aria-pressed=true] { background: #f2f5ff; color: #111a33; }
.chb__grid {
  margin: 12px var(--nu-coluna) 32px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); column-gap: 6vw;
}
.chb__card {
  display: grid; align-content: center; grid-template-columns: auto 1fr auto; gap: 4px 18px;
  border-bottom: 1px solid var(--nu-hn-fio-2); min-height: 96px; padding-block: 16px;
}
.chb__card:focus-visible, .chb__filtros button:focus-visible { outline: 3px solid #82aaff; outline-offset: 2px; }
.chb__card-icon { color: var(--nu-blue); grid-row: 1/3; align-self: center; }
.chb__card-title { margin: 0; font: 550 20px/1.2 var(--nu-font); letter-spacing: -.02em; }
.chb__card-body { grid-column: 2; margin: 0; font-size: 15px; line-height: 1.35; color: var(--nu-hn-cinza-2); }
.chb__card-seta { grid-column: 3; grid-row: 1/3; align-self: center; transition: transform .2s; }
.chb__card:hover { color: var(--nu-blue-text); }
.chb__card:hover .chb__card-seta { transform: translateX(3px); }
@media (max-width: 800px) {
  .chb__grid { grid-template-columns: minmax(0,1fr); margin-top: 0; }
  .chb__card { padding-block: 15px; gap: 3px 12px; }
  .chb__card-icon { width: 21px; }
  .chb__card-title { font-size: 17px; }
  .chb__card-body { font-size: 14px; }
}
@media (max-width: 540px) {
  .chb__abertura { margin: 5px; padding-block: 20px 15px; }
  .chb__filtros { margin-inline: -6px; gap: 2px; }
  .chb__filtros button { flex: auto; padding: 0 4px; font-size: clamp(12px,3.5vw,15px); }
}
.chb__band { background: var(--nu-page); padding: clamp(36px, 5vw, 68px) max(clamp(20px, 5.5vw, 80px), calc((100% - 1240px) / 2)); }
.chb__band--faixa { background: var(--nu-band); }
.chb__h3 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.2; }
.chb__p { margin: 8px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }

.chb__reasons, .chb__tips {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px; margin-top: clamp(32px, 4vw, 40px);
}
.chb__reason, .chb__tip {
  padding-block: 8px;
}
.chb__tip-tag { margin-bottom: 12px; }

.chb__guides { display: flex; flex-direction: column; margin-top: clamp(32px, 4vw, 40px); border-bottom: 1px solid var(--nu-line); }
/* linhas com fio de 1,5px, como o FAQ dos quadros */
.chb__guide {
  border-top: 1px solid var(--nu-line); padding: 26px 0;
  display: flex; gap: clamp(18px, 3vw, 44px); flex-wrap: wrap;
}
.chb__guide-head { flex: 0 0 300px; min-width: min(240px, 100%); }
.chb__use-se {
  display: block; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio);
  letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; margin-bottom: 8px;
}
.chb__points { list-style: none; margin: 0; padding: 0; flex: 1 1 280px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 28px; align-content: start; }
.chb__points li {
  display: flex; align-items: flex-start; gap: 10px;
  color: var(--nu-gray-3); font-size: 15.5px; font-weight: var(--nu-w-medio); line-height: 1.4;
}
.chb__check { flex: none; margin-top: 2px; color: var(--nu-green-text); }

@media (max-width: 640px) {
  .chb__card { min-height: 0; }
  .chb__points { grid-template-columns: minmax(0, 1fr); }
}
</style>
