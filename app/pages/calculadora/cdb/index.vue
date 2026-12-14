<script setup lang="ts">
// /calculadora/cdb: a calculadora de CDB, LCI e LCA (10/12/2026).
// Por que existe: no Google Trends (Brasil, 12 meses, medido em 10/12/2026)
// "calculadora cdb" tem interesse 19, contra 8 de "calculadora de aposentadoria";
// o site não tinha calculadora de renda fixa, e o guia /guias/cdb-lci-lca ganhou
// exibições em "cdb ou lci" e "rentabilidade lci" sem ferramenta por trás.
// A conta mora em utils/rendaFixa.ts (tests/renda-fixa.test.ts). Os fatos de
// imposto e de regra desta página são os do guia /guias/cdb-lci-lca e os já
// publicados no Tesouro Reserva (Lei 11.033/2004, Decreto 6.306/2007, Lei
// 12.703/2012, Lei 8.981/1995). As tabelas de texto usam um CDI de EXEMPLO de
// 14% ao ano, dito como exemplo; a ferramenta usa o CDI do Banco Central.
import {
  FAIXAS_IR_RENDA_FIXA,
  TABELA_IOF_REGRESSIVO,
  equivalenciaRf,
  pctRf,
  reaisRf,
  simularPoupancaRf,
  simularRendaFixa,
  type EntradaRf,
} from '~/utils/rendaFixa'

const CONTENT_VERSION = '2026-12-10'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** o CDI das tabelas de texto: um exemplo, não o dado de hoje */
const CDI_EXEMPLO = 14
const exemplo: EntradaRf = { valor: 10_000, dias: 365, titulo: 'cdb', indexador: 'cdi', taxa: 100, premissas: { cdiAnual: CDI_EXEMPLO, ipcaAnual: 0 } }
const contaExemplo = simularRendaFixa(exemplo)!
const lciDoExemplo = equivalenciaRf(exemplo, 'lci')!

const fmt = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)

// IR por prazo (Lei 11.033/2004)
const faixasTexto = ['Até 180 dias', 'De 181 a 360 dias', 'De 361 a 720 dias', 'Acima de 720 dias']
const linhasIr = FAIXAS_IR_RENDA_FIXA.map(([, a], i) => {
  const dias = [180, 360, 720, 721][i]!
  const c = simularRendaFixa({ ...exemplo, dias })!
  return [faixasTexto[i]!, pctRf(a, false, 1).replace(',0%', '%'), `${dias} dias: ${reaisRf(c.ir)} de IR`]
})
// IOF: dias 1 a 29 em três blocos legíveis
const linhasIof = [0, 1, 2].map((b) => {
  const ini = b * 10
  return TABELA_IOF_REGRESSIVO.slice(ini, ini + 10).map((p, j) => `Dia ${ini + j + 1}: ${p}%`)
})

// a equivalência LCI → CDB por prazo
const prazosEq = [180, 360, 720, 1080]
const linhasEquivalencia = [85, 90, 95, 100].map((lci) => [
  `${lci}% do CDI`,
  ...prazosEq.map((dias) => `${fmt(equivalenciaRf({ ...exemplo, titulo: 'lci', taxa: lci, dias }, 'cdb')!)}%`),
])

// quanto rende R$ 1.000, R$ 10.000 e R$ 100.000
const prazosRende = [{ rotulo: '6 meses', dias: 183 }, { rotulo: '1 ano', dias: 365 }, { rotulo: '2 anos', dias: 730 }]
const linhasRende = [1_000, 10_000, 100_000].map((valor) => [
  reaisRf(valor).replace(',00', ''),
  ...prazosRende.map((p) => reaisRf(simularRendaFixa({ ...exemplo, valor, dias: p.dias })!.liquido)),
])
const poupancaExemplo = simularPoupancaRf(10_000, 365, 15, 0)!

const linhasDiferencas = [
  ['Imposto de renda', 'Retido na fonte, tabela regressiva de 22,5% a 15%', 'Isentas para pessoa física', 'Isenta para pessoa física'],
  ['IOF', 'No resgate nos primeiros 30 dias', 'Não entra nesta conta', 'Não entra nesta conta'],
  ['Liquidez', 'Depende do papel: há CDB com liquidez diária, com carência ou só no vencimento', 'Prazo mínimo definido em regulação', 'Rende no aniversário mensal do depósito'],
  ['Garantia do FGC', 'Sim, até o limite vigente por CPF e por instituição', 'Sim, até o limite vigente por CPF e por instituição', 'Sim, até o limite vigente por CPF e por instituição'],
  ['Remuneração', '% do CDI, prefixada ou IPCA +', '% do CDI, prefixada ou IPCA +', 'Regra da lei: Selic meta e TR'],
]

const faqItems = [
  {
    q: 'Quanto rende R$ 10.000 em um CDB de 100% do CDI?',
    a: `Depende do CDI e do prazo. Com um CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano, por 365 dias, o bruto é ${reaisRf(contaExemplo.bruto)}. O IR de 17,5% leva ${reaisRf(contaExemplo.ir)} do rendimento, e o líquido fica em ${reaisRf(contaExemplo.liquido)}. Com o CDI de hoje, use a calculadora acima. É simulação, não promessa de rendimento.`,
  },
  {
    q: 'CDB ou LCI: qual rende mais?',
    a: `Não há resposta fixa. A LCI e a LCA são isentas de IR para pessoa física, o CDB não, e os emissores costumam pagar taxa menor nas letras. Compare o líquido no prazo em que você vai ficar. Em 365 dias, com o IR de 17,5%, um CDB de 100% do CDI empata com uma LCI de cerca de ${fmt(lciDoExemplo, 1)}% do CDI, no CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}%.`,
  },
  {
    q: 'Como calcular a equivalência entre LCI e CDB?',
    a: 'Divida a taxa da LCI pela parte que o IR deixa: taxa do CDB = taxa da LCI ÷ (1 − alíquota do IR). Com o IR de 17,5%, divida por 0,825. A regra é exata para o rendimento do período; em % do CDI ela é uma aproximação, porque o percentual incide sobre o CDI de cada dia útil. A calculadora faz a conta exata.',
  },
  {
    q: 'Qual o imposto de renda do CDB?',
    a: 'O IR incide só sobre o rendimento, retido na fonte, pela tabela regressiva da Lei 11.033/2004: 22,5% até 180 dias, 20% de 181 a 360 dias, 17,5% de 361 a 720 dias e 15% acima de 720 dias. O prazo conta da aplicação ao resgate, em dias corridos. Regra tributária muda por lei: confira a vigente antes de aplicar.',
  },
  {
    q: 'O CDB tem IOF?',
    a: 'Só no resgate feito nos primeiros 30 dias. O IOF segue a tabela do Decreto 6.306/2007: 96% do rendimento no 1º dia, caindo até zero no 30º. O IR incide sobre o rendimento que sobra depois do IOF.',
  },
  {
    q: 'LCI e LCA pagam imposto de renda?',
    a: 'São isentas de IR para pessoa física. Mesmo isentas, entram na declaração anual. A isenção é um dos motivos de a taxa delas costumar ser menor que a de um CDB do mesmo prazo.',
  },
  {
    q: 'A poupança rende mais que o CDB?',
    a: `Depende das taxas e do prazo. A poupança é isenta de IR para pessoa física e, com a Selic meta acima de 8,5% ao ano, paga 0,5% ao mês mais a TR. Só rende no aniversário mensal. Com a TR em zero, R$ 10.000 por 12 meses chegam a ${reaisRf(poupancaExemplo.liquido)}; a tabela da calculadora põe os três lado a lado com as suas taxas.`,
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'CDB, LCI e LCA', path: '/calculadora/cdb' },
]

usePageSeo({
  title: 'Calculadora de CDB, LCI e LCA: rendimento líquido',
  description: 'Calcule o líquido de CDB, LCI e LCA com IR e IOF. Ex.: R$ 10.000 a 100% de um CDI de 14% por 1 ano rendem R$ 1.155 líquidos no CDB. Compare.',
  path: '/calculadora/cdb',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Calculadora de CDB, LCI e LCA',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Calcula o valor bruto, o IOF, o IR regressivo e o valor líquido de CDB, LCI e LCA em % do CDI, prefixados ou IPCA +, a equivalência entre o título tributado e o isento, e a poupança no mesmo prazo.',
      featureList: [
        'Valor bruto, IOF, IR e valor líquido do CDB',
        'LCI e LCA isentas de IR para pessoa física',
        'Rentabilidade em % do CDI, prefixada ou IPCA +',
        'Equivalência entre LCI ou LCA e CDB no mesmo prazo',
        'Comparação com a poupança',
        'CDI e Selic meta do Banco Central, editáveis',
      ],
    },
  ],
})

</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela, no padrão das outras calculadoras ============ -->
    <CalcTopo desc="Informe o valor, o prazo e a taxa. A conta desconta o IR e o IOF e compara com a poupança." :trilha="trilha">
      Quanto rende o seu CDB, LCI ou LCA?
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcCdbSection section-id="cdb" />

    <CalcMetaStrip
      label="Calculadora · CDB, LCI e LCA"
      :chips="['100% gratuito', 'IR e IOF na conta', 'Taxas do Banco Central', 'Link compartilhável']"
      :updated="lastUpdatedText"
    />

    <CalcSplit v-revelar tone="cream">
      <template #title>Quanto rende um CDB</template>
      <div class="cdbp__prosa">
        <p>
          Um CDB rende a taxa contratada sobre o valor aplicado, e o IR leva uma parte do rendimento no resgate.
          Com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano, R$ 10.000 a 100% do CDI por 1 ano chegam a {{ reaisRf(contaExemplo.bruto) }} brutos e <strong>{{ reaisRf(contaExemplo.liquido) }} líquidos</strong>, depois de {{ reaisRf(contaExemplo.ir) }} de IR (17,5%).
          Numa LCI ou LCA com a mesma taxa não há IR, e o líquido é o bruto.
        </p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" title="Tabela do imposto de renda do CDB por prazo">
      <template #dek>
        <p>A alíquota cai com o tempo e incide só sobre o rendimento (Lei 11.033/2004). O prazo conta em dias corridos, da aplicação ao resgate.</p>
      </template>
      <div class="cdbp__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          :columns="['Prazo da aplicação', 'Alíquota do IR', `Exemplo: R$ 10.000 a 100% do CDI de ${fmt(CDI_EXEMPLO, 0)}%`]"
          :rows="linhasIr"
          note="LCI e LCA: isentas de IR para pessoa física. Poupança: isenta para pessoa física."
        />
      </div>
    </CalcBand>

    <CalcSplit v-revelar tone="cream" title-tag="h3" size="sm">
      <template #title>IOF nos primeiros 30 dias</template>
      <div class="cdbp__prosa">
        <p>No resgate antes de 30 dias, o IOF leva uma parte do rendimento pela tabela do anexo do Decreto 6.306/2007. O IR incide sobre o que sobra (Lei 8.981/1995, art. 65, § 1º). No 30º dia o IOF é zero.</p>
        <ul class="cdbp__iof">
          <li v-for="(bloco, i) in linhasIof" :key="i">{{ bloco.join(' · ') }}</li>
        </ul>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="white" title="CDB ou LCI: como comparar">
      <template #dek>
        <p>Compare o líquido, no prazo em que você vai ficar. A conta da equivalência mostra a taxa que o outro título precisa para empatar.</p>
      </template>
      <div class="cdbp__corpo">
        <CalcFormulaCard
          :terms="[
            { sym: 'Taxa do CDB', desc: 'a taxa que o CDB precisa para dar o mesmo líquido' },
            { sym: 'Taxa da LCI', desc: 'a taxa da LCI ou LCA, isenta de IR' },
            { sym: 'Alíquota do IR', desc: '22,5%, 20%, 17,5% ou 15%, pelo prazo' },
          ]"
        >Taxa do CDB = Taxa da LCI ÷ (1 − Alíquota do IR)</CalcFormulaCard>
        <div class="cdbp__prosa cdbp__prosa--mt">
          <p>
            Em 1 ano, o IR do CDB é de 17,5%, e o divisor é 0,825. Uma LCI que rende 8,25% no período empata com um CDB que rende 10% (8,25 ÷ 0,825).
            Em % do CDI a regra é uma aproximação, porque o percentual incide sobre o CDI de cada dia útil: com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}%, um CDB de 100% do CDI em 365 dias empata com uma LCI de {{ fmt(lciDoExemplo) }}% do CDI.
            A tabela abaixo faz a conta exata para quatro taxas de LCI e quatro prazos.
          </p>
        </div>
        <div class="cdbp__tabela">
          <CalcTableCard alinhar-numeros tone="cream"
            :columns="['LCI ou LCA a', '180 dias', '360 dias', '720 dias', '1.080 dias']"
            :rows="linhasEquivalencia"
            :note="`O CDB equivalente, em % do CDI, com um CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano.`"
          />
        </div>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="cream" title="Quanto rende R$ 1.000, R$ 10.000 e R$ 100.000 em CDB">
      <template #dek>
        <p>Valor líquido de IR num CDB de 100% do CDI, com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano. Para o CDI de hoje e a sua taxa, use a calculadora.</p>
      </template>
      <div class="cdbp__corpo">
        <CalcTableCard alinhar-numeros
          :columns="['Valor aplicado', ...prazosRende.map((p) => p.rotulo)]"
          :rows="linhasRende"
          note="6 meses = 183 dias (IR de 20%), 1 ano = 365 dias (17,5%), 2 anos = 730 dias (15%). Simulação, não promessa de rendimento."
        />
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="white" title="CDB, LCI, LCA e poupança">
      <template #dek>
        <p>As diferenças que mudam a conta: imposto, liquidez e garantia. Rendimento é taxa, prazo e emissor de cada oferta.</p>
      </template>
      <div class="cdbp__corpo">
        <CalcTableCard alinhar-numeros tone="cream"
          cards-mobile
          :columns="['O que muda', 'CDB', 'LCI e LCA', 'Poupança']"
          :rows="linhasDiferencas"
        />
        <div class="cdbp__prosa cdbp__prosa--mt">
          <p>
            O limite do FGC vale por conglomerado, não por título: três CDBs do mesmo banco não triplicam a garantia.
            O que passa do limite num mesmo emissor deixa de ter a proteção.
            O guia de <NuxtLink to="/guias/cdb-lci-lca">CDB, LCI e LCA</NuxtLink> explica o FGC, a liquidez e o roteiro para comparar duas ofertas.
            Para a renda fixa pública, veja os títulos do <NuxtLink to="/tesouro">Tesouro Direto</NuxtLink>.
          </p>
        </div>
      </div>
    </CalcBand>

    <!-- o NuFaqAccordion emite o único FAQPage da página -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas sobre CDB, LCI e LCA</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <CalcFaixaCta
      titulo="Quer ver os seus investimentos num lugar só?"
      texto="Com a conta grátis da Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=cdb' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <CalcBand v-revelar tone="white" title="Continue a leitura">
      <div class="cdbp__links">
        <NuxtLink to="/guias/cdb-lci-lca" class="cdbp__link">
          <h3 class="cdbp__link-titulo">Guia de CDB, LCI e LCA</h3>
          <p class="cdbp__link-p">Pós, pré e IPCA +, o FGC, a liquidez e como comparar duas ofertas.</p>
        </NuxtLink>
        <NuxtLink to="/tesouro" class="cdbp__link">
          <h3 class="cdbp__link-titulo">Tesouro Direto</h3>
          <p class="cdbp__link-p">Os títulos públicos e as taxas de hoje, por indexador e vencimento.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/juros-compostos" class="cdbp__link">
          <h3 class="cdbp__link-titulo">Calculadora de juros compostos</h3>
          <p class="cdbp__link-p">Quanto um valor vira com aportes mensais ao longo dos anos.</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/cdi" class="cdbp__link">
          <h3 class="cdbp__link-titulo">Calculadora de CDI</h3>
          <p class="cdbp__link-p">Quanto rende o seu dinheiro no CDI com aporte todo mês, já com o IR.</p>
        </NuxtLink>
      </div>
      <aside class="cdbp__fontes">
        <p class="cdbp__fontes-titulo">De onde vem a conta</p>
        <p class="cdbp__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo. Base do IR sem o IOF e poupança isenta: <a href="https://www.planalto.gov.br/ccivil_03/leis/l8981.htm" target="_blank" rel="noopener nofollow">Lei 8.981/1995</a>, arts. 65 e 68. Poupança: <a href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12703.htm" target="_blank" rel="noopener nofollow">Lei 12.703/2012</a>.</p>
        <p class="cdbp__fontes-p">CDI, Selic meta e TR: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (séries 4389, 432 e 195). Prazo em dias corridos sobre 365; o % do CDI sobre o CDI por dia útil, base 252. Simulação educativa, não recomendação.</p>
      </aside>
    </CalcBand>
  </div>
</template>

<style scoped>
.cdbp__corpo { margin-top: clamp(30px, 4vw, 48px); }
.cdbp__prosa { max-width: 72ch; }
.cdbp__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.cdbp__prosa p:last-child { margin-bottom: 0; }
.cdbp__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.cdbp__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.cdbp__prosa--mt { margin-top: 18px; }
.cdbp__tabela { margin-top: 18px; }
.cdbp__iof { margin: 0; padding-left: 18px; color: var(--nu-gray-3); font-size: 15px; line-height: 1.7; font-variant-numeric: tabular-nums; }
.cdbp__corpo { max-width: 980px; margin-left: auto; margin-right: auto; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.cdbp__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.cdbp__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.cdbp__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.cdbp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.cdbp__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.cdbp__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.cdbp__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.cdbp__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.cdbp__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.cdbp__fontes-p a { text-decoration: underline; }
.cdbp__fontes-p a:hover { color: var(--nu-blue-text); }
</style>
