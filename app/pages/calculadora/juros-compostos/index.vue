<script setup lang="ts">
// /calculadora/juros-compostos. Path antigo mantido (URL equity).
//
// 10/12/2026 (SEO, "calculadora de juros compostos" é a maior busca entre as
// calculadoras do site): a ferramenta ganhou taxa ao mês ou ao ano, prazo em
// meses ou anos, inflação (valor em dinheiro de hoje), correção anual do aporte
// e a tabela ano a ano (mês a mês até 24 meses), no HTML do servidor. O texto
// responde direto: o que é, a fórmula, a fórmula com aportes, a conversão de
// taxa, simples × compostos e a regra do 72. Todo número de exemplo sai da
// mesma função da calculadora (utils/juros-compostos.ts, com testes).
// Saíram (regra do dono: nada de recomendação, promessa de retorno ou número
// sem fonte): os cartões de produto (Tesouro Selic 2030, IPCA+ 2035, CDB, LCI),
// "Ibovespa ~14% a.a.", "considere 10-13% a.a.", a tabela poupança × Selic de
// "Selic em 12%", as dicas ("Escolha bons investimentos") e os atalhos de taxa
// com nome de produto. Os exemplos antigos de 10% a.a. tinham números errados.
// Visual de antes (13/12/2026): o topo (CalcTopo), o cartão da conta e as faixas
// (CalcBand e CalcSplit) das outras calculadoras, com o texto, os H2/H3 na mesma
// ordem, o FAQ e o JSON-LD do #246.
import {
  anosParaDobrar, anualDeMensal, jcCentavos, jcPct, jcReais, jurosSimples, mensalDeAnual, simularJuros,
} from '~/utils/juros-compostos'
import { INFLACAO_PADRAO, sementeDaQuery } from '~/composables/useJurosCompostos'

const route = useRoute()

// deep-links ?initial=&monthly=&rate=&years= (e months, rateMonthly, inflation, correct)
const seed = computed(() => sementeDaQuery(route.query as Record<string, unknown>))
const conta = useJurosCompostos(seed)

const CONTENT_VERSION = '2026-12-10'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString()

// ——— os exemplos do texto: todos calculados pela função da página ———
const num = (v: number, casas = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas })
const ex1 = simularJuros({ inicial: 1000, mensal: 0, taxa: 1, unidadeTaxa: 'mes', prazo: 12, unidadePrazo: 'meses' })
const ex2 = simularJuros({ inicial: 1000, mensal: 500, taxa: 1, unidadeTaxa: 'mes', prazo: 12, unidadePrazo: 'meses' })

const TAXA_EXEMPLO = 10
const aporteRows = [5, 10, 20, 30].map((anos) => {
  const x = simularJuros({ inicial: 0, mensal: 500, taxa: TAXA_EXEMPLO, prazo: anos })
  return [`${anos} anos`, jcReais(x.investido), jcReais(x.juros), jcReais(x.total)]
})
const em30 = simularJuros({ inicial: 0, mensal: 500, taxa: TAXA_EXEMPLO, prazo: 30 })
const notaAporte = `Em 30 anos, os juros (${jcReais(em30.juros)}) somam ${num(em30.juros / em30.investido, 1)} vezes o que foi investido. Dobrar o prazo de 10 para 20 anos mais que triplica o valor final.`
const conversaoRows = [0.5, 0.75, 1, 1.5].map((m) => [`${num(m)}% ao mês`, `${jcPct(anualDeMensal(m))} ao ano`])
const conversaoAnualRows = [6, 8, 10, 12].map((a) => [`${a}% ao ano`, `${jcPct(mensalDeAnual(a))} ao mês`])
const simplesRows = [1, 5, 10, 20].map((anos) => {
  const s = jurosSimples(10000, TAXA_EXEMPLO / 100, anos)
  const c = 10000 * Math.pow(1 + TAXA_EXEMPLO / 100, anos)
  return [`${anos} ${anos === 1 ? 'ano' : 'anos'}`, jcReais(s), jcReais(c), jcReais(c - s)]
})
const regra72Rows = [6, 8, 10, 12, 15].map((t) => [`${t}% ao ano`, `${num(72 / t, 1)} anos`, `${num(anosParaDobrar(t), 1)} anos`])

// Cenários populares: as páginas reais primeiro; depois os deep-links (pré-preenchem a conta).
const popularScenarios = [
  { label: 'Quanto rende R$ 500 por mês', sub: 'Em 5, 10, 20 e 30 anos', to: '/calculadora/juros-compostos/500-reais-por-mes' },
  { label: 'Quanto rende R$ 1.000 por mês', sub: 'Em 10, 20 e 30 anos', to: '/calculadora/juros-compostos/1000-reais-por-mes' },
  { label: 'Como juntar R$ 1 milhão', sub: 'Aporte por prazo', to: '/calculadora/juros-compostos/aposentar-com-1-milhao' },
  { label: 'Como juntar R$ 100 mil em 5 anos', sub: 'Meta de curto prazo', to: '/calculadora/juros-compostos/100-mil-em-5-anos' },
  { label: 'Em quantos anos meu dinheiro dobra', sub: 'Regra do 72', to: '/calculadora/juros-compostos/dobrar-dinheiro-regra-72' },
  { label: 'R$ 1.000 a 1% ao mês por 24 meses', sub: 'Taxa ao mês, mês a mês', to: '/calculadora/juros-compostos?initial=1000&monthly=0&rate=1&rateMonthly=1&months=24' },
  { label: 'R$ 100 por mês por 30 anos', sub: 'A 10% ao ano, do zero', to: '/calculadora/juros-compostos?initial=0&monthly=100&rate=10&years=30' },
  { label: 'R$ 2.000 por mês por 15 anos', sub: 'A 10% ao ano', to: '/calculadora/juros-compostos?initial=0&monthly=2000&rate=10&years=15' },
  { label: 'R$ 10.000 + R$ 500 por mês', sub: 'A 10% ao ano por 20 anos', to: '/calculadora/juros-compostos?initial=10000&monthly=500&rate=10&years=20' },
  { label: 'R$ 50.000 sem aporte', sub: 'A 10% ao ano por 20 anos', to: '/calculadora/juros-compostos?initial=50000&monthly=0&rate=10&years=20' },
  { label: 'R$ 300 por mês por 2 anos', sub: 'A 0,8% ao mês, mês a mês', to: '/calculadora/juros-compostos?initial=0&monthly=300&rate=0.8&rateMonthly=1&months=24' },
]

// Perguntas: o mesmo array alimenta o acordeão e o único FAQPage da página.
// 10/12/2026: voltaram todas as perguntas factuais da página antiga (cauda longa
// do Search Console), com a resposta curta e os números conferidos pela função
// (tests/juros-compostos.test.ts). Ficaram fora só as de produto ou número sem
// fonte: "taxa de retorno realista", "Poupança ou Tesouro Selic", "LCI e LCA
// valem a pena" e "com que frequência revisar". Sete ficam à vista; o resto abre
// no "Ver as N perguntas" e segue no HTML.
const faqItems = [
  { q: 'O que é juros compostos?', a: 'Juros compostos são juros calculados sobre o valor aplicado e também sobre os juros já acumulados. Por isso o saldo cresce cada vez mais rápido. A seção O que são juros compostos e como calcular, acima, traz a fórmula e um exemplo.' },
  { q: 'Como calcular juros compostos?', a: 'Multiplique o valor inicial por (1 + taxa) elevado ao número de períodos: M = C × (1 + i)ⁿ, com a taxa e o prazo na mesma unidade. Exemplo: R$ 1.000 a 1% ao mês por 12 meses dão R$ 1.126,83. Com aportes, some o termo dos aportes ou use a calculadora acima.' },
  { q: 'Qual a fórmula de juros compostos?', a: 'M = C × (1 + i)ⁿ. M é o montante, C o capital inicial, i a taxa do período e n o número de períodos. Com aporte mensal P, a fórmula ganha um termo: M = C × (1 + i)ⁿ + P × [((1 + i)ⁿ − 1) / i].' },
  { q: 'Como calcular juros compostos com aportes mensais?', a: 'Some dois pedaços. O valor inicial cresce com C × (1 + i)ⁿ. Os aportes entram em P × [((1 + i)ⁿ − 1) / i]. C é o valor inicial, P o aporte mensal, i a taxa mensal equivalente e n o número de meses. Nesta calculadora o aporte entra no fim de cada mês. Exemplo: R$ 1.000 mais R$ 500 por mês a 1% ao mês, por 12 meses, dão R$ 7.468,08.' },
  { q: 'Qual a diferença entre juros simples e compostos?', a: 'Juros simples incidem só sobre o capital inicial, e o saldo cresce em linha reta. Juros compostos incidem sobre o capital e os juros acumulados. R$ 1.000 a 10% ao ano por 10 anos dão R$ 2.000 com juros simples e R$ 2.594 com juros compostos.' },
  { q: 'Como converter taxa anual em taxa mensal?', a: 'Use a taxa equivalente: taxa mensal = (1 + taxa anual)^(1/12) − 1. Dividir por 12 exagera a taxa do mês: 12% ao ano equivalem a 0,95% ao mês, e 1% ao mês equivale a 12,68% ao ano. A calculadora faz a conversão sozinha.' },
  { q: 'Quanto tempo leva para dobrar meu dinheiro? (Regra de 72)', a: 'Divida 72 pela taxa anual: a 8% ao ano, cerca de 9 anos; a 12% ao ano, cerca de 6. A conta exata é ln 2 ÷ ln(1 + taxa), que dá 6,1 anos a 12% ao ano. A regra acerta mais perto de 8% ao ano.' },
  { q: 'Como funciona a Regra de 72?', a: 'É um atalho para o prazo em que um valor dobra: 72 dividido pela taxa anual. A 10% ao ano, 7,2 anos; a conta exata dá 7,27. Para triplicar, use cerca de 115 (11,5 anos a 10% ao ano); para quadruplicar, 144, que é dobrar duas vezes.' },
  { q: 'Como calcular juros compostos e juros simples?', a: 'Juros simples: M = C × (1 + i × n). Juros compostos: M = C × (1 + i)ⁿ. Com R$ 1.000 a 10% ao ano por 10 anos, o primeiro dá R$ 2.000 e o segundo R$ 2.594. A seção Juros simples × juros compostos, acima, compara outros prazos.' },
  { q: 'Como calcular juros compostos no Excel?', a: 'No Excel em português, use a função VF(taxa; nper; pgto; vp; tipo). A taxa é a do mês: se você tem a taxa ao ano, use a taxa mensal equivalente, (1 + taxa anual)^(1/12) − 1, e não a taxa anual dividida por 12. Nper é o número de meses, pgto o aporte mensal e vp o valor inicial, os dois com sinal negativo. Tipo 0 põe o aporte no fim do mês, como esta calculadora.' },
  { q: 'Como calcular juros compostos na HP 12C?', a: 'Na HP 12C, digite n (meses), i (taxa do mês em %), PV (valor inicial) e PMT (aporte mensal), os dois com sinal negativo (CHS), e aperte FV. Com a taxa ao ano, use a taxa mensal equivalente, (1 + taxa anual)^(1/12) − 1, e não a anual dividida por 12. O modo END (g 8) põe o aporte no fim do mês, como esta calculadora; o BEG (g 7), no começo.' },
  { q: 'Devo considerar a inflação no cálculo dos juros compostos?', a: 'Sim, para saber o poder de compra do total. A calculadora divide o valor final por (1 + inflação) elevado ao número de anos; o padrão é 3% ao ano, a meta do Conselho Monetário Nacional. R$ 1.000 mais R$ 500 por mês a 11% ao ano, por 20 anos, dão R$ 412.335, que com inflação de 3% ao ano valem R$ 228.300 de hoje.' },
  { q: 'Os impostos afetam os juros compostos? Quanto?', a: 'Sim: a calculadora mostra o valor bruto, antes do imposto. No CDB e no Tesouro Direto, o imposto de renda segue a tabela regressiva sobre o rendimento: 22,5% até 180 dias, 20% até 360 dias, 17,5% até 720 dias e 15% depois disso. LCI e LCA são isentas de imposto de renda para pessoa física hoje; a calculadora de CDB, LCI e LCA faz a conta com o imposto.', link: { texto: 'calculadora de CDB, LCI e LCA', to: '/calculadora/cdb' } },
  { q: 'É melhor investir tudo no início ou fazer aportes mensais?', a: 'Com a mesma taxa, o valor aplicado no início rende mais, porque fica mais tempo investido. A 10% ao ano por 10 anos, R$ 60.000 de uma vez viram R$ 155.625; R$ 500 por mês, que somam os mesmos R$ 60.000, viram R$ 99.932. O aporte mensal é o caminho de quem guarda parte da renda todo mês.' },
  { q: 'Qual o impacto de aumentar o aporte mensal em 20%?', a: 'O valor final sobe os mesmos 20%, porque a conta é proporcional ao aporte. A 10% ao ano por 20 anos, R$ 500 por mês dão R$ 359.130 e R$ 600 por mês dão R$ 430.956: R$ 71.826 a mais. Em 30 anos, a diferença é de R$ 206.284.' },
  { q: 'Qual a importância de começar a investir cedo?', a: 'O prazo é o que mais pesa nos juros compostos. R$ 300 por mês a 10% ao ano dão R$ 215.478 em 20 anos, R$ 618.853 em 30 anos e R$ 1.665.104 em 40 anos. Cada década a mais multiplica o valor final por quase três.' },
  { q: 'Posso usar essa calculadora para qualquer tipo de investimento?', a: 'A conta vale para qualquer taxa que você informar. Em renda fixa com taxa contratada, o resultado bruto segue a taxa. Em ações e fundos imobiliários não há taxa contratada, então o resultado é só uma hipótese com o número escolhido.' },
  { q: 'Como compartilhar uma simulação específica?', a: 'Use o botão Compartilhar, abaixo da conta. Ele copia o endereço com os números da simulação, como /calculadora/juros-compostos?initial=10000&monthly=500&rate=10&years=20, que abre a calculadora já preenchida.' },
  { q: 'Onde investir com juros compostos?', a: 'A calculadora não escolhe o produto e não indica compra nem venda. Juro composto aparece em qualquer aplicação que reinveste o rendimento: o que muda é a taxa, o prazo, o risco e o imposto de cada uma. Você informa a taxa e a conta mostra o efeito dela no tempo. A taxa da simulação é uma hipótese, não um resultado certo.' },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Juros Compostos', path: '/calculadora/juros-compostos' },
]
const veja = linksVejaTambem({ pagina: 'juros' })

// Title (10/12/2026): fica "Calculadora de juros compostos com aporte mensal".
// Casa as duas consultas visíveis no Search Console ("calculadora de juros
// compostos" e "… com aporte mensal") e, com " · Aportou", dá 58 de 60. As
// alternativas com "tabela", "online" ou "mensal e anual" passam de 60 ou
// trocam a 2ª consulta por uma que não aparece.
usePageSeo({
  title: 'Calculadora de juros compostos com aporte mensal',
  description:
    'Simule juros compostos com aporte mensal, taxa ao mês ou ao ano e inflação. Exemplo: R$ 1.000 a 1% ao mês por 12 meses viram R$ 1.126,83. Tabela ano a ano.',
  path: '/calculadora/juros-compostos',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Calculadora de Juros Compostos ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Calculadora gratuita de juros compostos com aporte mensal: taxa ao mês ou ao ano, prazo em meses ou anos, valor final em dinheiro de hoje e tabela ano a ano.',
      featureList: [
        'Juros compostos com aporte mensal',
        'Taxa ao mês ou ao ano, com a taxa equivalente',
        'Prazo em meses ou em anos, até 40 anos',
        'Total investido, total em juros e valor final',
        'Valor final descontada a inflação',
        'Correção anual do aporte pela inflação',
        'Tabela ano a ano e mês a mês',
        'Link compartilhável com a simulação preenchida',
      ],
      about: [
        { '@type': 'Thing', name: 'Juros compostos' },
        { '@type': 'Thing', name: 'Regra do 72' },
      ],
    },
  ],
})
</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela ============ -->
    <CalcTopo desc="Com aporte mensal, taxa ao mês ou ao ano, inflação e tabela ano a ano." :trilha="trilha">
      Calculadora de juros compostos
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcCompoundSection :conta="conta" section-id="juros" />

    <!-- eyebrow + chips + atualizado, no padrão das outras calculadoras -->
    <CalcMetaStrip
      label="Calculadora · Juros Compostos"
      :chips="['100% gratuito', 'Cálculo instantâneo', 'Tabela ano a ano', 'Link compartilhável']"
      :updated="lastUpdatedText"
    />

    <!-- ============ A tabela da conta (no HTML do servidor, com o cenário da página) ============ -->
    <CalcJurosTabela :conta="conta" tone="white" />

    <!-- ============ A resposta direta ============ -->
    <CalcSplit v-revelar tone="cream">
      <template #title>O que são juros compostos e como calcular</template>
      <div class="jc__prose">
        <p>Juro composto é o juro que incide sobre o valor aplicado e também sobre os juros já ganhos. A cada mês, o rendimento entra no saldo e passa a render junto.</p>
      </div>
      <CalcFormulaCard
        class="jc__bloco"
        tone="white"
        :terms="[
          { sym: 'M', desc: 'Montante: o valor no fim do prazo' },
          { sym: 'C', desc: 'Capital: o valor aplicado no começo' },
          { sym: 'i', desc: 'Taxa por período, em decimal (1% = 0,01)' },
          { sym: 't', desc: 'Número de períodos, na mesma unidade da taxa' },
        ]"
      >M = C × (1 + i)ᵗ</CalcFormulaCard>
      <div class="jc__prose jc__bloco">
        <p>Exemplo: R$ 1.000 a 1% ao mês por 12 meses. M = 1.000 × 1,01¹² = <strong>{{ jcCentavos(ex1.total) }}</strong>. São {{ jcCentavos(ex1.juros) }} de juros, mais do que os R$ 120,00 que 1% ao mês daria em juros simples.</p>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="white">
      <template #title>Juros compostos com aporte mensal</template>
      <div class="jc__prose">
        <p>Quando você guarda um valor todo mês, cada aporte rende a partir do mês seguinte. A fórmula soma o valor inicial e os aportes:</p>
      </div>
      <CalcFormulaCard
        class="jc__bloco"
        :terms="[
          { sym: 'P', desc: 'Aporte mensal' },
          { sym: 'i', desc: 'Taxa mensal (a anual vira a mensal equivalente)' },
          { sym: 'n', desc: 'Número de meses' },
        ]"
      >M = C × (1 + i)ⁿ + P × [((1 + i)ⁿ − 1) / i]</CalcFormulaCard>
      <div class="jc__prose jc__bloco">
        <p>Esta calculadora põe o aporte no fim de cada mês, como a fórmula acima. A Calculadora do Cidadão, do Banco Central, considera o depósito no começo do mês; com os mesmos números, o resultado dela sai um pouco maior.</p>
        <p>Exemplo: R$ 1.000 no começo e R$ 500 por mês, a 1% ao mês, por 12 meses. Você investe {{ jcCentavos(ex2.investido) }} e termina com <strong>{{ jcCentavos(ex2.total) }}</strong>, dos quais {{ jcCentavos(ex2.juros) }} são juros.</p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" title-tag="h3" title="Quanto rende R$ 500 por mês em juros compostos (5, 10, 20 e 30 anos)">
      <template #dek>
        <p>R$ 500 por mês, sem valor inicial, a {{ TAXA_EXEMPLO }}% ao ano. A taxa é um exemplo para mostrar o efeito do prazo, não uma previsão.</p>
      </template>
      <div class="jc__band-body">
        <CalcTableCard alinhar-numeros
          tone="cream"
          :columns="['Prazo', 'Total investido', 'Juros', 'Valor final']"
          :rows="aporteRows"
          :accent-col="3"
          :note="notaAporte"
        />
      </div>
      <div class="jc__grid-cards">
        <NuxtLink to="/calculadora/juros-compostos/500-reais-por-mes" class="jc__card-link">
          <span class="jc__card-link-title">Quanto rende R$ 500 por mês</span>
          <span class="jc__card-p">A conta em 5, 10, 20 e 30 anos</span>
        </NuxtLink>
        <NuxtLink to="/calculadora/juros-compostos/1000-reais-por-mes" class="jc__card-link">
          <span class="jc__card-link-title">Quanto rende R$ 1.000 por mês</span>
          <span class="jc__card-p">A conta em 10, 20 e 30 anos</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Taxa ao mês ou ao ano: como converter">
      <template #dek>
        <p>Taxa ao ano não se divide por 12. Como os juros do mês também rendem, 1% ao mês dá {{ jcPct(anualDeMensal(1)) }} ao ano, e não 12%. As duas fórmulas de equivalência:</p>
      </template>
      <div class="jc__band-body jc__estreito">
        <CalcFormulaCard
          tone="white"
          :terms="[
            { sym: 'iₘ', desc: 'Taxa ao mês, em decimal' },
            { sym: 'iₐ', desc: 'Taxa ao ano, em decimal' },
          ]"
        >iₘ = (1 + iₐ)^(1/12) − 1  ·  iₐ = (1 + iₘ)¹² − 1</CalcFormulaCard>
        <div class="jc__duas">
          <CalcTableCard tone="white" :columns="['Ao mês', 'Equivale ao ano']" :rows="conversaoRows" :accent-col="1" />
          <CalcTableCard tone="white" :columns="['Ao ano', 'Equivale ao mês']" :rows="conversaoAnualRows" :accent-col="1" />
        </div>
        <p class="jc__nota">A calculadora faz a conversão sozinha: escolha "ao mês" ou "ao ano" em Ajustes, logo abaixo da conta.</p>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="white" title="Juros simples × juros compostos">
      <template #dek>
        <p>No juro simples, a taxa incide só sobre o valor aplicado: M = C × (1 + i × t). No composto, incide sobre o saldo, que já inclui os juros. No começo a diferença é pequena; com o tempo, ela cresce. R$ 10.000 a {{ TAXA_EXEMPLO }}% ao ano:</p>
      </template>
      <div class="jc__band-body">
        <CalcTableCard alinhar-numeros
          tone="cream"
          :columns="['Prazo', 'Juros simples', 'Juros compostos', 'Diferença']"
          :rows="simplesRows"
          :accent-col="2"
          note="Capitalização ao ano, sem aportes."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Regra do 72">
      <template #dek>
        <p>Para estimar em quantos anos um valor dobra, divida 72 pela taxa anual. A conta exata é ln 2 ÷ ln(1 + taxa). A regra acerta mais perto de 8% ao ano.</p>
      </template>
      <div class="jc__band-body">
        <CalcTableCard alinhar-numeros
          tone="white"
          :columns="['Taxa', 'Regra do 72', 'Conta exata']"
          :rows="regra72Rows"
          :accent-col="2"
        />
      </div>
      <div class="jc__grid-cards">
        <NuxtLink to="/calculadora/juros-compostos/dobrar-dinheiro-regra-72" class="jc__card-link">
          <span class="jc__card-link-title">Em quantos anos meu dinheiro dobra</span>
          <span class="jc__card-p">A regra do 72 com exemplos</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <CalcSplit v-revelar tone="white">
      <template #title>Como escolher a taxa da simulação</template>
      <div class="jc__prose">
        <p>A calculadora não escolhe a taxa: você informa. Em renda fixa, use a taxa que a aplicação oferece. Em aplicação pós-fixada, a taxa futura não é conhecida, então qualquer número é uma hipótese. Em ações e fundos imobiliários não há taxa contratada: o resultado é só uma conta com o número que você escolheu.</p>
        <p>O resultado é bruto, antes do imposto. No CDB e no Tesouro Direto, o imposto de renda sobre o rendimento vai de 22,5% (até 180 dias) a 15% (depois de 720 dias). LCI e LCA são isentas de imposto de renda para pessoa física hoje. Para comparar as três já com o imposto, use a <NuxtLink to="/calculadora/cdb">calculadora de CDB, LCI e LCA</NuxtLink>.</p>
        <p>A Selic e o IPCA de hoje estão no site do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a>. Para um objetivo com data, a <NuxtLink to="/calculadora/quanto-investir">calculadora de quanto investir por mês</NuxtLink> faz a conta ao contrário, e a <NuxtLink to="/calculadora/aposentadoria">calculadora de aposentadoria</NuxtLink> mostra quanto juntar até parar.</p>
      </div>
    </CalcSplit>

    <!-- a seção de CTA logo depois do texto (dono, 21/10/2026) -->
    <CalcFaixaCta
      compacta
      titulo="Veja como essa conta se adapta à sua vida."
      texto="Com a conta grátis da Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=juros' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <!-- ============ Cenários populares (as páginas de cenário e os deep-links) ============ -->
    <CalcBand v-revelar tone="cream" title="Cenários populares de juros compostos">
      <template #dek>
        <p>Clique e a calculadora abre já preenchida. As taxas são exemplos, não previsão.</p>
      </template>
      <div class="jc__scenarios">
        <NuxtLink v-for="s in popularScenarios" :key="s.label" :to="s.to" class="jc__scenario">
          <span class="jc__scenario-label">{{ s.label }}</span>
          <span class="jc__scenario-sub">{{ s.sub }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- ============ FAQ (o NuFaqAccordion emite o único FAQPage da página) ============ -->
    <CalcSplit v-revelar tone="white" wide>
      <template #title>Perguntas frequentes sobre juros compostos</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" />
    </CalcSplit>

    <CalcBand v-revelar tone="cream" title="Outras calculadoras">
      <div class="jc__grid-cards">
        <NuxtLink to="/calculadora/cdb" class="jc__card-link">
          <h3 class="jc__card-link-title">Calculadora de CDB, LCI e LCA</h3>
          <p class="jc__card-p">O rendimento com o imposto de renda</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/quanto-investir" class="jc__card-link">
          <h3 class="jc__card-link-title">Quanto investir por mês</h3>
          <p class="jc__card-p">O aporte para chegar à sua meta</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/aposentadoria" class="jc__card-link">
          <h3 class="jc__card-link-title">Calculadora de aposentadoria</h3>
          <p class="jc__card-p">Quanto juntar até parar de trabalhar</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/acoes" class="jc__card-link">
          <h3 class="jc__card-link-title">Simulador de ações</h3>
          <p class="jc__card-p">Ações da B3 com dividendos reinvestidos</p>
        </NuxtLink>
      </div>

      <aside class="jc__eeat">
        <p class="jc__eeat-title">Como a conta é feita</p>
        <p class="jc__eeat-p">Juros compostos todo mês, sobre o saldo; o aporte entra no fim de cada mês. Taxa ao ano vira a taxa mensal equivalente, (1 + taxa)^(1/12) − 1. O valor em dinheiro de hoje desconta a inflação informada (padrão de {{ INFLACAO_PADRAO }}% ao ano, a meta do Conselho Monetário Nacional). Valores brutos, antes do imposto. A taxa é a que você informa: é uma simulação, não recomendação de compra ou venda nem promessa de retorno.</p>
        <p class="jc__eeat-small">Fonte da meta de inflação: <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow" class="jc__link">Banco Central do Brasil</a>.</p>
      </aside>
    </CalcBand>

    <NuVejaTambem :links="veja" />

    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
    <CalcFaixaCta
      titulo="Quer acompanhar seus investimentos reais?"
      texto="Cadastre-se na Aportou e monitore sua carteira com análises em tempo real e IA."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=juros' }"
      :secundario="{ label: 'Ver mais guias', to: '/guias' }"
    />
  </div>
</template>

<style scoped>
/* ——— tipografia compartilhada ——— */
.jc__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
/* robustez (11/11/2026): título de cartão que não é link fica em carvão (azul é o que se clica ou se mexe) */
.jc__h4--accent { color: var(--nu-ink); }
.jc__h4--negative { color: var(--nu-red-text); }
.jc__small { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.jc__link { text-decoration: underline; }
.jc__link:hover { color: var(--nu-blue-text); }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.jc__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.jc__prose p:last-child { margin-bottom: 0; }
.jc__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.jc__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }
.jc__sub-p { margin: 10px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6; max-width: 420px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.jc__band-body { margin-top: clamp(30px, 4vw, 48px); }

/* ——— cenários populares ——— */
.jc__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.jc__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.jc__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.jc__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.jc__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.jc__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.jc__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— tiles (grid de cards pequenos, mesma família do hub) ——— */
.jc__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.jc__tiles--two {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  max-width: none; margin-top: 0;
}
.jc__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
.cbd--cream .jc__tile { background: var(--nu-white); }
.jc__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.jc__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.7; }
.jc__result-box { background: var(--nu-blue-tint); border-radius: var(--nu-r-input); padding: 14px 16px; margin-top: 14px; }
.jc__result-box--negative { background: var(--nu-red-tint); }
.jc__result-main { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.jc__result-sub { margin: 4px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— exemplos práticos (cards brancos na banda creme) ——— */
.jc__ex-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: 18px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.jc__ex-title { margin: 0 0 14px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.jc__ex-title--center { text-align: center; margin: clamp(36px, 5vw, 56px) 0 0; }
.jc__ex-title--center + .jc__ex-grid { margin-top: 20px; }
.jc__ex-card { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 26px; }
.jc__ex-note {
  margin: 22px auto 0; max-width: 680px; text-align: center;
  color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6;
}

/* ——— cards-link (rankings / outras calculadoras) ——— */
.jc__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 980px; margin-left: auto; margin-right: auto;
}
.jc__card-link {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-panel); padding: 26px;
  display: flex; flex-direction: column; gap: 6px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.jc__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.jc__card-link:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.jc__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.jc__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

.jc__eeat {
  background: var(--nu-white); border-radius: var(--nu-r-card-lg);
  padding: clamp(24px, 3vw, 36px); margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px;
}
.jc__eeat-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.jc__eeat-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.jc__eeat-small { margin: 12px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }

/* ——— #246 (10/12/2026): fórmulas, a conversão de taxa e as notas, na régua das faixas ——— */
.jc__prose a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.jc__prose strong { font-variant-numeric: tabular-nums; }
.jc__bloco { margin-top: 18px; }
.jc__estreito { max-width: 980px; margin-left: auto; margin-right: auto; }
.jc__duas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
.jc__nota { margin: 16px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6; text-align: center; }
@media (max-width: 640px) {
  .jc__duas { grid-template-columns: minmax(0, 1fr); }
}
</style>
