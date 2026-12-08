<script setup lang="ts">
// /setores/{slug} — um segmento do cadastro (industry_category) com pelo
// menos cinco empresas. Cotação e DY de 12 meses só quando a leitura traz data.
import type { CotacaoDeSetor } from '~/utils/setoresLista'
import {
  SETORES_LISTA_DATA,
  SETORES_LISTA_DATA_PT,
  SETORES_LISTA_POR_SLUG,
  descricaoSetorLista,
  leituraDatada,
  textoSetorLista,
  tituloSetorLista,
} from '~/utils/setoresLista'

const route = useRoute()
const slug = String(route.params.slug ?? '')
const entry = SETORES_LISTA_POR_SLUG[slug]
if (!entry) {
  throw createError({ statusCode: 404, statusMessage: 'Setor não encontrado', fatal: true })
}

const { data: cotacoes } = await useAsyncData(
  `setores-cotacoes-${slug}`,
  () => $fetch<Record<string, CotacaoDeSetor>>(`/api/setores/${slug}`),
  { default: () => ({}) as Record<string, CotacaoDeSetor> },
)

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const nomeTitulo = entry.nome.charAt(0).toLocaleUpperCase('pt-BR') + entry.nome.slice(1)

function dataBr(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

function cotacaoDe(ticker: string): { nome: string; preco: string | null; precoData: string | null; dy: string | null; dyData: string | null } {
  const c = cotacoes.value?.[ticker]
  const preco = leituraDatada(c?.preco, c?.priceDate)
  const dy = leituraDatada(c?.dy, c?.dyDate)
  return {
    nome: c?.nome || ticker,
    preco: preco && preco.valor > 0 ? `R$ ${nf2.format(preco.valor)}` : null,
    precoData: preco && preco.valor > 0 ? dataBr(preco.data) : null,
    dy: dy ? `${nf2.format(dy.valor)}%` : null,
    dyData: dy ? dataBr(dy.data) : null,
  }
}

const linhas = computed(() => entry.empresas.map((e) => ({ ticker: e.ticker, ...cotacaoDe(e.ticker) })))

const dateModified = computed(() => {
  let max = SETORES_LISTA_DATA
  for (const e of entry.empresas) {
    const c = cotacoes.value?.[e.ticker]
    for (const d of [c?.priceDate, c?.dyDate]) {
      if (d && d > max) max = d
    }
  }
  return max
})

const origin = useSiteOrigin()

usePageSeo({
  title: tituloSetorLista(entry.nome),
  description: descricaoSetorLista(entry.nome, entry.empresas.length),
  path: `/setores/${entry.slug}`,
  dateModified,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Segmentos', path: '/setores' },
    { name: nomeTitulo, path: `/setores/${entry.slug}` },
  ],
  structuredData: computed(() => [{
    '@type': 'ItemList',
    name: `${nomeTitulo} na B3`,
    numberOfItems: linhas.value.length,
    itemListElement: linhas.value.map((l, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: l.nome === l.ticker ? l.ticker : `${l.nome} (${l.ticker})`,
      url: `${origin}/asset/${l.ticker}`,
    })),
  }]),
})
</script>

<template>
  <div class="sz">
    <!-- topo azul curto (repasse da identidade, 07/12/2026): a trilha, o H1, o texto e o setor amplo de sempre -->
    <MercadoAzul
      :rotulo="nomeTitulo"
      :trilha="[{ rotulo: 'Segmentos', to: '/setores' }, { rotulo: nomeTitulo }]"
      :titulo="nomeTitulo"
      :lead="textoSetorLista(entry)"
    >
      <p v-if="entry.setorAmplo" class="sz__amplo">
        Setor amplo:
        <NuxtLink :to="entry.setorAmplo.href">{{ entry.setorAmplo.nome }}</NuxtLink>
      </p>
    </MercadoAzul>

    <section class="sz__corpo nu-secao--primeira" aria-labelledby="sz-lista">
      <h2 id="sz-lista" class="nu-secao__titulo sz__h2">Ativos do segmento</h2>

      <!-- segunda passada (08/12/2026): a tabela do site (NuTabelaCartao + .nu-tabela):
           o ativo com o nome em cima e o código embaixo, os números à direita com a data
           na 2ª linha, as páginas em links quietos; no celular a 1ª coluna fica presa e o
           resto rola dentro do cartão. A nota da fonte é o pé do cartão (o mesmo texto). -->
      <NuTabelaCartao :rotulo-tabela="`Ativos do segmento ${nomeTitulo}`">
        <table class="nu-tabela nu-tabela--presa sz__tabela">
          <thead>
            <tr>
              <th scope="col">Ativo</th>
              <th scope="col" class="nu-tabela__num">Cotação</th>
              <th scope="col" class="nu-tabela__num nu-tabela__so-desk">DY 12 meses</th>
              <th scope="col" class="nu-tabela__so-desk">Páginas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in linhas" :key="l.ticker">
              <th scope="row">
                <span class="nu-tabela__ativo">
                  <NuAssetLogo :ticker="l.ticker" :letter="l.ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="10" decorativo />
                  <span class="nu-tabela__ativo-texto">
                    <span class="nu-tabela__ativo-nome">{{ l.nome }}</span>
                    <span class="nu-tabela__ativo-codigo">{{ l.ticker }}</span>
                  </span>
                </span>
              </th>
              <td class="nu-tabela__num">
                <template v-if="l.preco && l.precoData">
                  {{ l.preco }}
                  <span class="nu-tabela__sub" :class="{ 'nu-tabela__so-desk': l.dy && l.dyData }">pregão {{ l.precoData }}</span>
                  <span v-if="l.dy && l.dyData" class="nu-tabela__sub nu-tabela__so-cel">DY {{ l.dy }}</span>
                </template>
                <span v-else class="nu-tabela__fraco">sem data</span>
              </td>
              <td class="nu-tabela__num nu-tabela__so-desk">
                <template v-if="l.dy && l.dyData">
                  {{ l.dy }}
                  <span class="nu-tabela__sub">leitura {{ l.dyData }}</span>
                </template>
                <span v-else class="nu-tabela__fraco">sem data</span>
              </td>
              <td class="nu-tabela__so-desk">
                <span class="nu-tabela__links">
                  <NuxtLink :to="`/asset/${l.ticker}`">Ativo</NuxtLink>
                  <NuxtLink :to="`/dividendos/${l.ticker}`">Dividendos</NuxtLink>
                  <NuxtLink :to="`/quanto-rende/${l.ticker}`">Quanto rende</NuxtLink>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
        <template #pe>
          {{ entry.empresas.length }} ativos no cadastro de {{ SETORES_LISTA_DATA_PT }}.
          A cotação é o preço do pregão (market_price, com price_date).
          O DY de 12 meses é o dividend yield do cadastro fundamentalista (key_statistics.dividend_yield, com updated_at).
          Sem data, a célula fica em branco.
        </template>
      </NuTabelaCartao>
    </section>

    <MercadoFecho
      eyebrow="Cadastro"
      :primary="{ label: 'Ver todos os segmentos', to: '/setores' }"
      :secondary="entry.setorAmplo ? { label: entry.setorAmplo.nome, to: entry.setorAmplo.href } : { label: 'Setores amplos', to: '/setor' }"
    >
      <template #title>Abra a página de cada código</template>
      <template #subtitle>Cotação, dividendos e quanto rende ficam na página do ativo. Esta lista não é recomendação.</template>
    </MercadoFecho>
  </div>
</template>

<style scoped>
/* repasse da identidade (07/12/2026): o topo é o azul curto (MercadoAzul); o setor amplo vai embaixo, no azul */
.sz__amplo { margin: 0; color: var(--nu-azul-apoio); font-size: 15px; }
.sz__amplo a { color: var(--nu-white); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }
/* segunda passada (08/12/2026): a 1ª seção a um respiro de topo do azul, na régua da coluna */
.sz__corpo { padding-inline: var(--nu-coluna); }
.sz__h2 { margin: 0 0 var(--nu-respiro-titulo); }
.sz__tabela .nu-tabela__ativo-nome { max-width: 260px; }
.sz__tabela td { white-space: nowrap; }
@media (max-width: 760px) { .sz__tabela .nu-tabela__ativo-nome { max-width: 132px; } }
</style>
