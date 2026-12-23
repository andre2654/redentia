<script setup lang="ts">
// As tabelas usam a mesma referência da calculadora. Os exemplos didáticos têm taxa fixa.
// LCI e LCA: os textos dizem as duas emissões (até 31/12/2026 e a partir de 2027)
// e não dependem do relógio; os exemplos com aporte são de quem aporta de 2027 em diante.
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { FAIXAS_IR_RENDA_FIXA, pctRf, reaisRf } from '~/utils/rendaFixa'
import { linhasPorPercentualCdi, linhasPorValorCdi, simularCdi, taxasDoPercentualCdi } from '~/utils/cdi'

const CONTENT_VERSION = '2026-12-23'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** o CDI das tabelas de texto: um exemplo, não o dado de hoje */
const CDI_EXEMPLO = 14
const base = { inicial: 0, mensal: 1_000, meses: 60, percentual: 100, cdiAnual: CDI_EXEMPLO }
const NA_LCI = { titulo: 'lci', emissao: 2027, inicio: '2027-01-01' } as const
const exemplo5Anos = simularCdi({ ...base, titulo: 'cdb' })!
const exemplo5AnosLci = simularCdi({ ...base, ...NA_LCI })!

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
const mensal100 = computed(() => taxasDoPercentualCdi(cdiDaTabela.value, 100)?.mensal)
const linhasPercentual = computed(() => linhasPorPercentualCdi(cdiDaTabela.value).map((l) => [
  `${fmt(l.percentual, 0)}% do CDI`, `${fmt(l.mensal, 3)}%`, `${fmt(l.anual)}%`, reaisRf(l.liquido30d),
]))
// quanto rende cada valor a 100% do CDI, de uma vez, sem aportes: o CDB e, em
// tabela própria (cinco colunas não cabem no celular), a LCI ou LCA de cada emissão
const porValor = computed(() => linhasPorValorCdi(cdiDaTabela.value))
const linhasValor = computed(() => porValor.value.map((l) => [fmt(l.valor, 0), fmt(l.liquido30d), fmt(l.liquido1a)]))
const linhasValorLci = computed(() => porValor.value.map((l) => [fmt(l.valor, 0), fmt(l.lci2026), fmt(l.lci2027)]))
// atalhos: a conta abre preenchida (a CalcCdiSection lê taxa, valor, aporte e prazo da URL)
const atalhosPercentual = [90, 100, 110, 120, 130, 150]
const atalhosValor = [5_000, 10_000, 50_000, 100_000]
const taxa110 = taxasDoPercentualCdi(CDI_EXEMPLO, 110)!
const taxa100 = taxasDoPercentualCdi(CDI_EXEMPLO, 100)!

// R$ 1.000 por mês a 100% do CDI
const prazosRende = [{ rotulo: '1 ano', meses: 12 }, { rotulo: '5 anos', meses: 60 }, { rotulo: '10 anos', meses: 120 }]
const linhasRende = prazosRende.map((p) => {
  const cdb = simularCdi({ ...base, meses: p.meses, titulo: 'cdb' })!
  const lci = simularCdi({ ...base, meses: p.meses, ...NA_LCI })!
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
    a: 'Cada aporte é uma aplicação com a própria data, e o banco retém o IR de cada uma pela idade dela no resgate. Num resgate de tudo depois de 2 anos, o primeiro aporte paga 15% e o último paga 22,5%. Por isso a alíquota média de quem aporta todo mês fica acima de 15% mesmo em prazos longos. Na LCI e na LCA, cada aporte é um título novo: os feitos até 31/12/2026 são isentos para pessoa física e os feitos a partir de 2027 pagam 5%, em qualquer prazo (Lei 15.588/2026). A calculadora faz essa conta aplicação por aplicação.',
  },
  {
    q: 'Quanto rende R$ 1.000 por mês a 100% do CDI?',
    a: `Com o CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano, R$ 1.000 por mês num CDB por 5 anos somam ${reaisRf(exemplo5Anos.investido)} investidos e chegam a ${reaisRf(exemplo5Anos.liquido)} líquidos de IR. Numa LCI ou LCA com a mesma taxa e os aportes feitos a partir de 2027, com IR de 5%, seriam ${reaisRf(exemplo5AnosLci.liquido)}. Com o CDI de hoje, use a calculadora. É simulação, não promessa de rendimento.`,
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
  title: 'Calculadora de CDI: quanto rende por mês e por ano',
  description: 'Simule 100%, 110% ou 130% do CDI. Veja o rendimento mensal e anual com ou sem aportes e o valor líquido após IR e IOF.',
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
        'Calcula quanto rende um percentual do CDI com valor inicial e aporte mensal, com o IR e o IOF de cada aplicação, em CDB ou em LCI e LCA emitidas até 31/12/2026 ou a partir de 2027, e mostra a evolução mês a mês ou ano a ano.',
      featureList: [
        'Rendimento de um percentual do CDI com aporte mensal',
        'Taxa ao ano e ao mês de qualquer percentual do CDI',
        'IR e IOF calculados aplicação por aplicação',
        'LCI e LCA emitidas até 31/12/2026, isentas para pessoa física, ou a partir de 2027, com IR de 5%',
        'Evolução do valor líquido por mês ou por ano',
        'CDI do Banco Central, editável',
      ],
    },
  ],
})

</script>

<template>
  <div>
    <!-- ============ Calculadora na frase ============ -->
    <CalcCdiSection section-id="cdi" />

    <CalcGuia titulo="Guia de CDI" :temas="['Rendimento mensal', 'Aportes e impostos', 'Leitura complementar']" :atualizado="lastUpdatedText">
      <template #tema0>
        <CalcBand v-revelar tone="white" title="Quanto rende o CDI por mês e por ano">
          <template #dek>
            <p>{{ cdiFrase }}, <strong v-if="mensal100 != null">100% do CDI equivale a {{ fmt(mensal100, 3) }}% ao mês</strong> antes de impostos, se a taxa se mantiver. O percentual vai sobre o CDI de cada dia útil, na base de 252 dias, e por isso 110% do CDI rende um pouco mais que 1,1 vez o CDI do ano.</p>
          </template>
          <div class="cdip__corpo">
            <h3 class="cdip__h3">Quanto rende R$ 1.000 em diferentes percentuais do CDI</h3>
            <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
              :columns="['Percentual', 'Ao mês', 'Ao ano', 'Líquido em 30 dias']"
              :rows="linhasPercentual"
              note="O líquido é o rendimento de R$ 1.000 num CDB resgatado em 30 dias, depois do IR de 22,5%. A taxa ao mês é a anual composta, não a anual dividida por 12."
            />
            <p class="cdip__atalhos">
              <span class="cdip__atalhos-rotulo">Fazer a conta com</span>
              <NuLinkSeta v-for="p in atalhosPercentual" :key="p" :to="`/calculadora/cdi?taxa=${p}&titulo=cdb&cdi=${cdiDaTabela}#cdi`">{{ p }}% do CDI</NuLinkSeta>
            </p>

            <h3 class="cdip__h3 cdip__h3--mt">Rendimento líquido a 100% do CDI em reais</h3>
            <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
              :columns="['Valor (R$)', 'CDB em 30 dias', 'CDB em 1 ano']"
              :rows="linhasValor"
              note="Valor aplicado de uma vez, sem aportes. O IR é de 22,5% em 30 dias e de 17,5% em 1 ano. Simulação, não promessa de rendimento."
            />
            <p class="cdip__atalhos">
              <span class="cdip__atalhos-rotulo">Fazer a conta com</span>
              <NuLinkSeta v-for="v in atalhosValor" :key="v" :to="`/calculadora/cdi?valor=${v}&aporte=0&prazo=1&unidade=anos&taxa=100&titulo=cdb&cdi=${cdiDaTabela}#cdi`">R$ {{ fmt(v, 0) }}</NuLinkSeta>
            </p>

            <h3 class="cdip__h3 cdip__h3--mt">LCI ou LCA a 100% do CDI por 1 ano em reais</h3>
            <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
              :columns="['Valor (R$)', 'Emitida até 31/12/2026', 'Emitida a partir de 2027']"
              :rows="linhasValorLci"
              note="Rendimento líquido em 1 ano, sem aportes. Emitidas até 31/12/2026: isentas para pessoa física. Emitidas a partir de 1º/01/2027: 5% de imposto na fonte (Lei 15.588/2026)."
            />
          </div>
        </CalcBand>

      </template>
      <template #tema1>
        <CalcSplit v-revelar tone="cream">
          <template #title>Como funciona o CDI com aportes</template>
          <div class="cdip__prosa">
            <p>
              Um investimento que paga um percentual do CDI rende esse percentual sobre o CDI de cada dia útil.
              Com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano, R$ 1.000 por mês a 100% do CDI por 5 anos somam {{ reaisRf(exemplo5Anos.investido) }} investidos e chegam a <strong>{{ reaisRf(exemplo5Anos.liquido) }} líquidos</strong> num CDB, depois de {{ reaisRf(exemplo5Anos.ir) }} de IR.
              Numa LCI ou LCA com a mesma taxa, cada aporte feito a partir de 2027 paga 5% de imposto sobre o rendimento, e o líquido é {{ reaisRf(exemplo5AnosLci.liquido) }}.
            </p>
          </div>
        </CalcSplit>
        <CalcBand v-revelar tone="cream" title="Quanto rende R$ 1.000 por mês a 100% do CDI">
          <template #dek>
            <p>Aporte no fim de cada mês, com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano. Para o CDI de hoje e o seu percentual, use a calculadora.</p>
          </template>
          <div class="cdip__corpo">
            <CalcTableCard class="ctc--compacta" alinhar-numeros cards-mobile
              :columns="['Prazo', 'Investido', 'CDB líquido', 'LCI ou LCA líquida']"
              :rows="linhasRende"
              note="No CDB, o IR de cada aporte vai pela idade dele no resgate. Na LCI e na LCA, cada aporte é um título novo; a conta supõe os aportes feitos a partir de 2027, com 5% de imposto. Simulação, não promessa de rendimento."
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
              note="Resgate nos primeiros 30 dias também paga IOF sobre o rendimento (Decreto 6.306/2007). A tabela não vale para LCI e LCA: o aporte feito a partir de 2027 paga 5% em qualquer prazo (Lei 15.588/2026)."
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
      </template>
      <template #tema2>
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
            <p class="cdip__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo. IR de LCI e LCA: <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm" target="_blank" rel="noopener nofollow">Lei 15.588/2026</a>, arts. 36, 38 e 40.</p>
            <p class="cdip__fontes-p">CDI: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (séries 12 e 4389). Prazo em dias corridos sobre 365; o % do CDI sobre o CDI por dia útil, base 252. Simulação educativa, não recomendação.</p>
          </aside>
        </CalcBand>
      </template>
    </CalcGuia>

    <CalcDuvidas :total="faqItems.length">
      <NuFaqAccordion :items="faqItems" :default-open="-1" />
    </CalcDuvidas>

    <NuVejaTambem :links="[{ href: '/calculadoras', label: 'Ver mais calculadoras' }]" />
    <CalcFaixaCta
      titulo="Explore uma carteira de exemplo"
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=cdi' }"
    />

  </div>
</template>

<style scoped>
.cdip__h3 { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.cdip__h3--mt { margin-top: clamp(36px, 5vw, 56px); }
.cdip__atalhos { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 24px; margin: 18px 0 0; font-size: var(--nu-fs-md); }
.cdip__atalhos-rotulo { color: var(--nu-gray-2); font-weight: var(--nu-w-texto); }

.cdip__corpo { margin-top: clamp(30px, 4vw, 48px); }
.cdip__prosa { max-width: 72ch; }
.cdip__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.cdip__prosa p:last-child { margin-bottom: 0; }
.cdip__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.cdip__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.cdip__prosa--mt { margin-top: 18px; }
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
