<script setup lang="ts">
// /calculadora/cdb: a calculadora de CDB, LCI e LCA (10/12/2026).
// Por que existe: no Google Trends (Brasil, 12 meses, medido em 10/12/2026)
// "calculadora cdb" tem interesse 19, contra 8 de "calculadora de aposentadoria";
// o site não tinha calculadora de renda fixa, e o guia /guias/cdb-lci-lca ganhou
// exibições em "cdb ou lci" e "rentabilidade lci" sem ferramenta por trás.
// A conta mora em utils/rendaFixa.ts (tests/renda-fixa.test.ts). Os fatos de
// imposto e de regra desta página são os do guia /guias/cdb-lci-lca e os já
// publicados no Tesouro Reserva (Lei 11.033/2004, Decreto 6.306/2007, Lei
// 12.703/2012, Lei 8.981/1995), mais a Lei 15.588/2026: LCI e LCA emitidas a
// partir de 2027 pagam 5% de IR. Os textos dizem as duas emissões lado a lado e
// não dependem do relógio. As tabelas de texto usam um CDI de EXEMPLO de 14% ao
// ano, dito como exemplo; a ferramenta usa o CDI do Banco Central.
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

const CONTENT_VERSION = '2026-12-23'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** o CDI das tabelas de texto: um exemplo, não o dado de hoje */
const CDI_EXEMPLO = 14
const exemplo: EntradaRf = { valor: 10_000, dias: 365, titulo: 'cdb', emissao: 2026, indexador: 'cdi', taxa: 100, premissas: { cdiAnual: CDI_EXEMPLO, ipcaAnual: 0 } }
const contaExemplo = simularRendaFixa(exemplo)!
/** a LCI ou LCA de cada emissão: o líquido com a mesma taxa do CDB e a taxa que empata com ele */
const lciDoExemplo = {
  ate2026: { liquido: simularRendaFixa({ ...exemplo, titulo: 'lci' })!.liquido, empate: equivalenciaRf(exemplo, 'lci')! },
  de2027: { liquido: simularRendaFixa({ ...exemplo, titulo: 'lci', emissao: 2027 })!.liquido, empate: equivalenciaRf({ ...exemplo, emissao: 2027 }, 'lci')! },
}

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

// a equivalência LCI → CDB por prazo, uma tabela para cada emissão
const prazosEq = [180, 360, 720, 1080]
const equivalencias = EMISSOES_LCI.map((o) => ({
  titulo: `LCI ou LCA emitida ${o.label}`,
  linhas: [85, 90, 95, 100].map((lci) => [
    `${lci}% do CDI`,
    ...prazosEq.map((dias) => `${fmt(equivalenciaRf({ ...exemplo, titulo: 'lci', emissao: o.value, taxa: lci, dias }, 'cdb')!)}%`),
  ]),
}))

// quanto rende R$ 1.000, R$ 10.000 e R$ 100.000
const prazosRende = [{ rotulo: '6 meses', dias: 183 }, { rotulo: '1 ano', dias: 365 }, { rotulo: '2 anos', dias: 730 }]
const linhasRende = [1_000, 10_000, 100_000].map((valor) => [
  reaisRf(valor).replace(',00', ''),
  ...prazosRende.map((p) => reaisRf(simularRendaFixa({ ...exemplo, valor, dias: p.dias })!.liquido)),
])
const poupancaExemplo = simularPoupancaRf(10_000, 365, 15, 0)!

const linhasDiferencas = [
  ['Imposto de renda', 'Retido na fonte, tabela regressiva de 22,5% a 15%', 'Emitidas até 31/12/2026: isentas para pessoa física. A partir de 2027: 5% na fonte', 'Isenta para pessoa física'],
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
    a: `Não há resposta fixa. O CDB paga IR de 22,5% a 15%. A LCI e a LCA emitidas até 31/12/2026 são isentas para pessoa física, e as emitidas a partir de 2027 pagam 5%. Em troca, os emissores costumam pagar taxa menor nas letras. Compare o líquido no prazo em que você vai ficar. Em 365 dias, com o IR de 17,5%, um CDB de 100% do CDI empata com uma LCI de cerca de ${fmt(lciDoExemplo.ate2026.empate, 1)}% do CDI emitida até 31/12/2026 ou de ${fmt(lciDoExemplo.de2027.empate, 1)}% emitida a partir de 2027, no CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}%.`,
  },
  {
    q: 'Como calcular a equivalência entre LCI e CDB?',
    a: 'Divida a taxa da LCI pela parte que o IR do CDB deixa: taxa do CDB = taxa da LCI ÷ (1 − alíquota do IR). Com o IR de 17,5%, divida por 0,825. A conta direta vale para a LCI emitida até 31/12/2026, isenta para pessoa física. A emitida a partir de 2027 paga 5%: multiplique antes a taxa dela por 0,95. A regra é exata para o rendimento do período; em % do CDI ela é uma aproximação, porque o percentual incide sobre o CDI de cada dia útil. A calculadora faz a conta exata.',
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
    a: 'Depende de quando o título foi emitido. As emitidas e pagas até 31/12/2026 são isentas de IR para pessoa física, mesmo se revendidas depois. A partir de 1º/01/2027, pagam 5% sobre o rendimento, na fonte (Lei 15.588/2026). O título reservado em dezembro e pago em janeiro já entra nos 5%. Mesmo as isentas entram na declaração anual. O imposto menor é um dos motivos de a taxa delas costumar ser menor que a de um CDB do mesmo prazo.',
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
        'Calcula o valor bruto, o IOF, o IR e o valor líquido de CDB, LCI e LCA em % do CDI, prefixados ou IPCA +, com LCI e LCA emitidas até 31/12/2026 ou a partir de 2027, a equivalência entre elas e o CDB, e a poupança no mesmo prazo.',
      featureList: [
        'Valor bruto, IOF, IR e valor líquido do CDB',
        'LCI e LCA emitidas até 31/12/2026, isentas para pessoa física, ou a partir de 2027, com IR de 5%',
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
    <!-- ============ Calculadora na frase ============ -->
    <CalcCdbSection section-id="cdb" />

    <CalcGuia titulo="Guia de CDB, LCI e LCA" :temas="['Rendimento', 'IR e IOF', 'Aplicações', 'Leitura complementar']" :atualizado="lastUpdatedText">
      <template #tema0>
        <CalcSplit v-revelar tone="cream">
          <template #title>Quanto rende um CDB</template>
          <div class="cdbp__prosa">
            <p>
              Um CDB rende a taxa contratada sobre o valor aplicado, e o IR leva uma parte do rendimento no resgate.
              Com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano, R$ 10.000 a 100% do CDI por 1 ano chegam a {{ reaisRf(contaExemplo.bruto) }} brutos e <strong>{{ reaisRf(contaExemplo.liquido) }} líquidos</strong>, depois de {{ reaisRf(contaExemplo.ir) }} de IR (17,5%).
              Uma LCI ou LCA com a mesma taxa chega a {{ reaisRf(lciDoExemplo.ate2026.liquido) }} líquidos se emitida até 31/12/2026, isenta para pessoa física, e a {{ reaisRf(lciDoExemplo.de2027.liquido) }} se emitida a partir de 2027, com IR de 5%.
            </p>
          </div>
        </CalcSplit>
      </template>
      <template #tema1>
        <CalcBand v-revelar tone="white" title="Tabela do imposto de renda do CDB por prazo">
          <template #dek>
            <p>A alíquota cai com o tempo e incide só sobre o rendimento (Lei 11.033/2004). O prazo conta em dias corridos, da aplicação ao resgate.</p>
          </template>
          <div class="cdbp__corpo">
            <CalcTableCard alinhar-numeros tone="cream"
              :columns="['Prazo da aplicação', 'Alíquota do IR', `Exemplo: R$ 10.000 a 100% do CDI de ${fmt(CDI_EXEMPLO, 0)}%`]"
              :rows="linhasIr"
              note="LCI e LCA emitidas e pagas até 31/12/2026: isentas para pessoa física. A partir de 1º/01/2027: 5% de imposto na fonte, em qualquer prazo (Lei 15.588/2026). Poupança: isenta para pessoa física."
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
      </template>
      <template #tema2>
        <CalcBand v-revelar tone="white" title="CDB ou LCI: como comparar">
          <template #dek>
            <p>Compare o líquido, no prazo em que você vai ficar. A conta da equivalência mostra a taxa que o outro título precisa para empatar.</p>
          </template>
          <div class="cdbp__corpo">
            <CalcFormulaCard
              :terms="[
                { sym: 'Taxa do CDB', desc: 'a taxa que o CDB precisa para dar o mesmo líquido' },
                { sym: 'Taxa da LCI', desc: 'a taxa da LCI ou LCA' },
                { sym: 'IR da LCI', desc: 'zero se emitida até 31/12/2026, 5% se emitida a partir de 2027' },
                { sym: 'IR do CDB', desc: '22,5%, 20%, 17,5% ou 15%, pelo prazo' },
              ]"
            >Taxa do CDB = Taxa da LCI × (1 − IR da LCI) ÷ (1 − IR do CDB)</CalcFormulaCard>
            <div class="cdbp__prosa cdbp__prosa--mt">
              <p>
                Em 1 ano, o IR do CDB é de 17,5%, e o divisor é 0,825. Uma LCI emitida até 31/12/2026 que rende 8,25% no período empata com um CDB que rende 10% (8,25 ÷ 0,825). A emitida a partir de 2027 precisa render 8,68% (8,68 × 0,95 ÷ 0,825).
                Em % do CDI a regra é uma aproximação, porque o percentual incide sobre o CDI de cada dia útil: com um CDI de exemplo de {{ fmt(CDI_EXEMPLO, 0) }}%, um CDB de 100% do CDI em 365 dias empata com uma LCI de {{ fmt(lciDoExemplo.ate2026.empate) }}% do CDI emitida até 31/12/2026 ou de {{ fmt(lciDoExemplo.de2027.empate) }}% emitida a partir de 2027.
                As tabelas abaixo fazem a conta exata para quatro taxas de LCI e quatro prazos.
              </p>
            </div>
            <div v-for="t in equivalencias" :key="t.titulo" class="cdbp__tabela">
              <h3 class="cdbp__h3">{{ t.titulo }}</h3>
              <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
                :columns="['LCI ou LCA a', '180 dias', '360 dias', '720 dias', '1.080 dias']"
                :rows="t.linhas"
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
      </template>
      <template #tema3>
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
            <p class="cdbp__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo. Base do IR sem o IOF e poupança isenta: <a href="https://www.planalto.gov.br/ccivil_03/leis/l8981.htm" target="_blank" rel="noopener nofollow">Lei 8.981/1995</a>, arts. 65 e 68. IR de LCI e LCA: <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm" target="_blank" rel="noopener nofollow">Lei 15.588/2026</a>, arts. 36, 38 e 40. Poupança: <a href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12703.htm" target="_blank" rel="noopener nofollow">Lei 12.703/2012</a>.</p>
            <p class="cdbp__fontes-p">CDI, Selic meta e TR: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a> (séries 4389, 432 e 195). Prazo em dias corridos sobre 365; o % do CDI sobre o CDI por dia útil, base 252. Simulação educativa, não recomendação.</p>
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
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=cdb' }"
    />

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
.cdbp__tabela { margin-top: clamp(26px, 3vw, 36px); }
.cdbp__h3 { margin: 0 0 12px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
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
