<script setup lang="ts">
// /calculadora/cdi: quanto rende um percentual do CDI, com aporte mensal (10/12/2026).
// Por que existe: no Google Trends (Brasil, 12 meses, medido em 10/12/2026)
// "calculadora cdi" tem interesse 39, contra 7 de "calculadora cdb", e o site
// não tinha uma conta de CDI com aporte mensal. A /calculadora/cdb faz um valor
// único por um prazo; esta soma aportes, com o IR de cada aplicação pela idade.
// A conta mora em utils/cdi.ts (tests/cdi.test.ts), sobre utils/rendaFixa.ts.
// O texto e o FAQ usam um CDI de EXEMPLO de 14% ao ano, dito como exemplo; a
// ferramenta usa o CDI do Banco Central.
// 14/12/2026: as duas tabelas de "quanto rende" (por percentual e por valor)
// passaram a usar o CDI do Banco Central, com a data. Em quatro dias no ar a
// página teve 949 exibições na posição 9 a 11 e nenhum clique, quase tudo em
// buscas como "130% do CDI rende quanto ao mês" e "quanto rende 5 mil no CDI
// por mês": a resposta estava na conta, não no texto, e com taxa de exemplo.
// Cada tabela termina com atalhos que abrem a conta já preenchida. Sem a série
// do Banco Central, as tabelas voltam ao exemplo e dizem que é exemplo.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { FAIXAS_IR_RENDA_FIXA, pctRf, reaisRf } from '~/utils/rendaFixa'
import { linhasPorPercentualCdi, linhasPorValorCdi, simularCdi, taxasDoPercentualCdi, type EntradaCdi } from '~/utils/cdi'

const CONTENT_VERSION = '2026-12-10'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** o CDI das tabelas de texto: um exemplo, não o dado de hoje */
const CDI_EXEMPLO = 14
const base: EntradaCdi = { inicial: 0, mensal: 1_000, meses: 60, percentual: 100, cdiAnual: CDI_EXEMPLO, isento: false }
const exemplo5Anos = simularCdi(base)!
const exemplo5AnosIsento = simularCdi({ ...base, isento: true })!

const fmt = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)

// O CDI das duas tabelas de "quanto rende": o do Banco Central (a mesma chave
// do useAsyncData da CalcCdiSection, então é um pedido só) ou o exemplo.
const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)
const cdiDoBc = computed(() => {
  const v = taxas.value?.cdiAnual
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null
})
const cdiDaTabela = computed(() => cdiDoBc.value ?? CDI_EXEMPLO)
const cdiDataBr = computed(() => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(taxas.value?.cdiData ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
})
/** de qual CDI as tabelas falam, dito por extenso */
const cdiFrase = computed(() => cdiDoBc.value == null
  ? `Com um CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano`
  : `Com o CDI em ${fmt(cdiDoBc.value)}% ao ano, o último dado do Banco Central${cdiDataBr.value ? ` (${cdiDataBr.value})` : ''}`)

// quanto rende cada percentual do CDI: taxa ao mês, ao ano e R$ 1.000 em 30 dias
const linhasPercentual = computed(() => linhasPorPercentualCdi(cdiDaTabela.value).map((l) => [
  `${fmt(l.percentual, 0)}% do CDI`, `${fmt(l.mensal, 3)}%`, `${fmt(l.anual)}%`, reaisRf(l.liquido30d),
]))
// quanto rende cada valor a 100% do CDI, de uma vez, sem aportes
const linhasValor = computed(() => linhasPorValorCdi(cdiDaTabela.value).map((l) => [
  `R$ ${fmt(l.valor, 0)}`, reaisRf(l.liquido30d), reaisRf(l.liquido1a), reaisRf(l.isento1a),
]))
// atalhos: a conta abre preenchida (a CalcCdiSection lê taxa, valor, aporte e prazo da URL)
const atalhosPercentual = [90, 100, 110, 120, 130, 150]
const atalhosValor = [5_000, 10_000, 50_000, 100_000]
const taxa110 = taxasDoPercentualCdi(CDI_EXEMPLO, 110)!
const taxa100 = taxasDoPercentualCdi(CDI_EXEMPLO, 100)!

// R$ 1.000 por mês a 100% do CDI
const prazosRende = [{ rotulo: '1 ano', meses: 12 }, { rotulo: '5 anos', meses: 60 }, { rotulo: '10 anos', meses: 120 }]
const linhasRende = prazosRende.map((p) => {
  const cdb = simularCdi({ ...base, meses: p.meses })!
  const lci = simularCdi({ ...base, meses: p.meses, isento: true })!
  return [p.rotulo, reaisRf(cdb.investido), reaisRf(cdb.liquido), reaisRf(lci.liquido)]
})

const faixasTexto = ['Até 180 dias', 'De 181 a 360 dias', 'De 361 a 720 dias', 'Acima de 720 dias']
const linhasIr = FAIXAS_IR_RENDA_FIXA.map(([, a], i) => [faixasTexto[i]!, pctRf(a, false, 1).replace(',0%', '%')])

const faqItems = [
  {
    q: 'O que é o CDI?',
    a: 'CDI é a taxa média dos empréstimos de um dia entre bancos, registrados na B3. O Banco Central publica a série todo dia útil. Ela anda colada na Selic e serve de régua para quase toda a renda fixa pós-fixada: quando um CDB paga 100% do CDI, ele rende o CDI de cada dia útil.',
  },
  {
    q: 'Qual a diferença entre CDI e Selic?',
    a: 'A Selic meta é a taxa que o Copom define. O CDI é a taxa que os bancos cobram entre si em um dia e costuma ficar um pouco abaixo da Selic meta, na casa de 0,10 ponto. Quando o Copom muda a Selic, o CDI acompanha no dia seguinte.',
  },
  {
    q: 'Como calcular quanto é 110% do CDI?',
    a: `O percentual vai sobre o CDI de cada dia útil, não sobre a taxa do ano. Passe o CDI anual para o dia (base de 252 dias úteis), multiplique pelo percentual e volte para o ano. Com um CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano, 110% do CDI dá ${fmt(taxa110.anual)}% ao ano, um pouco mais que 1,1 × ${fmt(CDI_EXEMPLO, 0)}.`,
  },
  {
    q: 'Quanto é o CDI ao mês?',
    a: `É a taxa anual composta para um mês: (1 + CDI)^(1/12) − 1. Com o CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano, 100% do CDI é ${fmt(taxa100.mensal, 3)}% ao mês. Dividir por 12 superestima: daria ${fmt(CDI_EXEMPLO / 12, 3)}%.`,
  },
  {
    q: 'Como o IR incide quando faço aportes todo mês?',
    a: 'Cada aporte é uma aplicação com a própria data, e o banco retém o IR de cada uma pela idade dela no resgate. Num resgate de tudo depois de 2 anos, o primeiro aporte paga 15% e o último paga 22,5%. Por isso a alíquota média de quem aporta todo mês fica acima de 15% mesmo em prazos longos. A calculadora faz essa conta aplicação por aplicação.',
  },
  {
    q: 'Quanto rende R$ 1.000 por mês a 100% do CDI?',
    a: `Com o CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano, R$ 1.000 por mês num CDB por 5 anos somam ${reaisRf(exemplo5Anos.investido)} investidos e chegam a ${reaisRf(exemplo5Anos.liquido)} líquidos de IR. Numa LCI ou LCA com a mesma taxa, isenta, seriam ${reaisRf(exemplo5AnosIsento.liquido)}. Com o CDI de hoje, use a calculadora. É simulação, não promessa de rendimento.`,
  },
  {
    q: 'Onde ver o CDI de hoje?',
    a: 'O Banco Central publica o CDI no SGS, série 12 (taxa diária) e série 4389 (taxa anualizada). A calculadora já abre com o último dado publicado e mostra a data. A conta supõe que o CDI fica igual no prazo todo; se ele mudar, o resultado muda.',
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'CDI', path: '/calculadora/cdi' },
]

usePageSeo({
  title: 'Calculadora de CDI: quanto rende com aporte',
  description: 'Calcule quanto rende um % do CDI com aporte mensal, IR e IOF. Ex.: R$ 1.000 por mês a 100% de um CDI de 14% por 5 anos viram R$ 80.541 líquidos.',
  path: '/calculadora/cdi',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora de CDI',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Calcula quanto rende um percentual do CDI com valor inicial e aporte mensal, com o IR regressivo e o IOF de cada aplicação, em CDB ou em LCI e LCA isentas, e mostra a evolução mês a mês ou ano a ano.',
      featureList: [
        'Rendimento de um percentual do CDI com aporte mensal',
        'Taxa ao ano e ao mês de qualquer percentual do CDI',
        'IR e IOF calculados aplicação por aplicação',
        'Comparação entre CDB e LCI ou LCA isentas',
        'Evolução do valor líquido por mês ou por ano',
        'CDI do Banco Central, editável',
      ],
    },
  ],
})

</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela, no padrão das outras calculadoras ============ -->
    <CalcTopo desc="Informe o valor inicial, o aporte mensal, o prazo e o percentual do CDI. A conta desconta o IR de cada aporte." :trilha="trilha">
      Quanto rende o seu dinheiro no CDI?
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcCdiSection section-id="cdi" />

    <CalcMetaStrip
      label="Calculadora · CDI"
      :chips="['100% gratuito', 'IR de cada aporte', 'CDI do Banco Central', 'Aporte mensal']"
      :updated="lastUpdatedText"
    />

    <CalcSplit v-revelar tone="cream">
      <template #title>Quanto rende o CDI</template>
      <div class="cdip__prosa">
        <p>
          Um investimento que paga um percentual do CDI rende esse percentual sobre o CDI de cada dia útil.
          Com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano, R$ 1.000 por mês a 100% do CDI por 5 anos somam {{ reaisRf(exemplo5Anos.investido) }} investidos e chegam a <strong>{{ reaisRf(exemplo5Anos.liquido) }} líquidos</strong> num CDB, depois de {{ reaisRf(exemplo5Anos.ir) }} de IR.
          Numa LCI ou LCA com a mesma taxa não há IR, e o líquido é {{ reaisRf(exemplo5AnosIsento.liquido) }}.
        </p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" title="Quanto rende o CDI por mês e por ano">
      <template #dek>
        <p>{{ cdiFrase }}. O percentual vai sobre o CDI de cada dia útil, na base de 252 dias, e por isso 110% do CDI rende um pouco mais que 1,1 vez o CDI do ano.</p>
      </template>
      <div class="cdip__corpo">
        <h3 class="cdip__h3">Quanto rende cada percentual do CDI</h3>
        <!-- a taxa ao mês vem primeiro: é o que a busca pergunta ("130% do CDI rende quanto ao mês") e o que cabe
             na tela do celular antes da rolagem da tabela. Em cartões (cards-mobile) as 14 linhas somavam 3.300 px. -->
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Percentual', 'Taxa ao mês', 'Taxa ao ano', 'R$ 1.000 em 30 dias, líquido']"
          :rows="linhasPercentual"
          note="O líquido é o rendimento de R$ 1.000 num CDB resgatado em 30 dias, depois do IR de 22,5%. A taxa ao mês é a anual composta, não a anual dividida por 12."
        />
        <p class="cdip__atalhos">
          <span class="cdip__atalhos-rotulo">Fazer a conta com</span>
          <NuLinkSeta v-for="p in atalhosPercentual" :key="p" :to="`/calculadora/cdi?taxa=${p}#cdi`">{{ p }}% do CDI</NuLinkSeta>
        </p>

        <h3 class="cdip__h3 cdip__h3--mt">Quanto rende cada valor a 100% do CDI</h3>
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Valor aplicado', 'Em 30 dias, líquido', 'Em 1 ano, líquido', 'LCI ou LCA em 1 ano']"
          :rows="linhasValor"
          note="Valor aplicado de uma vez, sem aportes. No CDB, o IR é de 22,5% em 30 dias e de 17,5% em 1 ano. LCI e LCA são isentas de IR para pessoa física. Simulação, não promessa de rendimento."
        />
        <p class="cdip__atalhos">
          <span class="cdip__atalhos-rotulo">Fazer a conta com</span>
          <NuLinkSeta v-for="v in atalhosValor" :key="v" :to="`/calculadora/cdi?valor=${v}&aporte=0&prazo=1&unidade=anos#cdi`">R$ {{ fmt(v, 0) }}</NuLinkSeta>
        </p>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Quanto rende R$ 1.000 por mês a 100% do CDI">
      <template #dek>
        <p>Aporte no fim de cada mês, com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano. Para o CDI de hoje e o seu percentual, use a calculadora.</p>
      </template>
      <div class="cdip__corpo">
        <CalcTableCard alinhar-numeros
          :columns="['Prazo', 'Investido', 'CDB líquido', 'LCI ou LCA']"
          :rows="linhasRende"
          note="No CDB, o IR de cada aporte vai pela idade dele no resgate. LCI e LCA são isentas de IR para pessoa física. Simulação, não promessa de rendimento."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="white" title="O imposto de renda de quem aporta todo mês">
      <template #dek>
        <p>A alíquota cai com o tempo e incide só sobre o rendimento (Lei 11.033/2004). Cada aporte conta o próprio prazo.</p>
      </template>
      <div class="cdip__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Prazo da aplicação', 'Alíquota do IR']"
          :rows="linhasIr"
          note="Resgate nos primeiros 30 dias também paga IOF sobre o rendimento (Decreto 6.306/2007)."
        />
        <div class="cdip__prosa cdip__prosa--mt">
          <p>
            Em 5 anos de aportes, os primeiros pagam 15% e os dos últimos seis meses pagam 22,5%.
            No exemplo de R$ 1.000 por mês, a alíquota média sobre o rendimento fica em {{ pctRf(exemplo5Anos.aliquotaMediaIr, false, 1) }}.
            A conta de um valor único, sem aportes, está na <NuxtLink to="/calculadora/cdb">calculadora de CDB, LCI e LCA</NuxtLink>.
          </p>
        </div>
      </div>
    </CalcBand>

    <!-- o NuFaqAccordion emite o único FAQPage da página -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas sobre o CDI</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <CalcFaixaCta
      titulo="Quer ver os seus investimentos num lugar só?"
      texto="Com a conta grátis da Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=cdi' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <CalcBand v-revelar tone="white" title="Continue a leitura">
      <div class="cdip__links">
        <NuxtLink to="/calculadora/cdb" class="cdip__link">
          <h3 class="cdip__link-titulo">Calculadora de CDB, LCI e LCA</h3>
          <p class="cdip__link-p">O líquido de um valor único, com IR e IOF, e a equivalência entre os títulos.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/juros-compostos" class="cdip__link">
          <h3 class="cdip__link-titulo">Calculadora de juros compostos</h3>
          <p class="cdip__link-p">Quanto um valor vira com aportes mensais a uma taxa fixa.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/selic" class="cdip__link">
          <h3 class="cdip__link-titulo">Calculadora da Selic</h3>
          <p class="cdip__link-p">Quanto rende o Tesouro Selic com aporte todo mês, com IR e custódia.</p>
        </NuxtLink>
        <NuxtLink to="/tesouro" class="cdip__link">
          <h3 class="cdip__link-titulo">Tesouro Direto</h3>
          <p class="cdip__link-p">Os títulos públicos e as taxas de hoje, por indexador e vencimento.</p>
        </NuxtLink>
      </div>
      <aside class="cdip__fontes">
        <p class="cdip__fontes-titulo">De onde vem a conta</p>
        <p class="cdip__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo.</p>
        <p class="cdip__fontes-p">CDI: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (séries 12 e 4389). Prazo em dias corridos sobre 365; o % do CDI sobre o CDI por dia útil, base 252. Simulação educativa, não recomendação.</p>
      </aside>
    </CalcBand>
  </div>
</template>

<style scoped>
.cdip__corpo { margin-top: clamp(30px, 4vw, 48px); }
.cdip__prosa { max-width: 72ch; }
.cdip__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.cdip__prosa p:last-child { margin-bottom: 0; }
.cdip__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.cdip__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.cdip__prosa--mt { margin-top: 18px; }
/* as duas tabelas de "quanto rende" na mesma banda: um subtítulo para cada e os atalhos da conta */
.cdip__h3 { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.cdip__h3--mt { margin-top: clamp(36px, 5vw, 56px); }
.cdip__atalhos { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 24px; margin: 18px 0 0; font-size: var(--nu-fs-md); }
.cdip__atalhos-rotulo { color: var(--nu-gray-2); font-weight: var(--nu-w-texto); }
.cdip__corpo { max-width: 980px; margin-left: auto; margin-right: auto; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.cdip__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.cdip__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.cdip__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.cdip__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.cdip__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.cdip__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.cdip__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.cdip__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.cdip__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.cdip__fontes-p a { text-decoration: underline; }
.cdip__fontes-p a:hover { color: var(--nu-blue-text); }
</style>
