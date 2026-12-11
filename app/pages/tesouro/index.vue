<script setup lang="ts">
// /tesouro — hub do Tesouro Direto (70 títulos). Anatomia na linguagem Nu:
// topo azul (MercadoAzul, identidade nova de 07/12/2026) → toolbar (contador + o trilho por indexador, reativo a
// ?indexer=) → TesouroTable (linha → /tesouro/{slug}) → answer-first
// → split educacional curto → ferramentas relacionadas → CTA.
//
// SEO indexável: SSR-first (a tabela completa sai no HTML da 1ª resposta),
// canonical /tesouro, BreadcrumbList + ItemList (top 10 → /tesouro/{slug}).
// Degrade honesto: backend fora → estado "indisponível agora" e o conteúdo
// educacional continua servido (o SEO não morre com o backend).
// routeRules '/tesouro' já cacheia 600s+swr no nuxt.config.
import type { TesouroIndexerFilter } from '~/types/tesouro'

definePageMeta({ azul: true })

const { rows, count, pending, unavailable, empty, activeIndexer, setIndexer } = useTesouroHub()
const { isAuthenticated } = useAuthState() // CTA final só pra visitante deslogado

/* pills ↔ ?indexer= (labels humanas, URL na língua da API) */
const FILTERS = Object.entries(TESOURO_FILTER_LABELS) as [TesouroIndexerFilter, string][]
const pillItems = FILTERS.map(([, label]) => ({ valor: label, rotulo: label }))
const activePill = computed(() => TESOURO_FILTER_LABELS[activeIndexer.value])
function onPill(label: string) {
  const found = FILTERS.find(([, l]) => l === label)
  if (found) setIndexer(found[0])
}

/* ————— estados da lista (robustez, 11/11/2026) ————— */
// o esqueleto só na primeira chegada; numa troca de indexador fica a lista de antes, esmaecida
const chegando = computed(() => pending.value && !count.value)
/** erro: pede a lista de novo (o mesmo pedido do useTesouroHub, pela chave dele) */
function tentarDeNovo() { void refreshNuxtData('tesouro-hub') }

/* ————— SEO ————— */
// ItemList reativo (mesmo padrão do /ranking/[slug]: usePageSeo serializa no
// setup, antes das rows resolverem — o computed garante o ItemList no SSR).
const itemListScript = computed(() => {
  const top = rows.value.slice(0, 10)
  if (!top.length) return []
  return [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Tesouro Direto - títulos disponíveis',
      numberOfItems: top.length,
      itemListElement: top.map((row, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: row.name,
        url: `/tesouro/${row.slug}`,
      })),
    }),
  }]
})
useHead({ script: itemListScript })

usePageSeo({
  title: 'Taxas do Tesouro Direto hoje: todos os títulos',
  description:
    'Taxas e preços de todos os títulos do Tesouro Direto hoje: Tesouro IPCA+, Prefixado, Selic e Renda+. Vencimento, preço de compra e histórico de cada título, atualizados diariamente.',
  path: '/tesouro',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Tesouro Direto', path: '/tesouro' },
  ],
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Taxas do Tesouro Direto hoje - ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Taxas do Tesouro Direto',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      description: 'Todas as taxas do Tesouro Direto em uma tabela, com filtro por indexador e página de detalhe por título.',
    },
  ],
})
</script>

<template>
  <div :class="{ 'nu-fim-do-corpo': isAuthenticated }">
    <!-- ============ O topo azul das páginas de mercado (MercadoAzul): trilha, H1 e lead de sempre ============ -->
    <MercadoAzul
      rotulo="Tesouro Direto"
      :trilha="[{ rotulo: 'Renda fixa' }]"
      titulo="Taxas do Tesouro Direto hoje."
      lead="As taxas e os preços de todos os títulos do Tesouro Direto hoje: Tesouro Selic, Prefixado, IPCA+ e Renda+, atualizados diariamente com os dados do Tesouro Nacional. Clique em um título para ver o histórico completo."
    />

    <!-- ============ A lista: o cabeçalho da seção, o filtro por indexador e a tabela ============ -->
    <section class="tsh__body nu-secao--primeira" aria-labelledby="tsh-lista">
      <div class="nu-secao__cabeca">
        <div>
          <p class="nu-secao__rotulo">Lista completa</p>
          <!-- enquanto a lista chega, o número é um traço; sem lista (erro, vazio), a linha sai: quem explica é o estado -->
          <p v-if="chegando || count" id="tsh-lista" class="nu-secao__titulo tsh__count"><NuSkeleton v-if="chegando" inline variant="line" width="40px" height="24px" radius="pill" /><template v-else>{{ count }}</template> {{ count === 1 ? 'título' : 'títulos' }} · ordenados por vencimento</p>
        </div>
      </div>
      <!-- o filtro por indexador: a pílula de filtro do site (NuFiltro) -->
      <NuFiltro :opcoes="pillItems" :model-value="activePill" rotulo="Filtrar por indexador" class="tsh__filtro" @update:model-value="onPill(String($event))" />

      <!-- a troca de estado entra num fade curto (o que sai, sai na hora) -->
      <Transition name="tsh-troca">
        <!-- loading é sempre esqueleto (contrato da Aportou): a forma da tabela -->
        <NuTabelaCartao v-if="chegando" key="esqueleto" carregando :linhas-esqueleto="10" :colunas-esqueleto="5" />
        <MercadoEstado v-else-if="unavailable" key="erro" tipo="erro" titulo="Taxas indisponíveis agora.">
          O conteúdo abaixo continua valendo.
          <template #acao><NuLinkSeta @click="tentarDeNovo">Tentar de novo</NuLinkSeta></template>
        </MercadoEstado>
        <MercadoEstado v-else-if="empty" key="vazio" titulo="Nenhum título nesse filtro no momento.">
          <template #acao><NuLinkSeta @click="setIndexer('todos')">Ver todos os títulos</NuLinkSeta></template>
        </MercadoEstado>
        <TesouroTable v-else key="tabela" :rows="rows" :ocupada="pending" :visiveis="20" />
      </Transition>

      <p v-revelar class="tsh__answer">
        O Tesouro Direto é o programa de venda de títulos públicos pra pessoas físicas. Cada título tem uma taxa
        própria: os indexados ao IPCA pagam a inflação mais um juro real, os prefixados travam uma taxa nominal
        conhecida na compra e os atrelados à Selic acompanham a taxa básica de juros. A tabela acima mostra a taxa,
        o vencimento e o preço de compra de cada título disponível hoje.
      </p>
    </section>

    <!-- ============ Educacional curto ============ -->
    <section class="tsh__bloco nu-secao--bloco tsh__split" aria-labelledby="tsh-como">
      <h2 id="tsh-como" class="nu-secao__titulo tsh__split-titulo">Como ler as taxas do Tesouro Direto</h2>
      <div class="tsh__prose">
        <p>
          <strong>Tesouro IPCA+</strong> rende a inflação oficial mais um juro real fixo (ex.: IPCA + 8,43% ao ano).
          É a taxa que protege o poder de compra: quem leva até o vencimento ganha acima da inflação, aconteça o que
          acontecer com ela.
        </p>
        <p>
          <strong>Tesouro Prefixado</strong> trava uma taxa nominal na compra: você sabe hoje exatamente quanto
          resgata no vencimento. Rende mais que os pós-fixados quando os juros caem, e menos quando sobem.
        </p>
        <p>
          <strong>Tesouro Selic</strong> acompanha a taxa básica de juros dia a dia. É o título que menos oscila
          antes do vencimento, por isso costuma ser usado como reserva de liquidez e de emergência.
        </p>
        <p>
          Antes do vencimento, o preço de qualquer título prefixado ou IPCA+ oscila com a marcação a mercado. A taxa
          da tabela é garantida pra quem carrega o título até a data de vencimento.
        </p>
      </div>
    </section>

    <!-- ============ Ferramentas relacionadas ============ -->
    <NuVejaTambem
      forma="grade" titulo="Ferramentas relacionadas" nivel="h2" tag="h3"
      :itens="[
        { titulo: 'Como funciona o Tesouro Reserva', texto: 'Guia do título: rendimento de 100% da Selic, imposto, liquidez e a diferença para o Tesouro Selic.', to: '/tesouro/tesouro-reserva' },
        { titulo: 'Ranking do Tesouro Direto', texto: 'Os títulos ordenados pela maior taxa de hoje, em uma lista só.', to: '/ranking/tesouro-direto' },
        { titulo: 'Calculadora da Selic', texto: 'Quanto rende o Tesouro Selic com aporte mensal, IR e custódia, comparado à poupança e ao CDB.', to: '/calculadora/selic' },
        { titulo: 'Calculadora de juros compostos', texto: 'Simule quanto rende um aporte mensal na taxa do título que você escolher.', to: '/calculadora/juros-compostos' },
      ]"
    />

    <!-- ============ Fecho (só deslogado): o cartão branco com o botão azul (MercadoFecho) ============ -->
    <MercadoFecho
      v-if="!isAuthenticated" eyebrow="Sua carteira" fundo="pagina"
      :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=tesouro' }"
      :secondary="{ label: 'Ver rankings', to: '/rankings' }"
    >
      <template #title>Acompanhe a renda fixa na sua carteira</template>
      <template #subtitle>Cadastre-se e veja renda fixa, ações e FIIs em uma carteira só, com análises automáticas e dados atualizados diariamente.</template>
    </MercadoFecho>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): a lista abre a um respiro de topo do azul, com
   o cabeçalho de seção da base (o rótulo e a contagem, os textos de antes), o
   filtro por indexador na pílula do site (NuFiltro) e a tabela do site
   (TesouroTable no NuTabelaCartao: as primeiras 20 linhas à vista, as outras no
   HTML). Os blocos seguintes a um respiro de bloco, na régua da coluna. */
.tsh__body, .tsh__bloco { padding-inline: var(--nu-coluna); }
.tsh__body { display: flex; flex-direction: column; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) 60ms both; }
.tsh__body > .nu-secao__cabeca { margin-bottom: 16px; }
.tsh__count { font-variant-numeric: tabular-nums; }
.tsh__filtro { margin-bottom: var(--nu-respiro-titulo); }
/* a troca de estado (esqueleto → tabela, erro → tabela) entra num fade curto */
.tsh-troca-enter-active { animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor); }
.tsh__answer { margin: 24px 0 0; max-width: 72ch; color: var(--nu-gray-3); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }

/* ——— prosa educacional: o título à esquerda, o texto à direita (como o CalcSplit) ——— */
.tsh__split { display: grid; grid-template-columns: minmax(0, 320px) minmax(0, 1fr); gap: 24px 72px; align-items: start; }
.tsh__prose p { margin: 0 0 16px; max-width: 72ch; color: var(--nu-gray-3); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.tsh__prose p:last-child { margin-bottom: 0; }
.tsh__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
@media (max-width: 1023px) { .tsh__split { grid-template-columns: minmax(0, 1fr); } }
</style>
