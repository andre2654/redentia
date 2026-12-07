<script setup lang="ts">
// /calculadora/imposto-renda — calculadora de IR sobre ações do PR10 (fase 2).
// Contrato de UX: docs/redentia-nu/designs/Redentia Calculadoras Nu.dc.html
// (card creme de controles + número-herói + subcards + steps + FAQ accordion).
// Contrato de SEO (regra nº1): TODO o texto da página antiga
// (Frontend/app/pages/calculadora/imposto-renda.vue + components/calculator/
// IncomeTax.vue) verbatim, na MESMA ordem de tags (h1 → h2/h3/h4 → p → li →
// FAQ). Muda o visual. Path antigo mantido — preserva URL equity.
// Matemática em utils/ir-acoes.ts. Veio do IncomeTax.vue antigo e foi
// corrigida em 15/10/2026 contra a fonte oficial: isenção ATÉ R$ 20 mil
// (inclusive), DARF 6015 para swing e day trade, vencimento no último dia
// ÚTIL do mês seguinte. O texto sobre dividendos tratava a lei como projeto
// no Senado; agora segue a Lei 15.270/2025, em vigor desde 01/01/2026.
// A calculadora (estado, deep-links ?type=&sales=&profit=&loss=&month= e o
// DARF) mora em components/calculadoras/imposto-renda/
// CalcImpostoRendaSection.vue desde 21/10/2026, na frase.

// Data de atualização dinâmica (sinal de frescor — portado da página antiga).
const CONTENT_VERSION = '2026-10-15'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString()

// Cenários populares — long-tail SEO via deep-links (texto/URLs verbatim).
const popularScenarios = [
  { label: 'Lucro R$ 2.000 swing trade', sub: 'Vendas R$ 25 mil, IR 15%', to: '/calculadora/imposto-renda?type=swing&sales=25000&profit=2000' },
  { label: 'Lucro R$ 5.000 day trade', sub: 'Sem isenção, IR 20%', to: '/calculadora/imposto-renda?type=day&sales=80000&profit=5000' },
  { label: 'Vendas R$ 15.000 (isento)', sub: 'Lucro de R$ 3 mil, sem IR', to: '/calculadora/imposto-renda?type=swing&sales=15000&profit=3000' },
  { label: 'Vendas R$ 25.000 swing', sub: 'Lucro R$ 3 mil, paga IR', to: '/calculadora/imposto-renda?type=swing&sales=25000&profit=3000' },
  { label: 'Compensar prejuízo R$ 1.000', sub: 'Reduz IR no mês seguinte', to: '/calculadora/imposto-renda?type=swing&sales=30000&profit=2000&loss=1000' },
  { label: 'Day trade lucro R$ 10.000', sub: 'IR de R$ 2.000 (20%)', to: '/calculadora/imposto-renda?type=day&sales=120000&profit=10000' },
  { label: 'Swing R$ 50 mil em vendas', sub: 'Lucro R$ 8 mil tributado', to: '/calculadora/imposto-renda?type=swing&sales=50000&profit=8000' },
  { label: 'Prejuízo no mês', sub: 'Acumula pra compensar', to: '/calculadora/imposto-renda?type=swing&sales=30000&profit=-2000' },
  { label: 'Day trade prejuízo R$ 1.500', sub: 'Acumula em gaveta day', to: '/calculadora/imposto-renda?type=day&sales=40000&profit=-1500' },
  { label: 'Isenção exata R$ 20 mil', sub: 'Acima disso, IR sobre tudo', to: '/calculadora/imposto-renda?type=swing&sales=20000&profit=2000' },
]

// Regras principais (texto verbatim dos 2 cards)
const ruleCards = [
  {
    title: 'Swing Trade (Normal)',
    negative: false,
    items: [
      'Alíquota: <strong>15%</strong> sobre o lucro',
      'Isenção: Vendas até <strong>R$ 20.000/mês</strong>',
      'Código DARF: <strong>6015</strong>',
      'Pode compensar prejuízos',
      'Dividendos: 10% retidos só acima de R$ 50 mil/mês da mesma empresa',
    ],
  },
  {
    title: 'Day Trade',
    negative: false,
    items: [
      'Alíquota: <strong>20%</strong> sobre o lucro',
      '<strong>Sem isenção</strong> (qualquer valor)',
      'Código DARF: <strong>6015</strong> (o mesmo do swing)',
      '1% retido na fonte (crédito no IR)',
      'Mais complexo de controlar',
    ],
  },
]

// Passo a passo do DARF (5 steps verbatim → CalcSteps 01-05)
const darfSteps = [
  { title: 'Separe Swing Trade e Day Trade', html: 'São tributações diferentes (15% e 20%) e gavetas separadas de prejuízos. Calcule cada modalidade isoladamente. A calculadora tem um botão pra trocar entre os dois.' },
  { title: 'Calcule o Lucro do Mês', html: 'Some todas as vendas e subtraia os custos de compra. Inclua corretagem, emolumentos B3 e taxas, eles abatem o lucro tributável.' },
  { title: 'Verifique a Isenção (R$ 20 mil)', html: 'No swing trade, se as vendas totais do mês forem até R$ 20 mil, o lucro é isento de IR. Atenção: a isenção é sobre VENDAS, não sobre lucro. Day trade não tem essa regra.' },
  { title: 'Compense Prejuízos Acumulados', html: 'Se você teve prejuízo em meses anteriores (na mesma modalidade), pode abater do lucro atual antes de calcular o IR. Prejuízo não tem prazo de validade.' },
  { title: 'Gere e Pague o DARF até o Vencimento', html: 'Acesse o Sicalc Web da Receita Federal ou seu banco. Use o código 6015, que vale pra swing trade e day trade de pessoa física. Vencimento é o último dia útil do mês seguinte ao das operações. Se o fim do mês cair em fim de semana ou feriado, o prazo antecipa pro dia útil anterior.' },
]

// Erros que caem na malha fina / erros comuns (cards vermelhos verbatim)
const avoidCards = [
  { title: 'Não Controlar as Operações', body: 'Use planilha ou software. Não dá para confiar apenas na memória ou esperar a corretora fazer tudo.' },
  { title: 'Esquecer de Pagar o DARF', body: 'Multa de 0,33% ao dia. Configure lembretes, último dia útil do mês seguinte.' },
  { title: 'Não Declarar Operações Isentas', body: 'Mesmo isento, você DEVE declarar no IRPF anual. Omissão gera malha fina.' },
  { title: 'Misturar Swing e Day Trade', body: 'São tratados separadamente. Prejuízo de um não compensa lucro do outro.' },
]

const relatedRankings = [
  { to: '/ranking/maiores-dividend-yield', title: 'Maiores pagadoras de dividendos', sub: 'Maiores DY pra montar renda passiva' },
  { to: '/ranking/maiores-altas-mes', title: 'Maiores altas (planejar venda)', sub: 'Top performers nos últimos 30 dias' },
]

// FAQs verbatim da página antiga (15). O FAQPage JSON-LD é emitido pelo
// NuFaqAccordion — fonte única, mesmo padrão do app antigo.
const faqItems = [
  { q: 'O que acontece se eu não pagar o IR sobre ações?', a: 'Multa de 0,33% por dia de atraso (até o teto de 20%) somada aos juros Selic, mais cair na malha fina do IRPF anual. Em casos graves de omissão dolosa, configura crime contra a ordem tributária (Lei 8.137/90) com pena de 2 a 5 anos de reclusão. Se você esqueceu, pague o DARF em atraso o quanto antes, a multa é menor que sonegar.' },
  { q: 'Como funciona a isenção de R$ 20.000 em vendas?', a: 'Para swing trade, se o total de vendas de ações no mês for até R$ 20.000, o lucro fica isento de IR. Atenção: é sobre VENDAS brutas, não lucro. Se vendeu R$ 19 mil e lucrou R$ 5 mil, está isento. Se vendeu R$ 21 mil e lucrou só R$ 100, paga 15% de IR sobre os R$ 100. Vale por mês fiscal e por modalidade. Day trade NÃO tem essa isenção. Importante: a isenção não vale para FIIs nem ETFs.' },
  { q: 'Posso compensar prejuízos de meses anteriores?', a: 'Sim, e indefinidamente. Prejuízos no swing trade compensam lucros futuros do swing trade (gaveta separada). Prejuízos do day trade compensam lucros do day trade. Não cruzam: prejuízo de swing não abate lucro de day trade. Exemplo: prejuízo de R$ 3 mil em janeiro, lucro de R$ 5 mil em fevereiro = IR de 15% sobre apenas R$ 2 mil = R$ 300. Mantenha controle rigoroso, a Receita exige histórico.' },
  { q: 'Tenho que declarar operações isentas no IRPF?', a: 'Sim, mesmo operações isentas (vendas abaixo de R$ 20 mil) precisam constar no IRPF anual. Você declara: 1) saldo de ações em 31/12 (ficha "Bens e Direitos"); 2) operações realizadas no ano (ficha "Renda Variável"); 3) dividendos recebidos (ficha "Rendimentos Isentos"); 4) prejuízos acumulados (ficha "Prejuízos Acumulados"). A Receita cruza com a declaração das corretoras (e-Financeira), omissão é detectada e cai na malha fina.' },
  { q: 'Corretagem e taxas podem ser deduzidas do lucro?', a: 'Sim. Corretagem, emolumentos B3, taxa de custódia, ISS sobre corretagem e qualquer custo direto da operação são deduzidos do lucro tributável. Mantenha as notas de corretagem organizadas por mês. Exemplo: vendeu por R$ 10.000, comprou por R$ 8.000, pagou R$ 100 em custos totais. Lucro tributável = R$ 10.000 menos R$ 8.000 menos R$ 100, dá R$ 1.900. IR de 15% = R$ 285.' },
  { q: 'Qual a diferença entre swing trade e day trade pra fins de IR?', a: 'Day trade é a operação aberta e fechada no MESMO PREGÃO (mesmo dia, mesma corretora, mesmo ativo). Tudo o mais é swing trade, mesmo que você feche no dia seguinte. Swing: 15% de IR + isenção de R$ 20 mil/mês em vendas. Day: 20% de IR + sem isenção + 1% retido na fonte como antecipação (você abate no DARF). Os dois usam o mesmo código de DARF, 6015, mas são apurados separadamente e os prejuízos não cruzam entre si.' },
  { q: 'Quando vence o DARF de IR sobre ações?', a: 'Último dia útil do mês seguinte ao das operações. Se o último dia do mês cair em sábado, domingo ou feriado, o prazo antecipa pro dia útil anterior, nunca adia. Operações de janeiro de 2026 = DARF venceu em 27 de fevereiro, porque 28/02/2026 caiu num sábado. Operações de novembro de 2026 = DARF vence em 30 de dezembro, porque em 31/12 não há expediente bancário. Pague antes via Sicalc Web ou no internet banking, sem stress.' },
  { q: 'Como gerar o DARF na prática?', a: 'Três caminhos: 1) Sicalc Web da Receita Federal (gov.br/receitafederal), você preenche o código 6015 (swing ou day trade), valor, mês de competência e gera o boleto; 2) app do seu banco (Itaú, Bradesco, Nubank, etc), vá em "Pagar > Tributos" e siga; 3) gerador automático em corretoras (XP, Rico, NuInvest) que já calculam pra você. Use a calculadora desta página pra confirmar o valor antes.' },
  { q: 'IR de FIIs é diferente de IR de ações?', a: 'Sim. Os rendimentos mensais de FIIs são isentos de IR pra pessoa física (nas condições da lei), mas o ganho de capital tem alíquota de 20% (não 15%) e SEM isenção dos R$ 20 mil. Toda venda de FII com lucro paga IR de 20% sobre o ganho. Código DARF é 6015 também (mesmo de swing trade de ações), mas a alíquota é diferente. Prejuízos de FII compensam só lucros de FII, não cruzam com ações.' },
  { q: 'IR sobre dividendos: tenho que pagar?', a: 'Depende do valor. Desde 1º de janeiro de 2026 (Lei 15.270/2025), quando uma mesma empresa paga a você mais de R$ 50.000 em dividendos num mesmo mês, ela retém 10% de IR na fonte sobre o total pago no mês. Até R$ 50.000 por empresa por mês, não há retenção. Lucros apurados até 2025, com distribuição aprovada até 31/12/2025, ficam fora da regra. Rendimentos de FIIs seguem isentos pra pessoa física, nas condições da lei. JCP (Juros sobre Capital Próprio) tem 17,5% retidos na fonte desde 2026 (Lei Complementar 224/2025). A conta do líquido está na calculadora de IR sobre dividendos e JCP.', link: { texto: 'calculadora de IR sobre dividendos e JCP', to: '/calculadora/ir-dividendos-jcp' } },
  { q: 'O que acontece se eu vender ações no exterior?', a: 'Outras regras. Ganho de capital em ações estrangeiras (incluindo BDRs sem regime de fundos) tem alíquota progressiva de 15% a 22,5% conforme o lucro acumulado anual. BDRs negociados na B3 seguem regras de ações brasileiras (15% + isenção). REITs americanos têm dividendos com retenção na fonte de 30% (parte recuperável via tratado), e ganho de capital tributado pela tabela progressiva. Esta calculadora é focada em ações da B3, para o exterior consulte um contador.' },
  { q: 'Como declarar dividendos no IRPF?', a: 'Na declaração de 2026 (ano-base 2025), dividendos são rendimentos isentos. Declare em "Rendimentos Isentos e Não Tributáveis" linha 9 (lucros e dividendos recebidos). JCP entra em "Rendimentos Sujeitos à Tributação Exclusiva" linha 6. Some os valores recebidos durante o ano por empresa, com CNPJ do pagador. Os informes de rendimentos das corretoras já trazem essa separação.' },
  { q: 'FIIs têm IR sobre os dividendos?', a: 'Não. Dividendos mensais de FIIs negociados em bolsa são ISENTOS de IR pra pessoa física, desde que o FII tenha 100+ cotistas e o investidor detenha menos de 10% das cotas. O ganho de capital na venda da cota tem 20% de IR (sem isenção R$ 20k que vale só pra ações). DARF código 6015.' },
  { q: 'Como funciona o IR sobre criptomoedas no Brasil?', a: 'Vendas até R$ 35.000/mês são isentas. Acima, alíquota progressiva: 15% até R$ 5M, 17,5% até R$ 10M, 20% até R$ 30M, 22,5% acima. DARF código 4600, vence no último dia útil do mês seguinte. Saldo acima de R$ 5.000 em 31/12 deve constar em Bens e Direitos (código 81 BTC, 82 ETH, 89 outras).' },
  { q: 'Como funciona a tributação de dividendos a partir de 2026?', a: 'A Lei 15.270/2025, sancionada em 26/11/2025, vale desde 1º de janeiro de 2026. Quando uma mesma empresa paga a uma mesma pessoa física mais de R$ 50.000 em lucros e dividendos num mesmo mês, retém 10% de IR na fonte sobre o total pago. Até esse valor, não há retenção. A lei também criou a tributação mínima anual pra quem recebe mais de R$ 600 mil no ano, a partir da declaração de 2027, e o IR retido nos dividendos é abatido nesse acerto. Rendimentos de FIIs e Fiagros listados seguem isentos pra pessoa física, nas condições da lei.' },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Imposto de Renda', path: '/calculadora/imposto-renda' },
]
const veja = linksVejaTambem({ pagina: 'ir' })

usePageSeo({
  title: 'IR swing trade e day trade: calcule o DARF 2026',
  description:
    'Swing trade paga 15% de IR e day trade 20%, com isenção de R$ 20 mil em vendas de ações no mês no swing trade. Calcule o DARF 6015. Grátis.',
  path: '/calculadora/imposto-renda',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Calculadora de IR sobre Ações ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Calculadora gratuita de IR sobre ações com geração de informações para DARF, compensação de prejuízos acumulados, verificação de isenção de R$ 20 mil/mês em swing trade e cálculo automático do vencimento.',
      featureList: [
        'Cálculo de IR para swing trade (alíquota 15%)',
        'Cálculo de IR para day trade (alíquota 20%)',
        'Verificação automática da isenção de R$ 20 mil/mês',
        'Compensação de prejuízos acumulados em swing trade',
        'Geração de informações para DARF (código 6015, swing e day trade)',
        'Cálculo do vencimento do DARF (último dia útil do mês seguinte)',
        'Cenários populares pré-preenchidos via URL (deep-link)',
        'Cobertura das regras vigentes da Receita Federal',
        'Sem cadastro, sem propaganda, gratuito',
      ],
    },
    // FAQPage schema é emitido pelo <NuFaqAccordion> via useHead — fonte única.
  ],
})

// Site novo (07/12/2026, ZPrecoTeto/C5Calc): o resultado vai grande no topo azul,
// a conta encaixada na borda, a conversa logo abaixo; os textos longos em
// sanfonas fechadas com os mesmos H2 (o texto inteiro segue no HTML).
definePageMeta({ azul: true, conversaPropria: true })
</script>

<template>
  <div>
    <!-- ============ O resultado no azul, a conta encaixada e a conversa (CalcPaginaAzul, site novo 07/12/2026) ============ -->
    <!-- ============ Topo e conta na primeira tela (dono, 21/10/2026: "inspirado na Apple") ============ -->
    <!-- "calculadora de IR" fica no <title>, no JSON-LD e na faixa "Como Usar…" -->
    <!-- ============ Calculadora na frase (matemática em utils/ir-acoes.ts) ============ -->
    <CalcImpostoRendaSection section-id="ir" :trilha="trilha">
      <template #h1>Quanto de IR você paga em swing trade e day trade?</template>
      <template #apoio>Swing trade ou day trade: o imposto do mês, o DARF e o vencimento, em segundos.</template>
    </CalcImpostoRendaSection>

    <div class="cpa-corpo">
    <!-- a seção de CTA logo depois da conta e das tags (dono, 21/10/2026) -->
      <CalcFaixaCta
      class="cpa-convite"
        compacta
        titulo="Veja como essa conta se adapta à sua vida."
        texto="Com a conta grátis da Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade."
        :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=calc-ir' }"
        :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
      />
    <!-- ============ Cenários populares (deep-links, texto verbatim) ============ -->
      <CalcBand secao title="Cenários populares de IR sobre ações">
        <template #dek>
          <p>Clique em um cenário típico do investidor brasileiro e a calculadora carrega já preenchida com vendas, lucro e tipo de operação.</p>
        </template>
        <div class="ir__scenarios">
          <NuxtLink v-for="s in popularScenarios" :key="s.label" :to="s.to" class="ir__scenario">
            <span class="ir__scenario-label">{{ s.label }}</span>
            <span class="ir__scenario-sub">{{ s.sub }}</span>
          </NuxtLink>
        </div>
      </CalcBand>
      <div class="cpa-sanfonas">
      <!-- ============ Conteúdo educacional (texto verbatim, bandas do design) ============ -->
      <CalcSplit sanfona>
        <template #title>Simulador de IR sobre ações grátis e online</template>
        <div class="ir__prose">
          <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
          <p>O IR sobre ações no Brasil é <strong>15%</strong> (swing trade) ou <strong>20%</strong> (day trade) sobre o lucro mensal. Vendas até R$ 20.000/mês em swing trade são isentas. Exemplo: vendeu R$ 25.000 com R$ 3.000 de lucro? Paga 15% × R$ 3.000 = R$ 450 via DARF código 6015 até o último dia útil do mês seguinte.</p>
          <p>Use a calculadora acima para simular o imposto de renda devido em swing trade e day trade em segundos. Ideal pra apurar o DARF do mês antes do vencimento.</p>
        </div>
      </CalcSplit>
      <CalcSplit sanfona>
        <template #title>Como Funciona o IR sobre Ações no Brasil</template>
        <template #dek>
          <p>No Brasil, o Imposto de Renda sobre operações com ações segue regras específicas que todo investidor precisa conhecer. O não pagamento resulta em multas pesadas e problemas com a Receita Federal.</p>
        </template>
        <template #left>
          <h3 class="ir__sub">Regras Principais</h3>
        </template>
        <div class="ir__tiles ir__tiles--two">
          <div v-for="c in ruleCards" :key="c.title" class="ir__tile">
            <h4 class="ir__h4 ir__h4--accent">{{ c.title }}</h4>
            <ul class="ir__list">
              <!-- eslint-disable-next-line vue/no-v-html — conteúdo local confiável (strong) -->
              <li v-for="(it, i) in c.items" :key="i" v-html="it" />
            </ul>
          </div>
        </div>
      </CalcSplit>
      <CalcBand sanfona title="Tributação de Dividendos: o que Mudou com a Lei 15.270/2025">
        <template #dek>
          <p>A grande dúvida do investidor brasileiro em 2026 é a tributação de dividendos. A regra nova já vale desde 1º de janeiro de 2026, e entender o limite de R$ 50 mil por mês ajuda a organizar a carteira.</p>
        </template>
        <div class="ir__tiles ir__tiles--duo">
          <div class="ir__tile">
            <h3 class="ir__tile-title">Regra Vigente desde 2026</h3>
            <p class="ir__card-p">Lucros e dividendos pagos por uma mesma empresa a uma mesma pessoa física acima de R$ 50.000 num mesmo mês têm 10% de IR retido na fonte, calculado sobre o total pago no mês, sem deduções. Até R$ 50.000 por empresa por mês, o dividendo segue sem retenção. JCP (Juros sobre Capital Próprio) tem 17,5% retidos na fonte desde 2026 (Lei Complementar 224/2025). O verbete de <NuxtLink to="/glossario/jscp">juros sobre capital próprio</NuxtLink> mostra a conta do líquido.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Quem Entra na Retenção</h3>
            <p class="ir__card-p">O limite é por empresa pagadora e por mês. O investidor médio brasileiro, que recebe poucos milhares de reais em dividendos por mês de cada empresa, não entra na retenção. Lucros apurados até 2025, com distribuição aprovada até 31/12/2025 e pagos nos termos aprovados, ficam de fora mesmo quando pagos depois.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Tributação Mínima Anual</h3>
            <p class="ir__card-p">A mesma lei criou a tributação mínima do IRPF pra quem recebe mais de R$ 600 mil no ano, a partir da declaração de 2027 (ano-base 2026). A alíquota sobe até 10% a partir de R$ 1,2 milhão. O IR retido nos dividendos é antecipação e é abatido nesse acerto anual.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">FIIs e Fiagros</h3>
            <p class="ir__card-p">Rendimentos de FIIs e Fiagros com cotas negociadas em bolsa seguem isentos pra pessoa física, nas condições da lei, e não entram na retenção de 10% sobre dividendos. O ganho de capital na venda das cotas continua tributado em 20%.</p>
          </div>
        </div>
        <p class="ir__note">Aviso: esta calculadora trata do IR sobre a venda de ações. A retenção sobre dividendos e JCP está na <NuxtLink to="/calculadora/ir-dividendos-jcp" class="ir__link">calculadora de IR sobre dividendos e JCP</NuxtLink>. Base legal: Lei 15.270/2025, em vigor desde 1º de janeiro de 2026.</p>
      </CalcBand>
      <!-- ============ Passo a passo do DARF (anatomia EXATA do design: banda creme + card branco de steps) ============ -->
      <CalcBand sanfona title="Passo a Passo para Pagar o DARF">
        <div class="ir__band-body"><CalcSteps :steps="darfSteps" /></div>
      </CalcBand>
      <!-- ============ Declaração IRPF (banda branca, tiles creme) ============ -->
      <CalcBand sanfona title="Como Declarar Suas Ações no IRPF 2026">
        <template #dek>
          <p>Pagar o DARF mensal não substitui a declaração anual no IRPF. A Receita Federal exige a declaração completa de operações em renda variável, mesmo as isentas, e cruza a informação com a e-Financeira das corretoras. Veja o que precisa ser feito:</p>
        </template>
        <div class="ir__tiles ir__tiles--duo">
          <div class="ir__tile">
            <h3 class="ir__tile-title">Quando Você é Obrigado a Declarar</h3>
            <ul class="ir__list">
              <li>Vendas totais em ações superiores a R$ 40.000 no ano (mesmo que isentas mensalmente).</li>
              <li>Qualquer operação com IR devido (swing trade tributado ou day trade).</li>
              <li>Recebimento de dividendos acima de R$ 200/mês ou demais critérios gerais do IRPF.</li>
              <li>Saldo de ativos em renda variável superior a R$ 1.000 em 31/12.</li>
            </ul>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Onde Declarar Cada Item</h3>
            <ul class="ir__list">
              <li><strong>Bens e Direitos (código 31):</strong> ações ordinárias e preferenciais detidas em 31/12.</li>
              <li><strong>Bens e Direitos (código 73):</strong> cotas de FIIs em 31/12.</li>
              <li><strong>Rendimentos Isentos e Não Tributáveis (linha 9):</strong> dividendos recebidos.</li>
              <li><strong>Rendimentos Sujeitos à Tributação Exclusiva (linha 6):</strong> JCP (Juros sobre Capital Próprio).</li>
              <li><strong>Renda Variável (anexo):</strong> operações sujeitas a IR (lucros, prejuízos, IR pago via DARF, IR retido na fonte).</li>
            </ul>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Ferramentas Oficiais</h3>
            <ul class="ir__list">
              <li><strong>GCAP:</strong> programa da Receita Federal pra calcular ganho de capital fora da bolsa, gera arquivo que importa direto no IRPF.</li>
              <li><strong>Sicalc Web:</strong> ferramenta oficial para gerar DARF mensal (código 6015, swing e day trade).</li>
              <li><strong>Programa IRPF:</strong> baixe o programa do ano-base 2026 no site da Receita Federal pra preencher e transmitir a declaração.</li>
            </ul>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Erros Comuns que Caem na Malha Fina</h3>
            <ul class="ir__list">
              <li>Esquecer de declarar saldo de ações ou FIIs em 31/12 (mesmo se já constava em ano anterior).</li>
              <li>Não somar custos de aquisição (corretagem, emolumentos), inflando o lucro tributado.</li>
              <li>Misturar gavetas de prejuízo (swing trade, day trade, FIIs e criptomoedas têm controles separados).</li>
              <li>Omitir dividendos sob a justificativa de serem isentos. Isenção exige declaração mesmo assim.</li>
              <li>Declarar valor de mercado em vez de custo de aquisição em Bens e Direitos (a regra é custo de aquisição).</li>
            </ul>
          </div>
        </div>
      </CalcBand>
      <!-- ============ FIIs (banda creme, tiles brancos) ============ -->
      <CalcBand sanfona title="IR sobre FIIs (Fundos Imobiliários)">
        <template #dek>
          <p>Fundos Imobiliários têm regime tributário próprio, diferente das ações. Saber a regra evita pagar imposto a mais ou a menos.</p>
        </template>
        <div class="ir__tiles ir__tiles--duo">
          <div class="ir__tile">
            <h3 class="ir__tile-title">Dividendos Mensais</h3>
            <p class="ir__card-p">Os rendimentos mensais distribuídos pelos FIIs são ISENTOS de IR para pessoa física. Para a isenção valer, o FII precisa atender três condições: cota negociada em bolsa (ou mercado de balcão organizado), ter pelo menos 100 cotistas e o investidor precisa deter menos de 10% do total de cotas.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Ganho de Capital na Venda</h3>
            <p class="ir__card-p">A alíquota é de 20% sobre o lucro da venda da cota (compra menos venda menos custos). NÃO existe a isenção dos R$ 20 mil/mês que vale para ações. Toda venda de FII com lucro paga IR de 20%, mesmo se a venda total do mês for pequena.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Compensação de Prejuízo</h3>
            <p class="ir__card-p">Prejuízo em FII compensa apenas lucro futuro de FII (gaveta separada de ações, ETFs e criptos). A compensação é indefinida no tempo.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Exemplo Prático</h3>
            <p class="ir__card-p">Você comprou 100 cotas de HGLG11 a R$ 150 (custo R$ 15.000) e vendeu por R$ 160 (R$ 16.000). Lucro bruto R$ 1.000. IR devido: 20% × R$ 1.000 = R$ 200. Pague via DARF código 6015 até o último dia útil do mês seguinte. Declare em Bens e Direitos (código 73), Renda Variável e Rendimentos Isentos (dividendos recebidos no ano).</p>
          </div>
        </div>
      </CalcBand>
      <!-- ============ Criptomoedas (banda branca, tiles creme) ============ -->
      <CalcBand sanfona title="IR sobre Criptomoedas">
        <template #dek>
          <p>Bitcoin, Ethereum e demais criptomoedas têm regime próprio definido pela IN RFB 1.888/2019 e atualizações. Confunde porque parece ações, mas as regras divergem em pontos importantes.</p>
        </template>
        <div class="ir__tiles ir__tiles--duo">
          <div class="ir__tile">
            <h3 class="ir__tile-title">Faixa de Isenção Mensal</h3>
            <p class="ir__card-p">Vendas de criptomoedas até R$ 35.000 por mês (somando todos os ativos) são ISENTAS de IR. Acima desse limite, todo o lucro é tributado.</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Alíquotas Progressivas</h3>
            <ul class="ir__list">
              <li>15% sobre lucro até R$ 5 milhões.</li>
              <li>17,5% sobre lucro entre R$ 5 milhões e R$ 10 milhões.</li>
              <li>20% sobre lucro entre R$ 10 milhões e R$ 30 milhões.</li>
              <li>22,5% sobre lucro acima de R$ 30 milhões.</li>
            </ul>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">DARF e Vencimento</h3>
            <p class="ir__card-p">Use o código DARF 4600. Vencimento é o último dia útil do mês seguinte ao da operação tributável. Não dá pra compensar prejuízo de criptomoedas com lucro de ações nem com FIIs (cada um em sua própria gaveta).</p>
          </div>
          <div class="ir__tile">
            <h3 class="ir__tile-title">Declaração no IRPF</h3>
            <p class="ir__card-p">Quem teve saldo superior a R$ 5.000 em criptomoedas em 31/12 deve declarar em Bens e Direitos com os códigos: 81 (Bitcoin), 82 (Ethereum) e 89 (demais criptoativos). As corretoras Mercado Bitcoin, Binance, Foxbit e demais geram relatórios anuais de movimentação que ajudam a preencher os campos. Quem opera há mais tempo precisa também observar a obrigação acessória mensal da IN 1.888 quando movimenta acima de R$ 30 mil em uma única exchange.</p>
          </div>
        </div>
      </CalcBand>
      </div>
    <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
      <CalcPerguntas :items="faqItems">
        <template #titulo>Perguntas Frequentes sobre IR de Ações</template>
      </CalcPerguntas>
      <div class="cpa-sanfonas">
      <!-- ============ Evite estes erros (texto verbatim) ============ -->
      <CalcBand sanfona title="Evite Estes Erros">
        <div class="ir__tiles ir__tiles--duo">
          <div v-for="c in avoidCards" :key="c.title" class="ir__tile ir__tile--danger">
            <h4 class="ir__h4 ir__h4--negative">{{ c.title }}</h4>
            <p class="ir__card-p">{{ c.body }}</p>
          </div>
        </div>
      </CalcBand>
      </div>
    <!-- ============ Rankings + outras ferramentas + E-E-A-T + CTA ============ -->
      <CalcBand secao class="cpa-fim" title="Rankings Relacionados">
        <template #dek>
          <p>Explore listas atualizadas diariamente com os melhores ativos da B3 para complementar sua análise.</p>
        </template>
        <div class="ir__grid-cards">
          <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="ir__card-link">
            <h3 class="ir__card-link-title">{{ r.title }}</h3>
            <p class="ir__card-p">{{ r.sub }}</p>
          </NuxtLink>
        </div>
      </CalcBand>
      <CalcBand secao class="cpa-fim" title="Outras Ferramentas">
        <div class="ir__grid-cards">
          <NuxtLink to="/calculadora/acoes" class="ir__card-link">
            <h3 class="ir__card-link-title">Simulador de Ações</h3>
            <p class="ir__card-p">Simule investimentos em ações</p>
          </NuxtLink>
          <NuxtLink to="/calculadora/preco-teto" class="ir__card-link">
            <h3 class="ir__card-link-title">Preço Teto</h3>
            <p class="ir__card-p">Descubra se ação está barata</p>
          </NuxtLink>
          <NuxtLink to="/calculadora/ir-dividendos-jcp" class="ir__card-link">
            <h3 class="ir__card-link-title">IR sobre dividendos e JCP</h3>
            <p class="ir__card-p">Líquido do dividendo e do JCP no mês</p>
          </NuxtLink>
        </div>

        <aside class="ir__eeat">
          <p class="ir__eeat-title">Conteúdo revisado pela equipe de análise da Aportou</p>
          <p class="ir__eeat-p">
            Cálculos baseados nas regras vigentes da Receita Federal do Brasil para tributação de ganhos em renda variável (Lei 11.033/2004 e IN RFB 1.585/2015): swing trade com alíquota de 15% e isenção de R$ 20 mil/mês em vendas, day trade com alíquota de 20% sem isenção, vencimento do DARF no último dia útil do mês subsequente.
          </p>
          <p class="ir__eeat-small">
            Fontes: <a href="https://www.gov.br/receitafederal" target="_blank" rel="noopener nofollow" class="ir__link">Receita Federal do Brasil</a>,
            <a href="https://www.b3.com.br" target="_blank" rel="noopener nofollow" class="ir__link">B3 (Brasil, Bolsa, Balcão)</a>,
            <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm" target="_blank" rel="noopener nofollow" class="ir__link">Lei 11.033/2004</a>.
          </p>
        </aside>
      </CalcBand>
      <NuVejaTambem class="cpa-fim" :links="veja" />
    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
      <CalcFaixaCta
      class="cpa-final"
        titulo="Controle seus investimentos na Aportou"
        texto="Acompanhe sua carteira, receba alertas e tenha relatórios prontos para o IR."
        :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=calc-ir' }"
        :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
      />

      <!-- o pé: o eyebrow antigo, os chips e a data (texto de sempre) -->
      <footer class="cpa-pe">
        <CalcMetaStrip
          label="Calculadora · IR sobre Ações"
          :chips="['100% gratuito', 'Cálculo instantâneo', 'DARF pronto (6015)', 'Compensa prejuízos']"
          :updated="lastUpdatedText"
        />
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* ——— tipografia compartilhada ——— */
.ir__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
/* robustez (11/11/2026): título de cartão que não é link fica em carvão (azul é o que se clica ou se mexe) */
.ir__h4--accent { color: var(--nu-ink); }
.ir__h4--negative { color: var(--nu-red-text); }
.ir__link { text-decoration: underline; }
.ir__link:hover { color: var(--nu-blue-text); }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.ir__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.ir__prose p:last-child { margin-bottom: 0; }
.ir__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.ir__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.ir__band-body { margin-top: clamp(30px, 4vw, 48px); }

/* ——— cenários populares ——— */
.ir__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.ir__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.ir__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.ir__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.ir__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.ir__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.ir__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— tiles (grid de cards pequenos, mesma família do hub) ——— */
.ir__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.ir__tiles--two {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  max-width: none; margin-top: 0;
}
.ir__tiles--duo {
  grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: 18px;
}
.ir__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
.cbd--cream .ir__tile { background: var(--nu-white); }
.csp--cream .ir__tile { background: var(--nu-white); }
.ir__tile--danger { background: var(--nu-red-tint); }
.ir__tile-title { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.ir__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.ir__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.7; }
.ir__list :deep(strong), .ir__list strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.ir__note {
  margin: 22px auto 0; max-width: 680px; text-align: center;
  color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6;
}

/* ——— cards-link (rankings / outras ferramentas) ——— */
.ir__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 980px; margin-left: auto; margin-right: auto;
}
.ir__card-link {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-panel); padding: 26px;
  display: flex; flex-direction: column; gap: 6px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.ir__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.ir__card-link:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.ir__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.ir__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

/* ——— pills / E-E-A-T / CTA ——— */
.ir__eeat {
  background: var(--nu-white); border-radius: var(--nu-r-card-lg);
  padding: clamp(24px, 3vw, 36px); margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px;
}
.ir__eeat-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.ir__eeat-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.ir__eeat-small { margin: 12px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
</style>
