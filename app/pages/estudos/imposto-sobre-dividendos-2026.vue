<script setup lang="ts">
// /estudos/imposto-sobre-dividendos-2026: quem pagou o imposto novo sobre
// dividendos em 2026, empresa por empresa, no Ibovespa. Estrutura copiada da
// /jcp (topo, faixas de texto, perguntas e "Continue a leitura"). Os números
// vêm todos de content/estudos/imposto-dividendos-2026.ts; a regra legal é a
// redação já publicada no site (REGRA_DIVIDENDO, de /quanto-rende).
import {
  AVISO_ESTUDO,
  COLUNAS_ESTUDO,
  ADI_LIDA_EM,
  DADO_EM,
  EMPRESAS,
  ESTUDO_DESCRIPTION,
  ESTUDO_FAQ,
  ESTUDO_H1,
  ESTUDO_LEAD,
  ESTUDO_LINKS,
  ESTUDO_PATH,
  ESTUDO_PUBLICADO,
  ESTUDO_TITLE,
  LINHAS_ESTUDO,
  PRECO_EM,
  URL_LEI_15270,
  URL_STF_ADI_7912,
  abaixoDe,
  acoesParaOLimite,
  linhasDaTabela,
  medianaDaPosicao,
  posicaoParaOLimite,
  reais,
  reaisCurto,
} from '~/content/estudos/imposto-dividendos-2026'
import { REGRA_DIVIDENDO } from '~/content/jcp'

const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
const nf = (n: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(n)

const mediana = medianaDaPosicao()
const abaixoDeUmMilhao = LINHAS_ESTUDO.filter((l) => posicaoParaOLimite(l) < 1_000_000)
const linhas = linhasDaTabela()
const cpfl = LINHAS_ESTUDO.find((l) => l.ticker === 'CPFE3')
const petrobras = LINHAS_ESTUDO.find((l) => l.ticker === 'PETR4')

const NUMEROS = [
  { valor: reaisCurto(mediana), texto: 'numa única ação para passar de R$ 50 mil no mês, na mediana das empresas da tabela.' },
  { valor: `${EMPRESAS.comDividendoSujeito} de ${EMPRESAS.total}`, texto: 'empresas do Ibovespa pagaram, em 2026, dividendo que entra na regra.' },
  { valor: String(abaixoDeUmMilhao.length), texto: `empresas em que menos de R$ 1 milhão bastava: ${abaixoDeUmMilhao.map((l) => l.empresa).join(' e ')}.` },
]

usePageSeo({
  title: ESTUDO_TITLE,
  description: ESTUDO_DESCRIPTION,
  path: ESTUDO_PATH,
  dateModified: DADO_EM,
  structuredData: [{
    '@type': 'Article',
    headline: ESTUDO_TITLE,
    description: ESTUDO_DESCRIPTION,
    datePublished: ESTUDO_PUBLICADO,
    dateModified: DADO_EM,
    author: { '@type': 'Organization', name: MARCA.nome },
    inLanguage: 'pt-BR',
  }],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Estudos', path: '/estudos' },
    { name: 'Imposto sobre dividendos em 2026', path: ESTUDO_PATH },
  ],
})
</script>

<template>
  <div>
    <header class="est__topo">
      <NuEyebrow como="p">Estudo · dados da B3 de {{ dataBr(DADO_EM) }}</NuEyebrow>
      <h1 class="est__h1">{{ ESTUDO_H1 }}</h1>
      <p class="est__lead">{{ ESTUDO_LEAD }}</p>
      <p class="est__aviso">{{ AVISO_ESTUDO }}</p>
    </header>

    <CalcBand tone="cream" title="O tamanho da posição.">
      <ul class="est__numeros">
        <li v-for="n in NUMEROS" :key="n.texto" class="est__numero">
          <p class="est__numero-valor">{{ n.valor }}</p>
          <p class="est__numero-texto">{{ n.texto }}</p>
        </li>
      </ul>
      <div class="est__prose">
        <p>
          A conta é simples: R$ 50 mil divididos pelo dividendo que a empresa pagou por ação num mês dão a quantidade de ações a partir da qual o imposto começa.
          Multiplicada pelo preço, vira o tamanho da posição. Em nenhuma das {{ LINHAS_ESTUDO.length }} empresas com data de pagamento esse valor ficou abaixo de R$ 500 mil,
          e em {{ abaixoDe(2_000_000) }} delas ficou abaixo de R$ 2 milhões.
        </p>
        <p>
          <strong>Corrigido em 23/12/2026.</strong> A primeira versão desta página tratava o dividendo da CPFL Energia como um pagamento só, em dezembro, e dizia que cerca de R$ 558 mil em ações bastavam para passar do limite.
          Ele foi pago em oito parcelas, de maio a dezembro, e o valor certo é cerca de R$ 1,9 milhão.
          Refizemos a tabela inteira com a lista da B3 de 23/12/2026 e os preços de 22/12/2026: a mediana passou de R$ 3,8 milhões para R$ 3,7 milhões.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="A regra.">
      <div class="est__prose">
        <!-- eslint-disable-next-line vue/no-v-html -->
        <p v-html="REGRA_DIVIDENDO" />
        <p>
          Ficaram de fora os dividendos de lucro apurado até 2025 cuja distribuição foi aprovada até 31/12/2025, segundo a
          <a :href="URL_LEI_15270" target="_blank" rel="noopener noreferrer">Lei 15.270/2025</a>.
          Uma liminar do Supremo Tribunal Federal, de 26/12/2025, estendeu esse prazo para 31/01/2026.
          O plenário ainda não julgou se mantém a liminar: o
          <a :href="URL_STF_ADI_7912" target="_blank" rel="noopener noreferrer">andamento da ADI 7912</a>, lido em {{ dataBr(ADI_LIDA_EM) }}, não registra decisão.
          Este estudo usa o prazo de 31/01/2026.
        </p>
        <p>
          Na prática, entra na conta o dividendo aprovado depois dessa data e pago em 2026, mesmo quando ele é do lucro de 2025.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="cream" title="Quanto era preciso ter de cada ação.">
      <template #dek>
        <p>O mês de 2026 em que cada empresa pagou mais dividendo por ação, e quantas ações bastavam para passar de R$ 50 mil. Preço de {{ dataBr(PRECO_EM) }}.</p>
      </template>
      <div class="est__tabela">
        <CalcTableCard :columns="COLUNAS_ESTUDO" :rows="linhas" :accent-col="4" tone="white" cards-mobile alinhar-numeros />
      </div>
      <p class="est__nota">
        "Agendado" é pagamento de 2026 com data marcada para depois de {{ dataBr(DADO_EM) }}.
      </p>
    </CalcBand>

    <CalcBand tone="white" title="Dois casos.">
      <div class="est__prose">
        <p v-if="cpfl">
          <strong>CPFL Energia.</strong> O dividendo de R$ 3,73 por ação é do lucro de 2025, mas a assembleia o aprovou em 29/04/2026, depois do prazo. Por isso ele entra na regra.
          A empresa pagou em oito parcelas, e o limite é por mês: nos dois meses mais pesados, maio e novembro, foram {{ reais(cpfl.dividendo, 2) }} por ação.
          Quem tinha {{ nf(acoesParaOLimite(cpfl)) }} ações, cerca de {{ reaisCurto(posicaoParaOLimite(cpfl)) }}, passou do limite.
        </p>
        <p v-if="petrobras">
          <strong>Petrobras em dezembro.</strong> Dois dividendos no mesmo mês, com pagamento em 21/12 e em 23/12, somam {{ reais(petrobras.dividendo, 2) }} por ação.
          A lei soma tudo o que a empresa paga no mês: com {{ nf(acoesParaOLimite(petrobras)) }} ações preferenciais, cerca de {{ reaisCurto(posicaoParaOLimite(petrobras)) }}, o limite é ultrapassado.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="cream" title="O resto do índice.">
      <div class="est__prose">
        <p>
          Das {{ EMPRESAS.total }} empresas do Ibovespa, {{ EMPRESAS.soJcpOuIsento }} pagaram em 2026 só juros sobre capital próprio ou dividendo aprovado dentro do prazo, e {{ EMPRESAS.semProvento }} não pagaram provento em dinheiro.
          Parte dessas tinha distribuído em dezembro de 2025: {{ EMPRESAS.aprovaramNoPrazo }} empresas do índice aprovaram dividendo entre 26/11/2025 e 31/01/2026.
        </p>
        <p>
          Ainda há parcela daquela leva a pagar. A WEG tem duas, de R$ 0,4128 por ação cada, em agosto de 2027 e em agosto de 2028, e a Cogna tem uma em dezembro de 2028.
        </p>
      </div>
    </CalcBand>

    <CalcBand tone="white" title="Como a conta foi feita.">
      <div class="est__prose">
        <p>
          Os proventos vêm da lista oficial da B3, que separa dividendo de juros sobre capital próprio e traz a data de aprovação, a data com e a data de pagamento de cada um, por classe de ação.
          A leitura é de {{ dataBr(DADO_EM) }}, para as {{ EMPRESAS.total }} empresas do Ibovespa. O preço é o fechamento de {{ dataBr(PRECO_EM) }}.
          Quando a empresa paga em parcelas, a lista da B3 pode mostrar só o total, na data da última. Por isso cada linha foi conferida também numa segunda fonte de pagamentos.
        </p>
        <p>
          Entram os dividendos aprovados depois de 31/01/2026 e pagos em 2026, somados por papel e por mês de pagamento. A tabela mostra o mês mais pesado de cada empresa.
          Uma empresa, a CSN Mineração, tem dividendo com data de pagamento a definir e ficou fora da tabela.
        </p>
        <p>
          O que a conta não faz: ela usa o preço de {{ dataBr(PRECO_EM) }}, não o do dia de cada pagamento; olha um papel por vez, quando a lei soma as classes da mesma empresa;
          e vale só para a pessoa física residente no Brasil com as ações no próprio CPF.
        </p>
      </div>
    </CalcBand>

    <CalcSplit tone="cream" wide>
      <template #title>Perguntas frequentes.</template>
      <NuFaqAccordion :items="ESTUDO_FAQ" />
    </CalcSplit>

    <CalcBand tone="white" title="Continue a leitura.">
      <div class="est__cards">
        <NuxtLink v-for="link in ESTUDO_LINKS" :key="link.to" :to="link.to" class="est__card">
          <h3 class="est__card-titulo">{{ link.titulo }}</h3>
          <p class="est__card-p">{{ link.texto }}</p>
          <span class="est__ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
        </NuxtLink>
      </div>
      <p class="est__nota est__nota--centro">{{ AVISO_ESTUDO }}</p>
    </CalcBand>
  </div>
</template>

<style scoped>
.est__topo {
  background: var(--nu-page); color: var(--nu-ink);
  padding: clamp(40px, 4.6vw, 72px) var(--nu-coluna) clamp(28px, 4vw, 48px);
}
.est__h1 {
  margin: 16px 0 0; max-width: 18ch;
  font-size: clamp(40px, 4.8vw, 68px); font-weight: var(--nu-w-display);
  letter-spacing: var(--nu-ls-display); line-height: .98; text-wrap: balance;
}
.est__lead {
  margin: 20px 0 0; max-width: 56ch; color: var(--nu-gray-3);
  font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-texto);
  letter-spacing: var(--nu-ls-texto); line-height: 1.45; text-wrap: pretty;
}
.est__aviso {
  display: block; width: fit-content; max-width: 100%; margin: 24px 0 0;
  padding: 10px 14px; border-radius: var(--nu-r-tag); background: var(--nu-cream-2);
  color: var(--nu-gray-3); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45;
}

/* os três números do estudo: o valor grande e a frase que diz o que ele mede */
.est__numeros {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 16px; max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0; padding: 0; list-style: none;
}
.est__numero {
  min-width: 0; background: var(--nu-white); border-radius: var(--nu-r-panel);
  padding: 24px; box-shadow: var(--nu-shadow-branco);
}
.est__numero-valor {
  margin: 0; color: var(--nu-ink); font-size: clamp(30px, 3.2vw, 44px); font-weight: var(--nu-w-display);
  letter-spacing: var(--nu-ls-display); line-height: 1.05; font-variant-numeric: tabular-nums;
}
.est__numero-texto { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-md); line-height: 1.45; }

.est__prose { max-width: 72ch; margin: clamp(24px, 3vw, 36px) auto 0; }
.est__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg);
  font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.6;
}
.est__prose p:last-child { margin-bottom: 0; }
.est__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.est__prose :deep(a), .est__nota a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline;
  text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
}

.est__tabela { max-width: 1080px; margin: clamp(24px, 3vw, 36px) auto 0; min-width: 0; }
.est__nota { margin: 16px auto 0; max-width: 1080px; color: var(--nu-gray); font-size: 14px; line-height: 1.5; }
.est__nota--centro { margin-top: 24px; text-align: center; }

.est__cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px; max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0;
}
.est__card {
  display: flex; flex-direction: column; gap: 8px; min-width: 0;
  background: var(--nu-card); border-radius: var(--nu-r-panel); padding: 22px;
  box-shadow: var(--nu-shadow-quente); text-decoration: none; color: inherit;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.est__card:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.est__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.est__card-titulo { margin: 0; color: var(--nu-ink); font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); }
.est__card:hover .est__card-titulo { color: var(--nu-blue-text); }
.est__card-p { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); line-height: 1.5; }
.est__ir { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 12px; color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.est__ir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.est__card:hover .est__ir svg { transform: translateX(3px); }

@media (max-width: 760px) {
  .est__h1 { max-width: none; }
  .est__card, .est__numero { padding: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .est__card, .est__ir svg { transition: none; }
  .est__card:hover, .est__card:hover .est__ir svg { transform: none; }
}
</style>
