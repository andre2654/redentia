<script setup lang="ts">
// /calculadora/poupanca: quanto rende a poupança, com depósito mensal (15/12/2026).
// Por que existe: no Planejador de Palavras-chave do Google Ads (Brasil,
// dezembro de 2025 a novembro de 2026, lido em 14/12/2026), "rendimento
// poupança" está na faixa de 10 mil a 100 mil buscas por mês, e "calculadora
// poupança" e "simulador poupança", na de 1 mil a 10 mil. O site só tinha a
// poupança como comparação dentro das calculadoras de CDB e da Selic.
// A conta mora em utils/poupanca.ts (tests/poupanca.test.ts), sobre
// utils/rendaFixa.ts. As tabelas de texto usam um rendimento de EXEMPLO de
// 0,60% ao mês, dito como exemplo; a ferramenta usa o rendimento do dia, da
// série 195 do Banco Central.
import { pctRf, reaisRf } from '~/utils/rendaFixa'
import { simularCdi } from '~/utils/cdi'
import { simularSelic } from '~/utils/selic'
import { SERIE_IPCA_GUARDADA, ipca12Meses, mesPorExtenso, ultimoMesIpca } from '~/utils/ipca'
import { simularPoupanca, taxaAnualDaPoupanca, taxaMensalPelaRegra } from '~/utils/poupanca'

const CONTENT_VERSION = '2026-12-15'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** o rendimento das tabelas de texto: um exemplo, não o dado de hoje */
const TAXA_EXEMPLO = 0.6
/** a Selic e o CDI do exemplo de comparação, os mesmos das calculadoras de CDI e da Selic */
const SELIC_EXEMPLO = 14

const fmt = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)
const anualExemplo = taxaAnualDaPoupanca(TAXA_EXEMPLO)!

const umAno = simularPoupanca({ inicial: 10_000, mensal: 0, meses: 12, taxaMensal: TAXA_EXEMPLO })!
const umMes = simularPoupanca({ inicial: 10_000, mensal: 0, meses: 1, taxaMensal: TAXA_EXEMPLO })!
const cincoAnos = simularPoupanca({ inicial: 0, mensal: 500, meses: 60, taxaMensal: TAXA_EXEMPLO })!

// quanto rende um valor parado: em 1 mês e em 12 meses
const linhasValor = [1_000, 5_000, 10_000, 50_000, 100_000, 1_000_000].map((v) => {
  const m = simularPoupanca({ inicial: v, mensal: 0, meses: 1, taxaMensal: TAXA_EXEMPLO })!
  const a = simularPoupanca({ inicial: v, mensal: 0, meses: 12, taxaMensal: TAXA_EXEMPLO })!
  return [reaisRf(v), reaisRf(m.rendimento), reaisRf(a.rendimento), reaisRf(a.total)]
})

// depósito todo mês, sem valor inicial
const prazos = [{ rotulo: '1 ano', meses: 12 }, { rotulo: '5 anos', meses: 60 }, { rotulo: '10 anos', meses: 120 }]
const linhasMensal = [100, 200, 500, 1_000].map((d) => [
  `${reaisRf(d)} por mês`,
  ...prazos.map((p) => reaisRf(simularPoupanca({ inicial: 0, mensal: d, meses: p.meses, taxaMensal: TAXA_EXEMPLO })!.total)),
])

// a regra: o rendimento do mês, sem a TR, para cada Selic meta
const linhasRegra = [6, 7, 8.5, 10, SELIC_EXEMPLO].map((s) => {
  const mes = taxaMensalPelaRegra(s, 0)!
  return [`${fmt(s, s % 1 === 0 ? 0 : 1)}% ao ano`, s > 8.5 ? '0,5% ao mês' : '70% da Selic', `${fmt(mes, 4)}%`, `${fmt(taxaAnualDaPoupanca(mes)!)}%`]
})

// a comparação do exemplo: R$ 10.000 por 1 ano
const cdbExemplo = simularCdi({ inicial: 10_000, mensal: 0, meses: 12, percentual: 100, cdiAnual: SELIC_EXEMPLO, isento: false })!
const selicExemplo = simularSelic({ inicial: 10_000, mensal: 0, meses: 12, selicAnual: SELIC_EXEMPLO, adicional: 0, custodia: true })!
const ipca12 = ipca12Meses(SERIE_IPCA_GUARDADA)!
const ipcaAte = mesPorExtenso(ultimoMesIpca(SERIE_IPCA_GUARDADA))

const faqItems = [
  {
    q: 'Quanto rende a poupança hoje?',
    a: `Com a Selic meta acima de 8,5% ao ano, a poupança rende 0,5% ao mês mais a TR. A TR muda todo dia, então o rendimento também: a calculadora abre com o do dia, da série 195 do Banco Central. Com um rendimento de exemplo de ${fmt(TAXA_EXEMPLO)}% ao mês, R$ 10.000 rendem ${reaisRf(umMes.rendimento)} em um mês e ${reaisRf(umAno.rendimento)} em 12 meses.`,
  },
  {
    q: 'Como é calculado o rendimento da poupança?',
    a: 'Pela Lei 8.177/1991, com a redação da Lei 12.703/2012. Se a Selic meta estiver acima de 8,5% ao ano, o depósito rende 0,5% ao mês mais a TR. Se estiver em 8,5% ou menos, rende 70% da Selic meta, convertida para o mês, mais a TR. Vale a Selic meta do dia em que o período de um mês começa.',
  },
  {
    q: 'O que é o aniversário da poupança?',
    a: 'É o dia do mês em que o depósito foi feito. A poupança só credita o rendimento nesse dia, a cada mês, e sobre o menor saldo do período. Quem saca antes do aniversário perde o rendimento daquele mês. Depósitos feitos nos dias 29, 30 e 31 fazem aniversário no dia 1º do mês seguinte.',
  },
  {
    q: 'A poupança paga imposto de renda?',
    a: 'Não, para pessoa física: o rendimento é isento de imposto de renda (Lei 8.981/1995, art. 68, III). Também não há IOF. Na declaração anual, o rendimento vai na ficha de rendimentos isentos e o saldo, na de bens e direitos.',
  },
  {
    q: 'Poupança, CDB ou Tesouro Selic: qual rende mais?',
    a: `Depende das taxas do dia e do prazo. Num exemplo com Selic e CDI a ${fmt(SELIC_EXEMPLO, 0)}% ao ano, R$ 10.000 por 1 ano chegam a ${reaisRf(selicExemplo.liquido)} no Tesouro Selic e a ${reaisRf(cdbExemplo.liquido)} num CDB a 100% do CDI, os dois já depois do imposto. Na poupança a ${fmt(TAXA_EXEMPLO)}% ao mês, chegam a ${reaisRf(umAno.total)}. A calculadora mostra os três com as taxas de hoje. É comparação de contas, não recomendação.`,
  },
  {
    q: 'A poupança perde para a inflação?',
    a: `Depende do período. Nos 12 meses até ${ipcaAte}, o IPCA foi de ${pctRf(ipca12)}; um rendimento de ${fmt(TAXA_EXEMPLO)}% ao mês dá ${fmt(anualExemplo)}% em 12 meses. Quando a Selic fica baixa, a poupança rende 70% dela e pode ficar abaixo da inflação, como em 2021, ano em que o IPCA foi de 10,06%.`,
  },
  {
    q: 'E a poupança antiga, de antes de 2012?',
    a: 'Depósitos feitos até 3 de maio de 2012 seguem a regra antiga: 0,5% ao mês mais a TR, com qualquer Selic. A calculadora abre com o rendimento dos depósitos novos. Para um depósito antigo com a Selic em 8,5% ou menos, troque o rendimento em "Mudar o rendimento".',
  },
  {
    q: 'A poupança tem garantia do FGC?',
    a: 'Tem. O Fundo Garantidor de Créditos cobre o saldo da poupança dentro do limite por CPF e por instituição, o mesmo limite que vale para CDB, LCI e LCA do mesmo banco somados.',
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Poupança', path: '/calculadora/poupanca' },
]

usePageSeo({
  title: 'Calculadora da poupança: rendimento de hoje',
  description: 'Veja quanto rende a poupança hoje, com depósito mensal e sem IR. Ex.: R$ 10.000 a 0,60% ao mês rendem R$ 744,24 em 12 meses.',
  path: '/calculadora/poupanca',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora da poupança',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Calcula quanto rende a poupança com valor inicial e depósito mensal, com o rendimento do dia publicado pelo Banco Central, compara com um CDB a 100% do CDI, com o Tesouro Selic e com a inflação, e mostra o saldo no tempo.',
      featureList: [
        'Rendimento da poupança com depósito mensal',
        'Rendimento do dia, da série 195 do Banco Central, editável',
        'Rendimento ao mês e em 12 meses',
        'Comparação com CDB a 100% do CDI e com o Tesouro Selic, líquidos',
        'Comparação com a inflação pelo IPCA',
        'Saldo mês a mês e ano a ano',
      ],
    },
  ],
})
</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela, no padrão das outras calculadoras ============ -->
    <CalcTopo desc="Informe o valor inicial, o depósito mensal e o prazo. A conta usa o rendimento de hoje e compara com o CDB, o Tesouro Selic e a inflação." :trilha="trilha">
      Quanto rende o seu dinheiro na poupança?
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcPoupancaSection section-id="poupanca" />

    <CalcMetaStrip
      label="Calculadora · Poupança"
      :chips="['100% gratuito', 'Rendimento do Banco Central', 'Depósito mensal', 'Compara com CDB e Selic']"
      :updated="lastUpdatedText"
    />

    <CalcSplit v-revelar tone="cream">
      <template #title>Quanto rende a poupança</template>
      <div class="poup__prosa">
        <p>
          Com a Selic meta acima de 8,5% ao ano, a poupança rende 0,5% ao mês mais a TR.
          Com um rendimento de exemplo de {{ fmt(TAXA_EXEMPLO) }}% ao mês, R$ 10.000 rendem {{ reaisRf(umMes.rendimento) }} em um mês e <strong>{{ reaisRf(umAno.rendimento) }} em 12 meses</strong>, sem imposto de renda.
          Isso dá {{ fmt(anualExemplo) }}% ao ano.
        </p>
        <p>
          Com depósito todo mês, R$ 500 por 5 anos somam {{ reaisRf(cincoAnos.investido) }} depositados e chegam a {{ reaisRf(cincoAnos.total) }}.
        </p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" title="Quanto rende cada valor na poupança">
      <template #dek>
        <p>Um valor parado, com um rendimento de exemplo de {{ fmt(TAXA_EXEMPLO) }}% ao mês. Para o rendimento de hoje, use a calculadora.</p>
      </template>
      <div class="poup__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Valor na poupança', 'Rende em 1 mês', 'Rende em 12 meses', 'Saldo em 12 meses']"
          :rows="linhasValor"
          note="O rendimento entra no aniversário do depósito e não paga imposto de renda. Simulação, não promessa de rendimento."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Depositando todo mês na poupança">
      <template #dek>
        <p>O saldo de quem começa do zero e deposita no fim de cada mês, com o mesmo rendimento de exemplo de {{ fmt(TAXA_EXEMPLO) }}% ao mês.</p>
      </template>
      <div class="poup__corpo">
        <CalcTableCard alinhar-numeros
          :columns="['Depósito', 'Em 1 ano', 'Em 5 anos', 'Em 10 anos']"
          :rows="linhasMensal"
          note="O depósito do último mês entra no dia do saque, sem render. A conta supõe o mesmo rendimento no prazo todo."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="white" title="A regra do rendimento da poupança">
      <template #dek>
        <p>O rendimento depende da Selic meta do dia em que o mês da poupança começa. A tabela mostra a parte fixa, sem a TR.</p>
      </template>
      <div class="poup__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Selic meta', 'Regra', 'Rendimento ao mês, sem a TR', 'Em 12 meses, sem a TR']"
          :rows="linhasRegra"
          note="Lei 8.177/1991, art. 12, com a redação da Lei 12.703/2012. A TR é somada a esse rendimento e muda todo dia."
        />
        <div class="poup__prosa poup__prosa--mt">
          <p>
            A poupança não tem imposto de renda, mas CDB e Tesouro Selic costumam render mais mesmo depois do imposto quando a Selic está alta.
            Para ver cada conta com aporte mensal, use a <NuxtLink to="/calculadora/cdi">calculadora de CDI</NuxtLink> e a <NuxtLink to="/calculadora/selic">calculadora da Selic</NuxtLink>.
            Para saber quanto a inflação levou num período, use a <NuxtLink to="/calculadora/ipca">calculadora do IPCA</NuxtLink>.
          </p>
        </div>
      </div>
    </CalcBand>

    <!-- o NuFaqAccordion emite o único FAQPage da página -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas sobre a poupança</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <CalcFaixaCta
      titulo="Quer ver os seus investimentos num lugar só?"
      texto="Com a conta grátis da Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=poupanca' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <CalcBand v-revelar tone="white" title="Continue a leitura">
      <div class="poup__links">
        <NuxtLink to="/calculadora/selic" class="poup__link">
          <h3 class="poup__link-titulo">Calculadora da Selic</h3>
          <p class="poup__link-p">Quanto rende o Tesouro Selic com aporte todo mês, com IR e custódia.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/cdb" class="poup__link">
          <h3 class="poup__link-titulo">Calculadora de CDB, LCI e LCA</h3>
          <p class="poup__link-p">O líquido de um valor único, com IR e IOF, e a equivalência entre os títulos.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/ipca" class="poup__link">
          <h3 class="poup__link-titulo">Calculadora do IPCA</h3>
          <p class="poup__link-p">Quanto vale hoje um valor de antes, corrigido pela inflação.</p>
        </NuxtLink>
      </div>
      <aside class="poup__fontes">
        <p class="poup__fontes-titulo">De onde vem a conta</p>
        <p class="poup__fontes-p">Regra do rendimento: <a href="https://www.planalto.gov.br/ccivil_03/leis/l8177.htm" target="_blank" rel="noopener nofollow">Lei 8.177/1991</a>, art. 12, com a redação da <a href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12703.htm" target="_blank" rel="noopener nofollow">Lei 12.703/2012</a>. Isenção de IR: <a href="https://www.planalto.gov.br/ccivil_03/leis/l8981.htm" target="_blank" rel="noopener nofollow">Lei 8.981/1995</a>, art. 68, III.</p>
        <p class="poup__fontes-p">Rendimento do dia: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a>, série 195 (depósitos a partir de 4 de maio de 2012). Os exemplos do texto usam {{ fmt(TAXA_EXEMPLO) }}% ao mês e Selic de {{ fmt(SELIC_EXEMPLO, 0) }}% ao ano. Simulação educativa, não recomendação.</p>
      </aside>
    </CalcBand>
  </div>
</template>

<style scoped>
.poup__corpo { margin-top: clamp(30px, 4vw, 48px); max-width: 980px; margin-left: auto; margin-right: auto; }
.poup__prosa { max-width: 72ch; }
.poup__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.poup__prosa p:last-child { margin-bottom: 0; }
.poup__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.poup__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.poup__prosa--mt { margin-top: 18px; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.poup__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.poup__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.poup__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.poup__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.poup__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.poup__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.poup__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.poup__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.poup__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.poup__fontes-p a { text-decoration: underline; }
.poup__fontes-p a:hover { color: var(--nu-blue-text); }
</style>
