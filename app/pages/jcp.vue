<script setup lang="ts">
// /jcp — o que é juros sobre capital próprio. Header, footer e fonte vêm do
// layout. A alíquota é a de /quanto-rende. Empresas só entram com aviso e data
// já lidos na base da B3 (GET /api/jcp). Sem essa leitura, a lista fica vazia.
import {
  JCP_DESCRIPTION,
  JCP_FAQ,
  JCP_H1,
  JCP_LEAD,
  JCP_LINKS,
  JCP_PATH,
  JCP_PUBLICADO,
  JCP_TITLE,
  REGRA_DIVIDENDO,
  REGRA_JCP,
  TEXTO_ALIQUOTA_JCP,
} from '~/content/jcp'
import { NOTA_CVM } from '~/utils/agendaDividendos'

definePageMeta({ azul: true })
import { FONTE_PAGADORES_JCP, respostaVaziaPagadores, type RespostaPagadoresJcp } from '~/utils/jcpPagadores'

const { data } = await useAsyncData('jcp-pagadores', () =>
  $fetch<RespostaPagadoresJcp>('/api/jcp').catch(() => respostaVaziaPagadores(false)),
)

const resposta = computed(() => data.value ?? respostaVaziaPagadores(false))

usePageSeo({
  title: JCP_TITLE,
  description: JCP_DESCRIPTION,
  path: JCP_PATH,
  structuredData: [{
    '@type': 'Article',
    headline: JCP_TITLE,
    description: JCP_DESCRIPTION,
    datePublished: JCP_PUBLICADO,
    dateModified: JCP_PUBLICADO,
    author: { '@type': 'Organization', name: MARCA.nome },
    inLanguage: 'pt-BR',
  }],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Juros sobre capital próprio', path: JCP_PATH },
  ],
})
</script>

<template>
  <div>
    <!-- D1Dividendos (07/12/2026): o topo azul das páginas de dividendos. O
         número é a retenção do JCP que a própria página explica (17,5%). -->
    <DividendosTopo
      rotulo="Juros sobre capital próprio"
      :trilha="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Proventos', to: '/dividendos/agenda' }, { rotulo: 'JCP' }]"
      :titulo="JCP_H1"
      :subtitulo="JCP_LEAD"
      :numero="{ valor: '17,5', sufixo: '%', legenda: 'de IR na fonte sobre o JCP, desde 2026' }"
      :perguntas="['Qual a diferença entre JCP e dividendo?', 'O que é JCP?', 'Quem paga JCP este mês?']"
    />

    <CalcBand tone="cream" title="O que é.">
      <div class="jcp__prose">
        <p>
          Os juros sobre capital próprio são uma forma de a companhia remunerar quem tem a ação, em dinheiro, como os <NuxtLink to="/glossario/dividendos">dividendos</NuxtLink>.
          Os dois são <NuxtLink to="/glossario/proventos">proventos</NuxtLink>. O nome muda a regra do imposto, não o fato de o aviso sair na B3 com data com e data de pagamento.
        </p>
        <p>
          O verbete do <NuxtLink to="/glossario/jscp">glossário</NuxtLink> resume o instrumento. Aqui ficam a redação legal já usada no site, as datas do aviso e o caminho do informe de rendimentos.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="A diferença para o dividendo.">
      <div class="jcp__prose">
        <p>
          Dividendo e JCP não seguem a mesma retenção. O texto abaixo é a redação já publicada no site, com os links para o Planalto. O <NuxtLink to="/guias/imposto-sobre-dividendos">guia de imposto sobre dividendos em 2026</NuxtLink> explica a regra para quem investe na bolsa.
        </p>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <p v-html="REGRA_DIVIDENDO" />
      </div>
    </CalcBand>

    <CalcBand tone="cream" title="A retenção de 17,5%.">
      <div class="jcp__prose">
        <p>{{ TEXTO_ALIQUOTA_JCP }}</p>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <p v-html="REGRA_JCP" />
        <p>
          A <NuxtLink to="/calculadora/ir-dividendos-jcp">calculadora de IR sobre dividendos e JCP</NuxtLink> mostra o líquido de um mês com essa retenção, e a <NuxtLink to="/calculadora/dividend-yield">calculadora de dividend yield</NuxtLink> mostra quanto uma ação distribuiu em relação ao preço.
          A <NuxtLink to="/calculadora/imposto-renda">calculadora de imposto de renda</NuxtLink> descreve a mesma retenção. Ela não calcula um líquido por investidor e não projeta resultado.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="Data com e data ex.">
      <div class="jcp__prose">
        <p>
          O JCP percorre as mesmas datas de qualquer provento anunciado no Brasil. Quem decide o direito é o fechamento da data com. A data ex é o pregão seguinte, e nele o papel negocia sem aquele direito. A data de pagamento é o dia em que o valor cai na conta da corretora. Ela não muda quem tem direito.
        </p>
        <p>
          A data ex não é um campo do aviso: quando o calendário de negociação da B3 está no site, o dia mostrado é o pregão seguinte à data com. Sem esse calendário, a página diz só que é o pregão seguinte. O <NuxtLink to="/guias/data-com-e-data-ex">guia de data com e data ex</NuxtLink> descreve a sequência inteira.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="cream" title="No informe de rendimentos.">
      <div class="jcp__prose">
        <p>
          O IR do JCP já sai retido, e o valor ainda entra na declaração anual, na ficha de rendimentos sujeitos à tributação exclusiva. É a mesma ressalva do verbete de JCP no glossário.
        </p>
        <p>
          Cada corretora e cada banco disponibiliza um informe de rendimentos anual, com posições, proventos e impostos retidos. O informe da fonte pagadora documenta a origem daquele pagamento. O <NuxtLink to="/guias/como-declarar-investimentos-no-ir">guia de como declarar investimentos no IR</NuxtLink> reúne o roteiro da declaração.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="Avisos de JCP com data.">
      <template #dek>
        <p>{{ resposta.fonte || FONTE_PAGADORES_JCP }}</p>
      </template>
      <p v-if="!resposta.ok" class="jcp__aviso">A leitura dos avisos não carregou. Nenhum ticker foi colocado no lugar.</p>
      <p v-else-if="!resposta.pagadores.length" class="jcp__aviso">Não há aviso de JCP com data de pagamento nesta leitura da base da B3.</p>
      <NuTabelaCartao v-else class="jcp__tabela" rotulo-tabela="Avisos de JCP com data">
        <table class="nu-tabela nu-tabela--presa jcp__lista">
          <thead>
            <tr><th scope="col">Ativo</th><th scope="col">Aviso</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in resposta.pagadores" :key="`${p.ticker}-${p.pagamento}`">
              <th scope="row">
                <NuxtLink :to="p.href" class="nu-tabela__ativo jcp__ticker">
                  <span class="nu-tabela__ativo-texto">
                    <span class="nu-tabela__ativo-nome">{{ p.nome && p.nome !== p.ticker ? p.nome : p.ticker }}</span>
                    <span v-if="p.nome && p.nome !== p.ticker" class="nu-tabela__ativo-codigo">{{ p.ticker }}</span>
                  </span>
                </NuxtLink>
              </th>
              <td class="jcp__datas">{{ p.rotulo }}. Pagamento em {{ p.pagamentoTexto }}<template v-if="p.dataComTexto">. Data com em {{ p.dataComTexto }}</template>. Data ex: {{ p.dataExTexto }}.</td>
            </tr>
          </tbody>
        </table>
      </NuTabelaCartao>
      <NuPeMeta quieto class="jcp__nota--lista">{{ resposta.nota || NOTA_CVM }}</NuPeMeta>
    </CalcBand>

    <CalcSplit tone="cream" wide>
      <template #title>Perguntas frequentes.</template>
      <NuFaqAccordion :items="JCP_FAQ" />
    </CalcSplit>

    <CalcBand tone="white" title="Continue a leitura.">
      <ul class="nu-grade-cartoes jcp__cards">
        <li v-for="link in JCP_LINKS" :key="link.to"><NuCartaoLink :to="link.to" :titulo="link.titulo" :texto="link.texto" tag="h3" acao="Abrir" /></li>
      </ul>
    </CalcBand>
  </div>
</template>

<style scoped>
.jcp__nota { margin: 16px 0 0; max-width: 62ch; color: var(--nu-gray); font-size: 14px; line-height: 1.5; }
.jcp__nota--lista { margin: 20px 0 0; }

/* repasse da identidade (07/12/2026): tudo na régua da coluna, à esquerda, e os cartões brancos do canvas */
.jcp__prose { max-width: 72ch; margin: 0; }
.jcp__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg);
  font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.6;
}
.jcp__prose p:last-child { margin-bottom: 0; }
.jcp__prose :deep(a) {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline;
  text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
}

.jcp__aviso { max-width: 68ch; margin: 20px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); line-height: 1.5; }
.jcp__ticker:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.jcp__tabela { margin-top: var(--nu-respiro-titulo); }
.jcp__tabela .jcp__datas { min-width: 320px; padding-top: 12px; padding-bottom: 12px; color: var(--nu-gray-3); font-size: 14.5px; line-height: 1.45; white-space: normal; }
.jcp__ticker .nu-tabela__ativo-nome { max-width: 200px; }
/* celular (≤ 640): o aviso é o conteúdo da linha, então ele é a coluna elástica
   (quebra em linhas); o ativo fica numa coluna estreita com reticências */
@media (max-width: 640px) {
  .jcp__tabela .jcp__lista tbody th[scope="row"] { width: 1%; max-width: none; white-space: nowrap; padding-right: 8px; }
  .jcp__tabela .jcp__lista td.jcp__datas { width: 100%; max-width: 0; min-width: 0; white-space: normal; font-size: 14px; }
  .jcp__tabela .jcp__ticker .nu-tabela__ativo-nome { max-width: 112px; }
}
.jcp__cards { margin: 0; padding: 0; list-style: none; }
</style>
