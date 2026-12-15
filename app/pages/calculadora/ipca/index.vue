<script setup lang="ts">
// /calculadora/ipca: corrigir um valor pela inflação do IPCA (14/12/2026).
// Por que existe: no Planejador de Palavras-chave do Google Ads (Brasil,
// dezembro de 2025 a novembro de 2026, lido em 14/12/2026), "calculadora ipca"
// e "correção monetária" estão na faixa de 10 mil a 100 mil buscas por mês, e
// "calculadora de inflação", na de 1 mil a 10 mil. Das oito ferramentas
// candidatas do plano de SEO, era a única com volume, e o site não tinha.
// A conta mora em utils/ipca.ts (tests/ipca.test.ts), conferida contra a
// Calculadora do Cidadão do Banco Central. Os exemplos do texto usam a série
// guardada no código (utils/ipca-serie.ts), que vai até o mês de EXEMPLO_ATE:
// o texto não muda sozinho. A ferramenta usa a série do Banco Central.
import { pctRf, reaisRf } from '~/utils/rendaFixa'
import { mesesPorExtensoCdi } from '~/utils/cdi'
import { SERIE_IPCA_GUARDADA, corrigirPeloIpca, ipca12Meses, ipcaDoAno, mesPorExtenso, ultimoMesIpca } from '~/utils/ipca'

const CONTENT_VERSION = '2026-12-14'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

const S = SERIE_IPCA_GUARDADA
/** o último mês da série guardada: o "até" de todos os exemplos do texto */
const EXEMPLO_ATE = ultimoMesIpca(S)
const ateTexto = mesPorExtenso(EXEMPLO_ATE)
const anoAte = Math.floor(EXEMPLO_ATE / 100)

const exemplo10 = corrigirPeloIpca(S, 1_000, (anoAte - 10) * 100 + 1, EXEMPLO_ATE)!
const exemploReal = corrigirPeloIpca(S, 1_000, S.inicio, EXEMPLO_ATE)!
const exemplo2020 = corrigirPeloIpca(S, 1_000, 202001, 202012)!
const doze = ipca12Meses(S)!

// R$ 1.000 de janeiro de cada ano, corrigidos até o último mês da série
const anosTabela = [1995, 2000, 2005, 2010, 2015, 2020, anoAte - 1].filter((a, i, l) => l.indexOf(a) === i)
const linhasValor = anosTabela.map((ano) => {
  const c = corrigirPeloIpca(S, 1_000, ano * 100 + 1, EXEMPLO_ATE)!
  return [`Janeiro de ${ano}`, reaisRf(c.corrigido), pctRf(c.variacao), pctRf(c.mediaAnual)]
})

// o IPCA dos dez últimos anos fechados
const linhasAno: string[][] = []
for (let ano = anoAte - 10; ano < anoAte; ano++) {
  const v = ipcaDoAno(S, ano)
  if (v != null) linhasAno.push([String(ano), pctRf(v), reaisRf(1_000 * (1 + v))])
}

const faqItems = [
  {
    q: 'O que é o IPCA?',
    a: 'O IPCA é o Índice Nacional de Preços ao Consumidor Amplo, calculado todo mês pelo IBGE. Ele mede a variação dos preços de uma cesta de produtos e serviços para famílias com renda de 1 a 40 salários mínimos, e é o índice da meta de inflação do Brasil.',
  },
  {
    q: 'Como corrigir um valor pelo IPCA?',
    a: `Multiplique o valor por (1 + IPCA) de cada mês do período. A calculadora faz isso do mês inicial ao mês final, os dois incluídos. Exemplo: ${reaisRf(1_000)} de ${mesPorExtenso(exemplo10.de)} corrigidos até ${ateTexto} são ${reaisRf(exemplo10.corrigido)}, uma inflação de ${pctRf(exemplo10.variacao)} em ${mesesPorExtensoCdi(exemplo10.meses)}.`,
  },
  {
    q: 'O mês inicial e o mês final entram na conta?',
    a: `Entram os dois. De janeiro a dezembro de 2020 são 12 meses de inflação, e o índice de correção é ${exemplo2020.fator.toLocaleString('pt-BR', { minimumFractionDigits: 7, maximumFractionDigits: 7 })}, o mesmo que a Calculadora do Cidadão do Banco Central mostra. Para corrigir um valor do fim de um mês, comece no mês seguinte.`,
  },
  {
    q: 'Qual a diferença entre correção monetária e juros?',
    a: 'A correção monetária só repõe a inflação: o valor corrigido compra o mesmo que comprava antes. Os juros são um ganho acima disso. Um contrato pode ter as duas coisas, como IPCA mais 6% ao ano; esta calculadora faz só a correção.',
  },
  {
    q: 'IPCA, INPC ou IGP-M: qual usar?',
    a: 'Depende do que o contrato ou a regra diz. O IPCA mede o consumo de famílias com renda de 1 a 40 salários mínimos. O INPC, também do IBGE, olha famílias com renda de 1 a 5 salários mínimos e é a referência do reajuste do salário mínimo e dos benefícios do INSS. O IGP-M, da FGV, pesa mais os preços no atacado e aparece em contratos de aluguel. Esta calculadora usa só o IPCA.',
  },
  {
    q: 'Por que a conta começa em julho de 1994?',
    a: `Julho de 1994 é o primeiro mês do real. Antes dele a moeda era outra, e a correção pediria converter o valor entre moedas. De lá até ${ateTexto}, o IPCA acumulou ${pctRf(exemploReal.variacao)}: ${reaisRf(1_000)} de julho de 1994 equivalem a ${reaisRf(exemploReal.corrigido)}.`,
  },
  {
    q: 'De onde vêm os números do IPCA?',
    a: 'Do IBGE, pela série 433 do Sistema Gerenciador de Séries Temporais (SGS) do Banco Central, que traz a variação de cada mês. O IBGE publica o IPCA de um mês na primeira quinzena do mês seguinte; até lá, a calculadora vai até o mês anterior.',
  },
  {
    q: 'O IPCA de um ano aqui pode diferir do número do IBGE?',
    a: 'Pode, em 0,01 ponto. A calculadora multiplica as variações mensais, que são publicadas com duas casas. O IBGE calcula o ano pelo número-índice, com mais casas. Para corrigir um valor, a diferença fica nos centavos.',
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'IPCA', path: '/calculadora/ipca' },
]

usePageSeo({
  title: 'Calculadora do IPCA: correção monetária e inflação',
  description: 'Corrija um valor pelo IPCA entre dois meses, de 1994 até hoje. Ex.: R$ 1.000 de janeiro de 2016 são R$ 1.721,35 em novembro de 2026.',
  path: '/calculadora/ipca',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora do IPCA',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Corrige um valor pela inflação do IPCA entre dois meses, de julho de 1994 até o último mês publicado, com o índice de correção, a inflação do período, a média ao ano, a perda do poder de compra e a correção ano a ano.',
      featureList: [
        'Correção de valores pelo IPCA entre dois meses',
        'Índice de correção com sete casas, como o do Banco Central',
        'Inflação acumulada e média ao ano',
        'Perda do poder de compra do dinheiro parado',
        'Correção ano a ano',
        'IPCA do IBGE pela série 433 do Banco Central',
      ],
    },
  ],
})
</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela, no padrão das outras calculadoras ============ -->
    <CalcTopo desc="Informe o valor, o mês de onde ele vem e o mês para onde quer levar. A conta aplica o IPCA de cada mês do período." :trilha="trilha">
      Quanto vale hoje o seu dinheiro corrigido pelo IPCA?
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcIpcaSection section-id="ipca" />

    <CalcMetaStrip
      label="Calculadora · IPCA"
      :chips="['100% gratuito', 'De 1994 até hoje', 'IPCA do Banco Central', 'Correção ano a ano']"
      :updated="lastUpdatedText"
    />

    <CalcSplit v-revelar tone="cream">
      <template #title>Como funciona a correção pelo IPCA</template>
      <div class="ipp__prosa">
        <p>
          Corrigir um valor pelo IPCA é dizer quanto ele precisa ser hoje para comprar o mesmo que comprava antes.
          A conta multiplica o valor pela inflação de cada mês do período.
          {{ reaisRf(1_000) }} de {{ mesPorExtenso(exemplo10.de) }} corrigidos até {{ ateTexto }} são <strong>{{ reaisRf(exemplo10.corrigido) }}</strong>:
          uma inflação de {{ pctRf(exemplo10.variacao) }} em {{ mesesPorExtensoCdi(exemplo10.meses) }}, ou {{ pctRf(exemplo10.mediaAnual) }} ao ano em média.
        </p>
        <p>
          Nos 12 meses até {{ ateTexto }}, o IPCA acumulou {{ pctRf(doze) }}.
        </p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" :title="`Quanto valem R$ 1.000 de antes em ${ateTexto}`">
      <template #dek>
        <p>O mesmo valor, saindo de janeiro de cada ano e corrigido pelo IPCA até {{ ateTexto }}.</p>
      </template>
      <div class="ipp__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['R$ 1.000 de', `Valor em ${ateTexto}`, 'Inflação no período', 'Média ao ano']"
          :rows="linhasValor"
          note="O mês inicial e o mês final entram na conta. Para outro valor ou outro mês, use a calculadora."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="O IPCA de cada ano">
      <template #dek>
        <p>A inflação de janeiro a dezembro dos dez últimos anos fechados, e quanto R$ 1.000 do começo do ano precisavam ser no fim.</p>
      </template>
      <div class="ipp__corpo">
        <CalcTableCard alinhar-numeros
          :columns="['Ano', 'IPCA no ano', 'R$ 1.000 corrigidos']"
          :rows="linhasAno"
          note="Calculado com as variações mensais publicadas, de duas casas. Pode diferir 0,01 ponto do número anual do IBGE."
        />
        <div class="ipp__prosa ipp__prosa--mt">
          <p>
            Investimento que rende menos que o IPCA perde poder de compra, mesmo com o saldo subindo.
            Para ver quanto a renda fixa entrega depois do imposto, use a <NuxtLink to="/calculadora/cdi">calculadora de CDI</NuxtLink> ou a <NuxtLink to="/calculadora/selic">calculadora da Selic</NuxtLink> e compare com a inflação do mesmo período.
          </p>
        </div>
      </div>
    </CalcBand>

    <!-- o NuFaqAccordion emite o único FAQPage da página -->
    <CalcSplit v-revelar tone="white" wide>
      <template #title>Perguntas sobre o IPCA</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" />
    </CalcSplit>

    <CalcFaixaCta
      titulo="Quer saber se a sua carteira ganha da inflação?"
      texto="Com a conta grátis da Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=ipca' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <CalcBand v-revelar tone="white" title="Continue a leitura">
      <div class="ipp__links">
        <NuxtLink to="/calculadora/cdi" class="ipp__link">
          <h3 class="ipp__link-titulo">Calculadora de CDI</h3>
          <p class="ipp__link-p">Quanto rende o seu dinheiro no CDI com aporte todo mês, já com o IR.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/selic" class="ipp__link">
          <h3 class="ipp__link-titulo">Calculadora da Selic</h3>
          <p class="ipp__link-p">Quanto rende o Tesouro Selic com aporte todo mês, com IR e custódia.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/juros-compostos" class="ipp__link">
          <h3 class="ipp__link-titulo">Calculadora de juros compostos</h3>
          <p class="ipp__link-p">Quanto um aporte mensal vira com o tempo, com a taxa que você escolher.</p>
        </NuxtLink>
      </div>
      <aside class="ipp__fontes">
        <p class="ipp__fontes-titulo">De onde vem a conta</p>
        <p class="ipp__fontes-p">IPCA: <a href="https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9256-indice-nacional-de-precos-ao-consumidor-amplo.html" target="_blank" rel="noopener nofollow">IBGE</a>, pela série 433 do SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (variação mensal). A conta segue a convenção da <a href="https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores" target="_blank" rel="noopener nofollow">Calculadora do Cidadão</a>: o mês inicial e o mês final entram.</p>
        <p class="ipp__fontes-p">Os exemplos do texto vão até {{ ateTexto }}. A calculadora usa o último mês publicado. Simulação educativa, não recomendação.</p>
      </aside>
    </CalcBand>
  </div>
</template>

<style scoped>
.ipp__corpo { margin-top: clamp(30px, 4vw, 48px); max-width: 980px; margin-left: auto; margin-right: auto; }
.ipp__prosa { max-width: 72ch; }
.ipp__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.ipp__prosa p:last-child { margin-bottom: 0; }
.ipp__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.ipp__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.ipp__prosa--mt { margin-top: 18px; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.ipp__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.ipp__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.ipp__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.ipp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.ipp__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.ipp__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.ipp__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.ipp__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.ipp__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.ipp__fontes-p a { text-decoration: underline; }
.ipp__fontes-p a:hover { color: var(--nu-blue-text); }
</style>
