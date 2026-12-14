<script setup lang="ts">
// /calculadora/planejamento — calculadora de Planejamento Patrimonial (PR10,
// fase 2). Contrato de UX: docs/redentia-nu/designs/Redentia Calculadoras
// Nu.dc.html via kit app/components/calc/* (mesma estrutura da página
// exemplar /calculadora/juros-compostos). Contrato de SEO (regra nº1): TODO
// o texto da página antiga (Frontend/app/pages/calculadora/planejamento.vue)
// verbatim, na MESMA ordem de tags (h1 → h2/h3/h4 → p → li → FAQ). Muda o
// visual, não o conteúdo. Path antigo mantido — preserva URL equity.
// Matemática: porte exato do backend antigo em
// components/calculadoras/planejamento/planning-math.ts (dados reais B3).

// Data de atualização dinâmica (sinal de frescor — portado da página antiga).
const CONTENT_VERSION = '2026-12-08'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString().slice(0, 10)

// Cenários populares — long-tail SEO via deep-links (texto/URLs verbatim da
// página antiga; o PlanejamentoCalcSection lê ?goal=&monthly=&strategy= e a
// conta aparece sozinha, como em toda mudança na frase).
const popularScenarios = [
  { label: 'R$ 1 milhão em 20 anos', sub: 'Aporte de R$ 1.500/mês', to: '/calculadora/planejamento?goal=1000000&monthly=1500&strategy=rentabilidade' },
  { label: 'R$ 500 mil em 10 anos', sub: 'Médio prazo, perfil agressivo', to: '/calculadora/planejamento?goal=500000&monthly=2500&strategy=rentabilidade' },
  { label: 'R$ 800 mil aposentadoria', sub: 'Carlos, 45 anos, R$ 3k/mês', to: '/calculadora/planejamento?goal=800000&monthly=3000&strategy=seguranca' },
  { label: 'R$ 150 mil entrada imóvel', sub: 'R$ 1.500/mês em 7 anos', to: '/calculadora/planejamento?goal=150000&monthly=1500&strategy=rentabilidade' },
  { label: 'R$ 300 mil em 8 anos', sub: 'Aporte de R$ 2.000/mês', to: '/calculadora/planejamento?goal=300000&monthly=2000&strategy=rentabilidade' },
  { label: 'R$ 2 milhões, perfil agressivo', sub: 'Aporte de R$ 4k/mês', to: '/calculadora/planejamento?goal=2000000&monthly=4000&strategy=rentabilidade' },
  { label: 'R$ 100 mil em 3 anos', sub: 'Reserva robusta R$ 2.500/mês', to: '/calculadora/planejamento?goal=100000&monthly=2500&strategy=seguranca' },
  { label: 'R$ 600 mil, perfil conservador', sub: 'Defensivo + renda fixa', to: '/calculadora/planejamento?goal=600000&monthly=2000&strategy=seguranca' },
  { label: 'Renda passiva R$ 5k/mês via FIIs', sub: 'Meta R$ 750k em FIIs', to: '/calculadora/planejamento?goal=750000&monthly=2500&strategy=seguranca' },
  { label: 'Patrimônio R$ 1.5M aos 50', sub: 'R$ 3k/mês começando aos 30', to: '/calculadora/planejamento?goal=1500000&monthly=3000&strategy=rentabilidade' },
  { label: 'FIRE em 15 anos', sub: 'R$ 1M com aporte agressivo', to: '/calculadora/planejamento?goal=1000000&monthly=2800&strategy=rentabilidade' },
  { label: 'Independência financeira em 25 anos', sub: 'R$ 1.5M com R$ 1.500/mês', to: '/calculadora/planejamento?goal=1500000&monthly=1500&strategy=rentabilidade' },
]

const whyCards = [
  { title: 'Clareza de Objetivos', body: 'Transforme sonhos vagos em metas concretas. "Quero ficar rico" vira "Preciso de R$ 500 mil em 15 anos investindo R$ 1.500/mês".' },
  { title: 'Estratégia Realista', body: 'Baseada em dados reais, não em otimismo exagerado. Você saberá se sua meta é viável ou se precisa ajustar aportes/prazos.' },
  { title: 'Carteira de Exemplo', body: 'A conta usa uma cesta fixa de ativos para cada estratégia, com pesos iguais, e o rendimento dela nos últimos 5 anos. Serve para estimar o prazo, não para escolher o que comprar.' },
  { title: 'Acompanhamento do Progresso', body: 'Com metas claras, você pode acompanhar seu progresso mensalmente e fazer ajustes conforme necessário.' },
]

const howToSteps = [
  { title: 'Defina Sua Meta Financeira', html: 'Quanto você quer acumular? Pense em objetivos concretos: R$ 300 mil para entrada de um imóvel, R$ 1 milhão para aposentadoria, R$ 500 mil para liberdade financeira. Seja específico.' },
  { title: 'Defina Seu Aporte Mensal', html: 'Quanto você consegue investir todo mês de forma consistente? Seja realista, é melhor prometer menos e cumprir do que ser ambicioso e desistir. Lembre-se: consistência vence valor.' },
  { title: 'Escolha Sua Estratégia', html: '<strong>Rentabilidade:</strong> a conta usa uma cesta só de ações, que oscila mais. <strong>Segurança:</strong> a conta usa uma cesta com ações, FIIs e uma parte em renda fixa, que oscila menos.' },
  { title: 'Analise os Resultados', html: 'Veja quanto tempo levaria para atingir sua meta, a cesta de exemplo usada na conta com o peso de cada ativo, a projeção de patrimônio e o rendimento histórico de cada ativo.' },
  { title: 'Revise a Conta', html: 'Refaça a simulação quando a meta, o aporte ou o prazo mudarem. O rendimento passado da cesta muda com o tempo, e a conta muda junto.' },
]

const allocationCards = [
  { title: 'Conservador', body: '80% renda fixa + 15% FIIs + 5% ações. A maior parte em renda fixa, que oscila pouco. Renda fixa também tem risco, de crédito e de prazo.' },
  { title: 'Moderado', body: '50% renda fixa + 30% renda variável (ações + FIIs) + 20% internacional/ouro. Divide a carteira entre classes que oscilam de formas diferentes.' },
  { title: 'Arrojado', body: '70% renda variável + 20% internacional + 10% renda fixa pra reserva. Oscila mais, e quedas de 30% a 50% em renda variável já aconteceram na bolsa brasileira.' },
]

const interpretCards = [
  { title: 'Ticker e Nome', body: 'O código de negociação do ativo na B3 e o nome da empresa ou do fundo. A renda fixa aparece como uma linha só, com taxa fixa de 10% ao ano.' },
  { title: 'Peso (%)', body: 'A fatia de cada ativo na cesta usada pela conta. Os pesos são iguais entre os ativos: com 3 ativos, cada um tem 33,3%. O peso entra na média de rendimento, não é uma indicação de compra.' },
  { title: 'Retorno Histórico', body: 'Quanto o ativo rendeu no período analisado. Passado não garante futuro.' },
  { title: 'CAGR (Retorno Anual Composto)', body: 'A taxa média anual de crescimento. É mais precisa que retorno total para comparar ativos.' },
  { title: 'Dividendos Totais', body: 'Quanto você teria recebido em proventos reinvestidos ao longo do período. A parte dos dividendos no retorno varia de ativo para ativo.' },
]

const sucessorioCards = [
  { title: 'Instrumentos clássicos', body: 'Testamento (define partilha além da regra legal), doação em vida com usufruto (você fica com a renda enquanto vivo), holding familiar (PJ que centraliza patrimônio), seguro de vida resgatável (não entra em inventário).' },
  { title: 'ITCMD e custos', body: 'ITCMD (imposto de transmissão por herança) varia de 4% a 8% conforme o estado. Holding familiar costuma render economia tributária + planejamento, mas custa R$ 5-15 mil/ano de manutenção, só faz sentido pra patrimônio acima de R$ 1 milhão.' },
]

const tipCards = [
  { title: '1. Automatize Seus Aportes', body: 'Configure transferências automáticas da sua conta para a corretora. Trate o investimento como uma conta que você DEVE pagar todo mês.' },
  { title: '2. Comece Hoje', body: 'Não espere "ter mais dinheiro" ou "estudar mais". Comece com o que você tem e aprenda fazendo. Cada mês que passa é um mês perdido de juros compostos.' },
  { title: '3. Mantenha Reserva de Emergência', body: 'Antes de investir pesado, tenha 6 meses de despesas em renda fixa líquida. Isso evita vender investimentos em emergências.' },
  { title: '4. Celebre Marcos', body: 'Ao atingir 25%, 50%, 75% da meta, celebre! Isso mantém a motivação para os próximos anos de disciplina.' },
  { title: '5. Eduque-se Continuamente', body: 'Leia sobre investimentos, acompanhe notícias econômicas, estude os ativos da sua carteira. Conhecimento reduz ansiedade e melhora decisões.' },
  { title: '6. Ajuste Quando Necessário', body: 'Se sua renda aumentar, aumente os aportes. Se sua meta mudar, refaça o planejamento. Flexibilidade é importante, mas mantenha a disciplina.' },
]

const errorCards = [
  { title: 'Metas Irrealistas', body: 'Querer R$ 1 milhão em 5 anos investindo R$ 500/mês não é viável. A calculadora mostra o prazo que cada combinação de meta e aporte pede.' },
  { title: 'Pular Aportes Mensais', body: 'Inconsistência destrói o planejamento. Se você investe 10 meses e pula 2, perde muito do efeito composto. Seja consistente.' },
  { title: 'Vender em Pânico', body: 'Crises acontecem. Quedas de 20-30% são normais em ações. Vender em pânico cristaliza prejuízos. Mantenha a estratégia de longo prazo.' },
  { title: 'Perseguir "Dicas Quentes"', body: 'Não abandone seu planejamento para investir na "ação da vez". Especulação geralmente resulta em perdas. Um plano escrito ajuda a separar decisão de impulso.' },
  { title: 'Ignorar Diversificação', body: 'Com tudo em 1 ou 2 ações, um problema numa empresa pesa na carteira inteira. Diversificar é espalhar o risco entre setores e tipos de ativos.' },
]

const relatedRankings = [
  { to: '/ranking/buy-and-hold', title: 'Buy and Hold', sub: 'Score Redent pra horizonte longo' },
  { to: '/ranking/maior-potencial-upside', title: 'Maior potencial de upside', sub: 'Consenso de analistas vs preço atual' },
  { to: '/ranking/maiores-roe', title: 'Maiores ROEs', sub: 'Empresas mais rentáveis sobre o equity' },
]

// FAQs verbatim da página antiga (16). O FAQPage JSON-LD é emitido pelo
// NuFaqAccordion — fonte única, mesmo padrão do app antigo (MoleculesFAQ).
const faqItems = [
  { q: 'A carteira recomendada é garantida de funcionar?', a: 'Não. A carteira da calculadora não é uma recomendação: é uma cesta fixa de exemplo, a mesma para todo mundo na mesma estratégia, usada só para estimar o rendimento médio. O prazo que sai da conta repete o rendimento dos últimos 5 anos, e o futuro pode ser diferente. A Aportou não é corretora nem consultoria e não indica compra ou venda de ativos.' },
  { q: 'Devo seguir a carteira exatamente como recomendada?', a: 'A carteira da calculadora não foi feita para ser seguida. Ela é a cesta de exemplo que a conta usa para chegar a um rendimento médio, com pesos iguais e sem olhar a sua situação. O que a página entrega é a estimativa de prazo; a escolha dos ativos é sua, ou de um profissional habilitado que conheça o seu caso.' },
  { q: 'Com que frequência devo revisar meu planejamento?', a: 'Revise seu planejamento a cada 6-12 meses, ou quando houver mudanças significativas (aumento de renda, mudança de meta, crise no mercado). Cada mudança na carteira tem custo de corretagem e, às vezes, de imposto. Oscilações de curto prazo são parte de qualquer carteira com renda variável. A conta da calculadora depende mais do aporte e do prazo do que de ajustes finos.' },
  { q: 'O que fazer se eu não conseguir atingir minha meta no prazo desejado?', a: 'Você tem três opções: 1) Aumentar o aporte mensal, 2) Estender o prazo (mais tempo = mais juros compostos), 3) Reduzir a meta. Muitas vezes, aumentar o aporte em 20-30% pode encurtar o prazo em anos. Alternativamente, trabalhar mais 2-3 anos pode permitir você atingir uma meta maior. Seja realista e escolha o que cabe no seu orçamento e planos de vida.' },
  { q: 'Qual a diferença entre retorno total e CAGR?', a: 'Retorno total é quanto o ativo cresceu no período todo (ex: 150% em 10 anos). CAGR (Compound Annual Growth Rate) é a taxa média anual que geraria o mesmo resultado (ex: 9,6% a.a.). CAGR é melhor para comparar ativos porque normaliza pelo tempo. Um ativo com 100% em 2 anos (41% a.a.) teve CAGR maior que um com 150% em 10 anos (9,6% a.a.), mesmo com retorno total menor.' },
  { q: 'Posso usar o planejamento para aposentadoria ou FIRE?', a: 'Sim, é o uso clássico da calculadora. Para renda passiva mensal, divida a meta por 150 (regra conservadora: 0,67% a.m. = 8% a.a.). Ex: meta de R$ 1 milhão geraria cerca de R$ 6.600/mês. Se precisa de R$ 5.000/mês, sua meta é aproximadamente R$ 750 mil. Para FIRE (independência financeira antecipada), use a regra dos 25x: multiplique seu gasto anual desejado por 25. Perto da data de usar o dinheiro, uma queda da bolsa tem menos tempo para se recuperar, e esse risco entra na escolha da estratégia.' },
  { q: 'Como o planejamento considera crises e quedas de mercado?', a: 'Só pelo que aconteceu nos últimos 5 anos de preços e dividendos dos ativos da cesta. Crises de fora dessa janela não entram, e a conta usa uma taxa média constante, sem quedas no meio do caminho. Crises futuras podem ser diferentes e mais longas. Uma reserva de emergência fora dos investimentos evita ter de vender numa queda para cobrir um imprevisto.' },
  { q: 'Preciso rebalancear a carteira periodicamente?', a: 'Sim, mas não com muita frequência. A cada 6-12 meses, verifique se os pesos dos ativos ainda estão próximos do planejado. Rebalancear é trazer a carteira de volta aos pesos que você definiu: se uma parte que era 20% virou 35% porque subiu, o rebalanceamento reduz essa parte ou leva os aportes novos para as outras. Cada operação tem custo, por isso a frequência pesa.' },
  { q: 'Devo incluir imóveis no planejamento patrimonial?', a: 'Imóveis físicos são ilíquidos e difíceis de precificar, então nossa calculadora não os inclui. Você pode investir em Fundos Imobiliários (FIIs), que têm liquidez, diversificação e pagam dividendos mensais. Na estratégia segurança, a cesta de exemplo tem dois FIIs. Imóveis próprios fazem parte do patrimônio total, mesmo fora da conta da calculadora.' },
  { q: 'Quanto da minha renda devo investir mensalmente?', a: 'Uma regra comum é 20-30% da renda líquida, mínimo de 10%. Depende da sua situação: idade, dependentes, custo de vida, dívidas. Se você ganha R$ 5.000, investir R$ 500-1.500/mês é razoável. Comece com o que é confortável e aumente gradualmente. O mais importante é a consistência: melhor investir R$ 300/mês todo mês do que R$ 1.000 de forma irregular. Comece agora, mesmo que com pouco.' },
  { q: 'Qual a diferença entre estratégia de rentabilidade e segurança?', a: 'Na estratégia rentabilidade, a conta usa uma cesta só de ações de três setores, com pesos iguais. Na estratégia segurança, usa duas ações, dois FIIs e uma parte de renda fixa a 10% ao ano, também com pesos iguais. A taxa de cada uma sai do rendimento desses ativos nos últimos 5 anos, por isso muda com o tempo. A cesta só de ações tende a oscilar mais; a outra, menos.' },
  { q: 'Como compartilhar uma simulação específica de planejamento?', a: 'Basta copiar a URL com os parâmetros: https://aportou.com.br/calculadora/planejamento?goal=500000&monthly=1500&strategy=rentabilidade já abre a calculadora preenchida e refaz a conta sozinha. Útil pra mandar para o cônjuge, planejador financeiro ou salvar a meta nos favoritos.' },
  { q: 'O que é asset allocation e por que importa?', a: 'Asset allocation é a distribuição percentual da carteira entre classes de ativos (renda fixa, ações, FIIs, internacional, ouro). O estudo clássico Brinson (1986) mostra que 90% da variação de retorno de longo prazo vem da ALOCAÇÃO, não da escolha de ativos individuais. O estudo mede a variação de retorno entre fundos de pensão americanos; não diz qual alocação escolher.' },
  { q: 'Quando faz sentido fazer planejamento sucessório?', a: 'Quando o patrimônio passa de R$ 500.000, você tem múltiplos herdeiros, ou conduz atividade empresarial. Instrumentos: testamento (define partilha), doação em vida com usufruto (você fica com renda enquanto vivo), holding familiar (PJ que centraliza ativos, economiza ITCMD), seguro de vida resgatável (não entra em inventário). ITCMD varia 4-8% por estado.' },
  { q: 'O que é uma holding familiar?', a: 'É uma empresa (geralmente Ltda) criada pra centralizar o patrimônio da família. Vantagens: planejamento sucessório (cotas se transferem por procuração simples, sem inventário), economia de ITCMD (em alguns estados), proteção patrimonial (em casos específicos). Custos: R$ 5-15k/ano de contabilidade + ITBI/ITCMD na transferência inicial. Só vale a pena pra patrimônio acima de R$ 1 milhão.' },
  { q: 'Qual a diferença entre planejamento patrimonial e financeiro?', a: 'Planejamento financeiro foca no curto-médio prazo (orçamento, dívidas, reserva de emergência, primeiros investimentos). Planejamento patrimonial é mais amplo: estratégia de longo prazo pra construir e GERIR um patrimônio relevante (asset allocation, diversificação, sucessão). Toda pessoa deveria ter um planejamento financeiro; planejamento patrimonial vira relevante a partir de R$ 200-500k em ativos.' },
]

usePageSeo({
  title: 'Planejamento Patrimonial 2026 - Carteira B3',
  description:
    'Carteira recomendada da B3 pra atingir R$ 500 mil, R$ 1 milhão ou liberdade financeira. Asset allocation por perfil + planejamento sucessório. Grátis.',
  path: '/calculadora/planejamento',
  breadcrumbs: [
    { name: 'Home', path: '/' },
    { name: 'Calculadoras', path: '/calculadoras' },
    { name: 'Planejamento Patrimonial', path: '/calculadora/planejamento' },
  ],
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Calculadora de Planejamento Patrimonial ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Planejamento patrimonial',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Calculadora gratuita de planejamento patrimonial com carteira sugerida (pesos por ativo) baseada em dados históricos reais da B3. Calcula tempo até a meta, aportes totais, ganho projetado e compara com performance histórica.',
      featureList: [
        'Cálculo de tempo para atingir metas financeiras',
        'Carteira sugerida com pesos por ativo',
        'Estratégias de maior rentabilidade e maior segurança',
        'Preços e dividendos reais da B3 dos últimos 5 anos',
        'Projeção mês a mês do patrimônio',
        'Comparação com performance histórica',
        'Rentabilidade média mensal dos últimos 5 anos',
        'CAGR e dividendos reinvestidos por ativo',
        'Deep-link compartilhável com inputs pré-preenchidos',
        'Cenários populares 1 clique (FIRE, aposentadoria, imóvel)',
      ],
      about: [
        { '@type': 'Organization', name: 'B3', url: 'https://www.b3.com.br' },
        { '@type': 'Organization', name: 'Banco Central do Brasil', url: 'https://www.bcb.gov.br' },
        { '@type': 'Organization', name: 'CVM', url: 'https://www.gov.br/cvm' },
        { '@type': 'Organization', name: 'Receita Federal', url: 'https://www.gov.br/receitafederal' },
        { '@type': 'Organization', name: 'IBGE', url: 'https://www.ibge.gov.br' },
      ],
    },
    // FAQPage schema é emitido pelo <NuFaqAccordion> via useHead — fonte única.
  ],
})
</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela (dono, 21/10/2026: "inspirado na Apple") ============ -->
    <!-- "calculadora de planejamento" fica no <title>, no JSON-LD e na faixa "Como Usar…" -->
    <CalcTopo desc="Diga a sua meta e quanto guarda por mês. A carteira sai dos dados reais da B3.">
      Quanto tempo falta para a sua liberdade financeira?
    </CalcTopo>

    <!-- ============ Calculadora na frase (matemática antiga) ============ -->
    <PlanejamentoCalcSection section-id="planejamento" />

    <!-- eyebrow antigo + chips + atualizado (saíram do hero, texto preservado) -->
    <CalcMetaStrip
      label="Calculadora · Planejamento Patrimonial"
      :chips="['100% gratuito', 'Cálculo instantâneo', 'Carteira sugerida com pesos', 'Dados históricos reais B3']"
      :updated="lastUpdatedText"
    />

    <!-- a seção de CTA logo depois da conta e das tags (dono, 21/10/2026) -->
    <CalcFaixaCta
      compacta
      titulo="Veja como essa conta se adapta à sua vida."
      texto="Com a conta grátis da Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=planejamento' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <!-- ============ Cenários populares (deep-links, texto verbatim) ============ -->
    <CalcBand v-revelar tone="cream" title="Cenários populares de planejamento">
      <template #dek>
        <p>Veja na hora o tempo até a meta dos cenários mais buscados, basta clicar e a simulação carrega já preenchida.</p>
      </template>
      <div class="pl__scenarios">
        <NuxtLink v-for="s in popularScenarios" :key="s.label" :to="s.to" class="pl__scenario">
          <span class="pl__scenario-label">{{ s.label }}</span>
          <span class="pl__scenario-sub">{{ s.sub }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- ============ Conteúdo educacional (texto verbatim, bandas do design) ============ -->
    <CalcSplit v-revelar tone="white">
      <template #title>Simulador de Planejamento Patrimonial grátis e online</template>
      <template #left>
        <h2 class="pl__sub">O que é Planejamento Patrimonial?</h2>
      </template>
      <div class="pl__prose">
        <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
        <p>Esta calculadora estima em quanto tempo você chega à sua meta usando <strong>dados históricos reais</strong> da B3. Você define meta, aporte mensal e estratégia (rentabilidade ou segurança), e a conta usa o rendimento médio de uma cesta fixa de exemplo nos últimos 5 anos para projetar o patrimônio mês a mês. A cesta aparece com os pesos, para você ver de onde vem a taxa.</p>
        <p>Planejamento patrimonial é o processo de definir metas financeiras claras e criar uma estratégia concreta para alcançá-las. Não basta apenas "investir": ajuda saber quanto guardar por mês e por quanto tempo para chegar a um número.</p>
        <p>A calculadora usa preços e dividendos reais da B3 em vez de uma taxa inventada, e projeta quando a meta seria atingida se o rendimento dos últimos 5 anos se repetisse. É uma estimativa, não uma promessa.</p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="cream" title-tag="h3" title="Por que Fazer um Planejamento Patrimonial?">
      <div class="pl__tiles">
        <div v-for="c in whyCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--accent">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcBand>

    <CalcSplit v-revelar tone="white">
      <template #title>Reserva de Emergência: Pré-requisito do Planejamento</template>
      <div class="pl__prose">
        <p>Antes de qualquer estratégia patrimonial, monte uma reserva de emergência. Quanto: 6 a 12 meses do seu custo de vida (autônomo ou renda variável: 12 meses; CLT estável: 6 meses). Onde costuma ficar: aplicações de renda fixa com liquidez diária, como títulos pós-fixados do Tesouro, CDBs com resgate diário (cobertos pelo FGC até R$ 250 mil por instituição) ou contas remuneradas.</p>
        <p>Por que: pra não precisar vender investimentos de longo prazo no pior momento (queda de bolsa, mercado em pânico). Exemplo prático: se você gasta R$ 4 mil/mês, sua reserva é R$ 24-48 mil. Se gasta R$ 8 mil/mês, fica entre R$ 48-96 mil. Sem essa proteção, qualquer evento inesperado (saúde, demissão, conserto grande) vira motivo pra cristalizar prejuízo.</p>
      </div>
    </CalcSplit>

    <!-- ============ Como usar (anatomia EXATA do design: banda creme + card branco de steps) ============ -->
    <CalcBand v-revelar tone="cream" title="Como Usar a Calculadora de Planejamento">
      <div class="pl__band-body"><CalcSteps :steps="howToSteps" /></div>
    </CalcBand>

    <!-- ============ Asset allocation (split: título gigante + prosa e tiles à direita) ============ -->
    <CalcSplit v-revelar tone="white">
      <template #title>Asset Allocation: Alocação de Ativos por Perfil</template>
      <div class="pl__prose">
        <p>Asset allocation é a distribuição percentual da carteira entre classes de ativos: ações, FIIs, renda fixa, ouro, internacional. A decisão estratégica de "quanto em cada classe" pesa mais que qual ativo individual escolher dentro da classe.</p>
        <p>Por que importa: o estudo clássico de Brinson, Hood e Beebower (1986) mostra que cerca de 90% da variação de retorno de longo prazo de uma carteira vem da alocação entre classes, NÃO da escolha de ativos individuais. Ou seja, decidir 60% renda variável + 40% renda fixa importa mais que escolher entre ITUB4 ou BBDC4 dentro da fatia de ações.</p>
      </div>
      <div class="pl__tiles pl__tiles--split">
        <div v-for="c in allocationCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--accent">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcSplit>

    <!-- ============ Estratégias (banda creme, cards brancos com título h3) ============ -->
    <CalcBand v-revelar tone="cream" title="Estratégias de Planejamento">
      <div class="pl__ex-grid">
        <div>
          <h3 class="pl__ex-title">Maior Rentabilidade</h3>
          <div class="pl__ex-card">
            <h4 class="pl__h4 pl__h4--positive">
              O que a conta usa: uma cesta só de ações, que oscila mais
            </h4>
            <p class="pl__card-p">
              Nesta estratégia, a conta usa uma cesta só de ações, de três setores diferentes, com pesos iguais. A taxa sai do rendimento delas nos últimos 5 anos, com dividendos reinvestidos. Ações oscilam mais, e o rendimento passado não se repete por obrigação.
            </p>
            <p class="pl__card-p pl__card-p--strong">Características:</p>
            <ul class="pl__list pl__list--plain">
              <li>• 100% em ações, de três setores</li>
              <li>• Pesos iguais entre os ativos</li>
              <li>• Dividendos reinvestidos na conta</li>
              <li>• Taxa: média dos últimos 5 anos da cesta</li>
              <li>• Sem renda fixa na cesta</li>
            </ul>
          </div>
        </div>
        <div>
          <h3 class="pl__ex-title">Maior Segurança</h3>
          <div class="pl__ex-card">
            <h4 class="pl__h4 pl__h4--accent">
              O que a conta usa: uma cesta mista, que oscila menos
            </h4>
            <p class="pl__card-p">
              Nesta estratégia, a conta mistura ações, FIIs e uma parte de renda fixa, com pesos iguais. A mistura tende a oscilar menos que uma cesta só de ações, mas também tem risco.
            </p>
            <p class="pl__card-p pl__card-p--strong">Características:</p>
            <ul class="pl__list pl__list--plain">
              <li>• Duas ações, de energia e de banco</li>
              <li>• Dois FIIs</li>
              <li>• Uma parte em renda fixa, a 10% ao ano</li>
              <li>• Pesos iguais entre as cinco partes</li>
              <li>• Taxa: média dos últimos 5 anos da cesta</li>
            </ul>
          </div>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Exemplos de metas (banda branca, cards creme com título h3) ============ -->
    <CalcBand v-revelar tone="white" title="Exemplos de Metas e Resultados">
      <div class="pl__ex-grid">
        <div>
          <h3 class="pl__ex-title">Exemplo 1: Aposentadoria Antecipada</h3>
          <div class="pl__ex-card">
            <h4 class="pl__h4">João, 30 anos - Meta: R$ 1 milhão</h4>
            <ul class="pl__list">
              <li>Aporte mensal: R$ 2.000</li>
              <li>Estratégia: Maior rentabilidade</li>
              <li>Horizonte: 20 anos</li>
            </ul>
            <div class="pl__result-box">
              <p class="pl__result-main">Resultado: Alcança meta em aproximadamente 18 anos</p>
              <p class="pl__result-sub">Total investido: R$ 432.000 | Ganho projetado: R$ 568.000</p>
              <p class="pl__result-sub">Exemplo ilustrativo: o prazo muda com o rendimento da cesta na data da simulação.</p>
            </div>
          </div>
        </div>
        <div>
          <h3 class="pl__ex-title">Exemplo 2: Entrada de Imóvel</h3>
          <div class="pl__ex-card">
            <h4 class="pl__h4">Maria, 25 anos - Meta: R$ 150.000</h4>
            <ul class="pl__list">
              <li>Aporte mensal: R$ 1.500</li>
              <li>Estratégia: Maior rentabilidade</li>
              <li>Horizonte: 7 anos</li>
            </ul>
            <div class="pl__result-box">
              <p class="pl__result-main">Resultado: Alcança meta em aproximadamente 6,5 anos</p>
              <p class="pl__result-sub">Total investido: R$ 117.000 | Ganho projetado: R$ 33.000</p>
              <p class="pl__result-sub">Exemplo ilustrativo: o prazo muda com o rendimento da cesta na data da simulação.</p>
            </div>
          </div>
        </div>
        <div>
          <h3 class="pl__ex-title">Exemplo 3: Renda Passiva para Aposentadoria</h3>
          <div class="pl__ex-card">
            <h4 class="pl__h4">Carlos, 45 anos - Meta: R$ 800.000</h4>
            <ul class="pl__list">
              <li>Aporte mensal: R$ 3.000</li>
              <li>Estratégia: Maior segurança</li>
              <li>Horizonte: 15 anos (aposentar aos 60)</li>
            </ul>
            <div class="pl__result-box">
              <p class="pl__result-main">Resultado: Alcança meta em aproximadamente 14 anos</p>
              <p class="pl__result-sub">Total investido: R$ 540.000 | Ganho projetado: R$ 260.000</p>
              <p class="pl__result-sub">Exemplo ilustrativo: o prazo muda com o rendimento da cesta na data da simulação.</p>
              <p class="pl__result-sub">A 10% ao ano, R$ 800 mil renderiam cerca de R$ 6.667 por mês, se a taxa se mantivesse</p>
            </div>
          </div>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Como interpretar (banda creme centrada + tiles brancos) ============ -->
    <CalcBand v-revelar tone="cream" title="Como Interpretar a Carteira da Simulação">
      <template #dek>
        <p>A carteira da simulação é a cesta de exemplo que a conta usa, com o peso de cada ativo. Não é uma recomendação de compra. Veja o que cada informação significa:</p>
      </template>
      <div class="pl__tiles">
        <div v-for="c in interpretCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--accent">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Patrimonial vs sucessório (split: prosa + tiles à direita) ============ -->
    <CalcSplit v-revelar tone="white">
      <template #title>Planejamento Patrimonial vs Planejamento Sucessório</template>
      <div class="pl__prose">
        <p>Os dois conceitos são complementares mas têm focos distintos. Planejamento patrimonial foca em ACUMULAR e GERIR riqueza durante a vida ativa do investidor, escolha de ativos, asset allocation, otimização tributária. Planejamento sucessório foca em TRANSMITIR esse patrimônio aos herdeiros com mínimo de impostos e mínimo de conflito, é uma camada que entra em cena quando o patrimônio começa a ficar relevante.</p>
        <p>Quando faz sentido planejar a sucessão: patrimônio acima de R$ 500 mil, múltiplos herdeiros, atividade empresarial em andamento, ou casamento em comunhão de bens com complexidades familiares.</p>
      </div>
      <div class="pl__tiles pl__tiles--split">
        <div v-for="c in sucessorioCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--accent">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcSplit>

    <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas Frequentes</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <!-- ============ Dicas (banda branca, tiles creme) ============ -->
    <CalcBand v-revelar tone="white" title="Dicas para Executar Seu Planejamento">
      <div class="pl__tiles">
        <div v-for="c in tipCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--accent">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Erros comuns (banda creme, tiles brancos com h4 negativo) ============ -->
    <CalcBand v-revelar tone="cream" title="Erros Comuns a Evitar">
      <div class="pl__tiles">
        <div v-for="c in errorCards" :key="c.title" class="pl__tile">
          <h4 class="pl__h4 pl__h4--negative">{{ c.title }}</h4>
          <p class="pl__card-p">{{ c.body }}</p>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Rankings + outras ferramentas + CTA ============ -->
    <CalcBand v-revelar tone="white" title="Rankings Relacionados">
      <template #dek>
        <p>Listas atualizadas diariamente com os ativos da B3 ordenados por indicador.</p>
      </template>
      <div class="pl__grid-cards">
        <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="pl__card-link">
          <h3 class="pl__card-link-title">{{ r.title }}</h3>
          <p class="pl__card-p">{{ r.sub }}</p>
        </NuxtLink>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Outras Ferramentas">
      <div class="pl__grid-cards">
        <NuxtLink to="/calculadora/juros-compostos" class="pl__card-link">
          <h3 class="pl__card-link-title">Calculadora de Juros Compostos</h3>
          <p class="pl__card-p">Simule investimentos com taxas fixas</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/acoes" class="pl__card-link">
          <h3 class="pl__card-link-title">Simulador de Ações</h3>
          <p class="pl__card-p">Analise histórico real de ativos da B3</p>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
    <CalcFaixaCta
      titulo="Acompanhe seu progresso na Aportou"
      texto="Crie sua conta e monitore sua carteira real, receba alertas personalizados e análises com IA."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=planejamento' }"
      :secundario="{ label: 'Ver mais guias', to: '/guias' }"
    />
  </div>
</template>

<style scoped>
/* ——— tipografia compartilhada ——— */
.pl__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
/* robustez (11/11/2026): título de cartão que não é link fica em carvão (azul é o que se clica ou se mexe) */
.pl__h4--accent { color: var(--nu-ink); }
.pl__h4--positive { color: var(--nu-green-text); }
.pl__h4--negative { color: var(--nu-red-text); }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.pl__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.pl__prose p:last-child { margin-bottom: 0; }
.pl__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.pl__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.pl__band-body { margin-top: clamp(30px, 4vw, 48px); }

/* ——— cenários populares ——— */
.pl__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.pl__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.pl__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.pl__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.pl__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.pl__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.pl__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— tiles (grid de cards pequenos, mesma família do exemplar) ——— */
.pl__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.pl__tiles--split {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  max-width: none; margin-top: 0;
}
.pl__prose + .pl__tiles { margin-top: clamp(20px, 3vw, 28px); }
.pl__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
/* regra .cbd--cream: tile branco em banda creme (":global(x) y" compila errado
   neste setup — descendente é dropado — então fica o descendente scoped puro,
   que casa porque só o último elemento do seletor recebe o data-v). */
.cbd--cream .pl__tile { background: var(--nu-white); }
.pl__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.pl__card-p--strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); margin-top: 14px; }
.pl__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.7; }
.pl__list--plain { list-style: none; padding-left: 0; }
.pl__result-box { background: var(--nu-blue-tint); border-radius: var(--nu-r-input); padding: 14px 16px; margin-top: 14px; }
.pl__result-main { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); }
.pl__result-sub { margin: 4px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }

/* ——— ex-grid (cards com título h3 acima, família dos exemplos do exemplar) ——— */
.pl__ex-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: 18px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.pl__ex-title { margin: 0 0 14px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.pl__ex-card { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 26px; }
.cbd--cream .pl__ex-card { background: var(--nu-white); }

/* ——— cards-link (rankings / outras ferramentas) ——— */
.pl__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 980px; margin-left: auto; margin-right: auto;
}
.pl__card-link {
  background: var(--nu-cream); box-shadow: var(--nu-shadow-quente); border-radius: var(--nu-r-panel); padding: 26px;
  display: flex; flex-direction: column; gap: 6px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.cbd--cream .pl__card-link { background: var(--nu-white); }
.pl__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.pl__card-link:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.pl__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.pl__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

</style>
