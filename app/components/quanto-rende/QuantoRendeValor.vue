<script setup lang="ts">
// /quanto-rende/{valor} — simulação de um valor em reais. A taxa vem do SGS.
// Sem taxa crível a página responde 503. Não recomenda produto e não promete retorno.
import type { TaxasQuantoRendeValor, ValorQuantoRende } from '~/utils/quanto-rende-valor'
import {
  LIMIAR_POUPANCA_SELIC,
  aliquotaCurta,
  celulaDe,
  dataModificadaTaxas,
  faqQuantoRendeValor,
  periodoPoupanca,
  seoQuantoRendeValor,
  simularQuantoRendeValor,
  taxaFmt,
  vizinhosQuantoRende,
} from '~/utils/quanto-rende-valor'
import { diaCurto, dinheiroFmt } from '~/utils/quanto-rende'

const props = defineProps<{ entrada: ValorQuantoRende }>()

const { data: taxas, error } = await useAsyncData(
  'quanto-rende-taxas',
  () => $fetch<TaxasQuantoRendeValor>('/api/quanto-rende/taxas'),
)

if (error.value || !taxas.value) {
  throw createError({
    statusCode: 503,
    statusMessage: 'Taxas temporariamente indisponíveis',
    fatal: true,
  })
}

const tx = taxas.value
const sim = simularQuantoRendeValor(props.entrada.reais, tx)
if (!sim) {
  throw createError({
    statusCode: 503,
    statusMessage: 'Taxas temporariamente indisponíveis',
    fatal: true,
  })
}

const seo = seoQuantoRendeValor(props.entrada)
const faq = faqQuantoRendeValor(props.entrada, tx, sim)
const vizinhos = vizinhosQuantoRende(props.entrada.slug)
const trilha = [
  { name: 'Início', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: `Quanto rende ${props.entrada.nome}`, path: `/quanto-rende/${props.entrada.slug}` },
]

usePageSeo({
  title: seo.title,
  description: seo.description,
  path: `/quanto-rende/${props.entrada.slug}`,
  dateModified: dataModificadaTaxas(tx),
  breadcrumbs: trilha,
})

const mes = celulaDe(sim, 'cdi-100', '1m')
const ano = celulaDe(sim, 'cdi-100', '1a')
const poupAno = celulaDe(sim, 'poupanca', '1a')
const selicAno = celulaDe(sim, 'tesouro-selic', '1a')
const cdi110 = sim.cenarios.find((c) => c.id === 'cdi-110')
const cdi115 = sim.cenarios.find((c) => c.id === 'cdi-115')
const ano110 = celulaDe(sim, 'cdi-110', '1a')
const ano115 = celulaDe(sim, 'cdi-115', '1a')
const horizontes = sim.cenarios[0]?.celulas.map((c) => c.horizonte) ?? []

const regraPoupanca = computed(() => {
  if (tx.selicMeta == null || !tx.selicMetaData) {
    return 'A remuneração adicional é 0,5% ao mês mais a TR quando a meta da Selic ao ano é superior a 8,5%, e 70% da meta mensalizada mais a TR nos demais casos.'
  }
  const ramo = tx.selicMeta > LIMIAR_POUPANCA_SELIC
    ? 'acima de 8,5% ao ano, a remuneração adicional é 0,5% ao mês mais a TR'
    : 'igual ou abaixo de 8,5% ao ano, a remuneração adicional é 70% da meta da Selic mensalizada mais a TR'
  return `A meta da Selic está em ${taxaFmt(tx.selicMeta)} ao ano (série 432, ${diaCurto(tx.selicMetaData)}). ${ramo.charAt(0).toUpperCase()}${ramo.slice(1)}.`
})

const calculadora = `/calculadora/juros-compostos?initial=${props.entrada.reais}&monthly=0`

// ——— site novo (07/12/2026, ZPrecoTeto/C5Calc) ———
// O líquido de 100% do CDI em 1 ano vai grande no topo azul (o número que a
// página já mostrava no primeiro cartão); os quatro destaques ficam no cartão
// encaixado; a conversa logo abaixo. As contas são as de sempre.
const numeroDoAzul = ano
  ? {
      legenda: `${props.entrada.nome} em 100% do CDI, em 1 ano, ficam em`,
      valor: dinheiroFmt(ano.liquido),
      selo: poupAno && selicAno ? `Poupança ${dinheiroFmt(poupAno.liquido)}. Tesouro Selic ${dinheiroFmt(selicAno.liquido)}.` : undefined,
      explica: `Líquido de IR (${aliquotaCurta(ano.aliquota)}) em 365 dias, com o CDI de ${taxaFmt(tx.cdiAnual)} ao ano. Bruto ${dinheiroFmt(ano.montante)}.`,
    }
  : null
const perguntaDoAzul = ano
  ? `Por que ${props.entrada.nome} no CDI ficam em ${dinheiroFmt(ano.liquido)} em 1 ano?`
  : `Quanto rende ${props.entrada.nome}?`
const contextoDoAzul = contextoDaConta(`quanto-rende-${props.entrada.slug}`, `Quanto rende ${props.entrada.nome}`, `/quanto-rende/${props.entrada.slug}`, [
  `Simulação de ${props.entrada.nome} com as taxas de hoje do Banco Central: CDI ${taxaFmt(tx.cdiAnual)} ao ano, Selic efetiva ${taxaFmt(tx.selicAnual)} ao ano, poupança ${taxaFmt(tx.poupancaMensal)} ao mês.`,
  ano ? `100% do CDI em 1 ano: ${dinheiroFmt(ano.liquido)} líquidos.` : '',
  poupAno ? `Poupança em 1 ano: ${dinheiroFmt(poupAno.liquido)}.` : '',
  selicAno ? `Tesouro Selic em 1 ano: ${dinheiroFmt(selicAno.liquido)} líquidos.` : '',
  'A taxa muda; não é garantia de retorno futuro.',
])
const sugestoesDoAzul = [
  { texto: 'Como o IR muda com o prazo?' },
  { texto: 'O que muda entre CDI e Tesouro Selic?' },
]
</script>

<template>
  <div class="qrv">
    <!-- ============ O líquido no azul, os destaques no cartão encaixado e a conversa ============ -->
    <CalcPaginaAzul
      section-id="por-mes" :trilha="trilha" :numero="numeroDoAzul"
      :pergunta="perguntaDoAzul" :contexto="contextoDoAzul" :sugestoes="sugestoesDoAzul"
    >
      <template #h1>Quanto rende {{ entrada.nome }}.</template>
      <template #apoio>Renda fixa · {{ `Simulação de ${entrada.nome} com a taxa de hoje do Banco Central, no CDI, na poupança e no Tesouro Selic.` }}</template>
      <template #frase>
        <h2 class="qrv__h2">Por mês e por ano.</h2>
        <p class="qrv__dek">
          Os números abaixo repetem a taxa vigente pelo prazo. A taxa muda. Não é garantia de retorno futuro e não é recomendação de compra ou venda.
        </p>
        <div v-if="mes && ano && poupAno && selicAno" class="qrv__destaques">
          <article class="nu-painel qrv__destaque">
            <h3>100% do CDI em 1 mês</h3>
            <p class="qrv__numero">{{ dinheiroFmt(mes.liquido) }}</p>
            <p>Líquido de IR ({{ aliquotaCurta(mes.aliquota) }}) em 30 dias. Bruto {{ dinheiroFmt(mes.montante) }}.</p>
          </article>
          <article class="nu-painel qrv__destaque">
            <h3>100% do CDI em 1 ano</h3>
            <p class="qrv__numero">{{ dinheiroFmt(ano.liquido) }}</p>
            <p>Líquido de IR ({{ aliquotaCurta(ano.aliquota) }}) em 365 dias. Bruto {{ dinheiroFmt(ano.montante) }}.</p>
          </article>
          <article class="nu-painel qrv__destaque">
            <h3>Poupança em 1 ano</h3>
            <p class="qrv__numero">{{ dinheiroFmt(poupAno.liquido) }}</p>
            <p>Doze períodos da série 195, isenta de IR para pessoa física nesta simulação.</p>
          </article>
          <article class="nu-painel qrv__destaque">
            <h3>Tesouro Selic em 1 ano</h3>
            <p class="qrv__numero">{{ dinheiroFmt(selicAno.liquido) }}</p>
            <p>Líquido de IR e da custódia da B3. Bruto {{ dinheiroFmt(selicAno.montante) }}.</p>
          </article>
        </div>
        <p class="qrv__fonte">
          CDI {{ taxaFmt(tx.cdiAnual) }} ao ano, série {{ tx.cdiSerie }} do SGS, referência {{ diaCurto(tx.cdiData) }}.
          Selic efetiva {{ taxaFmt(tx.selicAnual) }} ao ano, série {{ tx.selicSerie }}, {{ diaCurto(tx.selicData) }}.
          Poupança {{ taxaFmt(tx.poupancaMensal) }} ao mês, série 195, período {{ periodoPoupanca(tx) }}.
          Fonte: <a href="https://www.bcb.gov.br" target="_blank" rel="noopener noreferrer">Banco Central do Brasil</a>.
        </p>
      </template>
    </CalcPaginaAzul>

    <div class="cpa-corpo">
      <div class="cpa-sanfonas">
        <CalcBand sanfona title="100% do CDI, 110% e 115% do CDI.">
          <template #dek>
            <p>
              100% do CDI é a taxa do CDI. 105%, 110%, 115% e 120% multiplicam o CDI ao dia. CDB e outras aplicações pós-fixadas costumam contratar um percentual assim. A linha descreve a taxa, não um emissor.
            </p>
          </template>
          <div v-if="ano && ano110 && ano115 && cdi110 && cdi115" class="qrv__prosa">
            <p>
              Em 1 ano, {{ entrada.nome }} em 100% do CDI ({{ taxaFmt(tx.cdiAnual) }} ao ano) ficam em {{ dinheiroFmt(ano.liquido) }} líquidos.
              Em 110% do CDI ({{ cdi110.taxaRotulo }}), o líquido é {{ dinheiroFmt(ano110.liquido) }}.
              Em 115% do CDI ({{ cdi115.taxaRotulo }}), o líquido é {{ dinheiroFmt(ano115.liquido) }}.
              O IR desses prazos de 365 dias é {{ aliquotaCurta(ano.aliquota) }}, sobre o rendimento.
            </p>
          </div>
        </CalcBand>

        <CalcBand sanfona title="Poupança e Tesouro Selic.">
          <div class="qrv__prosa">
            <p>
              <strong>Poupança.</strong>
              {{ regraPoupanca }}
              O número da tabela é o rendimento que o Banco Central publicou na série 195, já com a TR do período, não uma TR estimada.
              <a href="https://www.planalto.gov.br/ccivil_03/leis/l8177.htm" target="_blank" rel="noopener noreferrer">Art. 12 da Lei 8.177/1991</a>,
              com a redação da <a href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12703.htm" target="_blank" rel="noopener noreferrer">Lei 12.703/2012</a>.
              A isenção de IR da pessoa física está no <a href="https://www.planalto.gov.br/ccivil_03/leis/l8981.htm" target="_blank" rel="noopener noreferrer">art. 68, III, da Lei 8.981/1995</a>.
            </p>
            <p>
              <strong>Tesouro Selic.</strong>
              A simulação usa a Selic efetiva, não a meta do Copom e não o spread que o Tesouro Direto publica para cada vencimento.
              A custódia da B3 é 0,20% ao ano e, no Tesouro Selic, só incide sobre o que passar de R$ 10.000 por CPF.
              Até R$ 10.000, a custódia desta conta é zero.
              A taxa do agente de custódia não entra: cada instituição define a sua.
              <a href="https://www.b3.com.br/pt_br/produtos-e-servicos/tarifas/tarifas-de-tesouro-direto/" target="_blank" rel="noopener noreferrer">Tarifas do Tesouro Direto na B3</a>.
            </p>
          </div>
        </CalcBand>
      </div>

      <!-- ============ A tabela da simulação, à vista ============ -->
      <section class="cpa-secao">
        <h2 class="cpa-h2">Bruto, IR e líquido.</h2>
        <div class="cpa-dek">
          <p>
            Cada célula mostra o líquido. Por baixo, o bruto e o imposto. No Tesouro Selic, o líquido também desconta a custódia.
          </p>
        </div>

        <!-- a tabela da base: a 1ª coluna presa no celular e o resto rola dentro do cartão (era uma pilha de cartões) -->
        <NuTabelaCartao :total="sim.cenarios.length" :mais="false" :nota="`Líquido de ${entrada.nome} por cenário e prazo. O bruto e o IR estão na segunda linha de cada célula.`" class="qrv__tabela" matriz rotulo-tabela="Bruto, IR e líquido por cenário e prazo">
          <table class="nu-tabela nu-tabela--presa nu-tabela--matriz">
            <thead>
              <tr>
                <th scope="col">Cenário</th>
                <th v-for="h in horizontes" :key="h.id" scope="col" class="nu-tabela__num">{{ h.rotulo }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in sim.cenarios" :key="c.id">
                <th scope="row">
                  {{ c.rotulo }}
                  <span class="nu-tabela__sub">{{ c.taxaRotulo }}</span>
                </th>
                <td v-for="cel in c.celulas" :key="cel.horizonte.id" class="nu-tabela__num">
                  <span class="qrv__liq">{{ dinheiroFmt(cel.liquido) }}</span>
                  <span class="nu-tabela__sub">
                    Bruto {{ dinheiroFmt(cel.montante) }}
                    <template v-if="c.irIsento"> · IR isento</template>
                    <template v-else> · IR {{ aliquotaCurta(cel.aliquota) }} {{ dinheiroFmt(cel.imposto) }}</template>
                    <template v-if="cel.custodia > 0.004"> · custódia {{ dinheiroFmt(cel.custodia) }}</template>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </NuTabelaCartao>
      </section>

      <div class="cpa-sanfonas">
        <CalcBand sanfona title="Como a simulação é feita.">
          <div class="qrv__prosa">
            <p>
              É uma simulação com a taxa vigente. Não descreve um contrato, não projeta a Selic e não é garantia de retorno futuro.
            </p>
            <p>
              No CDI e no Tesouro Selic, montante = valor × (1 + taxa anual) ^ (dias corridos ÷ 365).
              Um mês são 30 dias, seis meses são 180, um ano são 365, dois anos são 730 e cinco anos são 1.825.
              O IR da renda fixa, pelo <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener noreferrer">art. 1º da Lei 11.033/2004</a>,
              é 22,5% até 180 dias, 20% de 181 a 360, 17,5% de 361 a 720 e 15% acima de 720. Incide sobre o rendimento, não sobre o valor aplicado.
            </p>
            <p>
              <template v-if="tx.cdiPeloDiario">
                O percentual do CDI parte da série 12, a taxa ao dia. 110% do CDI é (1 + taxa ao dia × 1,10) ^ 252 − 1, arredondado em 2 casas, a mesma base da série 4389.
              </template>
              <template v-else>
                A série diária do CDI não entrou nesta leitura. O percentual multiplica a taxa anual publicada.
              </template>
              O site não tem o calendário de dias úteis. Por isso o prazo da conta é em dias corridos, não em pregões.
            </p>
            <p>
              A poupança não rende por dia. Ela credita no aniversário do depósito, sobre o menor saldo do período. Um mês, aqui, é um período da série 195. Seis meses são seis períodos, e assim por diante. Sacar antes do aniversário não recebe o rendimento daquele período.
            </p>
            <p>
              No 30º dia, a alíquota do IOF do anexo do <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener noreferrer">art. 32 do Decreto 6.306/2007</a> é zero.
              O menor prazo desta página é 30 dias, então a simulação não desconta IOF. Um resgate antes disso a página não calcula.
            </p>
            <p>
              A custódia do Tesouro Selic nesta conta é a diferença entre render a Selic cheia e render a Selic menos 0,20 ponto percentual ao ano só na parcela acima de R$ 10.000. O IR não abate essa custódia da base. A marcação a mercado de uma venda antecipada não entra.
            </p>
          </div>
        </CalcBand>
      </div>

      <CalcPerguntas :items="faq">
        <template #titulo>Perguntas sobre {{ entrada.nome }}.</template>
      </CalcPerguntas>

      <section class="cpa-secao cpa-fim">
        <h2 class="cpa-h2">Outros valores.</h2>
        <ul class="nu-grade-cartoes">
          <li v-for="v in vizinhos" :key="v.slug"><NuCartaoLink :to="`/quanto-rende/${v.slug}`" :titulo="`Quanto rende ${v.nome}`" texto="A mesma simulação, com o CDI, a poupança e o Tesouro Selic." tag="h3" acao="Abrir" /></li>
          <li><NuCartaoLink :to="calculadora" titulo="Juros compostos" :texto="`A calculadora abre com ${entrada.nome} e sem aporte mensal. A taxa fica a seu cargo.`" tag="h3" acao="Abrir" /></li>
          <li><NuCartaoLink to="/tesouro" titulo="Tesouro Direto hoje" texto="A taxa de cada título, com o spread do dia, em outra página." tag="h3" acao="Abrir" /></li>
        </ul>
      </section>

      <!-- o convite de conectar a carteira saiu de perto do resultado (n_num_calc, item 2) -->
      <CtaConectarCarteira
        class="cpa-fim qrv__conectar"
        titulo="Compare com o que a sua carteira rendeu"
        corpo="Esta página simula as taxas de hoje do Banco Central. Conecte a carteira pelo Open Finance (só leitura) para ver o que os seus investimentos fizeram, com os seus números."
        to="/assinar?quiz=1&de=quanto-rende"
      />
    </div>
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): o título do cartão encaixado na escala de bloco; os
   destaques no painel creme da base; a tabela é o NuTabelaCartao (a 1ª coluna presa no
   celular, número à direita, o bruto e o IR na 2ª linha); os links são o NuCartaoLink */
.qrv__h2 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.qrv__dek { margin: 8px 0 0; max-width: 760px; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.qrv__conectar { margin-top: 48px; max-width: 760px; }

.qrv__destaques { display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: clamp(24px, 3vw, 32px); }
.qrv__destaque { min-width: 0; padding: 20px; }
.qrv__destaque h3 { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.qrv__numero { margin: 8px 0 0; color: var(--nu-ink); font-size: clamp(26px, 4vw, 32px); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.1; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.qrv__destaque p:last-child { margin: 8px 0 0; color: var(--nu-gray); font-size: 14px; line-height: 1.45; }
.qrv__fonte { margin: 20px 0 0; max-width: 78ch; color: var(--nu-gray); font-size: 13.5px; line-height: 1.55; overflow-wrap: anywhere; }
.qrv__fonte a, .qrv__prosa a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio);
  text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
}
.qrv__prosa { max-width: 72ch; margin: clamp(24px, 3vw, 36px) auto 0; }
.qrv__prosa p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); line-height: 1.6; }
.qrv__prosa p:last-child { margin-bottom: 0; }
.qrv__prosa strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }

.qrv__tabela { margin-top: clamp(24px, 3vw, 32px); }
.qrv__liq { display: block; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap; }
.qrv__tabela :deep(td.nu-tabela__num), .qrv__tabela :deep(tbody th) { height: auto; padding-top: 12px; padding-bottom: 12px; vertical-align: top; }

@media (min-width: 720px) { .qrv__destaques { grid-template-columns: 1fr 1fr; } }
@media (min-width: 1100px) { .qrv__destaques { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
