<script setup lang="ts">
import type { TaxasQuantoRendeValor } from '~/utils/quanto-rende-valor'
import { FAIXAS_IR_RENDA_FIXA, pctRf, reaisRf } from '~/utils/rendaFixa'
import { poupancaComAportes, simularSelic, taxasTesouroSelic, type EntradaSelic } from '~/utils/selic'

const CONTENT_VERSION = '2026-12-17'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** a Selic das tabelas de texto: um exemplo, não o dado de hoje */
const SELIC_EXEMPLO = 14
/** a poupança do exemplo: 0,5% ao mês (Selic acima de 8,5%) com a TR em zero */
const POUPANCA_EXEMPLO = 0.5
const base: EntradaSelic = { inicial: 0, mensal: 1_000, meses: 60, selicAnual: SELIC_EXEMPLO, adicional: 0, custodia: true }
const exemplo5Anos = simularSelic(base)!
const exemplo1Ano = simularSelic({ ...base, inicial: 10_000, mensal: 0, meses: 12 })!

const fmt = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)
const { data: taxas } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas').catch(() => null),
)
const referencia = computed(() => taxas.value?.selicAnual ?? SELIC_EXEMPLO)
const dataReferencia = computed(() => taxas.value?.selicData?.slice(0, 10).split('-').reverse().join('/'))
const aplicacoes = [1_000, 5_000, 10_000, 50_000]
const saldos = computed(() => aplicacoes.map((inicial) => {
  const saldo = (meses: number) => {
    const conta = simularSelic({ ...base, inicial, mensal: 0, meses, selicAnual: referencia.value })
    return conta ? reaisRf(conta.liquido) : 'Indisponível'
  }
  return [reaisRf(inicial), saldo(1), saldo(12)]
}))
const taxa = taxasTesouroSelic(SELIC_EXEMPLO, 0)!

// R$ 1.000 por mês no Tesouro Selic e na poupança
const prazosRende = [{ rotulo: '1 ano', meses: 12 }, { rotulo: '5 anos', meses: 60 }, { rotulo: '10 anos', meses: 120 }]
const linhasRende = prazosRende.map((p) => {
  const s = simularSelic({ ...base, meses: p.meses })!
  const poup = poupancaComAportes(0, 1_000, p.meses, POUPANCA_EXEMPLO)!
  return [p.rotulo, reaisRf(s.investido), reaisRf(s.liquido), reaisRf(poup)]
})

// a custódia de um ano por saldo
const linhasCustodia = [5_000, 10_000, 50_000, 100_000].map((v) => {
  const c = simularSelic({ ...base, inicial: v, mensal: 0, meses: 12 })!
  return [reaisRf(v), c.custodia > 0 ? reaisRf(c.custodia) : 'Isenta']
})

const faixasTexto = ['Até 180 dias', 'De 181 a 360 dias', 'De 361 a 720 dias', 'Acima de 720 dias']
const linhasIr = FAIXAS_IR_RENDA_FIXA.map(([, a], i) => [faixasTexto[i]!, pctRf(a, false, 1).replace(',0%', '%')])

const faqItems = [
  {
    q: 'O que é a Selic?',
    a: 'A Selic é a taxa básica de juros da economia. O Copom, do Banco Central, define a Selic meta a cada 45 dias, e a Selic efetiva é a taxa média das operações de um dia com títulos públicos, publicada todo dia útil. O Tesouro Selic rende a Selic efetiva.',
  },
  {
    q: 'Quanto rende o Tesouro Selic?',
    a: `Rende a Selic de cada dia útil mais a taxa da compra, que costuma ser pequena. Com uma Selic de exemplo de ${fmt(SELIC_EXEMPLO, 0)}% ao ano, R$ 10.000 por 1 ano chegam a ${reaisRf(exemplo1Ano.liquido)} líquidos, depois de ${reaisRf(exemplo1Ano.ir)} de IR e ${reaisRf(exemplo1Ano.custodia)} de custódia. Com a Selic de hoje, use a calculadora. É simulação, não promessa de rendimento.`,
  },
  {
    q: 'Quanto é a Selic ao mês?',
    a: `É a taxa anual composta para um mês: (1 + Selic)^(1/12) − 1. Com a Selic de exemplo de ${fmt(SELIC_EXEMPLO, 0)}% ao ano, são ${fmt(taxa.mensal, 3)}% ao mês. Dividir por 12 superestima: daria ${fmt(SELIC_EXEMPLO / 12, 3)}%.`,
  },
  {
    q: 'Qual a diferença entre a Selic e o CDI?',
    a: 'A Selic é a taxa dos empréstimos de um dia com títulos públicos como garantia; o CDI é a dos empréstimos de um dia entre bancos. As duas andam juntas, e o CDI costuma ficar um pouco abaixo, na casa de 0,10 ponto. O Tesouro Selic segue a Selic; CDB, LCI e LCA costumam seguir o CDI.',
  },
  {
    q: 'O Tesouro Selic paga taxa de custódia?',
    a: 'A B3 cobra 0,20% ao ano, pro rata, mas no Tesouro Selic só sobre o saldo que passar de R$ 10.000 por CPF. A taxa é provisionada todo dia e descontada no resgate. A calculadora soma essa taxa mês a mês sobre o saldo acima do limite.',
  },
  {
    q: 'Como o IR incide no Tesouro Selic?',
    a: 'Pela tabela regressiva da renda fixa: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% depois disso, sobre o rendimento. Cada compra tem a própria data, então quem aporta todo mês paga alíquotas diferentes em cada aporte. Resgate nos primeiros 30 dias também paga IOF.',
  },
  {
    q: 'Onde ver a Selic de hoje?',
    a: 'O Banco Central publica a Selic efetiva no SGS, série 11 (taxa diária) e série 1178 (taxa anualizada). A calculadora já abre com o último dado publicado e mostra a data. A conta supõe que a Selic fica igual no prazo todo; se ela mudar, o resultado muda.',
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Selic', path: '/calculadora/selic' },
]

usePageSeo({
  title: 'Simulador do Tesouro Selic: rendimento líquido',
  description: 'Calcule quanto rendem R$ 1.000 ou R$ 10 mil no Tesouro Selic em um mês e um ano. Simule aportes mensais com IR, IOF e taxa de custódia.',
  path: '/calculadora/selic',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora da Selic',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Calcula quanto rende o Tesouro Selic com valor inicial e aporte mensal, com o IR regressivo e o IOF de cada aplicação e a taxa de custódia da B3, compara com a poupança e um CDB a 100% do CDI e mostra a evolução no tempo.',
      featureList: [
        'Rendimento do Tesouro Selic com aporte mensal',
        'Selic ao ano e ao mês',
        'IR e IOF calculados aplicação por aplicação',
        'Taxa de custódia da B3 sobre o que passa de R$ 10.000',
        'Comparação com a poupança e com um CDB a 100% do CDI',
        'Selic do Banco Central, editável',
      ],
    },
  ],
})

</script>

<template>
  <div>
    <!-- ============ Calculadora na frase ============ -->
    <CalcSelicSection section-id="selic" />

    <CalcGuia titulo="Guia de Tesouro Selic" :temas="['Rendimento líquido', 'Aportes e impostos', 'Leitura complementar']" :atualizado="lastUpdatedText">
      <template #tema0>
        <CalcBand v-revelar tone="white" title="Quanto rende o Tesouro Selic em um mês e um ano?">
          <template #dek>
            <p>
              <template v-if="taxas?.selicAnual != null">Selic de {{ fmt(referencia) }}% ao ano segundo o Banco Central<span v-if="dataReferencia"> em {{ dataReferencia }}</span>.</template>
              <template v-else>Taxa indisponível. Exemplo com Selic de {{ fmt(referencia) }}% ao ano.</template>
              A simulação mantém essa taxa constante, sem aportes nem taxa adicional.
            </p>
          </template>
          <div class="selp__corpo">
            <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
              :columns="['Valor aplicado', 'Após 1 mês', 'Após 1 ano']" :rows="saldos"
              note="Os saldos incluem o valor aplicado e o rendimento estimado após impostos e custódia. A Selic pode mudar durante o prazo."
            />
            <p class="selp__atalhos">
              Simular com
              <NuLinkSeta v-for="v in aplicacoes" :key="v"
                :to="`/calculadora/selic?valor=${v}&aporte=0&prazo=1&unidade=anos&adicional=0&custodia=com&selic=${referencia}#selic`"
              >R$ {{ fmt(v, 0) }}</NuLinkSeta>
            </p>
          </div>
        </CalcBand>
      </template>
      <template #tema1>
        <CalcSplit v-revelar tone="cream">
          <template #title>Tesouro Selic com aportes mensais</template>
          <div class="selp__prosa">
            <p>
              O Tesouro Selic rende a Selic de cada dia útil.
              Com uma Selic de exemplo de {{ fmt(SELIC_EXEMPLO, 0) }}% ao ano, R$ 1.000 por mês por 5 anos somam {{ reaisRf(exemplo5Anos.investido) }} investidos e chegam a <strong>{{ reaisRf(exemplo5Anos.liquido) }} líquidos</strong>,
              depois de {{ reaisRf(exemplo5Anos.ir) }} de IR e {{ reaisRf(exemplo5Anos.custodia) }} de taxa de custódia.
              A Selic de {{ fmt(SELIC_EXEMPLO, 0) }}% ao ano é {{ fmt(taxa.mensal, 3) }}% ao mês.
            </p>
          </div>
        </CalcSplit>
        <CalcBand v-revelar tone="white" title="Quanto rende R$ 1.000 por mês no Tesouro Selic e na poupança">
          <template #dek>
            <p>Aporte no fim de cada mês, com uma Selic de exemplo de {{ fmt(SELIC_EXEMPLO, 0) }}% ao ano. Para a Selic de hoje, use a calculadora.</p>
          </template>
          <div class="selp__corpo">
            <CalcTableCard alinhar-numeros tone="cream"
              :columns="['Prazo', 'Investido', 'Tesouro Selic líquido', 'Poupança']"
              :rows="linhasRende"
              :note="`No Tesouro Selic, o IR de cada aporte vai pela idade dele no resgate, e a custódia entra acima de R$ 10.000. A poupança está com ${fmt(POUPANCA_EXEMPLO, 1)}% ao mês e a TR em zero, isenta de IR. Simulação, não promessa de rendimento.`"
            />
          </div>
        </CalcBand>

        <CalcBand v-revelar tone="cream" title="A taxa de custódia do Tesouro Selic">
          <template #dek>
            <p>A B3 cobra 0,20% ao ano, mas no Tesouro Selic só sobre o que passar de R$ 10.000 por CPF.</p>
          </template>
          <div class="selp__corpo">
            <CalcTableCard alinhar-numeros
              :columns="['Saldo aplicado por 1 ano', 'Custódia no ano']"
              :rows="linhasCustodia"
              :note="`Com a Selic de exemplo de ${fmt(SELIC_EXEMPLO, 0)}% ao ano, sobre o saldo de cada mês. A taxa é descontada no resgate.`"
            />
          </div>
        </CalcBand>

        <CalcBand v-revelar tone="white" title="O imposto de renda no Tesouro Selic">
          <template #dek>
            <p>A alíquota cai com o tempo e incide só sobre o rendimento (Lei 11.033/2004). Cada aporte conta o próprio prazo.</p>
          </template>
          <div class="selp__corpo">
            <CalcTableCard alinhar-numeros tone="cream"
              :columns="['Prazo da aplicação', 'Alíquota do IR']"
              :rows="linhasIr"
              note="Resgate nos primeiros 30 dias também paga IOF sobre o rendimento (Decreto 6.306/2007)."
            />
            <div class="selp__prosa selp__prosa--mt">
              <p>
                No exemplo de R$ 1.000 por mês por 5 anos, a alíquota média sobre o rendimento fica em {{ pctRf(exemplo5Anos.aliquotaMediaIr, false, 1) }}.
                Para comparar com renda fixa de banco, a <NuxtLink to="/calculadora/cdi">calculadora de CDI</NuxtLink> faz a mesma conta com um percentual do CDI.
              </p>
            </div>
          </div>
        </CalcBand>
      </template>
      <template #tema2>
        <CalcBand v-revelar tone="white" title="Continue a leitura">
          <div class="selp__links">
            <NuxtLink to="/calculadora/cdi" class="selp__link">
              <h3 class="selp__link-titulo">Calculadora de CDI</h3>
              <p class="selp__link-p">Quanto rende o seu dinheiro no CDI com aporte todo mês, já com o IR.</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/cdb" class="selp__link">
              <h3 class="selp__link-titulo">Calculadora de CDB, LCI e LCA</h3>
              <p class="selp__link-p">O líquido de um valor único, com IR e IOF, e a equivalência entre os títulos.</p>
            </NuxtLink>
            <NuxtLink to="/tesouro" class="selp__link">
              <h3 class="selp__link-titulo">Tesouro Direto</h3>
              <p class="selp__link-p">Os títulos públicos e as taxas de hoje, por indexador e vencimento.</p>
            </NuxtLink>
          </div>
          <aside class="selp__fontes">
            <p class="selp__fontes-titulo">De onde vem a conta</p>
            <p class="selp__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo. Custódia: <a href="https://www.b3.com.br/pt_br/produtos-e-servicos/tarifas/tarifas-de-tesouro-direto/" target="_blank" rel="noopener nofollow">tarifas do Tesouro Direto na B3</a>.</p>
            <p class="selp__fontes-p">Selic: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (séries 11 e 1178). Prazo em dias corridos sobre 365. Simulação educativa, não recomendação.</p>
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
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=selic' }"
    />

  </div>
</template>

<style scoped>
.selp__corpo { margin-top: clamp(30px, 4vw, 48px); }
.selp__prosa { max-width: 72ch; }
.selp__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.selp__prosa p:last-child { margin-bottom: 0; }
.selp__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.selp__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.selp__prosa--mt { margin-top: 18px; }
.selp__corpo { max-width: 980px; margin-left: auto; margin-right: auto; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.selp__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.selp__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.selp__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.selp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.selp__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.selp__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.selp__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.selp__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.selp__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.selp__fontes-p a { text-decoration: underline; }
.selp__fontes-p a:hover { color: var(--nu-blue-text); }
.selp__atalhos { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 24px; margin: 18px 0 0; color: var(--nu-gray-2); }
</style>
