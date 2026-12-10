<script setup lang="ts">
// /calculadora/ir-dividendos-jcp — líquido de dividendos e de JCP.
// A conta reusa a regra já publicada em /quanto-rende (art. 6º-A da Lei
// 9.250/1995, incluído pela Lei 15.270/2025) e TEXTO_ALIQUOTA_JCP (LC 224/2025).
// A calculadora de /calculadora/imposto-renda segue sendo a da venda de ações.
import { TEXTO_ALIQUOTA_JCP } from '~/utils/dividendosBlocos'
import { URL_LC_224, URL_LEI_15270 } from '~/utils/impostoRendaPagina'

const CONTENT_VERSION = '2026-12-10'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

// as três primeiras são perguntas reais de quem investe (busca e fóruns, revisão de 08/12/2026)
const faqItems = [
  {
    q: 'Dividendo agora paga imposto em 2026?',
    a: 'Só acima de um limite. Desde janeiro de 2026, quando uma mesma empresa paga a uma mesma pessoa física mais de R$ 50.000 em lucros e dividendos num mesmo mês, retém 10% sobre o total pago no mês, não só sobre o que excedeu. Até R$ 50.000, não há retenção. A base é o art. 6º-A da Lei 9.250/1995, incluído pelo art. 2º da Lei 15.270/2025.',
  },
  {
    q: 'Esse limite de R$ 50 mil é por empresa ou somando tudo?',
    a: 'Por empresa e por mês. A lei fala no que uma mesma pessoa jurídica paga a uma mesma pessoa física num mesmo mês. Dividendos de empresas diferentes não se somam. Se a mesma empresa pagar duas vezes no mês, os dois pagamentos se somam.',
  },
  {
    q: 'O JCP continua com 15% de IR?',
    a: `Não. ${TEXTO_ALIQUOTA_JCP} Não há a faixa de R$ 50.000 do dividendo: a retenção incide sobre o valor pago.`,
  },
  {
    q: 'R$ 50.000 exatos têm retenção?',
    a: 'Não. A retenção só começa no montante superior a R$ 50.000. Em R$ 50.000 o dividendo segue sem retenção. Um real acima faz os 10% incidirem sobre o total do mês.',
  },
  {
    q: 'Esta conta substitui um contador?',
    a: 'Não. É uma conta educativa de uma empresa e um mês. Não é consultoria tributária e não é recomendação. A tributação mínima anual de quem recebe mais de R$ 600 mil no ano não entra aqui.',
  },
]

// a trilha visível no azul e a do BreadcrumbList: a mesma lista
const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'IR dividendos e JCP', path: '/calculadora/ir-dividendos-jcp' },
]

usePageSeo({
  title: 'Imposto sobre dividendos e JCP em 2026',
  description:
    'Calcule o líquido de dividendos e JCP em 2026. Acima de R$ 50 mil no mês, a mesma empresa retém 10% sobre o total. No JCP, a retenção é de 17,5%. Grátis.',
  path: '/calculadora/ir-dividendos-jcp',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora de IR sobre dividendos e JCP',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Calcula o líquido de dividendos e de JCP de uma mesma empresa num mesmo mês, com a retenção de 10% sobre o total acima de R$ 50.000 e a retenção de 17,5% no JCP.',
      featureList: [
        'Retenção de dividendos acima de R$ 50.000 no mês',
        'JCP líquido com retenção de 17,5%',
        'Preenchimento opcional com avisos de proventos da B3',
      ],
    },
  ],
})

// Site novo (07/12/2026, ZPrecoTeto/C5Calc): o resultado vai grande no topo azul,
// a conta encaixada na borda, a conversa logo abaixo; os textos longos em
// sanfonas fechadas com os mesmos H2 (o texto inteiro segue no HTML).
definePageMeta({ azul: true })
</script>

<template>
  <div>
    <!-- ============ O resultado no azul, a conta encaixada e a conversa (CalcPaginaAzul, site novo 07/12/2026) ============ -->
    <CalcIrDividendosJcpSection section-id="ir-dividendos" :trilha="trilha">
      <template #h1>Quanto sobra de dividendos e JCP?</template>
      <template #apoio>Desde 01/01/2026 o JCP tem 17,5% de IR na fonte (LC 224/2025). No dividendo, a retenção de 10% só vale quando a mesma empresa paga mais de R$ 50 mil no mês, e incide sobre o total.</template>
    </CalcIrDividendosJcpSection>

    <div class="cpa-corpo">
      <CalcBand secao title="Exemplos da mesma regra">
        <template #dek>
          <p>Cada exemplo é o que uma mesma empresa pagou a uma mesma pessoa no mês. Outra empresa tem outro limite.</p>
        </template>
        <ul class="nu-grade-cartoes irj-page__grade">
          <li><NuCartaoLink to="/calculadora/ir-dividendos-jcp?dividendos=1000&jcp=500" titulo="R$ 1.000 e JCP de R$ 500" texto="Dividendo sem retenção, JCP com 17,5%" tamanho="p" /></li>
          <li><NuCartaoLink to="/calculadora/ir-dividendos-jcp?dividendos=50000&jcp=0" titulo="R$ 50.000 exatos" texto="No limite: dividendo sem retenção" tamanho="p" /></li>
          <li><NuCartaoLink to="/calculadora/ir-dividendos-jcp?dividendos=60000&jcp=0" titulo="R$ 60.000 em dividendos" texto="10% sobre o total, R$ 6.000 retidos" tamanho="p" /></li>
          <li><NuCartaoLink to="/calculadora/ir-dividendos-jcp?dividendos=50000.01&jcp=0" titulo="Um real acima do limite" texto="Os 10% passam a incidir sobre o total" tamanho="p" /></li>
        </ul>
      </CalcBand>
      <div class="cpa-sanfonas csf-lista">
      <CalcSplit sanfona>
        <template #title>De onde vem a conta</template>
        <div class="irj-page__prose">
          <p>
            Pelo <a :href="URL_LEI_15270" target="_blank" rel="noopener noreferrer">art. 6º-A da Lei 9.250/1995, incluído pelo art. 2º da Lei 15.270/2025</a>,
            há retenção na fonte de 10% sobre o total do valor pago quando o montante que uma mesma pessoa jurídica paga a uma mesma pessoa física residente no Brasil, num mesmo mês, é superior a R$ 50.000.
            O caput fixa esse marco a partir de janeiro de 2026. O art. 8º da Lei 15.270/2025 produz efeitos a partir de 1º de janeiro de 2026.
            Até R$ 50.000, o dividendo segue sem retenção. A alíquota não incide só sobre o excedente.
          </p>
          <p>
            {{ TEXTO_ALIQUOTA_JCP }}
            A redação está no <a :href="URL_LC_224" target="_blank" rel="noopener noreferrer">art. 8º da Lei Complementar 224/2025</a>,
            que altera o § 2º do art. 9º da Lei 9.249/1995. O art. 14, III, da lei complementar produz efeitos a partir de 1º de janeiro de 2026 para esse dispositivo.
            Não há a faixa mensal de R$ 50.000: a retenção incide sobre o valor pago.
          </p>
          <p>
            A soma é de uma empresa e de um mês. Receber de várias companhias não junta os limites.
            Rendimento de FII e provento de BDR ficam de fora: a página de <NuxtLink to="/quanto-rende/PETR4">quanto rende</NuxtLink> já separa esses regimes,
            e o <NuxtLink to="/guias/imposto-sobre-dividendos">guia de imposto sobre dividendos em 2026</NuxtLink> explica as condições da isenção do FII.
            A tributação mínima anual de quem recebe mais de R$ 600 mil no ano também não entra nesta conta.
          </p>
          <p>Conteúdo educativo. Não é consultoria tributária e não é recomendação de investimento, de compra, de venda ou de como declarar.</p>
        </div>
      </CalcSplit>
      </div>
      <CalcPerguntas :items="faqItems">
        <template #titulo>Perguntas sobre o imposto</template>
      </CalcPerguntas>
      <CalcBand secao class="cpa-fim" title="Continue a leitura">
        <ul class="nu-grade-cartoes irj-page__grade">
          <li><NuCartaoLink to="/jcp" titulo="JCP" texto="Juros sobre capital próprio, a retenção na fonte e a diferença para o dividendo." tag="h3" /></li>
          <li><NuCartaoLink to="/dividendos/PETR4" titulo="Dividendos de PETR4" texto="Histórico, data com e valor por ação. O ticker da conta troca este caminho." tag="h3" /></li>
          <li><NuCartaoLink to="/calculadora/imposto-renda" titulo="IR sobre a venda de ações" texto="Swing trade, day trade e o DARF. Não calcula a retenção de dividendo e JCP." tag="h3" /></li>
          <li><NuCartaoLink to="/guias/imposto-sobre-dividendos" titulo="Guia do imposto sobre dividendos em 2026" texto="O que muda para quem investe na bolsa: dividendo, JCP e FII, com a regra de cada um." tag="h3" /></li>
          <li><NuCartaoLink to="/calculadora/dividend-yield" titulo="Calculadora de dividend yield" texto="Quanto uma ação distribui em proventos em relação ao preço." tag="h3" /></li>
        </ul>
      </CalcBand>

      <!-- o pé (segunda passada, 08/12/2026): fio e a data; os chips saíram -->
      <footer class="cpa-pe">
        <CalcMetaStrip :updated="lastUpdatedText" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): exemplos e leituras no NuCartaoLink da base */
.irj-page__grade { margin-top: var(--nu-respiro-titulo); }
.irj-page__prose { max-width: 72ch; }
.irj-page__prose p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.65; }
.irj-page__prose p:last-child { margin-bottom: 0; }
.irj-page__prose a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
</style>
