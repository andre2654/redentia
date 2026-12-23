<script setup lang="ts">
// /calculadora/renda-fixa: o mesmo dinheiro em CDB, LCI ou LCA, Tesouro Selic
// e poupança, lado a lado (15/12/2026).
// Por que existe: no Planejador de Palavras-chave do Google Ads (Brasil,
// dezembro de 2025 a novembro de 2026, lido em 14/12/2026), "simulador de
// renda fixa" e "calculadora de renda fixa" estão na faixa de 1 mil a 10 mil
// buscas por mês cada, e "simulador de investimentos", "calculadora de
// rendimento" e "simulador de rendimento", na mesma faixa. O site tinha uma
// calculadora por produto e nenhuma que pusesse os quatro na mesma conta.
// A comparação mora em utils/rendaFixaComparar.ts
// (tests/renda-fixa-comparar.test.ts) e só chama as contas das outras
// calculadoras. As tabelas de texto usam taxas de EXEMPLO (CDI e Selic de 14%
// ao ano, poupança de 0,60% ao mês), ditas como exemplo; a ferramenta usa as
// do Banco Central. LCI e LCA aparecem nas duas emissões (até 31/12/2026 e a
// partir de 2027), sem depender do relógio.
import { FAIXAS_IR_RENDA_FIXA, reaisRf } from '~/utils/rendaFixa'
import { compararRendaFixa, lciQueEmpata, type EntradaComparar, type ProdutoRf } from '~/utils/rendaFixaComparar'

const CONTENT_VERSION = '2026-12-23'
const lastUpdated = new Date(`${CONTENT_VERSION}T12:00:00Z`)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** as taxas das tabelas de texto: exemplos, não o dado de hoje */
const CDI_EXEMPLO = 14
const POUPANCA_EXEMPLO = 0.6
const CDB_EXEMPLO = 100
const LCI_EXEMPLO = 90

const fmt = (n: number, casas = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)
/** R$ 10.000 por 1 ano, com a LCI emitida até 31/12/2026 (isenta) ou a partir de 2027 (IR de 5%) */
const ate2026: EntradaComparar = { inicial: 10_000, mensal: 0, meses: 12, cdbPct: CDB_EXEMPLO, lciPct: LCI_EXEMPLO, emissao: 2026, inicio: '2026-12-31', cdiAnual: CDI_EXEMPLO, selicAnual: CDI_EXEMPLO, poupancaMensal: POUPANCA_EXEMPLO }
const de2027: EntradaComparar = { ...ate2026, emissao: 2027, inicio: '2027-01-01' }
const liquidoDe = (e: EntradaComparar, p: ProdutoRf) => compararRendaFixa(e)!.find((l) => l.produto === p)!.liquido
const PRODUTOS: ProdutoRf[] = ['cdb', 'lci', 'selic', 'poupanca']

const cdbUmAno = liquidoDe(ate2026, 'cdb')
const lciUmAno = { ate2026: liquidoDe(ate2026, 'lci'), de2027: liquidoDe(de2027, 'lci') }
const selicUmAno = liquidoDe(ate2026, 'selic')
const poupUmAno = liquidoDe(ate2026, 'poupanca')
// a diferença entre os dois valores como eles aparecem na tela, em centavos
const centavos = (v: number) => Math.round(v * 100) / 100
const diferencaUmAno = centavos(lciUmAno.ate2026) - centavos(poupUmAno)
const empateUmAno = { ate2026: lciQueEmpata(ate2026)!, de2027: lciQueEmpata(de2027)! }

// R$ 10.000 parados em cada prazo, com a LCI nas duas emissões
const prazos = [{ rotulo: '6 meses', meses: 6 }, { rotulo: '1 ano', meses: 12 }, { rotulo: '2 anos', meses: 24 }, { rotulo: '5 anos', meses: 60 }]
const linhasPrazo = prazos.map(({ rotulo, meses }) => [
  rotulo,
  reaisRf(liquidoDe({ ...ate2026, meses }, 'cdb')),
  reaisRf(liquidoDe({ ...ate2026, meses }, 'lci')),
  reaisRf(liquidoDe({ ...de2027, meses }, 'lci')),
  reaisRf(liquidoDe({ ...ate2026, meses }, 'selic')),
  reaisRf(liquidoDe({ ...ate2026, meses }, 'poupanca')),
])

// R$ 500 por mês a partir de 2027, sem valor inicial: na LCI, todo aporte paga 5%
const prazosAporte = [{ rotulo: '1 ano', meses: 12 }, { rotulo: '5 anos', meses: 60 }, { rotulo: '10 anos', meses: 120 }]
const linhasAporte = prazosAporte.map((p) => [p.rotulo, reaisRf(500 * p.meses), ...PRODUTOS.map((x) => reaisRf(liquidoDe({ ...de2027, inicial: 0, mensal: 500, meses: p.meses }, x)))])

// a LCI que empata com o CDB de 100% do CDI, por prazo, e o IR do CDB naquele prazo
const faixasTexto = ['22,5%', '20%', '17,5%', '15%']
function irDoPrazo(meses: number): string {
  const dias = Math.round((meses * 365) / 12)
  const i = FAIXAS_IR_RENDA_FIXA.findIndex(([ate]) => dias <= ate)
  return faixasTexto[i === -1 ? faixasTexto.length - 1 : i]!
}
const linhasEmpate = [{ rotulo: '5 meses', meses: 5 }, { rotulo: '1 ano', meses: 12 }, { rotulo: '2 anos', meses: 24 }, { rotulo: '3 anos', meses: 36 }, { rotulo: '5 anos', meses: 60 }].map((p) => [
  p.rotulo,
  irDoPrazo(p.meses),
  `${fmt(lciQueEmpata({ ...ate2026, meses: p.meses })!, 1)}% do CDI`,
  `${fmt(lciQueEmpata({ ...de2027, meses: p.meses })!, 1)}% do CDI`,
])

const faqItems = [
  {
    q: 'O que rende mais: CDB, LCI, Tesouro Selic ou poupança?',
    a: `Depende das taxas de cada oferta e do prazo. Num exemplo com CDI e Selic a ${fmt(CDI_EXEMPLO, 0)}% ao ano, R$ 10.000 por 1 ano chegam a ${reaisRf(lciUmAno.ate2026)} numa LCI a ${fmt(LCI_EXEMPLO, 0)}% do CDI emitida até 31/12/2026 (${reaisRf(lciUmAno.de2027)} se emitida a partir de 2027), ${reaisRf(cdbUmAno)} num CDB a ${fmt(CDB_EXEMPLO, 0)}% do CDI, ${reaisRf(selicUmAno)} no Tesouro Selic e ${reaisRf(poupUmAno)} na poupança, todos líquidos. Com outros percentuais a ordem muda: use o simulador com as ofertas que você tem. É comparação de contas, não recomendação.`,
  },
  {
    q: 'Quanto uma LCI precisa pagar para empatar com um CDB?',
    a: `Menos que o CDB, porque o imposto dela é menor: a LCI e a LCA emitidas até 31/12/2026 são isentas para pessoa física, e as emitidas a partir de 2027 pagam 5% (Lei 15.588/2026). Em 1 ano, com o IR de 17,5% do CDB, uma LCI empata com um CDB de ${fmt(CDB_EXEMPLO, 0)}% do CDI se pagar ${fmt(empateUmAno.ate2026, 1)}% do CDI (emitida até 31/12/2026) ou ${fmt(empateUmAno.de2027, 1)}% (emitida a partir de 2027), no CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}%. Em prazo mais longo o IR do CDB cai para 15%, e a LCI precisa pagar mais para empatar.`,
  },
  {
    q: 'Como o imposto de renda entra na conta?',
    a: 'CDB e Tesouro Selic pagam IR só sobre o rendimento, pela tabela regressiva: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima de 720. Resgate nos primeiros 30 dias também paga IOF. LCI e LCA emitidas até 31/12/2026 são isentas para pessoa física; as emitidas a partir de 1º/01/2027 pagam 5% sobre o rendimento, na fonte (Lei 15.588/2026). A poupança é isenta. Com aporte mensal, cada aporte tem a própria data, o próprio prazo e a própria alíquota.',
  },
  {
    q: 'O que é "% do CDI"?',
    a: 'É quanto do CDI o título paga. O CDI é a taxa dos empréstimos de um dia entre bancos e anda junto com a Selic. Um CDB de 100% do CDI rende o CDI inteiro; uma LCI de 90% do CDI rende 90% dele, os dois antes do imposto. O percentual é o que muda de uma oferta para outra.',
  },
  {
    q: 'O Tesouro Selic tem algum custo?',
    a: 'Tem a taxa de custódia da B3, de 0,20% ao ano, só sobre o que passar de R$ 10.000 em Tesouro Selic por CPF. O simulador soma essa taxa mês a mês. Por isso, acima de R$ 10.000, o Tesouro Selic fica um pouco abaixo de um CDB de 100% do CDI com a mesma taxa.',
  },
  {
    q: 'A garantia é a mesma nos quatro?',
    a: 'Não. O Tesouro Selic é um título público, garantido pelo Tesouro Nacional. CDB, LCI, LCA e poupança são de banco e têm a cobertura do FGC, com limite por CPF e por instituição. O simulador compara só o rendimento; a garantia fica fora da conta.',
  },
  {
    q: 'E a liquidez?',
    a: 'Também muda. O Tesouro Selic pode ser vendido em dia útil. O CDB depende do papel: há com liquidez diária, com carência e só no vencimento. LCI e LCA têm prazo mínimo definido em regulação. A poupança pode ser sacada a qualquer momento, mas só rende no aniversário mensal do depósito. O simulador supõe que o dinheiro fica o prazo todo.',
  },
  {
    q: 'De onde vêm as taxas do simulador?',
    a: 'Do SGS do Banco Central: o CDI, a Selic efetiva e o rendimento da poupança do dia (série 195). O simulador abre com o último dado publicado e supõe que as taxas ficam iguais no prazo todo; se elas mudarem, o resultado muda. Os percentuais do CDB e da LCI são seus: troque pelos da oferta.',
  },
]

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Renda fixa', path: '/calculadora/renda-fixa' },
]

usePageSeo({
  title: 'Simulador de renda fixa: CDB, LCI, Selic, poupança',
  description: 'Calculadora de renda fixa: compare CDB, LCI, LCA, Tesouro Selic e poupança com aporte mensal, já com o IR, e veja qual rende mais no seu prazo.',
  path: '/calculadora/renda-fixa',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: 'Simulador de renda fixa',
      alternateName: 'Calculadora de renda fixa',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: `${CONTENT_VERSION}T12:00:00Z`,
      description:
        'Compara o mesmo dinheiro, no mesmo prazo, em CDB, LCI ou LCA, Tesouro Selic e poupança, com valor inicial e aporte mensal, o IR regressivo e o IOF de cada aplicação, a custódia do Tesouro Selic e o percentual do CDI que faz a LCI empatar com o CDB.',
      featureList: [
        'CDB, LCI ou LCA, Tesouro Selic e poupança na mesma conta',
        'Valor inicial e aporte mensal',
        'IR e IOF calculados aplicação por aplicação',
        'LCI e LCA emitidas até 31/12/2026, isentas para pessoa física, ou a partir de 2027, com IR de 5%',
        'Percentual do CDI que faz a LCI empatar com o CDB',
        'CDI, Selic e poupança do Banco Central, editáveis',
        'Comparação com a inflação pelo IPCA',
      ],
    },
  ],
})
</script>

<template>
  <div>
    <!-- ============ Calculadora na frase ============ -->
    <CalcRendaFixaSection section-id="renda-fixa" />

    <CalcGuia titulo="Guia de renda fixa" :temas="['Como funciona', 'Valores e prazos', 'Leitura complementar']" :atualizado="lastUpdatedText">
      <template #tema0>
        <CalcSplit v-revelar tone="cream">
          <template #title>Como comparar renda fixa</template>
          <div class="rfp__prosa">
            <p>
              Taxa maior não quer dizer mais dinheiro no bolso: o que conta é o líquido, depois do imposto, no prazo em que o dinheiro vai ficar.
              Num exemplo com CDI e Selic a {{ fmt(CDI_EXEMPLO, 0) }}% ao ano, R$ 10.000 por 1 ano chegam a <strong>{{ reaisRf(lciUmAno.ate2026) }}</strong> no maior saldo, o da LCI a {{ fmt(LCI_EXEMPLO, 0) }}% do CDI emitida até 31/12/2026, e a {{ reaisRf(poupUmAno) }} no menor, o da poupança.
              São {{ reaisRf(diferencaUmAno) }} de diferença com o mesmo dinheiro.
            </p>
          </div>
        </CalcSplit>
      </template>
      <template #tema1>
        <CalcBand v-revelar tone="white" title="R$ 10.000 em cada um, por prazo">
          <template #dek>
            <p>Saldo líquido de um valor parado. Exemplo com CDI e Selic a {{ fmt(CDI_EXEMPLO, 0) }}% ao ano e poupança a {{ fmt(POUPANCA_EXEMPLO) }}% ao mês. Para as taxas de hoje, use o simulador.</p>
          </template>
          <div class="rfp__corpo">
            <CalcTableCard class="ctc--compacta" alinhar-numeros cards-mobile tone="cream"
              :columns="['Prazo', `CDB a ${fmt(CDB_EXEMPLO, 0)}% do CDI`, `LCI ou LCA a ${fmt(LCI_EXEMPLO, 0)}% do CDI, emitida até 31/12/2026`, `LCI ou LCA a ${fmt(LCI_EXEMPLO, 0)}% do CDI, emitida a partir de 2027`, 'Tesouro Selic', 'Poupança']"
              :rows="linhasPrazo"
              note="CDB e Tesouro Selic já com o IR do prazo. LCI e LCA: isentas para pessoa física se emitidas até 31/12/2026, com 5% de imposto se emitidas a partir de 2027. Poupança isenta para pessoa física. Simulação, não promessa de rendimento."
            />
          </div>
        </CalcBand>

        <CalcBand v-revelar tone="cream" title="R$ 500 por mês em cada um">
          <template #dek>
            <p>Quem começa do zero e aporta no fim de cada mês, a partir de 2027, com as mesmas taxas de exemplo.</p>
          </template>
          <div class="rfp__corpo">
            <CalcTableCard class="ctc--compacta" alinhar-numeros cards-mobile
              :columns="['Prazo', 'Investido', `CDB a ${fmt(CDB_EXEMPLO, 0)}% do CDI`, `LCI ou LCA a ${fmt(LCI_EXEMPLO, 0)}% do CDI`, 'Tesouro Selic', 'Poupança']"
              :rows="linhasAporte"
              note="No CDB e no Tesouro Selic, o IR de cada aporte vai pela idade dele no resgate. Na LCI e na LCA, cada aporte é um título novo, e os feitos a partir de 2027 pagam 5%. O Tesouro Selic paga custódia sobre o que passa de R$ 10.000."
            />
          </div>
        </CalcBand>

        <CalcBand v-revelar tone="white" title="Quanto a LCI precisa pagar para empatar com o CDB">
          <template #dek>
            <p>A LCI e a LCA pagam menos imposto que o CDB, então empatam com um CDB de {{ fmt(CDB_EXEMPLO, 0) }}% do CDI com uma taxa menor. Quanto menor depende do prazo, porque o IR do CDB cai com o tempo, e da emissão: até 31/12/2026, elas são isentas para pessoa física; a partir de 2027, pagam 5%.</p>
          </template>
          <div class="rfp__corpo">
            <CalcTableCard class="ctc--compacta" alinhar-numeros tone="cream"
              :columns="['Prazo', 'IR do CDB', 'LCI ou LCA emitida até 31/12/2026', 'LCI ou LCA emitida a partir de 2027']"
              :rows="linhasEmpate"
              :note="`Valor único, com o CDI de exemplo de ${fmt(CDI_EXEMPLO, 0)}% ao ano. Uma LCI acima do percentual da linha rende mais que o CDB de ${fmt(CDB_EXEMPLO, 0)}% do CDI naquele prazo; abaixo, rende menos.`"
            />
            <div class="rfp__prosa rfp__prosa--mt">
              <p>
                O simulador faz essa conta com o seu valor, o seu aporte e o seu prazo, e mostra o percentual de empate das duas emissões embaixo do resultado.
                Para um título prefixado ou IPCA +, use a <NuxtLink to="/calculadora/cdb">calculadora de CDB, LCI e LCA</NuxtLink>.
              </p>
            </div>
          </div>
        </CalcBand>
      </template>
      <template #tema2>
        <CalcBand v-revelar tone="white" title="Continue a leitura">
          <div class="rfp__links">
            <NuxtLink to="/calculadora/cdb" class="rfp__link">
              <h3 class="rfp__link-titulo">Calculadora de CDB, LCI e LCA</h3>
              <p class="rfp__link-p">O líquido de um valor único, em % do CDI, prefixado ou IPCA +, com IR e IOF.</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/selic" class="rfp__link">
              <h3 class="rfp__link-titulo">Calculadora da Selic</h3>
              <p class="rfp__link-p">Quanto rende o Tesouro Selic com aporte todo mês, com IR e custódia.</p>
            </NuxtLink>
            <NuxtLink to="/calculadora/poupanca" class="rfp__link">
              <h3 class="rfp__link-titulo">Calculadora da poupança</h3>
              <p class="rfp__link-p">Quanto rende a poupança hoje, com depósito mensal e sem imposto de renda.</p>
            </NuxtLink>
          </div>
          <aside class="rfp__fontes">
            <p class="rfp__fontes-titulo">De onde vem a conta</p>
            <p class="rfp__fontes-p">IR: <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener nofollow">Lei 11.033/2004</a>, art. 1º. IOF: <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener nofollow">Decreto 6.306/2007</a>, anexo. IR de LCI e LCA: <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm" target="_blank" rel="noopener nofollow">Lei 15.588/2026</a>, arts. 36, 38 e 40. Poupança: <a href="https://www.planalto.gov.br/ccivil_03/leis/l8177.htm" target="_blank" rel="noopener nofollow">Lei 8.177/1991</a>, art. 12. Custódia: <a href="https://www.b3.com.br/pt_br/produtos-e-servicos/tarifas/tarifas-de-tesouro-direto/" target="_blank" rel="noopener nofollow">tarifas do Tesouro Direto na B3</a>.</p>
            <p class="rfp__fontes-p">Taxas: SGS do <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow">Banco Central</a>. Os exemplos do texto usam CDI e Selic de {{ fmt(CDI_EXEMPLO, 0) }}% ao ano e poupança de {{ fmt(POUPANCA_EXEMPLO) }}% ao mês. Simulação educativa, não recomendação.</p>
          </aside>
        </CalcBand>
      </template>
    </CalcGuia>

    <CalcDuvidas :total="faqItems.length">
      <NuFaqAccordion :items="faqItems" :default-open="-1" />
    </CalcDuvidas>

    <CalcFaixaCta
      titulo="Quer ver os seus investimentos num lugar só?"
      texto="Com a conta grátis da Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=renda-fixa' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />
  </div>
</template>

<style scoped>
.rfp__corpo { margin-top: clamp(30px, 4vw, 48px); max-width: 980px; margin-left: auto; margin-right: auto; }
.rfp__prosa { max-width: 72ch; }
.rfp__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.7; }
.rfp__prosa p:last-child { margin-bottom: 0; }
.rfp__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.rfp__prosa a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
.rfp__prosa--mt { margin-top: 18px; }
/* cartões de link (Continue a leitura), como os das outras calculadoras */
.rfp__links {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; margin: clamp(30px, 4vw, 48px) auto 0; max-width: 980px;
}
.rfp__link {
  display: flex; flex-direction: column; gap: 6px; padding: 24px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.rfp__link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.rfp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.rfp__link-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.rfp__link-p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes da conta, no cartão de metodologia das outras calculadoras */
.rfp__fontes { margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px; padding: clamp(24px, 3vw, 36px); border-radius: var(--nu-r-card-lg); background: var(--nu-white); }
.rfp__fontes-titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.rfp__fontes-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.rfp__fontes-p a { text-decoration: underline; }
.rfp__fontes-p a:hover { color: var(--nu-blue-text); }
</style>
